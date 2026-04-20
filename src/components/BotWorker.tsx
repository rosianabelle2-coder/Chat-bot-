import React, { useEffect } from "react";
import { auth, db } from "../lib/firebase";
import { collection, query, where, onSnapshot, doc, updateDoc, getDoc } from "firebase/firestore";
import { GoogleGenAI } from "@google/genai";

// This component acts as the background "brain" for the bot while the user is logged in.
// It follows the instruction to call Gemini API from the frontend.
export default function BotWorker() {
  useEffect(() => {
    if (!auth.currentUser) return;
    
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });

    const q = query(
      collection(db, "pending_ai_tasks"), 
      where("status", "==", "pending"),
      where("userId", "==", auth.currentUser?.uid)
    );
    
    const unsub = onSnapshot(q, async (snapshot) => {
      for (const change of snapshot.docChanges()) {
        if (change.type === "added") {
          const task = change.doc.data();
          const taskId = change.doc.id;

          // Lock the task
          try {
            await updateDoc(doc(db, "pending_ai_tasks", taskId), { status: "processing" });
            
            console.log("Processing AI task for message:", task.text);

            // 1. Get Page Settings
            const pageDoc = await getDoc(doc(db, "pages", task.pageId));
            if (!pageDoc.exists()) {
               await updateDoc(doc(db, "pending_ai_tasks", taskId), { status: "failed", error: "Page not found" });
               continue;
            }
            const pageData = pageDoc.data();
            
            // 2. Check Permissions & Working Hours
            if (!pageData.aiEnabled) {
              await updateDoc(doc(db, "pending_ai_tasks", taskId), { status: "ignored", reason: "AI Disabled" });
              continue;
            }

            // Work Hours Logic
            const now = new Date();
            const currentHourMinutes = now.getHours() * 60 + now.getMinutes();
            const currentDayIndex = now.getDay(); // 0 is Sunday, 1 is Monday...
            
            const hours = pageData.workingHours || {};
            const openAt = hours.openTime ? parseInt(hours.openTime.split(":")[0]) * 60 + parseInt(hours.openTime.split(":")[1]) : 480; // 08:00
            const closeAt = hours.closeTime ? parseInt(hours.closeTime.split(":")[0]) * 60 + parseInt(hours.closeTime.split(":")[1]) : 1080; // 18:00
            
            let isDayInSchedule = true;
            if (hours.days === "Lundi à Vendredi") isDayInSchedule = currentDayIndex >= 1 && currentDayIndex <= 5;
            else if (hours.days === "Lundi à Samedi") isDayInSchedule = currentDayIndex >= 1 && currentDayIndex <= 6;
            else if (hours.days === "Week-end uniquement") isDayInSchedule = currentDayIndex === 0 || currentDayIndex === 6;

            const isWorking = isDayInSchedule && currentHourMinutes >= openAt && currentHourMinutes < closeAt;

            if (!isWorking && hours.offlineMessage) {
               console.log("Outside working hours, sending offline message.");
               await updateDoc(doc(db, "pending_ai_tasks", taskId), { 
                  status: "completed", 
                  response: hours.offlineMessage,
                  completedAt: new Date().toISOString()
               });
               continue;
            }

            // 3. Prepare AI Models (Default + Custom)
            const userDoc = await getDoc(doc(db, "users", auth.currentUser!.uid));
            const customKeys = userDoc.data()?.customGeminiKeys || [];
            const allKeys = [process.env.GEMINI_API_KEY as string, ...customKeys];
            
            let reply = "";
            let generated = false;

            for (const key of allKeys) {
               if (generated) break;
               try {
                  const currentAi = new GoogleGenAI({ apiKey: key });
                  const response = await currentAi.models.generateContent({
                    model: "gemini-3-flash-preview",
                    contents: task.text,
                    config: {
                      systemInstruction: pageData.aiPersona || "Vous êtes un assistant commercial utile.",
                      maxOutputTokens: pageData.aiMaxWords ? Math.floor(pageData.aiMaxWords * 4) : 250,
                    }
                  });
                  reply = response.text || "Pardon, je n'ai pas pu générer de réponse.";
                  generated = true;
               } catch (aiErr: any) {
                  console.warn(`API Key failed (Quota?): ${key.slice(0, 5)}...`, aiErr.message);
                  if (aiErr.message?.includes("429") || aiErr.message?.includes("quota")) {
                     continue; // Try next key
                  } else {
                     throw aiErr; // Fatal error
                  }
               }
            }

            if (!generated) throw new Error("All API keys exhausted or failed.");

            // 4. Complete the task
            await updateDoc(doc(db, "pending_ai_tasks", taskId), { 
              status: "completed", 
              response: reply,
              completedAt: new Date().toISOString()
            });

            console.log("AI reply generated:", reply);

          } catch (err) {
            console.error("AI Generation Error:", err);
            await updateDoc(doc(db, "pending_ai_tasks", taskId), { status: "failed", error: String(err) });
          }
        }
      }
    });

    return () => unsub();
  }, []);

  return null; // Invisible component
}
