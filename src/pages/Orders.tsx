import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { auth, db } from "../lib/firebase";
import { collection, query, where, onSnapshot, doc, updateDoc, getDoc } from "firebase/firestore";
import { 
  ShoppingBag, 
  MapPin, 
  Phone, 
  CreditCard, 
  CheckCircle, 
  XCircle, 
  User,
  ExternalLink,
  ChevronRight,
  Monitor
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function Orders() {
  const [pages, setPages] = useState<any[]>([]);
  const [selectedPageId, setSelectedPageId] = useState<string>("");
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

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
      collection(db, `pages/${selectedPageId}/orders`),
      where("userId", "==", auth.currentUser.uid)
    );
    return onSnapshot(q, (snapshot) => {
      setOrders(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a:any, b:any) => b.createdAt.localeCompare(a.createdAt)));
    });
  }, [selectedPageId]);

  if (pages.length === 0) {
    return (
      <div className="flex items-center justify-center h-[60vh] flex-col text-center space-y-4">
         <div className="p-8 bg-blue-50 rounded-full text-blue-400">
           <ShoppingBag size={64} />
         </div>
         <h2 className="text-2xl font-bold text-gray-900">Aucune Commande</h2>
         <p className="text-gray-500 max-w-sm">Dès que vous aurez connecté une page, les commandes clients s'afficheront ici.</p>
         <Link 
           to="/connections"
           className="mt-4 px-6 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 flex items-center gap-2"
         >
           <Monitor size={20} />
           Se Connecter d'abord
         </Link>
      </div>
    );
  }

  const handleStatusChange = async (orderId: string, status: string) => {
    setLoading(true);
    try {
      await updateDoc(doc(db, `pages/${selectedPageId}/orders`, orderId), { status });
      // In a real app, this would trigger a Facebook notification via webhook/server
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
          <h1 className="text-3xl font-bold">Commandes Clients</h1>
          <p className="text-gray-500 mt-1">Consultez et validez les achats effectués par vos clients.</p>
        </div>
        <select 
          value={selectedPageId}
          onChange={(e) => setSelectedPageId(e.target.value)}
          className="bg-white border border-gray-200 px-4 py-3 rounded-xl font-semibold outline-none"
        >
          {pages.map(p => <option key={p.id} value={p.id}>{p.pageName}</option>)}
        </select>
      </header>

      <div className="space-y-6">
        {orders.map(order => (
          <motion.div 
            layout 
            key={order.id} 
            className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm grid grid-cols-1 lg:grid-cols-4 gap-8 hover:shadow-md transition-shadow"
          >
             {/* Product & User */}
             <div className="space-y-4">
                <div className="flex items-center gap-4">
                   <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center shrink-0">
                      <User size={24} />
                   </div>
                   <div className="min-w-0">
                      <p className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Client</p>
                      <h4 className="font-bold truncate">{order.customerName}</h4>
                   </div>
                </div>
                <div className="p-4 bg-gray-50 rounded-2xl space-y-2">
                   <div className="flex items-center gap-2 text-sm text-gray-600">
                      <ShoppingBag size={14} className="shrink-0" />
                      <span className="font-semibold truncate">Produit: {order.productId}</span>
                   </div>
                   <div className={`inline-flex px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                     order.status === 'confirmed' ? 'bg-green-100 text-green-600' : 
                     order.status === 'cancelled' ? 'bg-red-100 text-red-600' : 'bg-orange-100 text-orange-600'
                   }`}>
                      {order.status === 'confirmed' ? 'Validé' : 
                       order.status === 'cancelled' ? 'Annulé' : 'En attente'}
                   </div>
                </div>
             </div>

             {/* Contact & Location */}
             <div className="lg:col-span-1 space-y-4">
                <div className="flex items-start gap-3">
                   <div className="p-2 bg-gray-50 rounded-lg text-gray-400">
                      <Phone size={16} />
                   </div>
                   <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Téléphone</p>
                      <p className="text-sm font-semibold">{order.customerPhone}</p>
                   </div>
                </div>
                <div className="flex items-start gap-3">
                   <div className="p-2 bg-gray-50 rounded-lg text-gray-400">
                      <MapPin size={16} />
                   </div>
                   <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Lieu de livraison</p>
                      <p className="text-sm font-medium leading-tight">{order.customerLocation}</p>
                   </div>
                </div>
             </div>

             {/* Payment Proof */}
             <div className="space-y-4 border-l border-gray-100 lg:pl-8">
                <div className="flex items-center gap-2 text-gray-500 mb-2">
                   <CreditCard size={18} />
                   <h5 className="text-sm font-bold">Détails de Paiement</h5>
                </div>
                <div className="space-y-1">
                   <p className="text-xs text-gray-400">Numéro expéditeur:</p>
                   <p className="text-sm font-mono font-bold text-gray-700">{order.paymentProof?.senderNumber}</p>
                </div>
                <div className="space-y-1">
                   <p className="text-xs text-gray-400">ID Transaction:</p>
                   <p className="text-sm font-mono font-bold text-blue-600">{order.paymentProof?.transactionId}</p>
                </div>
             </div>

             {/* Actions */}
             <div className="flex flex-col justify-center gap-2">
                {order.status === 'pending' && (
                  <>
                    <button 
                      onClick={() => handleStatusChange(order.id, 'confirmed')}
                      className="w-full py-3 bg-green-600 text-white rounded-xl font-bold hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
                    >
                       <CheckCircle size={18} />
                       Confirmer
                    </button>
                    <button 
                      onClick={() => handleStatusChange(order.id, 'cancelled')}
                      className="w-full py-3 bg-gray-100 text-gray-600 rounded-xl font-bold hover:bg-gray-200 transition-colors flex items-center justify-center gap-2"
                    >
                       <XCircle size={18} />
                       Annuler
                    </button>
                  </>
                )}
                {order.status !== 'pending' && (
                   <div className="text-center p-4 bg-gray-50 rounded-2xl flex flex-col items-center gap-2">
                      <p className="text-xs text-gray-400">Action effectuée le</p>
                      <p className="text-[10px] font-bold text-gray-500 uppercase">{new Date(order.createdAt).toLocaleDateString()}</p>
                   </div>
                )}
             </div>
          </motion.div>
        ))}

        {orders.length === 0 && (
           <div className="py-20 text-center bg-white rounded-3xl border border-dashed border-gray-200">
              <ShoppingBag className="mx-auto text-gray-200 mb-4" size={48} />
              <p className="text-gray-500">Aucune commande reçue pour le moment.</p>
           </div>
        )}
      </div>
    </div>
  );
}
