import { BrowserRouter as Router, Routes, Route, Link, Navigate, useLocation } from "react-router-dom";
import React, { useState, useEffect } from "react";
import { 
  Home, 
  MessageSquare, 
  Settings, 
  Package, 
  CreditCard, 
  Monitor, 
  Bell, 
  LifeBuoy, 
  LogOut, 
  Menu, 
  Facebook,
  ShieldCheck,
  ShoppingBag,
  MessageCircle,
  Brain,
  Clock,
  HelpCircle,
  Megaphone
} from "lucide-react";
import { auth, db } from "./lib/firebase";
import { onAuthStateChanged, signOut, GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { motion } from "motion/react";

import Dashboard from "./pages/Dashboard";
import Connections from "./pages/Connections";
import Catalog from "./pages/Catalog";
import BotSettings from "./pages/BotSettings";
import Credits from "./pages/Credits";
import LiveChat from "./pages/LiveChat";
import Support from "./pages/Support";
import Alarms from "./pages/Alarms";
import Admin from "./pages/Admin";
import Orders from "./pages/Orders";
import BotWorker from "./components/BotWorker";

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      try {
        if (user) {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          if (!userDoc.exists()) {
            await setDoc(doc(db, "users", user.uid), {
              uid: user.uid,
              email: user.email,
              totalCredits: 0,
              role: "user",
              createdAt: new Date().toISOString()
            });
          }
          const data = userDoc.data();
          setUser({ ...user, role: data?.role || "user", totalCredits: data?.totalCredits || 0 });
        } else {
          setUser(null);
        }
      } catch (error) {
        console.error("Auth initialization error:", error);
        setUser(user); // Fallback to basic user object even if doc fetch fails
      } finally {
        setLoading(false);
      }
    });
  }, []);

  const login = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error: any) {
      console.error("Login error:", error);
      if (error.code === "auth/unauthorized-domain") {
        alert("Erreur : Ce domaine n'est pas autorisé dans Firebase. Veuillez ajouter votre URL Railway dans 'Authorized domains' sur la console Firebase.");
      } else {
        alert("Erreur de connexion : " + (error.message || "Une erreur est survenue."));
      }
    }
  };

  const logout = () => signOut(auth);

  if (loading) return (
    <div className="h-screen w-screen flex items-center justify-center bg-gray-50">
      <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  if (!user) return (
    <div className="min-h-screen flex items-center justify-center bg-white p-6">
      <div className="max-w-md w-full space-y-8 bg-gray-50 p-10 rounded-3xl border border-gray-100 shadow-xl">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-blue-600 rounded-2xl text-white mb-6">
            <Facebook size={40} />
          </div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">BotManager FB</h2>
          <p className="mt-4 text-gray-600">Connectez vos pages Facebook et laissez l'IA gérer vos clients intelligemment.</p>
        </div>
        <button
          onClick={login}
          className="w-full flex items-center justify-center gap-3 py-4 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-all shadow-lg shadow-blue-200"
        >
          <img src="https://www.google.com/favicon.ico" className="w-5 h-5 bg-white rounded-full p-0.5" referrerPolicy="no-referrer" />
          Se connecter avec Google
        </button>
      </div>
    </div>
  );

  return (
    <Router>
      <div className="flex h-screen bg-gray-50 overflow-hidden text-gray-900">
        {user && <BotWorker />}
        {/* Sidebar */}
        <motion.aside 
          initial={false}
          animate={{ width: sidebarOpen ? 280 : 0, opacity: sidebarOpen ? 1 : 0 }}
          className="bg-white border-r border-gray-200 h-full flex flex-col relative z-20 shrink-0 overflow-hidden"
        >
          <div className="p-6 flex items-center gap-3 whitespace-nowrap">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shrink-0">
               <Facebook size={24} />
            </div>
            {sidebarOpen && <span className="font-bold text-xl tracking-tight">BotManager</span>}
          </div>

          <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
            <SidebarLink to="/" icon={<Home size={20} />} label="Tableau de bord" sidebarOpen={sidebarOpen} />
            <SidebarLink to="/connections" icon={<Monitor size={20} />} label="Pages Facebook" sidebarOpen={sidebarOpen} />
            <SidebarLink to="/live" icon={<MessageCircle size={20} />} label="Conversations Live" sidebarOpen={sidebarOpen} />
            <SidebarLink to="/catalog" icon={<Package size={20} />} label="Catalogue Produits" sidebarOpen={sidebarOpen} />
            <SidebarLink to="/orders" icon={<ShoppingBag size={20} />} label="Commandes Reçues" sidebarOpen={sidebarOpen} />
            
            <div className="mt-4 mb-2 px-4 text-[10px] uppercase font-bold text-gray-400 tracking-widest">Config Chatbot</div>
            <SidebarLink to="/settings-welcome" icon={<MessageSquare size={20} />} label="Message d'accueil" sidebarOpen={sidebarOpen} />
            <SidebarLink to="/settings-qa" icon={<HelpCircle size={20} />} label="Questions & Réponses" sidebarOpen={sidebarOpen} />
            <SidebarLink to="/settings-ai" icon={<Brain size={20} />} label="IA Gemini (Option)" sidebarOpen={sidebarOpen} />
            <SidebarLink to="/settings-hours" icon={<Clock size={20} />} label="Heures de Travail" sidebarOpen={sidebarOpen} />

            <div className="mt-4 mb-2 px-4 text-[10px] uppercase font-bold text-gray-400 tracking-widest">Marketing & Com</div>
            <SidebarLink to="/broadcasts" icon={<Megaphone size={20} />} label="Diffusion Broadcast" sidebarOpen={sidebarOpen} />
            <SidebarLink to="/alarms" icon={<Bell size={20} />} label="Alarmes d'annonce" sidebarOpen={sidebarOpen} />
            
            <div className="mt-4 mb-2 px-4 text-[10px] uppercase font-bold text-gray-400 tracking-widest">Compte & Aide</div>
            <SidebarLink to="/credits" icon={<CreditCard size={20} />} label="Crédits IA" sidebarOpen={sidebarOpen} />
            <SidebarLink to="/support" icon={<LifeBuoy size={20} />} label="Service Client" sidebarOpen={sidebarOpen} />
            {user?.role === 'admin' && (
               <SidebarLink to="/admin" icon={<ShieldCheck size={20} />} label="PANNEAU ADMIN" sidebarOpen={sidebarOpen} />
            )}
          </nav>

          <div className="p-4 border-t border-gray-100">
            <div className="flex items-center gap-3 mb-4 p-2 bg-gray-50 rounded-xl overflow-hidden">
               <img src={user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`} className="w-10 h-10 rounded-lg shrink-0" referrerPolicy="no-referrer" alt="" />
               {sidebarOpen && (
                 <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{user.displayName}</p>
                    <p className="text-xs text-gray-500 truncate">Solde: 0 crédits</p>
                 </div>
               )}
            </div>
            <button 
              onClick={logout}
              className="w-full flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 rounded-xl transition-colors font-medium whitespace-nowrap"
            >
              <LogOut size={20} />
              {sidebarOpen && <span>Déconnexion</span>}
            </button>
          </div>
        </motion.aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
          <header className="h-16 bg-white border-b border-gray-200 flex items-center px-6 justify-between shrink-0">
            <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
              <Menu size={20} />
            </button>

            <div className="flex items-center gap-4">
               <div className="text-sm font-medium text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                 Statut: <span className="text-green-600">Connecté</span>
               </div>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto p-8 bg-gray-50">
            <div className="max-w-6xl mx-auto">
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/connections" element={<Connections />} />
                <Route path="/catalog" element={<Catalog />} />
                <Route path="/orders" element={<Orders />} />
                <Route path="/settings-welcome" element={<BotSettings defaultTab="welcome" />} />
                <Route path="/settings-qa" element={<BotSettings defaultTab="qa" />} />
                <Route path="/settings-ai" element={<BotSettings defaultTab="ai" />} />
                <Route path="/settings-hours" element={<BotSettings defaultTab="hours" />} />
                <Route path="/credits" element={<Credits />} />
                <Route path="/live" element={<LiveChat />} />
                <Route path="/support" element={<Support />} />
                <Route path="/broadcasts" element={<Alarms />} />
                <Route path="/alarms" element={<Alarms />} />
                <Route path="/admin" element={<Admin />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </div>
          </div>
        </main>
      </div>
    </Router>
  );
}

function SidebarLink({ to, icon, label, sidebarOpen }: { to: string, icon: any, label: string, sidebarOpen: boolean }) {
  const location = useLocation();
  const isActive = location.pathname === to;

  return (
    <Link 
      to={to} 
      className={`
        flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group whitespace-nowrap
        ${isActive ? "bg-blue-600 text-white shadow-lg shadow-blue-200" : "text-gray-500 hover:bg-gray-100 hover:text-gray-900"}
      `}
    >
      <span className={`${isActive ? "text-white" : "text-gray-400 group-hover:text-blue-600"} transition-colors shrink-0`}>
        {icon}
      </span>
      {sidebarOpen && <span className="font-medium truncate">{label}</span>}
      {isActive && sidebarOpen && (
        <motion.div 
          layoutId="sidebar-active"
          className="ml-auto w-1.5 h-1.5 bg-white rounded-full"
        />
      )}
    </Link>
  );
}
