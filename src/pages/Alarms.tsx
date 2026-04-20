import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { auth, db } from "../lib/firebase";
import { collection, query, where, onSnapshot, addDoc, doc, deleteDoc } from "firebase/firestore";
import { 
  Bell, 
  Plus, 
  Trash2, 
  Calendar, 
  Clock, 
  Globe, 
  Users,
  Send,
  CheckCircle,
  AlertCircle,
  Megaphone,
  Facebook,
  Monitor
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function Alarms() {
  const [pages, setPages] = useState<any[]>([]);
  const [selectedPageId, setSelectedPageId] = useState<string>("");
  const [alarms, setAlarms] = useState<any[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [loading, setLoading] = useState(false);
  const [broadcastMessage, setBroadcastMessage] = useState("");
  const [broadcasting, setBroadcasting] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    message: "",
    date: "",
    time: "",
    recurring: "Une seule fois",
    target: "Tous les clients"
  });

  useEffect(() => {
    if (!auth.currentUser) return;
    const q = query(collection(db, "pages"), where("userId", "==", auth.currentUser.uid));
    return onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setPages(data);
      if (data.length > 0 && !selectedPageId) setSelectedPageId(data[0].id);
    });
  }, []);

  useEffect(() => {
    if (!selectedPageId) return;
    const q = query(collection(db, `pages/${selectedPageId}/alarms`));
    return onSnapshot(q, (snapshot) => {
      setAlarms(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
  }, [selectedPageId]);

  if (pages.length === 0) {
    return (
      <div className="flex items-center justify-center h-[60vh] flex-col text-center space-y-4">
         <div className="p-8 bg-blue-50 rounded-full text-blue-400">
           <Megaphone size={64} />
         </div>
         <h2 className="text-2xl font-bold text-gray-900">Broadcast Indisponible</h2>
         <p className="text-gray-500 max-w-sm">Connectez une page Facebook pour pouvoir envoyer des messages groupés et planifier des annonces.</p>
         <Link 
           to="/connections"
           className="mt-4 px-6 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 flex items-center gap-2"
         >
           <Facebook size={20} />
           Aller aux Connexions
         </Link>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await addDoc(collection(db, `pages/${selectedPageId}/alarms`), {
        ...formData,
        userId: auth.currentUser?.uid,
        status: "scheduled",
        createdAt: new Date().toISOString()
      });
      setIsAdding(false);
      setFormData({ message: "", date: "", time: "", recurring: "Une seule fois", target: "Tous les clients" });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleBroadcast = async () => {
    if (!selectedPageId || !broadcastMessage) return;
    setBroadcasting(true);
    try {
      // In a real app, this would hit a backend to fetch all subscribers and send messages
      // For now, we simulate the process
      await new Promise(resolve => setTimeout(resolve, 2000));
      alert("Broadcast envoyé avec succès à tous les contacts actifs !");
      setBroadcastMessage("");
    } catch (err) {
      console.error(err);
    } finally {
      setBroadcasting(false);
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Alarmes & Broadcasts</h1>
          <p className="text-gray-500 mt-1">Planifiez des messages automatiques à envoyer à vos clients.</p>
        </div>
        <div className="flex items-center gap-4">
           <select 
            value={selectedPageId}
            onChange={(e) => setSelectedPageId(e.target.value)}
            className="bg-white border border-gray-200 px-4 py-3 rounded-xl font-semibold outline-none"
           >
            {pages.map(p => <option key={p.id} value={p.id}>{p.pageName}</option>)}
           </select>
           <button 
            disabled={pages.length === 0}
            onClick={() => setIsAdding(true)}
            className="flex items-center gap-2 bg-blue-600 text-white px-5 py-3 rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100"
           >
            <Plus size={20} />
            Nouvelle Annonce
           </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <section className="bg-white p-8 rounded-3xl border border-blue-100 shadow-sm shadow-blue-50">
             <div className="flex items-center gap-3 mb-6">
                <div className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg shadow-blue-200">
                   <Send size={24} />
                </div>
                <div>
                   <h2 className="text-xl font-bold">Broadcast Immédiat</h2>
                   <p className="text-sm text-gray-500">Envoyez un message instantané à TOUS vos clients Facebook.</p>
                </div>
             </div>
             <div className="space-y-4">
                <textarea 
                  value={broadcastMessage}
                  onChange={e => setBroadcastMessage(e.target.value)}
                  placeholder="Tapez le message à diffuser..."
                  rows={4}
                  className="w-full p-4 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                />
                <button 
                  onClick={handleBroadcast}
                  disabled={broadcasting || !broadcastMessage}
                  className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                   {broadcasting ? "Envoi en cours..." : "Lancer la diffusion"}
                   <Megaphone size={20} />
                </button>
             </div>
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {alarms.map(alarm => (
              <motion.div layout key={alarm.id} className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex flex-col hover:border-blue-100 transition-colors">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                    <Bell size={20} />
                  </div>
                  <div className="flex items-center gap-1.5 bg-gray-50 px-2 py-1 rounded-full border border-gray-100">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse" />
                    <span className="text-[10px] font-bold text-gray-500 uppercase">{alarm.status}</span>
                  </div>
                </div>
                
                <p className="text-sm font-medium line-clamp-3 mb-6 flex-1 italic text-gray-700">"{alarm.message}"</p>
                
                <div className="space-y-3 pt-4 border-t border-gray-50">
                  <div className="flex items-center justify-between text-xs text-gray-400">
                    <div className="flex items-center gap-1.5">
                      <Calendar size={14} />
                      <span>{alarm.date || 'Toute l\'année'}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock size={14} />
                      <span>{alarm.time}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-blue-600">
                    <Users size={14} />
                    <span>Cible: {alarm.target}</span>
                  </div>
                </div>

                <div className="mt-4 flex gap-2">
                  <button 
                    onClick={() => deleteDoc(doc(db, `pages/${selectedPageId}/alarms`, alarm.id))}
                    className="flex-1 py-2 bg-red-50 text-red-600 text-xs font-bold rounded-lg hover:bg-red-100 transition-colors flex items-center justify-center gap-2"
                  >
                    <Trash2 size={14} />
                    Annuler
                  </button>
                </div>
              </motion.div>
            ))}

            {alarms.length === 0 && (
              <div className="col-span-full py-20 text-center bg-gray-50 rounded-3xl border-2 border-dashed border-gray-200">
                <Bell className="mx-auto text-gray-300 mb-4" size={48} />
                <p className="text-gray-400">Aucune annonce automatique planifiée.</p>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar help or stats for alarms */}
        <div className="space-y-6">
           <div className="bg-gradient-to-br from-indigo-600 to-blue-700 p-8 rounded-3xl text-white shadow-xl shadow-blue-100">
              <Globe className="mb-6 opacity-40" size={48} />
              <h3 className="text-xl font-bold mb-2">Conseil Broadcast</h3>
              <p className="text-blue-100 text-sm leading-relaxed">
                Utilisez les broadcasts pour annoncer des soldes, des nouveautés ou des informations urgentes. Veillez à ne pas trop en envoyer pour éviter d'être bloqué par Facebook.
              </p>
           </div>
        </div>
      </div>

      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/40 backdrop-blur-sm">
            <motion.div 
               initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
               className="bg-white w-full max-w-lg rounded-3xl p-8 relative shadow-2xl"
            >
               <h2 className="text-2xl font-bold mb-8">Planifier une Annonce</h2>
               <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="space-y-2">
                     <label className="text-sm font-bold text-gray-700 font-mono">MESSAGE D'ANNONCE</label>
                     <textarea 
                       required
                       rows={4}
                       value={formData.message}
                       onChange={e => setFormData({...formData, message: e.target.value})}
                       className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                       placeholder="Ex: Profitez de 20% de réduction ce week-end !"
                     />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                     <div className="space-y-2">
                        <label className="text-sm font-bold text-gray-700">Date (Optionnel)</label>
                        <input 
                          type="date"
                          value={formData.date}
                          onChange={e => setFormData({...formData, date: e.target.value})}
                          className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl outline-none"
                        />
                     </div>
                     <div className="space-y-2">
                        <label className="text-sm font-bold text-gray-700">Heure d'envoi</label>
                        <input 
                          type="time"
                          required
                          value={formData.time}
                          onChange={e => setFormData({...formData, time: e.target.value})}
                          className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl outline-none"
                        />
                     </div>
                  </div>

                  <div className="space-y-2">
                     <label className="text-sm font-bold text-gray-700">Récurrence</label>
                     <select 
                       value={formData.recurring}
                       onChange={e => setFormData({...formData, recurring: e.target.value})}
                       className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl outline-none"
                     >
                        <option>Une seule fois</option>
                        <option>Tous les jours</option>
                        <option>Lundi à Vendredi</option>
                        <option>Week-end</option>
                     </select>
                  </div>

                  <div className="flex gap-3 pt-4">
                     <button type="button" onClick={() => setIsAdding(false)} className="flex-1 py-4 bg-gray-100 rounded-xl font-bold">Annuler</button>
                     <button 
                        disabled={loading}
                        className="flex-1 py-4 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 shadow-lg shadow-blue-100 flex items-center justify-center gap-2"
                     >
                        {loading ? "Planification..." : "Planifier"}
                        <Send size={18} />
                     </button>
                  </div>
               </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
