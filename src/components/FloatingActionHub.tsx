import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useCognitiveSystem } from '../lib/CognitiveProvider';
import { Zap, Brain, Sparkles, Clock, X, MessageCircle, Flame, Loader2, Ghost, Mic, MicOff } from 'lucide-react';
import { cn } from '../lib/utils';
import { getFirstTinyStep } from '../lib/gemini';

export const FloatingActionHub: React.FC = () => {
    const { 
    theme, 
    timer, 
    startTimer, 
    stopTimer, 
    addBrainDump, 
    focusLevel, 
    metrics,
    activeTinyStep,
    setActiveTinyStep
  } = useCognitiveSystem();
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab ] = useState<'dump' | 'timer' | 'stuck' | 'chat'>('dump');
  const { setActiveTab: setGlobalTab } = useCognitiveSystem();
  const [dumpContent, setDumpContent] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const recognitionRef = React.useRef<any>(null);
  const transcriptRef = useRef('');
  
  const [stuckInput, setStuckInput] = useState("");
  const [stuckResponse, setStuckResponse] = useState<string | null>(null);
  const [nudge, setNudge] = useState<string | null>(null);
  const [lastActivity, setLastActivity] = useState<number>(() => Date.now());

  useEffect(() => {
    // Initial activity set in state initializer
  }, []);

  useEffect(() => {
    const activityHandler = () => setLastActivity(Date.now());
    window.addEventListener('mousemove', activityHandler);
    window.addEventListener('keydown', activityHandler);
    return () => {
      window.removeEventListener('mousemove', activityHandler);
      window.removeEventListener('keydown', activityHandler);
    };
  }, []);

  // Inactivity, Timer & Eye Tracking Nudges
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      const inactiveMinutes = (now - lastActivity) / 60000;
      const sessionMinutes = metrics.dwellTime / 60000;

      if (inactiveMinutes > 5 && !nudge) {
        setNudge("You've been inactive. Take a deep breath?");
      } else if (sessionMinutes > 45 && !nudge) {
        setNudge("Hyperfocus detected! Time to stand up and hydrate?");
      } else if (timer.active && timer.seconds < 10 && !nudge) {
        setNudge("Focus session almost done! You're doing great.");
      } else if (metrics.gazeStability < 40 && !nudge) {
        setNudge("Biological Focus Loss detected. Need to re-optimize this view?");
      }
    }, 10000);
    return () => clearInterval(interval);
  }, [lastActivity, nudge, timer.active, timer.seconds, metrics.gazeStability]);

  useEffect(() => {
    if (activeTinyStep && !nudge) {
      setTimeout(() => {
        setNudge(`FIRST STEP: ${activeTinyStep}`);
        setActiveTinyStep(null);
      }, 0);
    }
  }, [activeTinyStep, nudge, setActiveTinyStep]);

  const handleDump = async () => {
    if (!dumpContent.trim()) return;
    setIsProcessing(true);
    await addBrainDump(dumpContent);
    setDumpContent("");
    setIsProcessing(false);
    setIsOpen(false);
  };

  const handleStuckHelp = async () => {
    if (!stuckInput.trim()) return;
    setIsProcessing(true);
    const response = await getFirstTinyStep(stuckInput);
    setStuckResponse(response);
    setIsProcessing(false);
  };

  const startVoiceCapture = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    recognitionRef.current = new SpeechRecognition();
    recognitionRef.current.continuous = true;
    recognitionRef.current.interimResults = true;
    
    let finalTranscript = '';
    transcriptRef.current = '';

    recognitionRef.current.onresult = (event: any) => {
      let interimTranscript = '';
      let currentFinal = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          currentFinal += event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }
      finalTranscript += currentFinal;
      const fullText = finalTranscript + interimTranscript;
      setDumpContent(fullText);
      transcriptRef.current = fullText;
    };

    recognitionRef.current.onend = () => {
      setIsRecording(false);
    };

    recognitionRef.current.start();
    setIsRecording(true);
  };

  const stopVoiceCapture = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  };

  const toggleHub = () => setIsOpen(!isOpen);

  return (
    <div className="fixed bottom-8 right-8 z-50 flex flex-col items-end gap-4">
      <AnimatePresence>
        {nudge && (
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.5 }}
            className="bg-blue-600 text-white p-4 rounded-2xl shadow-2xl flex items-center gap-3 cursor-pointer"
            onClick={() => { setNudge(null); setIsOpen(true); }}
          >
            <Sparkles className="w-5 h-5 text-blue-200" />
            <p className="text-[10px] font-black uppercase tracking-widest">{nudge}</p>
            <X className="w-3 h-3 ml-2 opacity-50 hover:opacity-100" onClick={(e) => { e.stopPropagation(); setNudge(null); }} />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className={cn(
              "w-[400px] rounded-[2.5rem] overflow-hidden shadow-2xl border-2 transition-colors",
              theme === 'dark' ? "bg-zinc-950 border-zinc-800" : "bg-white border-zinc-200",
              focusLevel === 'fatigued' && "border-orange-500/50 shadow-orange-500/10"
            )}
          >
            {/* Header Tabs - Simplified if fatigued */}
            <div className="flex border-b border-zinc-800/50">
              {[
                { id: 'dump', icon: Zap, label: 'Quick Dump' },
                { id: 'timer', icon: Clock, label: 'Focus' },
                { id: 'stuck', icon: Ghost, label: 'Stuck?' },
                { id: 'chat', icon: MessageCircle, label: 'Sync' }
              ].filter(tab => focusLevel !== 'fatigued' || tab.id !== 'timer').map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={cn(
                    "flex-1 py-4 flex flex-col items-center gap-1 transition-all",
                    activeTab === tab.id 
                      ? "bg-blue-500/10 text-blue-400 border-b-2 border-blue-500" 
                      : "text-zinc-500 hover:bg-zinc-900/50"
                  )}
                >
                  <tab.icon className="w-5 h-5" />
                  <span className="text-[10px] font-black uppercase tracking-widest">{tab.label}</span>
                </button>
              ))}
            </div>

            <div className="p-8">
              {activeTab === 'dump' && (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <h3 className={cn("text-xl font-black uppercase tracking-tight", theme === 'dark' ? "text-white" : "text-zinc-900")}>Zero-Friction Brain Dump</h3>
                    <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest">Thought → Organized Note in seconds</p>
                  </div>
                  
                  <div className="relative">
                    <textarea
                      value={dumpContent}
                      onChange={(e) => setDumpContent(e.target.value)}
                      placeholder="Write whatever is in your head... messy is fine."
                      className={cn(
                        "w-full h-32 p-4 pr-12 rounded-2xl border-2 transition-all resize-none font-medium",
                        theme === 'dark' ? "bg-zinc-900/50 border-zinc-800 text-white focus:border-blue-500" : "bg-zinc-50 border-zinc-100 text-zinc-900 focus:border-blue-500"
                      )}
                    />
                    <button
                      onClick={isRecording ? stopVoiceCapture : startVoiceCapture}
                      className={cn(
                        "absolute top-3 right-3 p-2 rounded-xl border transition-all active:scale-95",
                        isRecording 
                          ? "bg-red-500 border-red-400 text-white animate-pulse" 
                          : (theme === 'dark' ? "bg-zinc-800 border-zinc-700 text-zinc-400 hover:text-white" : "bg-white border-zinc-200 text-zinc-400 hover:text-blue-500")
                      )}
                    >
                      {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                    </button>
                    {isRecording && (
                      <div className="absolute bottom-3 left-3 flex items-center gap-2">
                        <span className="flex h-2 w-2 relative">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                        </span>
                        <span className="text-[10px] font-black uppercase tracking-widest text-red-500">Recording...</span>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={handleDump}
                    disabled={isProcessing || !dumpContent.trim()}
                    className="w-full py-4 bg-blue-600 text-white rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-blue-500/20 active:scale-[0.98] disabled:opacity-50"
                  >
                    {isProcessing ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : "Process Thoughts"}
                  </button>
                </div>
              )}

              {activeTab === 'timer' && (
                <div className="space-y-8">
                  <div className="text-center space-y-2">
                    <h3 className={cn("text-xl font-black uppercase tracking-tight", theme === 'dark' ? "text-white" : "text-zinc-900")}>Cognitive Sprints</h3>
                    <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest">Beat time blindness with short bursts</p>
                  </div>

                  {timer.active ? (
                    <div className="bg-zinc-900 p-8 rounded-[2rem] border border-blue-500/30 text-center space-y-4">
                      <div className="relative w-32 h-32 mx-auto flex items-center justify-center">
                        <svg className="w-full h-full -rotate-90">
                          <circle cx="64" cy="64" r="60" fill="none" stroke="#27272a" strokeWidth="8" />
                          <motion.circle 
                            cx="64" cy="64" r="60" fill="none" stroke="#3b82f6" strokeWidth="8" 
                            strokeDasharray="377"
                            animate={{ strokeDashoffset: 377 * (1 - timer.seconds / timer.initialSeconds) }}
                            transition={{ duration: 1, ease: "linear" }}
                          />
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="text-2xl font-black text-white font-mono">
                            {Math.floor(timer.seconds / 60)}:{(timer.seconds % 60).toString().padStart(2, '0')}
                          </span>
                        </div>
                      </div>
                      <button onClick={stopTimer} className="text-red-400 text-[10px] font-black uppercase hover:text-red-300">Stop Session</button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-3">
                      {[5, 15, 25].map(min => (
                        <button
                          key={min}
                          onClick={() => startTimer(min * 60)}
                          className={cn(
                            "py-6 rounded-2xl border-2 flex flex-col items-center gap-1 transition-all",
                            theme === 'dark' ? "bg-zinc-900 border-zinc-800 hover:border-blue-500" : "bg-zinc-50 border-zinc-100 hover:border-blue-500"
                          )}
                        >
                          <span className={cn("text-2xl font-black", theme === 'dark' ? "text-white" : "text-zinc-900")}>{min}</span>
                          <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">Min</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'stuck' && (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <h3 className={cn("text-xl font-black uppercase tracking-tight", theme === 'dark' ? "text-white" : "text-zinc-900")}>Stuck Mode</h3>
                    <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest">AI breaks down friction into tiny steps</p>
                  </div>

                  {!stuckResponse ? (
                    <>
                      <textarea
                        value={stuckInput}
                        onChange={(e) => setStuckInput(e.target.value)}
                        placeholder="e.g., 'I can't start my biology essay, it's too big'"
                        className={cn(
                          "w-full h-24 p-4 rounded-2xl border-2 transition-all resize-none text-sm",
                          theme === 'dark' ? "bg-zinc-900/50 border-zinc-800 text-white focus:border-blue-500" : "bg-zinc-50 border-zinc-100 text-zinc-900 focus:border-blue-500"
                        )}
                      />
                      <button
                        onClick={handleStuckHelp}
                        disabled={isProcessing || !stuckInput.trim()}
                        className="w-full py-4 bg-purple-600 text-white rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-purple-500/20"
                      >
                        {isProcessing ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : "Give me one tiny step"}
                      </button>
                    </>
                  ) : (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                      <div className="bg-purple-500/10 border border-purple-500/30 p-6 rounded-2xl space-y-4">
                        <div className="flex items-center gap-2 text-purple-400">
                          <Flame className="w-5 h-5" />
                          <span className="text-[10px] font-black uppercase tracking-widest">Here is your first tiny step</span>
                        </div>
                        <p className={cn("text-sm leading-relaxed", theme === 'dark' ? "text-zinc-200" : "text-zinc-800")}>{stuckResponse}</p>
                      </div>
                      <button onClick={() => setStuckResponse(null)} className="text-[10px] text-zinc-500 font-extrabold uppercase tracking-widest hover:text-zinc-300">Try another one</button>
                    </motion.div>
                  )}
                </div>
              )}

              {activeTab === 'chat' && (
                <div className="space-y-6 text-center py-4">
                  <div className="w-16 h-16 bg-blue-500/10 rounded-3xl flex items-center justify-center mx-auto mb-4">
                    <MessageCircle className="w-8 h-8 text-blue-500" />
                  </div>
                  <div className="space-y-2">
                    <h3 className={cn("text-xl font-black uppercase tracking-tight", theme === 'dark' ? "text-white" : "text-zinc-900")}>Neural Sync</h3>
                    <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest">Connect and collaborate in real-time</p>
                  </div>
                  <button
                    onClick={() => {
                      setGlobalTab('chat');
                      setIsOpen(false);
                    }}
                    className="w-full py-4 bg-blue-600 text-white rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-blue-500/20 active:scale-95 transition-all"
                  >
                    Open Full Chat Center
                  </button>
                  <p className="text-[9px] text-zinc-500 uppercase font-black tracking-widest opacity-50">
                    Collaborate on notes • Sharpen concepts • Group sync
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={toggleHub}
        className={cn(
          "w-16 h-16 rounded-full flex items-center justify-center shadow-2xl relative transition-all",
          isOpen ? "bg-zinc-800 text-white" : "bg-blue-600 text-white"
        )}
      >
        <div className="absolute -inset-1 rounded-full bg-blue-500 blur opacity-40 animate-pulse" />
        {isOpen ? <X className="w-7 h-7 relative" /> : <Brain className="w-7 h-7 relative" />}
        {timer.active && (
          <div className="absolute -top-1 -right-1 w-6 h-6 bg-red-500 rounded-full border-2 border-white dark:border-black flex items-center justify-center text-[10px] font-black">
            !
          </div>
        )}
      </motion.button>
    </div>
  );
};
