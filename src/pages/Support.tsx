import React, { useState, useEffect } from "react";
import { auth, db } from "../lib/firebase";
import { collection, query, where, onSnapshot, addDoc } from "firebase/firestore";
import { 
  LifeBuoy, 
  Send, 
  MessageSquare, 
  Clock, 
  CheckCircle2, 
  Plus, 
  AlertCircle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function Support() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!auth.currentUser) return;
    const q = query(collection(db, "tickets"), where("userId", "==", auth.currentUser.uid));
    return onSnapshot(q, (snapshot) => {
      setTickets(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a:any, b:any) => b.createdAt.localeCompare(a.createdAt)));
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message) return;
    setLoading(true);
    try {
      await addDoc(collection(db, "tickets"), {
        userId: auth.currentUser?.uid,
        userEmail: auth.currentUser?.email,
        message,
        status: "ouvert",
        createdAt: new Date().toISOString()
      });
      setIsAdding(false);
      setMessage("");
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Service Client</h1>
          <p className="text-gray-500 mt-1">Besoin d'aide ? Envoyez un ticket à l'administration.</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-2 bg-blue-600 text-white px-5 py-3 rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100"
        >
          <Plus size={20} />
          Nouveau Ticket
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {tickets.map(ticket => (
          <div key={ticket.id} className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-4">
             <div className="flex items-center justify-between">
                <div className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  ticket.status === 'fermé' ? 'bg-gray-100 text-gray-500' : 'bg-green-100 text-green-600'
                }`}>
                   {ticket.status}
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-gray-400 font-bold">
                   <Clock size={12} />
                   {new Date(ticket.createdAt).toLocaleDateString()}
                </div>
             </div>
             
             <div className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-sm font-medium text-gray-700 italic">"{ticket.message}"</p>
             </div>

             {ticket.reply ? (
                <div className="space-y-2 pt-2">
                   <p className="text-[10px] font-bold text-blue-600 uppercase">Réponse Admin :</p>
                   <p className="text-xs text-gray-600 bg-blue-50 p-3 rounded-xl">{ticket.reply}</p>
                </div>
             ) : (
                <p className="text-xs text-gray-400 text-center font-medium py-2">En attente de réponse...</p>
             )}
          </div>
        ))}

        {tickets.length === 0 && (
          <div className="col-span-full py-20 text-center bg-gray-50 rounded-3xl border border-dashed border-gray-200">
             <LifeBuoy className="mx-auto text-gray-300 mb-4" size={48} />
             <p className="text-gray-400">Vous n'avez aucun ticket en cours.</p>
          </div>
        )}
      </div>

      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/40 backdrop-blur-sm">
             <motion.div 
               initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }}
               className="bg-white w-full max-w-lg rounded-3xl p-8 shadow-2xl relative"
             >
                <h2 className="text-2xl font-bold mb-6">Envoyer un Ticket</h2>
                <form onSubmit={handleSubmit} className="space-y-6">
                   <div className="space-y-2">
                      <label className="text-sm font-bold text-gray-700">Expliquez votre problème ou demande :</label>
                      <textarea 
                        required
                        value={message}
                        onChange={e => setMessage(e.target.value)}
                        rows={6}
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="N'hésitez pas à être précis..."
                      />
                   </div>
                   <div className="flex gap-4">
                      <button type="button" onClick={() => setIsAdding(false)} className="flex-1 py-4 bg-gray-100 rounded-xl font-bold">Annuler</button>
                      <button 
                        disabled={loading || !message}
                        className="flex-1 py-4 bg-blue-600 text-white rounded-xl font-bold flex items-center justify-center gap-2"
                      >
                         {loading ? "Envoi..." : "Envoyer"}
                         <Send size={18} />
                      </button>
                   </div>
                   <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-xl text-blue-800 text-[10px] font-medium">
                      <AlertCircle size={14} className="shrink-0" />
                      L'administration vous répondra directement sur Messenger ou ici sous 24h.
                   </div>
                </form>
             </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
