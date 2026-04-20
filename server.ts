import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import dotenv from "dotenv";
import axios from "axios";
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

dotenv.config();

// Initialize Firebase Admin
const firebaseConfig = JSON.parse(fs.readFileSync("./firebase-applet-config.json", "utf-8"));

// Support for FIREBASE_SERVICE_ACCOUNT env var (common for Railway/Production)
let adminApp: any;
const serviceAccountVar = process.env.FIREBASE_SERVICE_ACCOUNT;

if (serviceAccountVar) {
  try {
    const serviceAccount = JSON.parse(serviceAccountVar);
    adminApp = initializeApp({
      credential: cert(serviceAccount),
      projectId: firebaseConfig.projectId,
    }, 'admin-app');
    console.log("[Admin] Initialized using FIREBASE_SERVICE_ACCOUNT.");
  } catch (err: any) {
    console.error("[Admin] Failed to parse FIREBASE_SERVICE_ACCOUNT. Falling back to default.");
    adminApp = initializeApp({
      projectId: firebaseConfig.projectId,
    });
  }
} else {
  adminApp = initializeApp({
    projectId: firebaseConfig.projectId,
  });
  console.log("[Admin] Initialized using default credentials (ADC).");
}

// For Firestore Enterprise/Multiple Databases, pass the app and databaseId
const db = getFirestore(adminApp, firebaseConfig.firestoreDatabaseId);

// Diagnostic function
async function checkConnectivity() {
  try {
    await db.collection("pages").limit(1).get();
    return { status: "ok", authorized: !!serviceAccountVar };
  } catch (err: any) {
    return { status: "error", code: err.code, message: err.message, authorized: !!serviceAccountVar };
  }
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Health check endpoint for diagnostic
  app.get("/api/health-check", async (req, res) => {
    const health = await checkConnectivity();
    res.json(health);
  });

  // --- ORDER CONFIRMATION WORKER ---
  // Listen for NEW orders in any page and send a confirmation to the customer
  db.collectionGroup("orders")
    .where("status", "==", "pending")
    .onSnapshot((snapshot) => {
      snapshot.docChanges().forEach(async (change) => {
        if (change.type === "added") {
          const order = change.doc.data();
          const orderId = change.doc.id;
          
          // The senderId of the customer is usually the document ID if they were identified
          // In our flow, orders are created via bot interaction, we need the customer's FB ID
          // Let's assume order.customerId contains the FB Scoped User ID
          if (order.customerId && order.pageId && !order.confirmationSent) {
            try {
              console.log(`Sending order confirmation for ${orderId} to customer ${order.customerId}`);

              // 1. Get Page Access Token
              const pageSnap = await db.collection("pages").doc(order.pageId).get();
              if (!pageSnap.exists) return;
              const pageData = pageSnap.data();
              const token = pageData?.accessToken || pageData?.pageToken; // Compatibility check

              if (!token) return;

              // 2. Prepare Message
              const message = `✅ Commande Reçue !\n\n` +
                              `Merci ${order.customerName}, votre commande est en cours de traitement.\n\n` +
                              `📦 Détails :\n` +
                              `- ID Commande : ${orderId}\n` +
                              `- Produit : ${order.productName || order.productId}\n` +
                              `- Livraison : ${order.customerLocation}\n\n` +
                              `Nous vous contacterons bientôt !`;

              // 3. Send to Facebook
              await axios.post(`https://graph.facebook.com/v19.0/me/messages?access_token=${token}`, {
                recipient: { id: order.customerId },
                messaging_type: "RESPONSE",
                message: { text: message }
              });

              // 4. Mark as sent
              await change.doc.ref.update({ confirmationSent: true });

              // 5. Log in chat history
              const chatPath = `pages/${order.pageId}/chats/${order.customerId}/messages`;
              await db.collection(chatPath).add({
                text: message,
                userId: pageData.userId,
                sender: "bot",
                createdAt: new Date().toISOString()
              });

            } catch (err: any) {
              console.error("Order Confirmation Error:", err.response?.data || err.message);
            }
          }
        }
      });
    });

  app.use(express.json());

  // --- ANNOUNCEMENT BROADCASTER WORKER ---
  // Checks every minute for scheduled announcements to broadcast
  setInterval(async () => {
    try {
      const now = new Date();
      
      // We'll scan page by page to avoid potential "PERMISSION_DENIED" 
      // issues with collectionGroup in some restricted IAM environments.
      const pagesSnap = await db.collection("pages").get();
      if (pagesSnap.empty) return;

      for (const pageDoc of pagesSnap.docs) {
        const pageId = pageDoc.id;
        const pageData = pageDoc.data() as any;
        
        // Skip if page is inactive or missing token
        const token = pageData.accessToken || pageData.pageToken;
        if (!token || !pageData.isActive) continue;

        try {
          // Fetch due announcements for this specific page
          const announcementsSnap = await pageDoc.ref.collection("announcements")
            .where("isActive", "==", true)
            .where("scheduledAt", "<=", now.toISOString())
            .get();

          for (const annDoc of announcementsSnap.docs) {
            const ann = annDoc.data();
            console.log(`[Worker] Broadcasting: "${ann.message}" for page: ${pageData.pageName}`);

            // Fetch all chat recipients for this page
            const chatsSnap = await pageDoc.ref.collection("chats").get();
            
            for (const chatDoc of chatsSnap.docs) {
              const recipientId = chatDoc.id; // PSID
              
              try {
                // Send message to customer
                await axios.post(`https://graph.facebook.com/v19.0/me/messages?access_token=${token}`, {
                  recipient: { id: recipientId },
                  messaging_type: "MESSAGE_TAG",
                  tag: "CONFIRMED_EVENT_UPDATE", 
                  message: { text: ann.message }
                });

                // Log in chat history
                await pageDoc.ref.collection("chats").doc(recipientId).collection("messages").add({
                  text: ann.message,
                  userId: pageData.userId,
                  sender: "bot",
                  createdAt: new Date().toISOString()
                });

              } catch (sendErr: any) {
                console.error(`[Worker] Failed to broadcast to ${recipientId}:`, sendErr.response?.data || sendErr.message);
              }
            }

            // Handle recurrence and update announcement
            let nextSchedule: Date | null = null;
            const currentSchedule = new Date(ann.scheduledAt);

            if (ann.recurrence === 'daily') {
              nextSchedule = new Date(currentSchedule.getTime() + 24 * 60 * 60 * 1000);
            } else if (ann.recurrence === 'weekly') {
              nextSchedule = new Date(currentSchedule.getTime() + 7 * 24 * 60 * 60 * 1000);
            } else if (ann.recurrence === 'monthly') {
              nextSchedule = new Date(currentSchedule);
              nextSchedule.setMonth(nextSchedule.getMonth() + 1);
            }

            if (nextSchedule) {
              await annDoc.ref.update({
                scheduledAt: nextSchedule.toISOString(),
                lastSentAt: now.toISOString()
              });
            } else {
              await annDoc.ref.update({
                isActive: false,
                lastSentAt: now.toISOString()
              });
            }
          }
        } catch (pageErr: any) {
          console.error(`[Worker] Error processing announcements for page ${pageId}:`, pageErr.message);
        }
      }
    } catch (err: any) {
      console.error("Announcement Worker Error:", err.message);
    }
  }, 60000); // Once per minute

  // --- ORDER STATUS UPDATED WORKER ---
  // Sends a message when admin validates an order
  db.collectionGroup("orders")
    .where("status", "==", "confirmed")
    .onSnapshot((snapshot) => {
      snapshot.docChanges().forEach(async (change) => {
        if (change.type === "added" || change.type === "modified") {
          const order = change.doc.data();
          const orderId = change.doc.id;

          if (order.status === "confirmed" && order.customerId && order.pageId && !order.customerNotifiedOfConfirmation) {
            try {
              console.log(`Notifying customer of confirmation for order ${orderId}`);

              // 1. Get Token
              const pageSnap = await db.collection("pages").doc(order.pageId).get();
              if (!pageSnap.exists) return;
              const pageData = pageSnap.data();
              const token = pageData?.accessToken || pageData?.pageToken;

              if (!token) return;

              // 2. Prepare Message
              const message = `🎉 Félicitations !\n\n` +
                              `Votre commande (${order.productName || order.productId}) a été confirmée et validée par l'administrateur.\n\n` +
                              `Nous finalisons la préparation de votre colis pour livraison à : ${order.customerLocation}.\n\n` +
                              `Merci de votre confiance !`;

              // 3. Send to Facebook
              await axios.post(`https://graph.facebook.com/v19.0/me/messages?access_token=${token}`, {
                recipient: { id: order.customerId },
                messaging_type: "RESPONSE",
                message: { text: message }
              });

              // 4. Mark notified
              await change.doc.ref.update({ customerNotifiedOfConfirmation: true });

              // 5. Log in chat
              const chatPath = `pages/${order.pageId}/chats/${order.customerId}/messages`;
              await db.collection(chatPath).add({
                text: message,
                userId: pageData.userId,
                sender: "bot",
                createdAt: new Date().toISOString()
              });

            } catch (err: any) {
              console.error("Order Validated Notification Error:", err.response?.data || err.message);
            }
          }
        }
      });
    });

  // --- AI RESPONSE WORKER (Server Side Relay) ---
  // This listens for completed AI tasks and sends them back to Facebook
  db.collection("pending_ai_tasks")
    .where("status", "==", "completed")
    .onSnapshot((snapshot) => {
      snapshot.docChanges().forEach(async (change) => {
        if (change.type === "added" || change.type === "modified") {
          const task = change.doc.data();
          const taskId = change.doc.id;

          if (task.status === "completed" && task.response && !task.relayed) {
            try {
              console.log(`Relaying AI response to Facebook for sender ${task.senderId}`);
              
              // 1. Mark as relayed to avoid loops
              await db.collection("pending_ai_tasks").doc(taskId).update({ relayed: true });

              // 2. Get Page Access Token
              const pageSnap = await db.collection("pages").doc(task.pageId).get();
              if (!pageSnap.exists) throw new Error("Page settings not found");
              const pageData = pageSnap.data();
              const token = pageData?.accessToken;

              // 3. Send to Facebook
              await axios.post(`https://graph.facebook.com/v19.0/me/messages?access_token=${token}`, {
                recipient: { id: task.senderId },
                messaging_type: "RESPONSE",
                message: { text: task.response }
              });

              // 4. Save to Chat History for real-time LiveChat UI
              const chatPath = `pages/${task.pageId}/chats/${task.senderId}/messages`;
              await db.collection(chatPath).add({
                text: task.response,
                userId: pageData.userId,
                sender: "bot",
                createdAt: new Date().toISOString()
              });

              // 5. Cleanup
              await db.collection("pending_ai_tasks").doc(taskId).delete();
              console.log("Response sent and task cleaned up.");

            } catch (err: any) {
              console.error("Relay Error:", err.response?.data || err.message);
            }
          }
        }
      });
    });

  // --- API ROUTES ---

  // Facebook Webhook Verification
  app.get("/api/webhook", (req, res) => {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];

    const verifyToken = process.env.FB_VERIFY_TOKEN || "BOT_MANAGER_TOKEN";

    if (mode === "subscribe" && token === verifyToken) {
      console.log("WEBHOOK_VERIFIED");
      res.status(200).send(challenge);
    } else {
      res.sendStatus(403);
    }
  });

  // Facebook Webhook Event Handler
  app.post("/api/webhook", async (req, res) => {
    const body = req.body;

    if (body.object === "page") {
      for (const entry of body.entry) {
        if (!entry.messaging) continue;
        const webhookEvent = entry.messaging[0];
        const senderId = webhookEvent.sender.id;
        const fbPageProviderId = entry.id; // FB Page Provider ID

        if (webhookEvent.message && webhookEvent.message.text) {
          const messageText = webhookEvent.message.text;
          console.log(`Received message: "${messageText}" from ${senderId}`);

          try {
            // Find our local page record by FB Provider ID
            const pageQuery = await db.collection("pages").where("providerId", "==", fbPageProviderId).get();
            
            if (pageQuery.empty) {
               console.warn("Received event for unknown page:", fbPageProviderId);
               continue;
            }
            const pageRecord = pageQuery.docs[0];
            const pageData = pageRecord.data();
            const pageInternalId = pageRecord.id;
            const pageOwnerId = pageData.userId;

            // 1. Log message in Chat History (LiveChat)
            const chatRef = db.collection("pages").doc(pageInternalId).collection("chats").doc(senderId);
            
            // Ensure Chat session exists/is updated
            await chatRef.set({
              lastMsg: messageText,
              userId: pageOwnerId,
              updatedAt: new Date().toISOString(),
              name: "Client #" + senderId.slice(-4),
              aiEnabled: pageData.aiEnabled ?? true
            }, { merge: true });

            await chatRef.collection("messages").add({
              text: messageText,
              userId: pageOwnerId,
              sender: "user",
              createdAt: new Date().toISOString()
            });

            // 2. Queue for AI Processing (BotWorker in frontend will pick this up)
            await db.collection("pending_ai_tasks").add({
              pageId: pageInternalId,
              userId: pageOwnerId, // Crucial for security rules
              senderId: senderId,
              text: messageText,
              status: "pending",
              createdAt: new Date().toISOString()
            });

          } catch (err) {
            console.error("Firestore Update Error:", err);
          }
        }
      }
      res.status(200).send("EVENT_RECEIVED");
    } else {
      res.sendStatus(404);
    }
  });

  // --- VITE / STATIC MIDDLEWARE ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);

    // Fallback for SPA routing in dev
    app.get("*", async (req, res, next) => {
      if (req.originalUrl.startsWith("/api")) return next();
      try {
        let template = fs.readFileSync(path.resolve(__dirname, "index.html"), "utf-8");
        template = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ "Content-Type": "text/html" }).end(template);
      } catch (e) {
        next(e);
      }
    });
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server runs at http://0.0.0.0:${PORT}`);
  });
}

startServer();
