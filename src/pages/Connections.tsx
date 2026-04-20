import React, { useState, useEffect } from "react";
import { auth, db } from "../lib/firebase";
import { collection, query, where, onSnapshot, addDoc, updateDoc, doc, deleteDoc } from "firebase/firestore";
import { Facebook, Plus, Trash2, ExternalLink, Settings, ShieldCheck, Copy, Check } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function Connections() {
  const [pages, setPages] = useState<any[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [loading, setLoading] = useState(false);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    pageName: "",
    pageId: "",
    pageToken: "",
    fbAdminId: "",
  });

  const webhookUrl = typeof window !== 'undefined' ? `${window.location.origin}/api/webhook` : '';
  const verifyToken = "botmanager_verify_" + (auth.currentUser?.uid?.slice(0, 8) || "default");

  useEffect(() => {
    if (!auth.currentUser) return;
    const q = query(collection(db, "pages"), where("userId", "==", auth.currentUser.uid));
    return onSnapshot(q, (snapshot) => {
      setPages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await addDoc(collection(db, "pages"), {
        ...formData,
        userId: auth.currentUser?.uid,
        webhookUrl,
        webhookToken: verifyToken,
        isActive: true,
        aiEnabled: false,
        welcomeEnabled: false,
        qaEnabled: false,
        welcomeMessage: "Bonjour! Bienvenue sur notre page.",
        createdAt: new Date().toISOString()
      });
      setIsAdding(false);
      setFormData({ pageName: "", pageId: "", pageToken: "", fbAdminId: "" });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
    setCopiedToken(type);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Pages Facebook</h1>
          <p className="text-gray-500 mt-1">Connectez et gérez vos pages Facebook Messenger ici.</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-2 bg-blue-600 text-white px-5 py-3 rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100"
        >
          <Plus size={20} />
          Ajouter une Page
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        <AnimatePresence>
          {pages.map(page => (
            <motion.div 
              key={page.id}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col"
            >
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
                  <Facebook size={24} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold truncate">{page.pageName}</h3>
                  <p className="text-xs text-gray-400 font-mono truncate">ID: {page.pageId}</p>
                  {page.fbAdminId && (
                    <p className="text-[10px] text-blue-500 font-bold mt-0.5">Admin ID: {page.fbAdminId}</p>
                  )}
                </div>
                <div className={`w-3 h-3 rounded-full ${page.isActive ? "bg-green-500" : "bg-gray-300"}`} />
              </div>

              <div className="space-y-4 flex-1">
                 <div className="p-3 bg-gray-50 rounded-xl space-y-2">
                    <p className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Configuration Webhook</p>
                    <div className="flex items-center justify-between text-xs">
                       <span className="text-gray-500 truncate mr-2">URL: {webhookUrl}</span>
                       <button onClick={() => copyToClipboard(webhookUrl, "url")} className="text-blue-600 hover:text-blue-800">
                         {copiedToken === "url" ? <Check size={14} /> : <Copy size={14} />}
                       </button>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                       <span className="text-gray-500 truncate mr-2">Token: {verifyToken}</span>
                       <button onClick={() => copyToClipboard(verifyToken, "token")} className="text-blue-600 hover:text-blue-800">
                         {copiedToken === "token" ? <Check size={14} /> : <Copy size={14} />}
                       </button>
                    </div>
                 </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mt-6">
                 <button className="flex items-center justify-center gap-2 py-2 px-4 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-semibold transition-colors">
                    <Settings size={16} />
                    Gérer
                 </button>
                 <button 
                   onClick={() => deleteDoc(doc(db, "pages", page.id))}
                   className="flex items-center justify-center gap-2 py-2 px-4 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-sm font-semibold transition-colors"
                 >
                    <Trash2 size={16} />
                    Supprimer
                 </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {pages.length === 0 && !isAdding && (
          <div className="col-span-full py-20 text-center bg-white rounded-2xl border border-dashed border-gray-300">
             <div className="w-16 h-16 bg-gray-50 text-gray-300 rounded-full flex items-center justify-center mx-auto mb-4">
                <Facebook size={32} />
             </div>
             <p className="text-gray-500">Aucune page connectée pour le moment.</p>
          </div>
        )}
      </div>

      {/* Modal Add Page */}
      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div 
               initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
               onClick={() => setIsAdding(false)}
               className="absolute inset-0 bg-black/30 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
              className="bg-white w-full max-w-lg rounded-3xl p-8 relative shadow-2xl z-10"
            >
              <h2 className="text-2xl font-bold mb-2">Connecter une Page</h2>
              <p className="text-gray-500 mb-8 text-sm">Récupérez ces informations sur votre tableau de bord Meta for Developers.</p>

              <form onSubmit={handleAdd} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700">Nom de la Page</label>
                  <input 
                    required autoComplete="off"
                    value={formData.pageName}
                    onChange={e => setFormData({...formData, pageName: e.target.value})}
                    placeholder="Ex: Ma Boutique FB"
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700">ID de la Page</label>
                  <input 
                    required autoComplete="off"
                    value={formData.pageId}
                    onChange={e => setFormData({...formData, pageId: e.target.value})}
                    placeholder="ID numérique de la page"
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700">Token d'accès (API)</label>
                  <textarea 
                    required
                    value={formData.pageToken}
                    onChange={e => setFormData({...formData, pageToken: e.target.value})}
                    placeholder="EAAA..."
                    rows={3}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all text-xs font-mono" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700">ID Administrateur FB (Optionnel)</label>
                  <input 
                    autoComplete="off"
                    value={formData.fbAdminId}
                    onChange={e => setFormData({...formData, fbAdminId: e.target.value})}
                    placeholder="ID numérique du compte admin"
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all" 
                  />
                </div>

                <div className="flex gap-4 pt-4">
                   <button 
                    type="button"
                    onClick={() => setIsAdding(false)}
                    className="flex-1 py-3 px-6 rounded-xl font-bold bg-gray-100 hover:bg-gray-200 transition-colors"
                   >
                     Annuler
                   </button>
                   <button 
                    disabled={loading}
                    className="flex-1 py-3 px-6 rounded-xl font-bold bg-blue-600 text-white hover:bg-blue-700 transition-colors disabled:opacity-50"
                   >
                     {loading ? "Enregistrement..." : "Enregistrer"}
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
