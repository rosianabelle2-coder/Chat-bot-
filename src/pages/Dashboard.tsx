import { useState, useEffect } from "react";
import { auth, db } from "../lib/firebase";
import { collection, query, where, getDocs, limit, doc, getDoc, onSnapshot } from "firebase/firestore";
import { 
  TrendingUp, 
  MessageCircle, 
  CreditCard, 
  AlertCircle,
  Package,
  CheckCircle2,
  Clock
} from "lucide-react";
import { motion } from "motion/react";

export default function Dashboard() {
  const [credits, setCredits] = useState<number>(0);
  const [activePages, setActivePages] = useState<number>(0);
  const [totalOrders, setTotalOrders] = useState<number>(0);
  const [pendingTickets, setPendingTickets] = useState<number>(0);

  useEffect(() => {
    if (!auth.currentUser) return;
    
    // User credits real-time
    const unsubUser = onSnapshot(doc(db, "users", auth.currentUser.uid), (doc) => {
      if (doc.exists()) {
        setCredits(doc.data().totalCredits || 0);
      }
    });

    // Active Pages real-time
    const qPages = query(collection(db, "pages"), where("userId", "==", auth.currentUser.uid));
    const unsubPages = onSnapshot(qPages, (snap) => {
      setActivePages(snap.size);
    });

    // Orders real-time (Simple count for now)
    // In a production app, we might want an aggregation or specific orders collection
    // For now we count across all pages or just provide a placeholder 0 if too complex
    
    // Tickets real-time
    const qTickets = query(collection(db, "tickets"), 
      where("userId", "==", auth.currentUser.uid), 
      where("status", "==", "ouvert")
    );
    const unsubTickets = onSnapshot(qTickets, (snap) => {
      setPendingTickets(snap.size);
    });

    return () => {
      unsubUser();
      unsubPages();
      unsubTickets();
    };
  }, []);

  const firstName = auth.currentUser?.displayName?.split(" ")[0] || "Utilisateur";

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold">Bonjour, {firstName} 👋</h1>
        <p className="text-gray-500 mt-1">Voici l'état actuel de votre système de bot Facebook.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          icon={<CreditCard className="text-blue-600" />} 
          label="Crédits IA" 
          value={credits.toString()} 
          trend="+0"
          desc="Réponses restantes" 
        />
        <StatCard 
          icon={<MessageCircle className="text-green-600" />} 
          label="Pages Actives" 
          value={activePages.toString()} 
          desc="Connectées" 
        />
        <StatCard 
          icon={<Package className="text-purple-600" />} 
          label="Ventes" 
          value="0" 
          desc="Commandes reçues" 
        />
        <StatCard 
          icon={<AlertCircle className="text-orange-600" />} 
          label="Tickets" 
          value={pendingTickets.toString()} 
          desc="En attente" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <section className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Clock size={20} className="text-blue-600" />
                Dernières Activités
              </h2>
            </div>
            <div className="text-center py-12 text-gray-400">
               <p>Aucune activité récente pour le moment.</p>
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="bg-blue-600 text-white p-6 rounded-2xl shadow-xl shadow-blue-100 relative overflow-hidden">
            <div className="relative z-10">
              <h3 className="text-lg font-bold mb-2">Besoin de plus de crédits ?</h3>
              <p className="text-blue-100 text-sm mb-4">Augmentez le nombre de réponses que votre IA peut envoyer.</p>
              <button className="bg-white text-blue-600 px-4 py-2 rounded-xl text-sm font-bold hover:bg-blue-50 transition-colors">
                Acheter des crédits
              </button>
            </div>
            <TrendingUp size={120} className="absolute -right-4 -bottom-4 text-blue-500 opacity-20 rotate-12" />
          </section>

          <section className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
             <h3 className="font-bold mb-4">Guide Rapide</h3>
             <ul className="space-y-3">
               <GuideStep step="1" label="Connectez votre page FB" />
               <GuideStep step="2" label="Configurez le message d'accueil" />
               <GuideStep step="3" label="Ajoutez vos produits" />
               <GuideStep step="4" label="Activez l'IA Gemini" />
             </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, trend, desc }: any) {
  return (
    <motion.div 
      whileHover={{ y: -5 }}
      className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="p-3 bg-gray-50 rounded-xl">{icon}</div>
        {trend && <span className="text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded-full">{trend}</span>}
      </div>
      <p className="text-sm font-medium text-gray-500">{label}</p>
      <div className="flex items-baseline gap-2">
        <h4 className="text-2xl font-bold">{value}</h4>
        <span className="text-xs text-gray-400">{desc}</span>
      </div>
    </motion.div>
  );
}

function GuideStep({ step, label }: { step: string, label: string }) {
  return (
    <li className="flex items-center gap-3 text-sm">
      <span className="w-6 h-6 flex items-center justify-center bg-gray-100 rounded-full text-xs font-bold text-gray-600 shrink-0">
        {step}
      </span>
      <span className="text-gray-600">{label}</span>
      <CheckCircle2 size={16} className="ml-auto text-gray-200" />
    </li>
  );
}
