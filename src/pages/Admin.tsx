import React, { useState, useEffect } from "react";
import { auth, db } from "../lib/firebase";
import { collection, query, onSnapshot, doc, updateDoc, increment, getDoc, where } from "firebase/firestore";
import { 
  ShieldCheck, 
  Users, 
  CreditCard, 
  CheckCircle, 
  XCircle, 
  AlertTriangle,
  Zap,
  MessageSquare,
  Search,
  Cpu
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function Admin() {
  const [activeTab, setActiveTab] = useState("users");
  const [users, setUsers] = useState<any[]>([]);
  const [creditRequests, setCreditRequests] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [backendHealth, setBackendHealth] = useState<any>(null);

  useEffect(() => {
    // Check Backend Health
    fetch("/api/health-check")
      .then(res => res.json())
      .then(data => setBackendHealth(data))
      .catch(err => setBackendHealth({ status: "error", message: "Server unreachable" }));

    // Users List
    const unsubUsers = onSnapshot(collection(db, "users"), (snapshot) => {
      setUsers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    // Pending Credit Requests
    const qCredits = query(collection(db, "credit_purchases"), where("status", "==", "pending"));
    const unsubCredits = onSnapshot(qCredits, (snapshot) => {
      setCreditRequests(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    // Support Tickets
    const unsubTickets = onSnapshot(collection(db, "tickets"), (snapshot) => {
      setTickets(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubUsers();
      unsubCredits();
      unsubTickets();
    };
  }, []);

  const handleApproveCredit = async (request: any) => {
    setLoading(true);
    try {
      // 1. Update request status
      await updateDoc(doc(db, "credit_purchases", request.id), { status: "confirmed" });
      // 2. Increment user credits
      await updateDoc(doc(db, "users", request.userId), { 
        totalCredits: increment(request.credits) 
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelCredit = async (requestId: string) => {
    await updateDoc(doc(db, "credit_purchases", requestId), { status: "cancelled" });
  };

  const handleReplyTicket = async (ticketId: string, reply: string) => {
     await updateDoc(doc(db, "tickets", ticketId), { 
       reply, 
       status: "fermé" 
     });
  };

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-4">
           <div className="p-3 bg-red-50 text-red-600 rounded-2xl">
              <ShieldCheck size={28} />
           </div>
           <div>
              <h1 className="text-3xl font-bold">Administration Centrale</h1>
              <p className="text-gray-500 mt-1">Gestion des utilisateurs, des crédits et de la plateforme.</p>
           </div>
        </div>
      </header>

      {/* Backend Health Status Info (Small Badge) */}
      <div className="flex flex-wrap gap-4 px-2">
           {backendHealth ? (
             <div className={`flex items-center gap-2 px-4 py-2 rounded-2xl border ${backendHealth.status === 'ok' ? 'bg-green-50 border-green-100 text-green-700' : 'bg-red-50 border-red-100 text-red-700'}`}>
               <div className={`w-2 h-2 rounded-full animate-pulse ${backendHealth.status === 'ok' ? 'bg-green-500' : 'bg-red-500'}`} />
               <span className="text-[10px] font-bold uppercase tracking-wider">
                 Serveur {backendHealth.status === 'ok' ? 'Authorisé' : 'Non-Authorisé'}
               </span>
               {backendHealth.status !== 'ok' && (
                 <span className="text-[10px] ml-2 italic">
                   (Mila ampidirina ny 'FIREBASE_SERVICE_ACCOUNT')
                 </span>
               )}
             </div>
           ) : (
             <div className="w-32 h-8 bg-gray-100 animate-pulse rounded-2xl" />
           )}
      </div>

      <div className="flex gap-4 p-1 bg-gray-100 rounded-2xl w-fit">
        <AdminTab id="users" active={activeTab === "users"} onClick={setActiveTab} label="Utilisateurs" icon={<Users size={18} />} count={users.length} />
        <AdminTab id="credits" active={activeTab === "credits"} onClick={setActiveTab} label="Paiements" icon={<CreditCard size={18} />} count={creditRequests.length} />
        <AdminTab id="ai" active={activeTab === "ai"} onClick={setActiveTab} label="Config AI" icon={<Cpu size={18} />} />
        <AdminTab id="tickets" active={activeTab === "tickets"} onClick={setActiveTab} label="Tickets" icon={<MessageSquare size={18} />} count={tickets.filter(t => t.status === 'ouvert').length} />
      </div>

      <div className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-sm">
         <AnimatePresence mode="wait">
            {activeTab === "users" && (
               <motion.div key="users" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="overflow-x-auto">
                  <table className="w-full text-left">
                     <thead className="bg-gray-50 text-[10px] uppercase font-bold text-gray-500 tracking-widest">
                        <tr>
                           <th className="px-8 py-4">Utilisateur</th>
                           <th className="px-8 py-4">Rôle</th>
                           <th className="px-8 py-4">Crédits</th>
                           <th className="px-8 py-4">Inscription</th>
                           <th className="px-8 py-4 text-right">Action</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-gray-100">
                        {users.map(u => (
                           <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                              <td className="px-8 py-4">
                                 <div className="flex items-center gap-3 font-semibold text-sm">
                                    <div className="w-8 h-8 bg-gray-200 rounded-lg flex items-center justify-center">{u.email[0]}</div>
                                    {u.email}
                                 </div>
                              </td>
                              <td className="px-8 py-4"><span className={`px-2 py-1 rounded-full text-[10px] font-bold ${u.role === 'admin' ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'}`}>{u.role}</span></td>
                              <td className="px-8 py-4 font-bold text-sm text-gray-900">{u.totalCredits}</td>
                              <td className="px-8 py-4 text-xs text-gray-400">{new Date(u.createdAt).toLocaleDateString()}</td>
                              <td className="px-8 py-4 text-right">
                                 <button className="text-xs font-bold text-blue-600 hover:underline">Gérer</button>
                              </td>
                           </tr>
                        ))}
                     </tbody>
                  </table>
               </motion.div>
            )}

            {activeTab === "credits" && (
               <motion.div key="credits" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 space-y-6">
                  {creditRequests.map(req => (
                     <div key={req.id} className="flex items-center justify-between p-6 bg-gray-50 rounded-3xl border border-gray-100">
                        <div className="flex items-center gap-6">
                           <div className="p-4 bg-white rounded-2xl shadow-sm"><CreditCard className="text-blue-600" /></div>
                           <div className="space-y-1">
                              <p className="font-bold text-gray-900">{req.amount} AR pour {req.credits} rps</p>
                              <p className="text-xs text-gray-400 font-mono">ID: {req.transactionId} • Tel: {req.senderNumber}</p>
                              <p className="text-[10px] text-gray-400">Par: {req.userId}</p>
                           </div>
                        </div>
                        <div className="flex gap-3">
                           <button onClick={() => handleCancelCredit(req.id)} className="px-6 py-2 rounded-xl bg-white border border-gray-200 text-sm font-bold text-red-600 hover:bg-red-50 transition-colors">Annuler</button>
                           <button onClick={() => handleApproveCredit(req)} className="px-6 py-2 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 shadow-lg shadow-blue-100 transition-colors">Confirmer</button>
                        </div>
                     </div>
                  ))}
                  {creditRequests.length === 0 && <p className="text-center py-20 text-gray-400">Aucune demande de retrait en attente.</p>}
               </motion.div>
            )}

            {activeTab === "ai" && (
               <motion.div key="ai" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                     <div className="space-y-4">
                        <h3 className="text-xl font-bold">Rotation des APIs Gemini</h3>
                        <p className="text-sm text-gray-500">Ajoutez des clés API Gemini séparées par des virgules dans votre fichier .env (GEMINI_API_KEYS) pour éviter l'épuisement des quotas.</p>
                        <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 flex items-center gap-3">
                           <Zap className="text-blue-600" />
                           <div>
                              <p className="text-xs font-bold uppercase tracking-widest text-gray-400">Rotation active</p>
                              <p className="text-sm font-semibold">Gemini 1.5 Flash (Rotation Automatique)</p>
                           </div>
                        </div>
                     </div>
                     <div className="bg-blue-600 p-6 rounded-3xl text-white">
                        <h4 className="font-bold mb-2">Statut du Quota</h4>
                        <div className="space-y-4 mt-6">
                           <div className="flex justify-between text-xs"><span>Cluster 1 (Clé 1)</span><span>Ok</span></div>
                           <div className="w-full h-2 bg-white/20 rounded-full overflow-hidden"><div className="w-1/4 h-full bg-white" /></div>
                           <p className="text-[10px] text-blue-100">La rotation s'effectue à chaque nouvelle requête server-side.</p>
                        </div>
                     </div>
                  </div>
               </motion.div>
            )}

            {activeTab === "tickets" && (
               <motion.div key="tickets" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 space-y-4">
                  {tickets.map(t => (
                     <div key={t.id} className="p-6 border border-gray-100 rounded-3xl space-y-4 bg-gray-50/50">
                        <div className="flex items-center justify-between">
                           <p className="text-sm font-bold">{t.userEmail}</p>
                           <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${t.status === 'ouvert' ? 'bg-green-50 text-green-600' : 'bg-gray-100 text-gray-400'}`}>{t.status}</span>
                        </div>
                        <p className="text-sm italic text-gray-600">"{t.message}"</p>
                        {t.status === 'ouvert' ? (
                           <div className="flex gap-3">
                              <input placeholder="Réponse..." id={`reply-${t.id}`} className="flex-1 px-4 py-2 bg-white border border-gray-100 rounded-xl text-sm" />
                              <button onClick={() => handleReplyTicket(t.id, (document.getElementById(`reply-${t.id}`) as HTMLInputElement).value)} className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold transition-colors">Répondre</button>
                           </div>
                        ) : (
                           <p className="text-xs text-blue-600 bg-white p-3 rounded-xl border border-blue-50">Réponse: {t.reply}</p>
                        )}
                     </div>
                  ))}
               </motion.div>
            )}
         </AnimatePresence>
      </div>
    </div>
  );
}

function AdminTab({ id, active, onClick, label, icon, count }: any) {
  return (
    <button onClick={() => onClick(id)} className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${active ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}>
      {icon}
      <span>{label}</span>
      {count > 0 && <span className="bg-red-500 text-white px-1.5 py-0.5 rounded-full text-[10px] ml-1 leading-none">{count}</span>}
    </button>
  );
}
