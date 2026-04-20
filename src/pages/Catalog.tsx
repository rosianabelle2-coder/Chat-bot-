import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { auth, db } from "../lib/firebase";
import { collection, query, where, onSnapshot, addDoc, updateDoc, doc, deleteDoc } from "firebase/firestore";
import { 
  Package, 
  Plus, 
  Trash2, 
  Edit3, 
  Image as ImageIcon, 
  Tag, 
  BarChart, 
  X,
  CreditCard,
  DollarSign,
  Facebook,
  Monitor
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function Catalog() {
  const [pages, setPages] = useState<any[]>([]);
  const [selectedPageId, setSelectedPageId] = useState<string>("");
  const [products, setProducts] = useState<any[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [loading, setLoading] = useState(false);

  // Form State
  const [formData, setFormData] = useState<any>({
    name: "",
    description: "",
    price: 0,
    isFree: false,
    serviceType: "vente",
    stock: 0,
    mediaKey: "",
    imageUrl: "",
    autoOrder: true,
    paymentMethods: []
  });

  const [paymentMethod, setPaymentMethod] = useState({
    op: "Orange Money",
    number: "",
    name: ""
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
    const q = query(collection(db, `pages/${selectedPageId}/products`));
    return onSnapshot(q, (snapshot) => {
      setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
  }, [selectedPageId]);

  if (pages.length === 0) {
    return (
      <div className="flex items-center justify-center h-[60vh] flex-col text-center space-y-4">
         <div className="p-8 bg-purple-50 rounded-full text-purple-400">
           <Package size={64} />
         </div>
         <h2 className="text-2xl font-bold text-gray-900">Catalogue Indisponible</h2>
         <p className="text-gray-500 max-w-sm">Veuillez connecter au moins une page Facebook pour commencer à gérer vos produits.</p>
         <Link 
           to="/connections"
           className="mt-4 px-6 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 flex items-center gap-2"
         >
           <Monitor size={20} />
           Connecter une Page
         </Link>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await addDoc(collection(db, `pages/${selectedPageId}/products`), {
        ...formData,
        userId: auth.currentUser?.uid,
        createdAt: new Date().toISOString()
      });
      setIsAdding(false);
      resetForm();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: "", description: "", price: 0, isFree: false, serviceType: "vente",
      stock: 0, mediaKey: "", imageUrl: "", autoOrder: true, paymentMethods: []
    });
  };

  const addPaymentMethod = () => {
    if (!paymentMethod.number) return;
    setFormData({
      ...formData,
      paymentMethods: [...formData.paymentMethods, paymentMethod]
    });
    setPaymentMethod({ op: "Orange Money", number: "", name: "" });
  };

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Catalogue Produits</h1>
          <p className="text-gray-500 mt-1">Gérez les articles que votre Bot peut proposer à la vente.</p>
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
            className="flex items-center gap-2 bg-blue-600 text-white px-5 py-3 rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg disabled:opacity-50"
           >
            <Plus size={20} />
            Nouveau Produit
           </button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {products.map(product => (
          <motion.div layout key={product.id} className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-sm flex flex-col">
             <div className="aspect-square bg-gray-100 flex items-center justify-center relative">
                {product.imageUrl ? (
                  <img src={product.imageUrl} className="w-full h-full object-cover" referrerPolicy="no-referrer" alt="" />
                ) : (
                  <ImageIcon size={40} className="text-gray-300" />
                )}
                <div className="absolute top-4 left-4 bg-white/90 backdrop-blur px-3 py-1 rounded-full text-xs font-bold shadow-sm">
                   {product.serviceType}
                </div>
             </div>
             <div className="p-6 flex-1 flex flex-col">
                <div className="flex items-center justify-between mb-2">
                   <h3 className="font-bold truncate">{product.name}</h3>
                   <span className="text-sm font-bold text-blue-600">
                     {product.isFree ? "Gratuit" : `${product.price} AR`}
                   </span>
                </div>
                <p className="text-xs text-gray-500 line-clamp-2 mb-4">{product.description}</p>
                
                <div className="mt-auto pt-4 flex items-center justify-between border-t border-gray-50">
                    <div className="flex items-center gap-1 text-xs text-gray-400">
                       <BarChart size={14} />
                       Stock: {product.stock}
                    </div>
                    <button 
                      onClick={() => deleteDoc(doc(db, `pages/${selectedPageId}/products`, product.id))}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    >
                       <Trash2 size={16} />
                    </button>
                </div>
             </div>
          </motion.div>
        ))}
      </div>

      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/40 backdrop-blur-sm overflow-y-auto">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white w-full max-w-4xl rounded-3xl p-10 relative shadow-2xl h-fit max-h-[90vh] overflow-y-auto mt-20"
            >
              <div className="flex items-center justify-between mb-8">
                 <h2 className="text-2xl font-bold">Ajouter un produit</h2>
                 <button onClick={() => setIsAdding(false)} className="p-2 hover:bg-gray-100 rounded-lg">
                    <X />
                 </button>
              </div>

              <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                 <div className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-gray-700">Nom du produit</label>
                      <input 
                        required
                        value={formData.name}
                        onChange={e => setFormData({...formData, name: e.target.value})}
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" 
                      />
                    </div>
                    <div className="space-y-2">
                       <label className="text-sm font-bold text-gray-700">Description</label>
                       <textarea 
                         required
                         rows={4}
                         value={formData.description}
                         onChange={e => setFormData({...formData, description: e.target.value})}
                         className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" 
                       />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                       <div className="space-y-2">
                          <label className="text-sm font-bold text-gray-700">Prix (Ariary)</label>
                          <input 
                            type="number"
                            value={formData.price}
                            disabled={formData.isFree}
                            onChange={e => setFormData({...formData, price: Number(e.target.value)})}
                            className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" 
                          />
                       </div>
                       <div className="space-y-2">
                          <label className="text-sm font-bold text-gray-700">Type de Service</label>
                          <select 
                            value={formData.serviceType}
                            onChange={e => setFormData({...formData, serviceType: e.target.value})}
                            className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl outline-none"
                          >
                             <option>Vente</option>
                             <option>Formation</option>
                             <option>Education</option>
                             <option>Service</option>
                          </select>
                       </div>
                    </div>
                    <div className="flex items-center gap-6 p-4 bg-gray-50 rounded-2xl">
                       <div className="flex items-center gap-2">
                          <input type="checkbox" checked={formData.isFree} onChange={e => setFormData({...formData, isFree: e.target.checked})} className="w-5 h-5 accent-blue-600" id="isFree" />
                          <label htmlFor="isFree" className="text-sm font-medium">Article Gratuit</label>
                       </div>
                       <div className="flex items-center gap-2">
                          <input type="checkbox" checked={formData.autoOrder} onChange={e => setFormData({...formData, autoOrder: e.target.checked})} className="w-5 h-5 accent-blue-600" id="autoOrder" />
                          <label htmlFor="autoOrder" className="text-sm font-medium">Commande Auto</label>
                       </div>
                    </div>
                 </div>

                 <div className="space-y-6">
                    <div className="space-y-2">
                       <label className="text-sm font-bold text-gray-700">Image URL</label>
                       <input 
                         value={formData.imageUrl}
                         onChange={e => setFormData({...formData, imageUrl: e.target.value})}
                         placeholder="Lien de l'image (Firebase Storage ou autre)"
                         className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" 
                       />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                       <div className="space-y-2">
                          <label className="text-sm font-bold text-gray-700">Stock</label>
                          <input 
                            type="number"
                            value={formData.stock}
                            onChange={e => setFormData({...formData, stock: Number(e.target.value)})}
                            className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" 
                          />
                       </div>
                       <div className="space-y-2">
                          <label className="text-sm font-bold text-gray-700">Clé Média</label>
                          <input 
                            value={formData.mediaKey}
                            onChange={e => setFormData({...formData, mediaKey: e.target.value})}
                            placeholder="Mots clés pour le bot"
                            className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" 
                          />
                       </div>
                    </div>

                    <div className="space-y-4 pt-4 border-t border-gray-100">
                       <h4 className="font-bold flex items-center gap-2">
                          <DollarSign size={18} className="text-green-600" />
                          Méthodes de Paiement
                       </h4>
                       <div className="flex gap-2">
                          <select 
                            value={paymentMethod.op}
                            onChange={e => setPaymentMethod({...paymentMethod, op: e.target.value})}
                            className="bg-gray-50 border border-gray-100 rounded-xl px-2 text-xs"
                          >
                             <option>Orange Money</option>
                             <option>Mvola</option>
                             <option>Airtel Money</option>
                          </select>
                          <input 
                            placeholder="Numéro"
                            value={paymentMethod.number}
                            onChange={e => setPaymentMethod({...paymentMethod, number: e.target.value})}
                            className="flex-1 px-3 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs outline-none"
                          />
                          <button 
                            type="button"
                            onClick={addPaymentMethod}
                            className="p-2 bg-blue-600 text-white rounded-xl"
                          >
                            <Plus size={16} />
                          </button>
                       </div>
                       <div className="space-y-2">
                          {formData.paymentMethods.map((pm: any, i: number) => (
                             <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl text-xs">
                                <span>{pm.op} - {pm.number} ({pm.name || "Admin"})</span>
                                <button onClick={() => setFormData({...formData, paymentMethods: formData.paymentMethods.filter((_: any, idx: number) => idx !== i)})} className="text-red-500">
                                   <X size={14} />
                                </button>
                             </div>
                          ))}
                       </div>
                    </div>

                    <button 
                      disabled={loading}
                      className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg mt-4 disabled:opacity-50"
                    >
                       {loading ? "Création..." : "Enregistrer le Produit"}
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
