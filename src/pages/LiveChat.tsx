import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { auth, db } from "../lib/firebase";
import { collection, query, where, onSnapshot, doc, updateDoc, getDoc } from "firebase/firestore";
import { 
  MessageSquare, 
  User, 
  Send, 
  Cpu, 
  UserPlus, 
  X,
  Search,
  Zap,
  ZapOff,
  Facebook,
  Monitor
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function LiveChat() {
  const [pages, setPages] = useState<any[]>([]);
  const [selectedPageId, setSelectedPageId] = useState<string>("");
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeChat, setActiveChat] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [messageText, setMessageText] = useState("");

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
    
    // Listen to real chats in the page
    const q = query(
      collection(db, `pages/${selectedPageId}/chats`),
      where("userId", "==", auth.currentUser.uid)
    );
    const unsub = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ 
        id: doc.id, 
        name: doc.data().name || "Client #" + doc.id.slice(-4),
        ...doc.data() 
      }));
      setConversations(data.sort((a: any, b: any) => (b.updatedAt || "").localeCompare(a.updatedAt || "")));
    });
    
    return unsub;
  }, [selectedPageId]);

  // Messages real-time for active chat
  useEffect(() => {
    if (!selectedPageId || !activeChat || !auth.currentUser) {
      setMessages([]);
      return;
    }

    const q = query(
      collection(db, `pages/${selectedPageId}/chats/${activeChat.id}/messages`),
      where("userId", "==", auth.currentUser.uid)
    );
    const unsub = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMessages(msgs.sort((a: any, b: any) => (a.createdAt || "").localeCompare(b.createdAt || "")));
    });

    return unsub;
  }, [selectedPageId, activeChat]);

  if (pages.length === 0) {
    return (
      <div className="flex items-center justify-center h-[60vh] flex-col text-center space-y-4">
         <div className="p-8 bg-blue-50 rounded-full text-blue-400">
           <MessageSquare size={64} />
         </div>
         <h2 className="text-2xl font-bold text-gray-900">Live Chat Indisponible</h2>
         <p className="text-gray-500 max-w-sm">Connectez d'abord une page Facebook pour pouvoir discuter en direct avec vos clients.</p>
         <Link 
           to="/connections"
           className="mt-4 px-6 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 flex items-center gap-2"
         >
           <Monitor size={20} />
           Aller au Paramétrage Page
         </Link>
      </div>
    );
  }

  const toggleAI = (chatId: string) => {
    setConversations(prev => prev.map(c => 
      c.id === chatId ? { ...c, aiEnabled: !c.aiEnabled } : c
    ));
    if (activeChat?.id === chatId) {
      setActiveChat({ ...activeChat, aiEnabled: !activeChat.aiEnabled });
    }
  };

  return (
    <div className="h-[calc(100vh-14rem)] bg-white rounded-3xl border border-gray-200 overflow-hidden flex text-gray-900 shadow-sm">
      {/* Sidebar: Chat List */}
      <aside className="w-80 border-r border-gray-100 flex flex-col bg-gray-50/50">
        <div className="p-6 border-b border-gray-100 space-y-4">
           <select 
            value={selectedPageId}
            onChange={(e) => setSelectedPageId(e.target.value)}
            className="w-full bg-white border border-gray-200 px-3 py-2 rounded-xl text-sm font-bold outline-none"
           >
            {pages.map(p => <option key={p.id} value={p.id}>{p.pageName}</option>)}
           </select>
           <div className="relative">
             <Search className="absolute left-3 top-2.5 text-gray-400" size={16} />
             <input placeholder="Rechercher..." className="w-full pl-10 pr-4 py-2 bg-white border border-gray-100 rounded-xl text-sm outline-none" />
           </div>
        </div>

        <div className="flex-1 overflow-y-auto">
           {conversations.map(chat => (
             <button 
              key={chat.id}
              onClick={() => setActiveChat(chat)}
              className={`w-full p-4 flex items-center gap-3 border-b border-gray-50 hover:bg-white transition-all text-left ${activeChat?.id === chat.id ? 'bg-white shadow-sm' : ''}`}
             >
                <div className="relative">
                   <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600 shrink-0 font-bold">
                      {chat.name[0]}
                   </div>
                   {chat.aiEnabled && (
                     <div className="absolute -top-1 -right-1 w-5 h-5 bg-blue-600 rounded-full border-2 border-white flex items-center justify-center text-white scale-75">
                        <Cpu size={12} />
                     </div>
                   )}
                </div>
                <div className="flex-1 min-w-0">
                   <div className="flex items-center justify-between">
                      <p className="font-bold text-sm truncate">{chat.name}</p>
                      <span className="text-[10px] text-gray-400 font-medium">{chat.date}</span>
                   </div>
                   <p className="text-xs text-gray-500 truncate">{chat.lastMsg}</p>
                </div>
             </button>
           ))}
        </div>
      </aside>

      {/* Main: Chat Area */}
      {activeChat ? (
        <section className="flex-1 flex flex-col">
           <header className="px-8 py-4 border-b border-gray-100 flex items-center justify-between bg-white/80 backdrop-blur-sm z-10">
              <div className="flex items-center gap-4">
                 <div className="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center font-bold">{activeChat.name[0]}</div>
                 <div>
                    <h3 className="font-bold">{activeChat.name}</h3>
                    <p className="text-xs text-gray-400">Dernière activité: {activeChat.date}</p>
                 </div>
              </div>
              <div className="flex items-center gap-3">
                 <button 
                  onClick={() => toggleAI(activeChat.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-sm ${
                    activeChat.aiEnabled 
                    ? "bg-blue-600 text-white hover:bg-blue-700" 
                    : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                  }`}
                 >
                   {activeChat.aiEnabled ? <Zap size={14} /> : <ZapOff size={14} />}
                   {activeChat.aiEnabled ? "IA Activée" : "IA Désactivée"}
                 </button>
                 <button className="p-2 text-gray-400 hover:bg-gray-100 rounded-xl"><UserPlus size={20} /></button>
              </div>
           </header>

           <div className="flex-1 p-8 overflow-y-auto space-y-6 bg-gray-50">
              <div className="flex justify-center mb-4"><span className="text-[10px] uppercase font-bold text-gray-400 tracking-widest bg-white px-3 py-1 rounded-full shadow-sm">Conversation commencée</span></div>
              
              {messages.map((m: any) => (
                <div key={m.id}>
                  <ChatBubble 
                    isMe={m.sender !== "user"} 
                    text={m.text} 
                    date={m.createdAt ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ""} 
                    isAI={m.sender === "bot"} 
                  />
                </div>
              ))}

              {!activeChat.aiEnabled && (
                <div className="p-4 bg-orange-50 border border-orange-100 rounded-2xl flex items-center gap-3 text-orange-800">
                   <ZapOff size={18} />
                   <p className="text-xs font-medium">L'IA est actuellement désactivée pour ce client. Vous pouvez répondre manuellement.</p>
                </div>
              )}
           </div>

           <div className="p-6 bg-white border-t border-gray-100">
              <div className="flex items-center gap-3 bg-gray-50 p-2 rounded-2xl border border-gray-100 focus-within:border-blue-200 transition-colors">
                 <input 
                   value={messageText}
                   onChange={e => setMessageText(e.target.value)}
                   placeholder="Tapez votre message..." 
                   className="flex-1 bg-transparent px-4 py-2 outline-none text-sm" 
                 />
                 <button className="p-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors shadow-lg shadow-blue-100">
                    <Send size={18} />
                 </button>
              </div>
           </div>
        </section>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-12 space-y-6">
           <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center text-gray-200">
              <MessageSquare size={48} />
           </div>
           <div>
              <h3 className="text-xl font-bold">Vos Conversations</h3>
              <p className="text-gray-500 max-w-xs mt-2">Sélectionnez une conversation dans la liste de gauche pour lire les messages et interagir.</p>
           </div>
        </div>
      )}
    </div>
  );
}

function ChatBubble({ isMe, text, date, isAI }: { isMe: boolean, text: any, date: string, isAI?: boolean }) {
  return (
    <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} max-w-[80%] ${isMe ? 'ml-auto' : ''}`}>
      {isAI && <span className="text-[10px] font-bold text-blue-600 uppercase mb-1 flex items-center gap-1"><Cpu size={10} /> IA Bot</span>}
      <div className={`p-4 rounded-2xl text-sm leading-relaxed shadow-sm ${
        isMe ? (isAI ? 'bg-blue-600 text-white' : 'bg-gray-800 text-white') : 'bg-white text-gray-800'
      }`}>
        {text}
      </div>
      <span className="text-[10px] text-gray-400 mt-1.5 px-2">{date}</span>
    </div>
  );
}
