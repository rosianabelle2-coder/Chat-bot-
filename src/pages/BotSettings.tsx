import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { auth, db } from "../lib/firebase";
import { 
  MessageSquare, 
  Settings as SettingsIcon, 
  Clock, 
  Cpu, 
  Zap, 
  Save, 
  UserPlus, 
  Calendar,
  AlertCircle,
  HelpCircle,
  Plus,
  Trash2,
  Type,
  Facebook,
  Monitor
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { collection, query, where, getDocs, updateDoc, doc, onSnapshot, addDoc, deleteDoc } from "firebase/firestore";

export default function BotSettings({ defaultTab = "general" }: { defaultTab?: string }) {
  const [pages, setPages] = useState<any[]>([]);
  const [selectedPageId, setSelectedPageId] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [qaList, setQaList] = useState<any[]>([]);
  const [newQa, setNewQa] = useState({ question: "", answer: "" });
  const [userData, setUserData] = useState<any>(null);
  const [newKey, setNewKey] = useState("");
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [newAnnouncement, setNewAnnouncement] = useState({ 
    message: "", 
    date: "", 
    time: "", 
    recurrence: "none" 
  });

  useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab]);

  // Listen to User Data for custom keys
  useEffect(() => {
    if (!auth.currentUser) return;
    return onSnapshot(doc(db, "users", auth.currentUser.uid), (snap) => {
      if (snap.exists()) setUserData(snap.data());
    });
  }, []);

  // Selection state
  const selectedPage = pages.find(p => p.id === selectedPageId);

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
    if (!selectedPageId || !auth.currentUser) return;
    const q = query(
      collection(db, `pages/${selectedPageId}/qa`),
      where("userId", "==", auth.currentUser.uid)
    );
    return onSnapshot(q, (snapshot) => {
      setQaList(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
  }, [selectedPageId]);

  useEffect(() => {
    if (!selectedPageId || !auth.currentUser) return;
    const q = query(
      collection(db, `pages/${selectedPageId}/announcements`),
      where("userId", "==", auth.currentUser.uid)
    );
    return onSnapshot(q, (snapshot) => {
      setAnnouncements(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
  }, [selectedPageId]);

  const handleAddKey = async () => {
    if (!newKey || !auth.currentUser) return;
    const keys = userData?.customGeminiKeys || [];
    await updateDoc(doc(db, "users", auth.currentUser.uid), {
      customGeminiKeys: [...keys, newKey]
    });
    setNewKey("");
  };

  const handleRemoveKey = async (keyToRemove: string) => {
    if (!auth.currentUser) return;
    const keys = (userData?.customGeminiKeys || []).filter((k: string) => k !== keyToRemove);
    await updateDoc(doc(db, "users", auth.currentUser.uid), {
      customGeminiKeys: keys
    });
  };

  const handleUpdate = async (fields: any) => {
    if (!selectedPageId) return;
    setLoading(true);
    try {
      await updateDoc(doc(db, "pages", selectedPageId), fields);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddQa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPageId || !newQa.question || !newQa.answer || !auth.currentUser) return;
    try {
      await addDoc(collection(db, `pages/${selectedPageId}/qa`), {
        ...newQa,
        pageId: selectedPageId,
        userId: auth.currentUser.uid,
        createdAt: new Date().toISOString()
      });
      setNewQa({ question: "", answer: "" });
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteQa = async (id: string) => {
    try {
      await deleteDoc(doc(db, `pages/${selectedPageId}/qa`, id));
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPageId || !newAnnouncement.message || !newAnnouncement.date || !newAnnouncement.time || !auth.currentUser) return;
    try {
      const scheduledAt = new Date(`${newAnnouncement.date}T${newAnnouncement.time}`).toISOString();
      await addDoc(collection(db, `pages/${selectedPageId}/announcements`), {
        message: newAnnouncement.message,
        scheduledAt,
        recurrence: newAnnouncement.recurrence,
        isActive: true,
        userId: auth.currentUser.uid,
        createdAt: new Date().toISOString()
      });
      setNewAnnouncement({ message: "", date: "", time: "", recurrence: "none" });
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    try {
      await deleteDoc(doc(db, `pages/${selectedPageId}/announcements`, id));
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleAnnouncement = async (id: string, active: boolean) => {
    try {
      await updateDoc(doc(db, `pages/${selectedPageId}/announcements`, id), { isActive: active });
    } catch (err) {
      console.error(err);
    }
  };

  if (pages.length === 0) {
    return (
      <div className="flex items-center justify-center h-[60vh] flex-col text-center space-y-4">
         <div className="p-8 bg-blue-50 rounded-full text-blue-400">
           <Facebook size={64} />
         </div>
         <h2 className="text-2xl font-bold">Aucune page connectée</h2>
         <p className="text-gray-500 max-w-sm">Vous devez d'abord connecter votre page Facebook pour pouvoir configurer le Bot, l'IA et les horaires.</p>
         <Link 
           to="/connections"
           className="mt-4 px-6 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 flex items-center gap-2"
         >
           <Monitor size={20} />
           Aller à "Pages Facebook"
         </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Configuration du Bot</h1>
          <p className="text-gray-500 mt-1">Personnalisez le comportement de votre IA pour "{selectedPage?.pageName}".</p>
        </div>
        <select 
          value={selectedPageId}
          onChange={(e) => setSelectedPageId(e.target.value)}
          className="bg-white border border-gray-200 px-4 py-3 rounded-xl font-semibold outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
        >
          {pages.map(p => <option key={p.id} value={p.id}>{p.pageName}</option>)}
        </select>
      </header>

      <div className="flex gap-2 p-1 bg-gray-200/50 rounded-2xl w-fit overflow-x-auto">
        <TabButton id="general" label="Général" active={activeTab === "general"} onClick={setActiveTab} icon={<SettingsIcon size={18} />} />
        <TabButton id="welcome" label="Accueil" active={activeTab === "welcome"} onClick={setActiveTab} icon={<MessageSquare size={18} />} />
        <TabButton id="qa" label="Boutons Q&A" active={activeTab === "qa"} onClick={setActiveTab} icon={<HelpCircle size={18} />} />
        <TabButton id="ai" label="IA Gemini" active={activeTab === "ai"} onClick={setActiveTab} icon={<Cpu size={18} />} />
        <TabButton id="hours" label="Horaires" active={activeTab === "hours"} onClick={setActiveTab} icon={<Clock size={18} />} />
        <TabButton id="announcements" label="Alarmes" active={activeTab === "announcements"} onClick={setActiveTab} icon={<Calendar size={18} />} />
        <TabButton id="unlimited" label="Unlimited AI" active={activeTab === "unlimited"} onClick={setActiveTab} icon={<Zap size={18} className="text-yellow-500" />} />
      </div>

      <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm min-h-[400px]">
        <AnimatePresence mode="wait">
          {activeTab === "general" && (
            <motion.div key="general" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-8">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700 font-mono">ID FACEBOOK ADMIN</label>
                    <p className="text-xs text-gray-400 mb-2">L'ID du profile FB qui recevra les notifications de commande.</p>
                    <input 
                      value={selectedPage?.fbAdminId || ""}
                      onChange={e => handleUpdate({ fbAdminId: e.target.value })}
                      placeholder="Ex: 10000456123456"
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div className="flex items-center justify-between p-4 bg-blue-50 rounded-2xl border border-blue-100">
                     <div className="flex items-center gap-3">
                        <Zap className="text-blue-600" />
                        <div>
                           <p className="font-bold text-blue-900">Statut du Bot</p>
                           <p className="text-xs text-blue-700">Allumez ou éteignez tout le système.</p>
                        </div>
                     </div>
                     <Toggle 
                       active={selectedPage?.isActive} 
                       onToggle={() => handleUpdate({ isActive: !selectedPage?.isActive })} 
                     />
                  </div>
               </div>
            </motion.div>
          )}

          {activeTab === "welcome" && (
            <motion.div key="welcome" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-8">
               <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold">Message d'accueil</h3>
                    <p className="text-sm text-gray-500">Envoyé automatiquement quand un prospect vous contacte.</p>
                  </div>
                  <Toggle 
                    active={selectedPage?.welcomeEnabled} 
                    onToggle={() => handleUpdate({ welcomeEnabled: !selectedPage?.welcomeEnabled })} 
                  />
               </div>
               <textarea 
                 value={selectedPage?.welcomeMessage || ""}
                 onChange={e => handleUpdate({ welcomeMessage: e.target.value })}
                 rows={6}
                 className="w-full p-6 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                 placeholder="Tapez le message de bienvenue ici..."
               />
            </motion.div>
          )}

          {activeTab === "qa" && (
            <motion.div key="qa" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-8">
               <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold">Manager Questions & Réponses</h3>
                    <p className="text-sm text-gray-500">Ces questions apparaîtront sous forme de boutons cliquables sur Messenger.</p>
                  </div>
                  <Toggle 
                    active={selectedPage?.qaEnabled} 
                    onToggle={() => handleUpdate({ qaEnabled: !selectedPage?.qaEnabled })} 
                  />
               </div>

               <form onSubmit={handleAddQa} className="bg-gray-50 p-6 rounded-2xl border border-gray-100 flex flex-col md:flex-row gap-4 items-end">
                  <div className="flex-1 space-y-2">
                    <label className="text-xs font-bold text-gray-400 uppercase">Question (Texte du bouton)</label>
                    <input 
                      value={newQa.question}
                      onChange={e => setNewQa({...newQa, question: e.target.value})}
                      placeholder="Ex: Vos tarifs ?"
                      className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl outline-none"
                    />
                  </div>
                  <div className="flex-1 space-y-2">
                    <label className="text-xs font-bold text-gray-400 uppercase">Réponse du Bot</label>
                    <input 
                      value={newQa.answer}
                      onChange={e => setNewQa({...newQa, answer: e.target.value})}
                      placeholder="Ex: Nos tarifs commencent à partir de..."
                      className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl outline-none"
                    />
                  </div>
                  <button type="submit" className="bg-blue-600 text-white p-3 rounded-xl hover:bg-blue-700 shadow-lg shadow-blue-100">
                    <Plus size={24} />
                  </button>
               </form>

               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {qaList.map(qa => (
                    <div key={qa.id} className="p-4 bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-md transition-shadow relative group">
                       <button 
                        onClick={() => handleDeleteQa(qa.id)}
                        className="absolute -top-2 -right-2 p-1.5 bg-red-50 text-red-600 rounded-full opacity-0 group-hover:opacity-100 transition-opacity border border-red-100"
                       >
                         <Trash2 size={14} />
                       </button>
                       <p className="text-xs font-bold text-blue-600 mb-1 flex items-center gap-2">
                         <MessageSquare size={12} />
                         {qa.question}
                       </p>
                       <p className="text-sm text-gray-600 line-clamp-2">{qa.answer}</p>
                    </div>
                  ))}
               </div>
            </motion.div>
          )}

          {activeTab === "ai" && (
            <motion.div key="ai" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-8 text-gray-900">
               <div className="flex items-center justify-between p-6 bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl text-white shadow-lg">
                  <div className="flex items-center gap-4">
                     <div className="p-3 bg-white/20 rounded-xl backdrop-blur-md">
                        <Cpu />
                     </div>
                     <div>
                        <h3 className="text-lg font-bold">IA Gemini Flash 1.5</h3>
                        <p className="text-sm text-blue-100">Réponse automatique et intelligente aux demandes.</p>
                     </div>
                  </div>
                  <Toggle 
                    active={selectedPage?.aiEnabled} 
                    onToggle={() => handleUpdate({ aiEnabled: !selectedPage?.aiEnabled })} 
                  />
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-4">
                     <div className="p-6 border border-gray-100 rounded-2xl bg-gray-50 space-y-4">
                        <h4 className="font-bold flex items-center gap-2">
                          <Zap size={18} className="text-yellow-500" />
                          Limites & Personnalisation
                        </h4>
                        
                        <div className="space-y-2">
                           <label className="text-xs font-bold text-gray-400 uppercase">Limite de mots par réponse</label>
                           <input 
                             type="number"
                             value={selectedPage?.aiMaxWords || 50}
                             onChange={e => handleUpdate({ aiMaxWords: parseInt(e.target.value) })}
                             className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl outline-none"
                             placeholder="Ex: 50"
                           />
                        </div>

                        <div className="space-y-2">
                           <label className="text-xs font-bold text-gray-400 uppercase">Instructions IA (Persona)</label>
                           <textarea 
                             rows={5}
                             value={selectedPage?.aiPersona || ""}
                             onChange={e => handleUpdate({ aiPersona: e.target.value })}
                             className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl outline-none text-sm"
                             placeholder="Ex: Tu es un vendeur courtois nommé Botty. Tu ne dois parler que des produits du catalogue..."
                           />
                        </div>
                     </div>
                  </div>

                  <div className="p-6 bg-blue-50 border border-blue-100 rounded-3xl flex flex-col justify-center text-center space-y-4">
                     <div className="w-20 h-20 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto">
                        <Zap size={40} />
                     </div>
                     <h4 className="font-bold text-blue-900">IA Connectée au Catalogue</h4>
                     <p className="text-sm text-blue-700 italic">"L'IA utilisera automatiquement les produits de votre catalogue pour répondre aux prix et descriptions."</p>
                  </div>
               </div>
            </motion.div>
          )}

          {activeTab === "announcements" && (
            <motion.div key="announcements" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-8">
               <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-bold">Alarmes d'Annonces Automatiques</h3>
                    <p className="text-sm text-gray-500">Programmez des messages à diffuser automatiquement à vos clients.</p>
                  </div>
               </div>

               <form onSubmit={handleAddAnnouncement} className="bg-gray-50 p-6 rounded-3xl border border-gray-100 space-y-4">
                  <div className="space-y-2">
                     <label className="text-xs font-bold text-gray-400 uppercase">Message de l'annonce</label>
                     <textarea 
                        required
                        value={newAnnouncement.message}
                        onChange={e => setNewAnnouncement({...newAnnouncement, message: e.target.value})}
                        placeholder="Ex: Profitez de -20% sur tout le catalogue ce week-end !"
                        className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl outline-none min-h-[100px]"
                     />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                     <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-400 uppercase">Date</label>
                        <input 
                           type="date"
                           required
                           value={newAnnouncement.date}
                           onChange={e => setNewAnnouncement({...newAnnouncement, date: e.target.value})}
                           className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl outline-none"
                        />
                     </div>
                     <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-400 uppercase">Heure</label>
                        <input 
                           type="time"
                           required
                           value={newAnnouncement.time}
                           onChange={e => setNewAnnouncement({...newAnnouncement, time: e.target.value})}
                           className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl outline-none"
                        />
                     </div>
                     <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-400 uppercase">Récurrence</label>
                        <select 
                           value={newAnnouncement.recurrence}
                           onChange={e => setNewAnnouncement({...newAnnouncement, recurrence: e.target.value})}
                           className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl outline-none"
                        >
                           <option value="none">Une seule fois</option>
                           <option value="daily">Quotidien</option>
                           <option value="weekly">Hebdomadaire</option>
                           <option value="monthly">Mensuel</option>
                        </select>
                     </div>
                  </div>
                  <button type="submit" className="w-full bg-blue-600 text-white py-4 rounded-xl font-bold hover:bg-blue-700 shadow-lg shadow-blue-100 flex items-center justify-center gap-2">
                     <Plus size={20} />
                     Programmer l'annonce
                  </button>
               </form>

               <div className="space-y-4">
                  <h4 className="font-bold flex items-center gap-2">
                     <Clock size={18} className="text-gray-400" />
                     Annonces Programmées
                  </h4>
                  <div className="grid grid-cols-1 gap-4">
                     {announcements.map(ann => (
                        <div key={ann.id} className="p-6 bg-white border border-gray-100 rounded-3xl shadow-sm flex items-center justify-between group">
                           <div className="space-y-2 flex-1">
                              <div className="flex items-center gap-3">
                                 <div className={`w-3 h-3 rounded-full ${ann.isActive ? "bg-green-500" : "bg-gray-300"}`} />
                                 <p className="font-bold text-gray-800">{ann.message}</p>
                              </div>
                              <div className="flex items-center gap-6 text-xs text-gray-500">
                                 <span className="flex items-center gap-1">
                                    <Calendar size={14} />
                                    {new Date(ann.scheduledAt).toLocaleDateString()} à {new Date(ann.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                 </span>
                                 <span className="flex items-center gap-1 capitalize">
                                    <Zap size={14} />
                                    Mode: {ann.recurrence === 'none' ? 'Unique' : ann.recurrence}
                                 </span>
                              </div>
                           </div>
                           <div className="flex items-center gap-2">
                              <button 
                                 onClick={() => handleToggleAnnouncement(ann.id, !ann.isActive)}
                                 className={`p-2 rounded-xl transition-colors ${ann.isActive ? "bg-blue-50 text-blue-600 hover:bg-blue-100" : "bg-gray-100 text-gray-400 hover:bg-gray-200"}`}
                              >
                                 <Zap size={18} />
                              </button>
                              <button 
                                 onClick={() => handleDeleteAnnouncement(ann.id)}
                                 className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
                              >
                                 <Trash2 size={18} />
                              </button>
                           </div>
                        </div>
                     ))}
                     {announcements.length === 0 && (
                        <div className="py-12 text-center border-2 border-dashed border-gray-100 rounded-3xl">
                           <Calendar className="mx-auto text-gray-200 mb-2" size={48} />
                           <p className="text-gray-400 text-sm">Aucune annonce programmée.</p>
                        </div>
                     )}
                  </div>
               </div>
            </motion.div>
          )}

          {activeTab === "unlimited" && (
            <motion.div key="unlimited" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-8">
               <div className="p-6 bg-gradient-to-br from-gray-900 to-black rounded-3xl text-white shadow-2xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-8 opacity-10">
                     <Zap size={120} />
                  </div>
                  <div className="relative z-10 space-y-4">
                     <div className="flex items-center gap-3">
                        <div className="p-2 bg-yellow-400 text-black rounded-lg">
                           <Zap size={20} />
                        </div>
                        <h3 className="text-xl font-bold">Unlimited AI Quota</h3>
                     </div>
                     <p className="text-gray-400 max-w-xl">
                        Ajoutez vos propres clés API Gemini. Si la clé par défaut atteint sa limite de quota, 
                        le système basculera automatiquement sur vos clés personnelles en temps réel.
                     </p>
                  </div>
               </div>

               <div className="space-y-6">
                  <div className="flex gap-4">
                     <div className="flex-1 relative">
                        <Monitor className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input 
                           type="password"
                           value={newKey}
                           onChange={e => setNewKey(e.target.value)}
                           placeholder="Collez votre clé API Gemini ici..."
                           className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 transition-all font-mono text-sm"
                        />
                     </div>
                     <button 
                        onClick={handleAddKey}
                        className="px-8 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 flex items-center gap-2"
                     >
                        <Plus size={20} />
                        Ajouter
                     </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     {userData?.customGeminiKeys?.map((key: string, idx: number) => (
                        <div key={idx} className="p-4 bg-white border border-gray-100 rounded-2xl flex items-center justify-between shadow-sm group">
                           <div className="flex items-center gap-3 overflow-hidden">
                              <div className="w-8 h-8 bg-green-50 text-green-600 rounded-lg flex items-center justify-center shrink-0">
                                 <Monitor size={16} />
                              </div>
                              <code className="text-xs text-gray-500 truncate">
                                 {key.slice(0, 10)}****************{key.slice(-4)}
                              </code>
                           </div>
                           <button 
                              onClick={() => handleRemoveKey(key)}
                              className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                           >
                              <Trash2 size={18} />
                           </button>
                        </div>
                     ))}
                     {(!userData?.customGeminiKeys || userData.customGeminiKeys.length === 0) && (
                        <div className="col-span-full py-12 text-center border-2 border-dashed border-gray-100 rounded-3xl">
                           <Cpu className="mx-auto text-gray-200 mb-2" size={48} />
                           <p className="text-gray-400 text-sm">Aucune clé personnalisée configurée.</p>
                        </div>
                     )}
                  </div>
               </div>

               <div className="p-6 bg-yellow-50 border border-yellow-100 rounded-2xl flex gap-4">
                  <AlertCircle className="text-yellow-600 shrink-0" size={24} />
                  <div className="space-y-1">
                     <p className="text-sm font-bold text-yellow-900">Comment obtenir une clé ?</p>
                     <p className="text-xs text-yellow-700">
                        Rendez-vous sur <a href="https://aistudio.google.com/" target="_blank" className="underline font-bold">Google AI Studio</a> pour générer gratuitement vos clés API. 
                        Multipliez-les pour obtenir un quota virtuellement illimité.
                     </p>
                  </div>
               </div>
            </motion.div>
          )}

          {activeTab === "hours" && (
            <motion.div key="hours" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-8">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-6">
                    <div className="space-y-2">
                       <label className="text-sm font-bold text-gray-700">Jours de travail</label>
                       <select 
                         className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl outline-none"
                         value={selectedPage?.workingHours?.days || "Tous les jours"}
                         onChange={e => handleUpdate({ workingHours: { ...selectedPage?.workingHours, days: e.target.value } })}
                       >
                         <option>Tous les jours</option>
                         <option>Lundi à Vendredi</option>
                         <option>Lundi à Samedi</option>
                         <option>Week-end uniquement</option>
                       </select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                         <label className="text-sm font-bold text-gray-700">Ouverture (HH:mm)</label>
                         <input 
                           type="time"
                           value={selectedPage?.workingHours?.openTime || "08:00"}
                           onChange={e => handleUpdate({ workingHours: { ...selectedPage?.workingHours, openTime: e.target.value } })}
                           className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl outline-none"
                         />
                      </div>
                      <div className="space-y-2">
                         <label className="text-sm font-bold text-gray-700">Fermeture (HH:mm)</label>
                         <input 
                           type="time"
                           value={selectedPage?.workingHours?.closeTime || "18:00"}
                           onChange={e => handleUpdate({ workingHours: { ...selectedPage?.workingHours, closeTime: e.target.value } })}
                           className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl outline-none"
                         />
                      </div>
                    </div>
                  </div>

                  <div className="bg-gray-50 p-6 rounded-2xl flex flex-col justify-center space-y-4">
                     <div className="flex items-center gap-3 text-blue-600 mb-2">
                        <Clock size={24} />
                        <h4 className="font-bold">Message Hors-Horaire</h4>
                     </div>
                     <p className="text-xs text-gray-500 mb-2">Ce message sera envoyé automatiquement si un client vous contacte en dehors des heures d'ouverture.</p>
                     <textarea 
                        rows={4}
                        value={selectedPage?.workingHours?.offlineMessage || ""}
                        onChange={e => handleUpdate({ workingHours: { ...selectedPage?.workingHours, offlineMessage: e.target.value } })}
                        placeholder="Ex: Désolé, nous sommes actuellement fermés. Nous vous répondrons dès demain à 8h."
                        className="w-full px-4 py-3 bg-white border border-gray-100 rounded-xl outline-none text-sm"
                     />
                  </div>
               </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function TabButton({ id, label, active, onClick, icon }: any) {
  return (
    <button 
      onClick={() => onClick(id)}
      className={`
        flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all
        ${active ? "bg-white text-blue-600 shadow-sm" : "text-gray-500 hover:text-gray-900"}
      `}
    >
      {icon}
      {label}
    </button>
  );
}

function Toggle({ active, onToggle }: { active: boolean, onToggle: () => void }) {
  return (
    <button 
      onClick={onToggle}
      className={`
        w-12 h-6 rounded-full transition-all relative
        ${active ? "bg-blue-600" : "bg-gray-300"}
      `}
    >
      <motion.div 
        animate={{ x: active ? 24 : 2 }}
        initial={false}
        className="absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm"
      />
    </button>
  );
}
