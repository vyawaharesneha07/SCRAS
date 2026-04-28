import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useCognitiveSystem } from '../lib/CognitiveProvider';
import { useAuth } from './AuthContext';
import { MessageCircle, Send, UserPlus, Search, ChevronLeft, Loader2, Sparkles } from 'lucide-react';
import { cn } from '../lib/utils';
import { db } from '../lib/firebase';
import { collection, query, orderBy, onSnapshot, limit } from 'firebase/firestore';
import { ChatMessage } from '../types';

export const ChatView: React.FC = () => {
  const { theme, conversations, sendMessage, createConversation, activeChatId, setActiveChatId } = useCognitiveSystem();
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [chatSearchQuery, setChatSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [isInviting, setIsInviting] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviteSuccess, setInviteSuccess] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const activeChat = conversations.find(c => c.id === activeChatId);
  const otherParticipant = activeChat?.participantDetails.find(p => p.uid !== user?.uid);

  useEffect(() => {
    if (!activeChatId || !activeChat) {
      // Clear messages when no chat is active
      // Using ref-less check to avoid unnecessary re-renders
      return;
    }

    const msgsRef = collection(db, 'conversations', activeChatId, 'messages');
    const q = query(msgsRef, orderBy('timestamp', 'asc'), limit(50));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetched = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChatMessage));
      setMessages(fetched);
    }, (error) => {
      console.error("Firestore onSnapshot error:", error);
    });

    return () => {
      unsubscribe();
      setMessages([]);
    };
  }, [activeChatId, activeChat]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeChatId) return;

    const text = newMessage;
    setNewMessage('');
    try {
      await sendMessage(activeChatId, text);
    } catch (error) {
      console.error("Failed to send message:", error);
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;

    setIsInviting(true);
    setInviteError(null);
    setInviteSuccess(false);
    try {
      const chatId = await createConversation(inviteEmail.trim().toLowerCase());
      setActiveChatId(chatId);
      setInviteEmail('');
      setInviteSuccess(true);
      setTimeout(() => setInviteSuccess(false), 3000);
    } catch (err: unknown) {
      const error = err as Error;
      console.error("Invite error:", error);
      setInviteError(error.message || "Failed to find user.");
    } finally {
      setIsInviting(false);
    }
  };

  const filteredMessages = useMemo(() => {
    return chatSearchQuery.trim() 
      ? messages.filter(m => m.text.toLowerCase().includes(chatSearchQuery.toLowerCase()))
      : messages;
  }, [messages, chatSearchQuery]);

  const HighlightedText: React.FC<{ text: string; highlight: string }> = ({ text, highlight }) => {
    if (!highlight.trim()) return <>{text}</>;
  const parts = text.split(new RegExp(`(${highlight})`, 'gi'));
    return (
      <>
        {parts.map((part, i) => 
          part.toLowerCase() === highlight.toLowerCase() 
            ? <span key={i} className="bg-yellow-400/30 text-white rounded px-0.5">{part}</span> 
            : part
        )}
      </>
    );
  };

  return (
    <div className={cn(
      "flex flex-1 overflow-hidden",
      "sm:h-[calc(100vh-220px)] sm:rounded-[2.5rem] sm:border",
      "h-[calc(100vh-80px)]", 
      theme === 'dark' ? "bg-zinc-900/50 border-zinc-800" : "bg-white border-zinc-100 shadow-2xl"
    )}>
      {/* Sidebar */}
      <div className={cn(
        "w-full md:w-80 border-r flex flex-col",
        theme === 'dark' ? "border-zinc-800" : "border-zinc-100",
        activeChatId ? "hidden md:flex" : "flex"
      )}>
        <div className="p-6 border-b border-zinc-800/50">
          <h2 className="text-xl font-black uppercase tracking-tighter mb-4 flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-blue-500" />
            Neural Comms
          </h2>
          
          <form onSubmit={handleInvite} className="space-y-3">
            <div className="relative">
              <input 
                type="email"
                placeholder="Invite by email..."
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                className={cn(
                  "w-full px-4 py-2 rounded-xl text-xs font-bold transition-all focus:ring-2 ring-blue-500/20 outline-none",
                  theme === 'dark' ? "bg-zinc-800 text-white border-zinc-700" : "bg-zinc-50 text-zinc-900 border-zinc-200"
                )}
              />
              <button 
                type="submit"
                disabled={isInviting}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-blue-500 hover:scale-110 active:scale-95 transition-all disabled:opacity-50"
              >
                {isInviting ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
              </button>
            </div>
            
            {inviteError && <p className="text-[9px] text-red-400 font-bold uppercase tracking-tight ml-1">{inviteError}</p>}
            {inviteSuccess && <p className="text-[9px] text-green-400 font-bold uppercase tracking-tight ml-1">Friend invited successfully!</p>}
          </form>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {conversations.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4 opacity-50 h-64">
              <div className="p-6 rounded-full bg-blue-500/10 border border-blue-500/20">
                <MessageCircle className="w-10 h-10 text-blue-500" />
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Neural Network Isolated</p>
                <p className="text-[9px] font-bold text-zinc-500 uppercase tracking-tight leading-tight">
                  No active channels found.<br/>Invite someone to begin sync.
                </p>
              </div>
            </div>
          ) : (
            conversations.map((chat) => {
              const other = chat.participantDetails.find(p => p.uid !== user?.uid);
              return (
                <button
                  key={chat.id}
                  onClick={() => setActiveChatId(chat.id)}
                  className={cn(
                    "w-full p-4 rounded-2xl text-left transition-all flex items-center gap-4 group",
                    activeChatId === chat.id 
                      ? "bg-blue-600 shadow-xl shadow-blue-600/20" 
                      : "hover:bg-zinc-500/5"
                  )}
                >
                  <div className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center font-black uppercase text-xs overflow-hidden",
                    activeChatId === chat.id ? "bg-white text-blue-600" : "bg-blue-600/20 text-blue-500"
                  )}>
                    {other?.photoURL ? (
                      <img src={other.photoURL} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <img src={`https://api.dicebear.com/7.x/bottts/svg?seed=${other?.uid || 'anon'}`} alt="" className="w-full h-full object-cover opacity-80" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={cn(
                      "font-black uppercase text-[10px] tracking-widest truncate",
                      activeChatId === chat.id ? "text-white" : theme === 'dark' ? "text-white" : "text-zinc-900"
                    )}>
                      {other?.displayName || 'Unknown Mind'}
                    </p>
                    <p className={cn(
                      "text-[9px] truncate",
                      activeChatId === chat.id ? "text-blue-100" : "text-zinc-500"
                    )}>
                      {chat.lastMessage || 'Start a new thought...'}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className={cn(
        "flex-1 flex flex-col",
        (!activeChatId || !activeChat) && "hidden md:flex items-center justify-center"
      )}>
        {activeChatId && activeChat ? (
          <>
            <div className={cn(
              "p-4 sm:p-6 border-b flex items-center gap-4",
              theme === 'dark' ? "border-zinc-800" : "border-zinc-100"
            )}>
              <button 
                onClick={() => setActiveChatId(null)}
                className="md:hidden p-2 hover:bg-zinc-500/10 rounded-xl transition-all"
              >
                <ChevronLeft className="w-5 h-5 text-zinc-500" />
              </button>
              <div className="w-10 h-10 bg-blue-600 rounded-2xl flex items-center justify-center text-white font-black uppercase text-xs shadow-lg shadow-blue-600/20 overflow-hidden">
                 {otherParticipant?.photoURL ? (
                   <img src={otherParticipant.photoURL} alt="" className="w-full h-full object-cover" />
                 ) : (
                   <img src={`https://api.dicebear.com/7.x/bottts/svg?seed=${otherParticipant?.uid || 'anon'}`} alt="" className="w-full h-full object-cover" />
                 )}
              </div>
              <div className="flex-1">
                <h3 className={cn("font-black uppercase tracking-tighter text-sm", theme === 'dark' ? "text-white" : "text-zinc-900")}>
                  {otherParticipant?.displayName}
                </h3>
                <div className="flex items-center gap-2">
                   <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                   <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest">Neural Bridge Active</span>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <AnimatePresence>
                  {isSearching && (
                    <motion.div 
                      initial={{ width: 0, opacity: 0 }}
                      animate={{ width: 200, opacity: 1 }}
                      exit={{ width: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <input 
                        type="text"
                        autoFocus
                        placeholder="Search messages..."
                        value={chatSearchQuery}
                        onChange={(e) => setChatSearchQuery(e.target.value)}
                        className={cn(
                          "w-full px-3 py-1.5 rounded-lg text-[10px] font-bold outline-none border",
                          theme === 'dark' ? "bg-zinc-800 border-zinc-700 text-white" : "bg-zinc-50 border-zinc-200 text-zinc-900"
                        )}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
                <button 
                  onClick={() => {
                    setIsSearching(!isSearching);
                    if (isSearching) setChatSearchQuery('');
                  }}
                  className={cn(
                    "p-2 rounded-xl transition-all",
                    isSearching 
                      ? "bg-blue-600 text-white" 
                      : "hover:bg-zinc-500/10 text-zinc-500"
                  )}
                >
                  <Search className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div 
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-6 space-y-4"
            >
              {filteredMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center space-y-4 opacity-50 px-6 text-center">
                  <div className="w-16 h-16 bg-blue-500/10 rounded-3xl flex items-center justify-center">
                    <Sparkles className="w-8 h-8 text-blue-500" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
                      {chatSearchQuery ? `No thoughts matching "${chatSearchQuery}"` : "Neural Bridge Established"}
                    </p>
                    <p className="text-[9px] font-bold uppercase tracking-widest text-zinc-600">
                      {chatSearchQuery ? "Try a different search term" : "Transmit a thought to begin synchronization"}
                    </p>
                  </div>
                </div>
              ) : (
                filteredMessages.map((msg, idx) => {
                  const isMe = msg.senderId === user?.uid;
                  return (
                    <motion.div 
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      key={msg.id || idx}
                      className={cn(
                        "flex flex-col max-w-[80%] space-y-1",
                        isMe ? "ml-auto items-end" : "mr-auto items-start"
                      )}
                    >
                      <div className={cn(
                        "px-4 py-2 rounded-2xl text-xs font-medium leading-relaxed",
                        isMe 
                          ? "bg-blue-600 text-white rounded-tr-none shadow-lg shadow-blue-600/10" 
                          : (theme === 'dark' ? "bg-zinc-800 text-zinc-100 rounded-tl-none border border-zinc-700" : "bg-zinc-100 text-zinc-900 rounded-tl-none border border-zinc-200")
                      )}>
                        <HighlightedText text={msg.text} highlight={chatSearchQuery} />
                      </div>
                      {msg.timestamp && msg.timestamp.seconds && (
                        <span className="text-[8px] text-zinc-500 font-bold uppercase tracking-tighter px-1">
                          {new Date((msg.timestamp?.seconds || 0) * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      )}
                    </motion.div>
                  );
                })
              )}
            </div>

            <form onSubmit={handleSendMessage} className={cn(
              "p-6 border-t",
              theme === 'dark' ? "border-zinc-800" : "border-zinc-100"
            )}>
              <div className="flex gap-4">
                <input 
                  type="text"
                  placeholder="Transmit a thought..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  className={cn(
                    "flex-1 px-6 py-3 rounded-2xl text-xs font-bold transition-all outline-none",
                    theme === 'dark' ? "bg-zinc-800 text-white focus:bg-zinc-700" : "bg-zinc-50 text-zinc-900 focus:bg-white border border-zinc-200"
                  )}
                />
                <button 
                  type="submit"
                  disabled={!newMessage.trim()}
                  className="w-12 h-12 bg-blue-600 text-white rounded-2xl flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow-xl shadow-blue-600/20 disabled:opacity-50"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="text-center space-y-6 max-w-sm px-6">
            <div className="w-20 h-20 bg-blue-600/10 rounded-[2rem] flex items-center justify-center mx-auto border-2 border-blue-500/10 overflow-hidden relative">
               <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-transparent animate-pulse" />
               <MessageCircle className="w-10 h-10 text-blue-500 relative z-10" />
            </div>
            <div className="space-y-2">
              <h3 className={cn("text-xl font-black uppercase tracking-tighter", theme === 'dark' ? "text-white" : "text-zinc-900")}>
                Select a Chat
              </h3>
              <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest leading-loose">
                Pick a conversation from the sidebar to start messaging. 
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
