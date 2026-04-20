import { useState, useEffect } from "react";
import { auth, db } from "../lib/firebase";
import { collection, query, where, onSnapshot, addDoc, doc, getDoc } from "firebase/firestore";
import { 
  CreditCard, 
  ChevronRight, 
  CheckCircle2, 
  Clock, 
  XCircle, 
  Smartphone, 
  ShieldCheck,
  Zap,
  Info
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function Credits() {
  const [userProfile, setUserProfile] = useState<any>(null);
  const [purchases, setPurchases] = useState<any[]>([]);
  const [isBuying, setIsBuying] = useState(false);
  const [step, setStep] = useState(1);
  const [amount, setAmount] = useState(500);
  const [loading, setLoading] = useState(false);

  const [paymentData, setPaymentData] = useState({
    senderNumber: "",
    transactionId: ""
  });

  const rates = [
    { price: 500, credits: 100 },
    { price: 1000, credits: 200 },
    { price: 5000, credits: 1000 },
    { price: 10000, credits: 2000 },
  ];

  useEffect(() => {
    if (!auth.currentUser) return;
    
    // Fetch User Profile for credits
    const unsubUser = onSnapshot(doc(db, "users", auth.currentUser.uid), (doc) => {
      setUserProfile(doc.data());
    });

    // Fetch Purchase History
    const q = query(collection(db, "credit_purchases"), where("userId", "==", auth.currentUser.uid));
    const unsubPurchases = onSnapshot(q, (snapshot) => {
      setPurchases(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a:any, b:any) => b.createdAt.localeCompare(a.createdAt)));
    });

    return () => {
      unsubUser();
      unsubPurchases();
    };
  }, []);

  const calculateCredits = (price: number) => (price / 500) * 100;

  const handleSubmit = async () => {
    if (!paymentData.transactionId || !paymentData.senderNumber) return;
    setLoading(true);
    try {
      await addDoc(collection(db, "credit_purchases"), {
        userId: auth.currentUser?.uid,
        amount,
        credits: calculateCredits(amount),
        senderNumber: paymentData.senderNumber,
        transactionId: paymentData.transactionId,
        status: "pending",
        createdAt: new Date().toISOString()
      });
      setIsBuying(false);
      setStep(1);
      setPaymentData({ senderNumber: "", transactionId: "" });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold">Crédits & Paiement</h1>
        <p className="text-gray-500 mt-1">Rechargez votre compte pour permettre au bot de répondre.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-gray-900">
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-8 rounded-3xl text-white shadow-xl shadow-blue-100">
             <div className="flex items-center justify-between mb-8">
                <div className="p-3 bg-white/20 rounded-2xl backdrop-blur-md">
                   <Zap />
                </div>
                <CreditCard className="opacity-40" />
             </div>
             <p className="text-blue-100 text-sm font-medium">Solde actuel</p>
             <h2 className="text-4xl font-bold mt-1">{userProfile?.totalCredits || 0} <span className="text-lg font-normal text-blue-200">réponses</span></h2>
             
             <div className="mt-8 pt-8 border-t border-white/10 flex items-center justify-between">
                <div className="text-xs text-blue-100">Consommation: 1 rps / msg</div>
                <button 
                  onClick={() => setIsBuying(true)}
                  className="bg-white text-blue-600 px-4 py-2 rounded-xl text-xs font-bold hover:bg-blue-50 transition-all"
                >
                  Recharger
                </button>
             </div>
          </div>

          <section className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
             <h3 className="font-bold mb-4 flex items-center gap-2">
                <Info size={18} className="text-blue-600" />
                Tarifs de recharge
             </h3>
             <div className="space-y-3">
                {rates.map(r => (
                  <div key={r.price} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                     <span className="text-sm font-semibold">{r.credits} réponses</span>
                     <span className="text-sm font-bold text-blue-600">{r.price} AR</span>
                  </div>
                ))}
             </div>
          </section>
        </div>

        <div className="lg:col-span-2 space-y-6">
           <section className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm min-h-[400px]">
              <h3 className="text-xl font-bold mb-6">Historique des transactions</h3>
              <div className="space-y-4">
                 {purchases.map(p => (
                    <div key={p.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-100">
                       <div className="flex items-center gap-4">
                          <div className={`p-2 rounded-xl ${
                            p.status === 'confirmed' ? 'bg-green-100 text-green-600' : 
                            p.status === 'cancelled' ? 'bg-red-100 text-red-600' : 'bg-orange-100 text-orange-600'
                          }`}>
                             {p.status === 'confirmed' ? <CheckCircle2 size={20} /> : 
                              p.status === 'cancelled' ? <XCircle size={20} /> : <Clock size={20} />}
                          </div>
                          <div>
                             <p className="font-bold">+{p.credits} Crédits</p>
                             <p className="text-xs text-gray-400">{new Date(p.createdAt).toLocaleDateString()} • {p.transactionId}</p>
                          </div>
                       </div>
                       <div className="text-right">
                          <p className="font-bold">{p.amount} AR</p>
                          <p className={`text-[10px] uppercase font-bold tracking-wider ${
                            p.status === 'confirmed' ? 'text-green-600' : 
                            p.status === 'cancelled' ? 'text-red-600' : 'text-orange-600'
                          }`}>
                            {p.status === 'confirmed' ? 'Validé' : 
                             p.status === 'cancelled' ? 'Annulé' : 'En attente'}
                          </p>
                       </div>
                    </div>
                 ))}
                 {purchases.length === 0 && <p className="text-center py-20 text-gray-400">Aucune transaction trouvée.</p>}
              </div>
           </section>
        </div>
      </div>

      <AnimatePresence>
        {isBuying && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/40 backdrop-blur-sm">
            <motion.div 
               initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
               className="bg-white w-full max-w-md rounded-3xl p-8 relative shadow-2xl"
            >
               <div className="flex items-center justify-between mb-8">
                  <h2 className="text-2xl font-bold">Acheter des crédits</h2>
                  <button onClick={() => setIsBuying(false)} className="p-2 hover:bg-gray-100 rounded-lg">
                     <XCircle />
                  </button>
               </div>

               {step === 1 ? (
                 <div className="space-y-6">
                    <div className="space-y-3">
                       <p className="text-sm font-bold text-gray-700">Choisissez le montant :</p>
                       <div className="grid grid-cols-2 gap-3">
                          {rates.map(r => (
                             <button 
                                key={r.price}
                                onClick={() => setAmount(r.price)}
                                className={`p-4 rounded-xl border-2 transition-all text-center ${amount === r.price ? 'border-blue-600 bg-blue-50' : 'border-gray-100 hover:border-blue-200'}`}
                             >
                                <p className="text-sm font-bold text-gray-400">{r.credits} reps</p>
                                <p className="text-lg font-bold">{r.price} AR</p>
                             </button>
                          ))}
                       </div>
                    </div>
                    <div className="space-y-2">
                       <label className="text-sm font-bold text-gray-700">Ou montant personnalisé :</label>
                       <input 
                         type="number"
                         value={amount}
                         onChange={e => setAmount(Number(e.target.value))}
                         step={500}
                         className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl outline-none"
                       />
                       <p className="text-xs text-blue-600 font-bold">≈ {calculateCredits(amount)} réponses</p>
                    </div>
                    <button 
                      onClick={() => setStep(2)}
                      className="w-full py-4 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 shadow-lg shadow-blue-100 flex items-center justify-center gap-2"
                    >
                       Suivant
                       <ChevronRight size={18} />
                    </button>
                 </div>
               ) : (
                 <div className="space-y-6">
                    <div className="p-6 bg-blue-50 rounded-2xl border border-blue-100 space-y-4">
                       <div className="flex items-center gap-3 text-blue-900 font-bold">
                          <Smartphone className="shrink-0" />
                          <span>Paiement Unique</span>
                       </div>
                       <div className="space-y-1">
                          <p className="text-xs text-blue-700 font-bold uppercase tracking-widest">Numéro Airtel/Mvola/Orange</p>
                          <p className="text-xl font-bold text-blue-600">038 22 66 876</p>
                          <p className="text-sm text-blue-700">MARIE CHRISTIANA</p>
                       </div>
                       <p className="text-xs text-blue-800 bg-white/50 p-2 rounded-lg">Veuillez envoyer exactement <span className="font-bold underline">{amount} AR</span> à ce numéro.</p>
                    </div>

                    <div className="space-y-4">
                       <div className="space-y-2">
                          <label className="text-sm font-bold text-gray-700">Numéro de téléphone expéditeur</label>
                          <input 
                            placeholder="03x xx xxx xx"
                            value={paymentData.senderNumber}
                            onChange={e => setPaymentData({...paymentData, senderNumber: e.target.value})}
                            className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl outline-none" 
                          />
                       </div>
                       <div className="space-y-2">
                          <label className="text-sm font-bold text-gray-700">ID TRANSACTION (Preuve)</label>
                          <input 
                            placeholder="Ex: 123456789"
                            value={paymentData.transactionId}
                            onChange={e => setPaymentData({...paymentData, transactionId: e.target.value})}
                            className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl outline-none" 
                          />
                       </div>
                    </div>

                    <div className="flex gap-3">
                       <button onClick={() => setStep(1)} className="flex-1 py-4 bg-gray-100 rounded-xl font-bold">Retour</button>
                       <button 
                         disabled={loading || !paymentData.transactionId}
                         onClick={handleSubmit} 
                         className="flex-1 py-4 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 disabled:opacity-50"
                       >
                          {loading ? "Envoi..." : "Vérifier"}
                       </button>
                    </div>
                 </div>
               )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
