import React, { useState } from 'react';
import { signInWithGoogle, signInWithEmailAndPassword, createUserWithEmailAndPassword, auth } from '../lib/firebase';
import { Sparkles, ShieldCheck, Mail, Lock, ArrowRight, Loader2, Sun, Moon } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { AppLogo } from './AppLogo';
import { useCognitiveSystem } from '../lib/CognitiveProvider';

export const LoginPage: React.FC = () => {
  const { theme, setTheme } = useCognitiveSystem();
  const [mode, setMode] = useState<'login' | 'signup' | 'select'>('select');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      const error = err as { code?: string, message?: string };
      // Handle standard Firebase auth errors gracefully
      if (error.code === 'auth/popup-closed-by-user') {
        // Just return, no need to show a scary error to the user they did it themselves
        return;
      }
      if (error.message?.includes('Pending promise was never set')) {
        console.warn("Firebase internal assertion error handled safely.");
        return;
      }
      
      console.error("Google Auth error:", error);
      setError(error.message || "An error occurred during Google authentication.");
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === 'signup') {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err: unknown) {
      const error = err as Error;
      console.error("Auth error:", error);
      setError(error.message || "An error occurred during authentication.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={cn(
      "min-h-screen flex flex-col items-center justify-center p-6 relative overflow-hidden transition-colors duration-700",
      theme === 'dark' ? "bg-zinc-950" : "bg-zinc-50"
    )}>
      {/* Background Decorative Elements */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-500/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-500/10 blur-[120px] rounded-full" />
      </div>

      {/* Theme Toggle in Login Page */}
      <div className="absolute top-8 right-8 z-20">
        <button 
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className={cn(
            "p-3 rounded-2xl border transition-all shadow-lg active:scale-95",
            theme === 'dark' 
              ? "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-blue-400" 
              : "bg-white border-zinc-200 text-zinc-600 hover:text-blue-500"
          )}
        >
          {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full z-10"
      >
        <div className={cn(
          "border p-8 rounded-3xl shadow-2xl space-y-8 transition-colors",
          theme === 'dark' ? "bg-zinc-900 border-zinc-800" : "bg-white border-zinc-100"
        )}>
          <div className="text-center space-y-4">
            <motion.div 
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              className="mx-auto"
            >
              <AppLogo size="xl" className="mx-auto border-4 border-blue-500/10 shadow-2xl" />
            </motion.div>
            <div className="space-y-1">
              <h1 className={cn(
                "text-4xl font-black uppercase tracking-tighter transition-colors text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-teal-500",
                theme === 'dark' ? "" : ""
              )}>
                SCRAS
              </h1>
              <p className="text-zinc-500 text-[10px] font-black uppercase tracking-[0.2em] leading-tight">Smart Cognitive Resource Allocation System</p>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {mode === 'select' ? (
              <motion.div
                key="select"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="grid grid-cols-1 gap-4">
                  <div className={cn(
                    "flex items-start gap-3 p-3 rounded-xl border transition-colors",
                    theme === 'dark' ? "bg-zinc-800/50 border-zinc-700/50" : "bg-zinc-50 border-zinc-200"
                  )}>
                    <Sparkles className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                    <p className={cn(
                      "text-xs leading-relaxed",
                      theme === 'dark' ? "text-zinc-400" : "text-zinc-600"
                    )}>
                      Connect your cognitive profile to start personalized learning sprints.
                    </p>
                  </div>
                  <div className={cn(
                    "flex items-start gap-3 p-3 rounded-xl border transition-colors",
                    theme === 'dark' ? "bg-zinc-800/50 border-zinc-700/50" : "bg-zinc-50 border-zinc-200"
                  )}>
                    <ShieldCheck className="w-5 h-5 text-green-400 shrink-0 mt-0.5" />
                    <p className={cn(
                      "text-xs leading-relaxed",
                      theme === 'dark' ? "text-zinc-400" : "text-zinc-600"
                    )}>
                      Your biometric and interaction data is securely handled with enterprise-grade privacy.
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <button
                    disabled={loading}
                    onClick={handleGoogleSignIn}
                    className={cn(
                      "w-full flex items-center justify-center gap-3 py-4 rounded-2xl font-black uppercase text-xs transition-all active:scale-[0.98] shadow-sm",
                      theme === 'dark' ? "bg-white text-zinc-900 hover:bg-zinc-200" : "bg-zinc-900 text-white hover:bg-zinc-800"
                    )}
                  >
                    <svg viewBox="0 0 24 24" className="w-4 h-4" xmlns="http://www.w3.org/2000/svg">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                    </svg>
                    <span>Continue with Google</span>
                  </button>

                  <div className="flex items-center gap-4 py-2">
                    <div className={cn("h-px flex-1", theme === 'dark' ? "bg-zinc-800" : "bg-zinc-200")} />
                    <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">or</span>
                    <div className={cn("h-px flex-1", theme === 'dark' ? "bg-zinc-800" : "bg-zinc-200")} />
                  </div>

                  <button
                    onClick={() => setMode('login')}
                    className={cn(
                      "w-full flex items-center justify-center gap-3 py-4 rounded-2xl font-black uppercase text-xs transition-all active:scale-[0.98] border",
                      theme === 'dark' 
                        ? "bg-zinc-800 text-zinc-300 border-zinc-700 hover:bg-zinc-700 font-black" 
                        : "bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-50"
                    )}
                  >
                    <Mail className="w-4 h-4" />
                    <span>Sign in with Email</span>
                  </button>

                  <button
                    onClick={() => setMode('signup')}
                    className="w-full text-center py-2 text-zinc-500 hover:text-blue-500 text-xs font-bold transition-colors"
                  >
                    Don't have an account? Create one
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.form
                key="auth-form"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                onSubmit={handleEmailAuth}
                className="space-y-6"
              >
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-1">Email Address</label>
                    <div className="relative group">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600 group-focus-within:text-blue-500 transition-colors" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="neural@scras.com"
                        className={cn(
                          "w-full border rounded-2xl py-4 pl-12 pr-4 text-sm focus:outline-none focus:border-blue-500/50 focus:ring-4 focus:ring-blue-500/10 transition-all",
                          theme === 'dark' 
                            ? "bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-700" 
                            : "bg-zinc-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400"
                        )}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-1">Password</label>
                    <div className="relative group">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600 group-focus-within:text-blue-500 transition-colors" />
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className={cn(
                          "w-full border rounded-2xl py-4 pl-12 pr-4 text-sm focus:outline-none focus:border-blue-500/50 focus:ring-4 focus:ring-blue-500/10 transition-all",
                          theme === 'dark' 
                            ? "bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-700" 
                            : "bg-zinc-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400"
                        )}
                      />
                    </div>
                  </div>
                </div>

                {error && (
                  <motion.div 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-[10px] text-red-500 font-bold uppercase"
                  >
                    {error}
                  </motion.div>
                )}

                <div className="space-y-4">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-3 bg-blue-600 text-white py-4 rounded-2xl font-black uppercase text-xs hover:bg-blue-500 transition-all shadow-xl shadow-blue-500/20 active:scale-[0.98] disabled:opacity-50"
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <span>{mode === 'signup' ? 'Create Neural Profile' : 'Access System'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMode('select');
                      setError(null);
                    }}
                    className="w-full text-center py-2 text-zinc-500 hover:text-blue-500 text-xs font-bold transition-colors"
                  >
                    Go back to options
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          <div className="text-center">
            <p className={cn(
              "text-[10px] uppercase font-black tracking-widest transition-colors",
              theme === 'dark' ? "text-zinc-600" : "text-zinc-400"
            )}>
              By continuing, you agree to SCRAS Cognitive Privacy Terms
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
