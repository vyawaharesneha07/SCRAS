import React, { useState } from 'react';
import { motion } from 'motion/react';
import { User, Shield, AlertTriangle, Trash2, Battery, Zap, Brain, LogOut, CheckCircle2, Loader2, MessageCircle } from 'lucide-react';
import { useAuth } from './AuthContext';
import { useCognitiveSystem } from '../lib/CognitiveProvider';
import { db, logout as firebaseLogout } from '../lib/firebase';
import { doc, deleteDoc, collection, getDocs } from 'firebase/firestore';
import { deleteUser, reauthenticateWithPopup } from 'firebase/auth';
import { googleProvider } from '../lib/firebase';
import { cn } from '../lib/utils';

export const ProfileView: React.FC = () => {
  const { user } = useAuth();
  const { mode, batteryLevel, metrics, theme, setActiveTab } = useCognitiveSystem();
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [needsReauth, setNeedsReauth] = useState(false);

  const handleReauthenticate = async () => {
    if (!user) return;
    try {
      await reauthenticateWithPopup(user, googleProvider);
      setNeedsReauth(false);
      setDeleteError(null);
      // Automatically retry deletion after successful re-auth
      handleDeleteAccount();
    } catch (err: any) {
      if (err.code === 'auth/popup-closed-by-user') {
        return; // Silent return
      }
      if (err.message?.includes('Pending promise was never set')) {
        console.warn("Firebase internal assertion error handled safely.");
        return;
      }
      console.error("Re-authentication failed:", err);
      setDeleteError("Verification failed: " + (err.message || "Please try again."));
    }
  };

  const handleDeleteAccount = async () => {
    if (!user) return;
    setIsDeleting(true);
    setDeleteError(null);

    try {
      // 1. Delete Firestore Data
      // We'll delete individual items to be safe and avoid batch limits
      
      // Delete notes
      const notesSnapshot = await getDocs(collection(db, 'users', user.uid, 'notes'));
      const noteDeletes = notesSnapshot.docs.map(d => deleteDoc(d.ref));
      
      // Delete folders
      const foldersSnapshot = await getDocs(collection(db, 'users', user.uid, 'folders'));
      const folderDeletes = foldersSnapshot.docs.map(d => deleteDoc(d.ref));

      // Delete sessions
      const sessionsSnapshot = await getDocs(collection(db, 'users', user.uid, 'sessions'));
      const sessionDeletes = sessionsSnapshot.docs.map(d => deleteDoc(d.ref));
      
      // Run subcollection deletes
      await Promise.all([...noteDeletes, ...folderDeletes, ...sessionDeletes]);
      
      // Delete profile doc
      await deleteDoc(doc(db, 'users', user.uid));

      // 2. Delete Auth Account
      // Note: Re-authentication might be required by Firebase if the user hasn't logged in recently.
      await deleteUser(user);
      
      await firebaseLogout();
      window.location.reload(); 
    } catch (err: any) {
      console.error("Failed to delete account:", err);
      if (err.code === 'auth/requires-recent-login' || (err.message && err.message.includes('recent login'))) {
        setNeedsReauth(true);
        setDeleteError("Security verification required: For your protection, you must re-verify your identity before deleting your account.");
      } else {
        setDeleteError(err.message || "Permissions error: System was unable to wipe your neural archive. Please manually archive content first.");
      }
      setIsDeleting(false);
    }
  };

  if (!user) return null;

  return (
    <div className="max-w-4xl mx-auto w-full space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row gap-8 items-start">
        {/* Profile Card */}
        <div className={cn(
          "w-full md:w-1/3 p-8 rounded-[2.5rem] border flex flex-col items-center text-center space-y-6 shadow-xl",
          theme === 'dark' ? "bg-zinc-900 border-zinc-800" : "bg-white border-zinc-200"
        )}>
          <div className="relative">
            <img 
              src={user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`} 
              alt="Profile" 
              className="w-32 h-32 rounded-full border-4 border-blue-500 shadow-2xl"
            />
            <div className="absolute bottom-0 right-0 w-8 h-8 bg-green-500 border-4 border-zinc-900 rounded-full" />
          </div>
          
          <div>
            <h2 className="text-2xl font-black uppercase tracking-tighter">{user.displayName || 'Neural Architect'}</h2>
            <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest mt-1">{user.email}</p>
          </div>

          <div className="w-full h-px bg-zinc-800/50" />

          <div className="flex flex-col gap-3 w-full">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-widest text-zinc-500 px-2">
              <span>Account ID</span>
              <span className="font-mono text-[10px] text-zinc-400">#{user.uid.slice(0, 8)}</span>
            </div>
            <button 
              onClick={() => setActiveTab('chat')}
              className="w-full mt-4 py-3 bg-blue-600/10 hover:bg-blue-600/20 text-blue-500 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 border border-blue-500/20"
            >
              <MessageCircle className="w-4 h-4" />
              Open Neural Sync
            </button>
          </div>

          <button 
            onClick={() => firebaseLogout()}
            className="w-full py-3 bg-zinc-800 hover:bg-zinc-700 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>

        {/* Cognitive & System Info */}
        <div className="flex-1 w-full space-y-6">
          <div className={cn(
            "p-8 rounded-[2.5rem] border space-y-8 shadow-sm",
            theme === 'dark' ? "bg-zinc-900 border-zinc-800" : "bg-white border-zinc-200 shadow-lg shadow-zinc-200/50"
          )}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black uppercase tracking-widest flex items-center gap-2">
                <Brain className="w-4 h-4 text-blue-500" />
                Cognitive State
              </h3>
              <div className="px-3 py-1 bg-blue-500/10 text-blue-500 rounded-full text-[10px] font-black uppercase tracking-widest">
                Active System
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-6 bg-blue-500/5 rounded-3xl border border-blue-500/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Current Mode</span>
                  <Zap className="w-4 h-4 text-blue-500" />
                </div>
                <p className="text-2xl font-black uppercase tracking-tighter">{mode}</p>
              </div>

              <div className="p-6 bg-purple-500/5 rounded-3xl border border-purple-500/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Neural Energy</span>
                  <Battery className="w-4 h-4 text-purple-500" />
                </div>
                <div className="flex items-end gap-2">
                  <p className="text-2xl font-black uppercase tracking-tighter">{batteryLevel.toFixed(2)}%</p>
                  <div className="flex-1 h-1 bg-zinc-800 rounded-full mb-2 overflow-hidden">
                    <div className="h-full bg-purple-500" style={{ width: `${batteryLevel}%` }} />
                  </div>
                </div>
                <div className="pt-2 border-t border-zinc-800/50">
                  <p className="text-[9px] text-zinc-500 leading-tight uppercase font-bold tracking-tight">
                    Calculation Algorithm: <span className="text-zinc-400">LinDepletion(t) = 1.0 - (0.001 * seconds_active)</span>. 
                    Reaching &lt;20% triggers AI cognitive offloading protocols.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
               <h4 className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Recent Engagement</h4>
               <div className="space-y-3">
                 <div className="flex items-center justify-between p-4 bg-zinc-800/20 rounded-2xl">
                    <span className="text-xs font-bold">Focus Depth Index</span>
                    <span className="text-sm font-mono font-bold text-blue-400">{metrics.interferenceScore.toFixed(0)}%</span>
                 </div>
                 <div className="flex items-center justify-between p-4 bg-zinc-800/20 rounded-2xl">
                    <span className="text-xs font-bold">Neural Gaze Stability</span>
                    <span className="text-sm font-mono font-bold text-emerald-400">{metrics.gazeStability.toFixed(0)}%</span>
                 </div>
               </div>
            </div>
          </div>

          {/* Danger Zone */}
          <div className={cn(
             "p-8 rounded-[2.5rem] border border-red-500/20 bg-red-500/5 space-y-6",
             theme === 'dark' ? "" : "bg-red-50"
          )}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-red-500/10 rounded-xl flex items-center justify-center border border-red-500/20">
                <AlertTriangle className="w-5 h-5 text-red-500" />
              </div>
              <div>
                <h3 className="text-sm font-black uppercase tracking-widest text-red-500">Permanently Delete Account</h3>
                <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Irreversible Actions</p>
              </div>
            </div>

            {!confirmDelete ? (
              <div className="flex items-center justify-between gap-4">
                <p className="text-xs text-zinc-500 font-medium leading-relaxed max-w-sm">
                  Permanently delete your account and all associated neural architecture data. This action cannot be undone.
                </p>
                <button 
                  onClick={() => setConfirmDelete(true)}
                  className="px-6 py-3 bg-red-500 hover:bg-red-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-lg shadow-red-500/20 shrink-0"
                >
                  Delete Account
                </button>
              </div>
            ) : (
              <motion.div 
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="p-6 bg-red-500/10 rounded-3xl space-y-6 border border-red-500/20"
              >
                <div className="flex items-start gap-4">
                  <Trash2 className="w-6 h-6 text-red-500 shrink-0 mt-1" />
                  <div className="space-y-2">
                    <p className="text-sm font-black text-red-500 uppercase tracking-tight">Are you absolutely sure?</p>
                    <p className="text-xs text-zinc-500 font-medium leading-relaxed">
                      All your data, including notes, cognitive metrics, and profile settings will be permanently erased.
                    </p>
                  </div>
                </div>

                {deleteError && (
                  <div className="p-3 bg-red-500/20 rounded-xl flex items-center gap-3 text-red-400 text-[10px] font-bold uppercase tracking-widest">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    {deleteError}
                  </div>
                )}

                <div className="flex gap-3">
                  {needsReauth ? (
                    <button 
                      onClick={handleReauthenticate}
                      className="flex-1 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2"
                    >
                      <Shield className="w-4 h-4" />
                      Verify & Continue
                    </button>
                  ) : (
                    <button 
                      onClick={handleDeleteAccount}
                      disabled={isDeleting}
                      className="flex-1 py-3 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2"
                    >
                      {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                      {isDeleting ? "Wiping Data..." : "Yes, Delete Everything"}
                    </button>
                  )}
                  <button 
                    onClick={() => {
                      setConfirmDelete(false);
                      setDeleteError(null);
                      setNeedsReauth(false);
                    }}
                    disabled={isDeleting}
                    className="flex-1 py-3 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
                  >
                    Cancel
                  </button>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
