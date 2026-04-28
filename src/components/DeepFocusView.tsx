import React, { useState, useEffect, useRef } from 'react';
import { useCognitiveSystem } from '../lib/CognitiveProvider';
import { getFirstTinyStep, optimizeNoteContent } from '../lib/gemini';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Volume2, 
  Volume1,
  VolumeX, 
  CloudRain, 
  Target, 
  Timer, 
  ChevronRight, 
  ChevronLeft,
  CheckCircle2, 
  Play,
  BellOff,
  BellRing,
  User,
  LogOut,
  Repeat,
  Sparkles,
  Trees,
  Sun,
  Moon,
  LayoutGrid,
  HelpCircle,
  Loader2
} from 'lucide-react';
import { useAuth } from './AuthContext';
import { logout as firebaseLogout } from '../lib/firebase';
import { AppLogo } from './AppLogo';
import { cn, sanitizeForSpeech } from '../lib/utils';
import Markdown from 'react-markdown';
import { BionicText } from './BionicText';
import { QuizOverlay } from './QuizOverlay';
import { FlashcardOverlay } from './FlashcardOverlay';

// Component for ambient sounds
const AMBIENT_SOUNDS = [
  { id: 'none' as const, icon: VolumeX, label: 'Silent' },
  { id: 'rain' as const, icon: CloudRain, label: 'Rain', url: '/liecio-calming-rain-257596.mp3' },
  { id: 'forest' as const, icon: Trees, label: 'Forest', url: '/audiopapkin-forest-ambience-296528.mp3' },
];

const AmbientControls = () => {
  const { deepFocusSettings, updateDeepFocusSettings } = useCognitiveSystem();
  const [isPlaying, setIsPlaying] = useState(deepFocusSettings.ambientSound !== 'none');
  const [showSettings, setShowSettings] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const currentUrlRef = useRef<string | null>(null);

  useEffect(() => {
    const handleAudio = async () => {
      if (deepFocusSettings.ambientSound === 'none') {
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.src = "";
          audioRef.current = null;
          currentUrlRef.current = null;
        }
        setIsPlaying(false);
        return;
      }

      const sound = AMBIENT_SOUNDS.find(s => s.id === deepFocusSettings.ambientSound);
      if (!sound?.url) return;

      let audio = audioRef.current;

      if (currentUrlRef.current !== sound.url) {
        if (audio) {
          audio.pause();
        }
        audio = new Audio(sound.url);
        audioRef.current = audio;
        currentUrlRef.current = sound.url;
      }

      if (audio) {
        audio.loop = deepFocusSettings.ambientLoop;
        audio.volume = deepFocusSettings.ambientVolume;
        
        if (isPlaying) {
          try {
            await audio.play();
          } catch (e) {
            console.warn("Ambient audio play failed, waiting for user interaction:", e);
            // If it fails, we keep isPlaying true so it tries again on next render or interaction
          }
        } else {
          audio.pause();
        }
      }
    };

    handleAudio();
  }, [deepFocusSettings.ambientSound, deepFocusSettings.ambientLoop, deepFocusSettings.ambientVolume, isPlaying]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = "";
        audioRef.current = null;
      }
    };
  }, []);

  const currentSound = AMBIENT_SOUNDS.find(s => s.id === deepFocusSettings.ambientSound) || AMBIENT_SOUNDS[0];

  return (
    <div className="flex items-center gap-2 relative">
      <div className="flex items-center gap-1 bg-zinc-900/50 backdrop-blur-xl p-1 rounded-2xl border border-white/5 shadow-2xl">
        <button
          onClick={() => setShowSettings(!showSettings)}
          className={cn(
            "flex items-center gap-2 px-3 py-2 rounded-xl transition-all",
            deepFocusSettings.ambientSound !== 'none' ? "bg-blue-600/10 text-blue-400" : "text-zinc-500 hover:text-zinc-300"
          )}
        >
          <currentSound.icon className="w-4 h-4" />
          <span className="text-[10px] font-black uppercase tracking-widest">{currentSound.label}</span>
        </button>

        {deepFocusSettings.ambientSound !== 'none' && (
          <>
            <div className="w-px h-4 bg-zinc-800 mx-1" />
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className={cn(
                "p-2 rounded-xl transition-all select-none",
                isPlaying ? "text-blue-400 bg-blue-400/5" : "text-zinc-600 hover:text-zinc-400"
              )}
            >
              {isPlaying ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </>
        )}
      </div>

      <AnimatePresence>
        {showSettings && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowSettings(false)}
              className="fixed inset-0 z-40"
            />
            <motion.div 
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="absolute top-full right-0 mt-3 p-3 bg-zinc-900 border border-white/10 rounded-3xl shadow-2xl z-50 w-64 space-y-3 backdrop-blur-2xl"
            >
              <div className="flex items-center justify-between px-2 py-1">
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">Ambient Library</span>
                <button onClick={() => setShowSettings(false)} className="text-zinc-600 hover:text-white"><X className="w-3 h-3" /></button>
              </div>

              <div className="grid grid-cols-1 gap-1">
                {AMBIENT_SOUNDS.map(s => (
                  <button
                    key={s.id}
                    onClick={() => {
                      updateDeepFocusSettings({ ambientSound: s.id });
                      if (s.id !== 'none') setIsPlaying(true);
                      else setIsPlaying(false);
                    }}
                    className={cn(
                      "flex items-center justify-between w-full p-2.5 rounded-2xl transition-all group",
                      deepFocusSettings.ambientSound === s.id 
                        ? "bg-blue-600 text-white shadow-xl shadow-blue-500/20" 
                        : "text-zinc-400 hover:bg-white/5 hover:text-white"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "p-2 rounded-xl transition-colors",
                        deepFocusSettings.ambientSound === s.id ? "bg-white/20" : "bg-zinc-800 group-hover:bg-zinc-700"
                      )}>
                        <s.icon className="w-4 h-4" />
                      </div>
                      <span className="text-[10px] font-black uppercase tracking-widest">{s.label}</span>
                    </div>
                    {deepFocusSettings.ambientSound === s.id && (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                ))}
              </div>

              {deepFocusSettings.ambientSound !== 'none' && (
                <div className="pt-2 border-t border-white/5 space-y-3 px-2">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-widest text-zinc-500">
                      <div className="flex items-center gap-2">
                        {deepFocusSettings.ambientVolume > 0.5 ? <Volume2 className="w-3 h-3" /> : <Volume1 className="w-3 h-3" />}
                        <span>Active Volume</span>
                      </div>
                      <span>{Math.round(deepFocusSettings.ambientVolume * 100)}%</span>
                    </div>
                    <input 
                      type="range" 
                      min="0" 
                      max="1" 
                      step="0.01" 
                      value={deepFocusSettings.ambientVolume}
                      onChange={(e) => updateDeepFocusSettings({ ambientVolume: parseFloat(e.target.value) })}
                      className="w-full accent-blue-500 h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer"
                    />
                  </div>

                  <button
                    onClick={() => updateDeepFocusSettings({ ambientLoop: !deepFocusSettings.ambientLoop })}
                    className={cn(
                      "w-full flex items-center justify-between p-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all",
                      deepFocusSettings.ambientLoop ? "text-blue-400 bg-blue-400/5" : "text-zinc-600 hover:text-zinc-400"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <Repeat className="w-3 h-3" />
                      <span>Neural Loop</span>
                    </div>
                    <span>{deepFocusSettings.ambientLoop ? 'ON' : 'OFF'}</span>
                  </button>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export const DeepFocusView: React.FC = () => {
  const { 
    mode, 
    setMode, 
    theme,
    setTheme,
    deepFocusSettings, 
    dyslexiaSettings,
    updateDeepFocusSettings, 
    nextUnit,
    prevUnit,
    units, 
    currentUnitIndex,
    notes,
    timer,
    startTimer,
    stopTimer,
    activeTinyStep,
    setActiveTinyStep,
    setActiveTab,
    updateLearningUnit,
    generateQuizAction,
    generateFlashcardsAction,
    activeQuizId,
    setActiveQuizId,
    activeFlashcardsId,
    setActiveFlashcardsId
  } = useCognitiveSystem();
  useAuth();

  const sessionStartTimeRef = useRef<number | null>(null);
  const [displayStartTime] = useState<string>(() => {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  });
  const [sessionDurationMinutes, setSessionDurationMinutes] = useState(0);
  const [showSummary, setShowSummary] = useState(false);

  useEffect(() => {
    sessionStartTimeRef.current = Date.now();
  }, []);

  useEffect(() => {
    if (showSummary && sessionStartTimeRef.current) {
      setSessionDurationMinutes(Math.floor((Date.now() - sessionStartTimeRef.current) / 60000));
    }
  }, [showSummary]);

  const [goalInput, setGoalInput] = useState(deepFocusSettings.anchorGoal);
  const [isEditingGoal, setIsEditingGoal] = useState(!deepFocusSettings.anchorGoal);
  const [isDrifting, setIsDrifting] = useState(false);
  const [isSimplifying, setIsSimplifying] = useState(false);
  const [isSimplified, setIsSimplified] = useState(false);

  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [isGeneratingFlashcards, setIsGeneratingFlashcards] = useState(false);

  const activeUnit = units[currentUnitIndex];
  const activeNote = notes.find(n => n.id === activeUnit?.id);
  
  const handleGenerateFlashcards = async () => {
    if (!activeUnit) return;
    if (activeUnit.flashcards && activeUnit.flashcards.length > 0) {
      setActiveFlashcardsId(activeUnit.id);
    } else {
      setIsGeneratingFlashcards(true);
      try {
        await generateFlashcardsAction(activeUnit.id);
        setActiveFlashcardsId(activeUnit.id);
      } finally {
        setIsGeneratingFlashcards(false);
      }
    }
  };

  const handleGenerateQuiz = async () => {
    if (!activeUnit) return;
    if (activeUnit.quiz && activeUnit.quiz.length > 0) {
      setActiveQuizId(activeUnit.id);
    } else {
      setIsGeneratingQuiz(true);
      try {
        await generateQuizAction(activeUnit.id);
        setActiveQuizId(activeUnit.id);
      } finally {
        setIsGeneratingQuiz(false);
      }
    }
  };

  const MarkdownComponents = React.useMemo(() => {
    const wrapWithBionic = (children: React.ReactNode) => {
      if (mode !== 'adhd') return children;
      
      const process = (node: React.ReactNode): React.ReactNode => {
        if (typeof node === 'string') return <BionicText text={node} />;
        if (Array.isArray(node)) return node.map(process);
        if (React.isValidElement(node)) {
          return React.cloneElement(node as React.ReactElement<{ children: React.ReactNode }>, {
            children: React.Children.map((node.props as { children: React.ReactNode }).children, process)
          });
        }
        return node;
      };
      
      return React.Children.map(children, process);
    };

    return {
      p: ({ children }: { children: React.ReactNode }) => (
        <p className={cn(mode === 'adhd' && "font-medium text-zinc-100 mb-4")}>
          {wrapWithBionic(children)}
        </p>
      ),
      li: ({ children }: { children: React.ReactNode }) => (
        <li className={cn(mode === 'adhd' && "font-medium text-zinc-100 mb-2")}>
          {wrapWithBionic(children)}
        </li>
      ),
      h1: ({ children }: { children: React.ReactNode }) => (
        <h1 className={cn("font-black mb-6 uppercase tracking-tighter text-3xl", mode === 'adhd' && "text-white")}>
          {wrapWithBionic(children)}
        </h1>
      ),
      h2: ({ children }: { children: React.ReactNode }) => (
        <h2 className={cn("font-black mb-4 uppercase tracking-tighter text-2xl", mode === 'adhd' && "text-white")}>
          {wrapWithBionic(children)}
        </h2>
      ),
      h3: ({ children }: { children: React.ReactNode }) => (
        <h3 className={cn("font-bold mb-3 uppercase tracking-tighter text-xl", mode === 'adhd' && "text-white")}>
          {wrapWithBionic(children)}
        </h3>
      ),
    };
  }, [mode]);

  // Drift Detection Logic
  useEffect(() => {
    if (!deepFocusSettings.driftDetection) return;
    
    let driftTimeout: NodeJS.Timeout;
    const handleActivity = () => {
      setIsDrifting(false);
      clearTimeout(driftTimeout);
      driftTimeout = setTimeout(() => {
        setIsDrifting(true);
      }, 120000); // 2 minutes of absolute silence
    };

    window.addEventListener('mousemove', handleActivity);
    window.addEventListener('keydown', handleActivity);
    handleActivity();

    return () => {
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      clearTimeout(driftTimeout);
    };
  }, [deepFocusSettings.driftDetection]);

  // Load tiny step instantly on focus start
  useEffect(() => {
    if (activeUnit && !activeTinyStep) {
      getFirstTinyStep(activeUnit.content).then(step => {
        setActiveTinyStep(step);
      });
    }
  }, [activeUnit, activeTinyStep, setActiveTinyStep]);

  // TTS cleanup on unmount
  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
      const currentAudio = ttsAudioRef.current;
      if (currentAudio) {
        currentAudio.pause();
        (ttsAudioRef as any).current = null;
      }
    };
  }, []);

  const handleSimplify = async () => {
    if (!activeUnit) return;
    
    // 1. Immediate toggle if we already have the simplified version
    if (activeUnit.simplifiedContent) {
      setIsSimplified(!isSimplified);
      return;
    }

    // 2. Fetch and cache
    setIsSimplifying(true);
    try {
      const result = await optimizeNoteContent(activeUnit.content, 'simplify');
      updateLearningUnit(activeUnit.id, { simplifiedContent: result.optimizedContent });
      setIsSimplified(true);
    } catch (e) {
      console.error("Deep Focus Simplify Error:", e);
    } finally {
      setIsSimplifying(false);
    }
  };

  const displayContent = isSimplified && activeUnit?.simplifiedContent 
    ? activeUnit.simplifiedContent 
    : activeUnit?.content || "";

  const handleExit = () => {
    setShowSummary(true);
  };

  const confirmExit = () => {
    setMode('standard');
    setShowSummary(false);
  };

  const formats = [
    { label: '10 min', value: 10 * 60 },
    { label: '25 min', value: 25 * 60 },
    { label: '50 min', value: 50 * 60 },
  ];

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const [isTTSPlaying, setIsTTSPlaying] = useState(false);
  const speakingRef = useRef<boolean>(false);
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);

  const toggleTTS = async () => {
    if (!activeUnit) return;
    
    // 1. Always stop current speech/audio immediately
    window.speechSynthesis.cancel();
    const currentAudio = ttsAudioRef.current;
    if (currentAudio) {
      currentAudio.pause();
      // No manual ref nullification to satisfy linter immutability rules
    }

    // 2. Toggling off
    if (speakingRef.current) {
      setIsTTSPlaying(false);
      speakingRef.current = false;
      return;
    }

    const cleanText = sanitizeForSpeech(activeUnit.content);
    setIsTTSPlaying(true);
    speakingRef.current = true;
    
    // 3. Quick Browser TTS for immediate response
    const utterance = new SpeechSynthesisUtterance(cleanText);
    if (mode === 'dyslexia') utterance.rate = dyslexiaSettings.ttsSpeed;

    utterance.onstart = () => {
      // Ensure we haven't toggled off 
      if (!speakingRef.current) window.speechSynthesis.cancel();
    };

    utterance.onend = () => {
      // Only clear if Gemini hasn't taken over
      if (!ttsAudioRef.current && speakingRef.current) {
        setIsTTSPlaying(false);
        speakingRef.current = false;
      }
    };
    utterance.onerror = () => {
      setIsTTSPlaying(false);
      speakingRef.current = false;
    };
    
    window.speechSynthesis.speak(utterance);
    
    // 4. Attempt higher quality Gemini TTS in background
    try {
      const { generateSpeech } = await import('../lib/gemini');
      const blob = await generateSpeech(cleanText);
      
      // Check if still supposed to be playing
      if (blob && speakingRef.current) {
        window.speechSynthesis.cancel();
        
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        (ttsAudioRef as any).current = audio;
        if (mode === 'dyslexia') audio.playbackRate = dyslexiaSettings.ttsSpeed;
        
        audio.onended = () => {
          setIsTTSPlaying(false);
          speakingRef.current = false;
          (ttsAudioRef as any).current = null;
          URL.revokeObjectURL(url);
        };

        const playPromise = audio.play();
        if (playPromise !== undefined) {
          playPromise.catch(e => {
            if (e.name !== 'AbortError') console.error("TTS play failed:", e);
          });
        }
      }
    } catch (e) {
      console.error("High-quality TTS failed, sticking with browser:", e);
    }
  };

  const progress = timer.initialSeconds > 0 ? (timer.seconds / timer.initialSeconds) * 100 : 0;

  return (
    <div className={cn(
      "fixed inset-0 z-50 flex flex-col overflow-hidden transition-colors duration-700",
      theme === 'dark' ? "bg-zinc-950 text-zinc-100" : "bg-white text-zinc-900 shadow-2xl",
      mode === 'dyslexia' && dyslexiaSettings.fontSelection === 'open-dyslexic' && "font-open-dyslexic",
      mode === 'dyslexia' && dyslexiaSettings.fontSelection === 'lexend' && "font-lexend"
    )}>
      {/* Background Ambience UI */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className={cn(
          "absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full blur-[120px]",
          theme === 'dark' ? "bg-blue-500/5" : "bg-blue-500/10"
        )} />
        <div className={cn(
          "absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full blur-[120px]",
          theme === 'dark' ? "bg-purple-500/5" : "bg-purple-500/10"
        )} />
      </div>

      {/* Header / Focus Anchor */}
      <header className={cn(
        "relative z-10 p-6 flex items-center justify-between border-b transition-colors",
        theme === 'dark' ? "border-white/5 bg-zinc-950/20" : "border-zinc-200 bg-white/40 backdrop-blur-md"
      )}>
        <div className="flex items-center gap-6">
          <button 
            onClick={handleExit}
            className="p-2 hover:bg-white/5 rounded-xl transition-all text-zinc-500 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
          
          <div className="flex items-center gap-3">
            <Target className="w-4 h-4 text-blue-500" />
            <div className="flex flex-col">
              {isEditingGoal ? (
                <input 
                  autoFocus
                  value={goalInput}
                  onChange={(e) => setGoalInput(e.target.value)}
                  onBlur={() => {
                    updateDeepFocusSettings({ anchorGoal: goalInput });
                    setIsEditingGoal(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      updateDeepFocusSettings({ anchorGoal: goalInput });
                      setIsEditingGoal(false);
                    }
                  }}
                  placeholder="What is your focus anchor?"
                  className={cn(
                    "bg-transparent border-b outline-none text-sm font-bold w-64 transition-colors",
                    theme === 'dark' ? "border-blue-500/5 placeholder:text-zinc-700 text-white" : "border-blue-500/20 placeholder:text-zinc-400 text-zinc-900"
                  )}
                />
              ) : (
                <button 
                  onClick={() => setIsEditingGoal(true)}
                  className={cn(
                    "text-sm font-black uppercase tracking-widest transition-all text-left",
                    theme === 'dark' ? "text-zinc-100 hover:text-blue-400" : "text-zinc-900 hover:text-blue-600"
                  )}
                >
                  {deepFocusSettings.anchorGoal || 'Set a Focus Anchor'}
                </button>
              )}
              {activeTinyStep && (
                <span className="text-[10px] text-blue-500 font-bold uppercase tracking-tighter mt-0.5">
                  Next: {activeTinyStep}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button 
            disabled={!activeUnit || isGeneratingFlashcards || (activeNote?.status === 'optimizing')}
            onClick={handleGenerateFlashcards}
            className={cn(
               "flex items-center gap-2 px-3 py-2 rounded-xl border transition-all text-[10px] font-black uppercase tracking-widest",
               activeUnit?.flashcards && activeUnit.flashcards.length > 0 ? "bg-purple-500/10 border-purple-500/20 text-purple-500" : (theme === 'dark' ? "bg-zinc-900/50 border-white/5 text-zinc-500" : "bg-zinc-100 border-zinc-200 text-zinc-500"),
               isGeneratingFlashcards && "animate-pulse opacity-70"
            )}
            title={activeUnit?.flashcards ? "View Flashcards" : "Generate Flashcards"}
          >
            {isGeneratingFlashcards ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LayoutGrid className="w-3.5 h-3.5" />}
            <span>{isGeneratingFlashcards ? 'Generating...' : 'Flashcards'}</span>
          </button>

          <button 
            disabled={!activeUnit || isGeneratingQuiz || (activeNote?.status === 'optimizing')}
            onClick={handleGenerateQuiz}
            className={cn(
               "flex items-center gap-2 px-3 py-2 rounded-xl border transition-all text-[10px] font-black uppercase tracking-widest",
               activeUnit?.quiz && activeUnit.quiz.length > 0 ? "bg-orange-500/10 border-orange-500/20 text-orange-500" : (theme === 'dark' ? "bg-zinc-900/50 border-white/5 text-zinc-500" : "bg-zinc-100 border-zinc-200 text-zinc-500"),
               isGeneratingQuiz && "animate-pulse opacity-70"
            )}
            title={activeUnit?.quiz ? "Start Quiz" : "Generate Quiz"}
          >
            {isGeneratingQuiz ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <HelpCircle className="w-3.5 h-3.5" />}
            <span>{isGeneratingQuiz ? 'Generating...' : 'Quiz'}</span>
          </button>

          <div className={cn("h-4 w-px transition-colors", theme === 'dark' ? "bg-zinc-800" : "bg-zinc-200")} />

          <button 
            onClick={() => updateDeepFocusSettings({ isSilentProtocol: !deepFocusSettings.isSilentProtocol })}
            className={cn(
              "flex items-center gap-2 px-3 py-2 rounded-xl border transition-all text-[10px] font-black uppercase tracking-widest",
              deepFocusSettings.isSilentProtocol 
                ? "bg-red-500/10 border-red-500/20 text-red-500" 
                : (theme === 'dark' ? "bg-zinc-900/50 border-white/5 text-zinc-500 hover:text-zinc-300" : "bg-zinc-100 border-zinc-200 text-zinc-500 hover:text-zinc-900")
            )}
            title="Silent Protocol (Disable All Notifications)"
          >
            {deepFocusSettings.isSilentProtocol ? <BellOff className="w-3.5 h-3.5" /> : <BellRing className="w-3.5 h-3.5" />}
            <span>Silent Protocol</span>
          </button>
          <div className={cn("h-4 w-px transition-colors", theme === 'dark' ? "bg-zinc-800" : "bg-zinc-200")} />
          <AmbientControls />
          <div className={cn("h-4 w-px transition-colors", theme === 'dark' ? "bg-zinc-800" : "bg-zinc-200")} />
          <div className="flex items-center gap-3">
            <button 
              onClick={() => {
                setActiveTab('profile');
                setMode('standard');
              }}
              className={cn(
                "p-2 rounded-lg border transition-all",
                theme === 'dark' ? "border-white/5 text-zinc-400 hover:text-white hover:bg-white/5" : "border-zinc-200 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100"
              )}
              title="Profile"
            >
              <User className="w-4 h-4" />
            </button>
            <button 
              onClick={() => firebaseLogout()}
              className={cn(
                "p-2 rounded-lg border transition-all",
                theme === 'dark' ? "border-white/5 text-zinc-400 hover:text-red-400 hover:bg-white/5" : "border-zinc-200 text-zinc-600 hover:text-red-600 hover:bg-red-50"
              )}
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className={cn(
                "p-2 rounded-lg border transition-all",
                theme === 'dark' ? "border-white/5 text-zinc-400 hover:text-blue-400 hover:bg-white/5" : "border-zinc-200 text-zinc-600 hover:text-blue-600 hover:bg-zinc-100"
              )}
              title={theme === 'dark' ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
          <div className={cn("h-4 w-px transition-colors", theme === 'dark' ? "bg-zinc-800" : "bg-zinc-200")} />
          <div className="flex items-center gap-3">
             <div className="flex gap-1 text-[10px] font-black uppercase tracking-tighter text-zinc-500">
               {formats.map(f => (
                 <button 
                   key={f.value}
                   onClick={() => startTimer(f.value)}
                   className={cn("px-2 py-1 rounded transition-all", theme === 'dark' ? "hover:bg-white/5 hover:text-white" : "hover:bg-zinc-100 hover:text-zinc-900")}
                 >
                   {f.label}
                 </button>
               ))}
             </div>
          </div>
        </div>
      </header>

      {/* Drift Nudge */}
      <AnimatePresence>
        {isDrifting && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 50 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 50 }}
            className="fixed bottom-32 left-1/2 -translate-x-1/2 z-[60] bg-blue-600 p-4 px-8 rounded-full shadow-2xl flex items-center gap-4"
          >
            <Target className="w-5 h-5 text-white animate-bounce" />
            <span className="text-sm font-black uppercase tracking-widest text-white">Still on track?</span>
            <button 
              onClick={() => setIsDrifting(false)}
              className="p-1 px-3 bg-white/20 hover:bg-white/30 rounded-lg text-xs font-bold text-white transition-all uppercase"
            >
              Resume
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Focus Area */}
      <main className="relative flex-1 overflow-y-auto custom-scrollbar flex justify-center py-20 px-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-3xl w-full space-y-12"
        >
          {activeUnit ? (
            <>
              <div className="space-y-4">
                 <h1 className={cn(
                    "text-5xl font-black uppercase tracking-tighter leading-none transition-colors",
                    theme === 'dark' ? "text-white/90" : "text-zinc-900"
                  )}>
                   {activeUnit.title}
                 </h1>
                 <div className="flex items-center gap-4 text-zinc-600 font-mono text-xs">
                    <span>{activeUnit.format.toUpperCase()}</span>
                     <span>•</span>
                     <span>SESSION START: {displayStartTime}</span>
                     <span>•</span>
                    <button 
                       onClick={toggleTTS}
                       className={cn(
                         "flex items-center gap-2 px-2 py-1 rounded hover:bg-white/5 transition-all outline-none",
                         isTTSPlaying ? "text-blue-400" : "text-zinc-600 hover:text-zinc-400"
                       )}
                    >
                      {isTTSPlaying ? <VolumeX className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{isTTSPlaying ? "STOP READING" : "READ ALOUD"}</span>
                    </button>
                    <span>•</span>
                    <button 
                       onClick={handleSimplify}
                       className={cn(
                         "flex items-center gap-2 px-2 py-1 rounded hover:bg-white/5 transition-all outline-none",
                         isSimplified ? "text-blue-400" : "text-zinc-600 hover:text-zinc-400"
                       )}
                    >
                      <Sparkles className={cn("w-3.5 h-3.5", isSimplifying && "animate-spin")} />
                      <span>{isSimplified ? "SHOW ORIGINAL" : "SIMPLIFY"}</span>
                    </button>
                 </div>
              </div>

              <div className={cn(
                "markdown-body prose max-w-none text-xl leading-relaxed selection:bg-blue-500/30 transition-colors duration-700",
                theme === 'dark' ? "prose-invert text-zinc-400" : "text-zinc-700"
              )}>
                <Markdown components={MarkdownComponents}>{displayContent}</Markdown>
              </div>

              {/* Navigation Controls in Deep Focus */}
              <div className="flex items-center justify-between pt-12 border-t border-white/5">
                <button
                  onClick={() => {
                    prevUnit();
                    window.scrollTo(0, 0);
                  }}
                  disabled={currentUnitIndex === 0}
                  className={cn(
                    "flex items-center gap-2 px-6 py-3 rounded-2xl transition-all disabled:opacity-30",
                    theme === 'dark' ? "bg-zinc-900 border border-white/5 text-zinc-400 hover:text-white" : "bg-zinc-100 border border-zinc-200 text-zinc-600 hover:text-zinc-900"
                  )}
                >
                  <ChevronLeft className="w-5 h-5" />
                  <span className="font-bold uppercase text-xs">Previous</span>
                </button>

                <button
                  onClick={() => {
                    nextUnit();
                    window.scrollTo(0, 0);
                  }}
                  disabled={currentUnitIndex === units.length - 1}
                  className="group flex items-center gap-2 px-8 py-3 rounded-2xl bg-blue-500 text-white font-black uppercase text-xs hover:bg-blue-400 transition-all shadow-xl shadow-blue-500/20 disabled:opacity-30"
                >
                  <span>Next Unit</span>
                  <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </>
          ) : (
            <div className="h-[60vh] flex flex-col items-center justify-center text-center space-y-6">
               <AppLogo size="xl" className="shadow-white/5 border-white/10" />
               <div className="space-y-2">
                 <h2 className="text-2xl font-black uppercase tracking-tighter">Void Detected</h2>
                 <p className="text-zinc-500 max-w-xs text-sm">Select a note or unit from the library to anchor your deep focus session.</p>
               </div>
               <button 
                 onClick={confirmExit}
                 className="px-8 py-3 bg-white text-black font-black uppercase tracking-widest text-xs rounded-2xl hover:bg-zinc-200 transition-all"
               >
                 Return to Library
               </button>
            </div>
          )}
        </motion.div>
      </main>

      {/* Subtle Timer Bar */}
      {deepFocusSettings.showTimer && timer.active && (
        <div className="fixed bottom-0 left-0 right-0 h-1 bg-zinc-900 overflow-hidden">
          <motion.div 
            initial={{ width: '100%' }}
            animate={{ width: `${progress}%` }}
            className="h-full bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]"
          />
        </div>
      )}

      {/* Floating Timer Display */}
      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-4">
        <AnimatePresence>
          {deepFocusSettings.isSilentProtocol && (
            <motion.div 
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              className="px-4 py-1.5 bg-red-500/90 backdrop-blur-xl text-white rounded-full text-[9px] font-black uppercase tracking-[0.2em] flex items-center gap-2 shadow-xl"
            >
              <BellOff className="w-3 h-3" />
              <span>Silent Protocol Active</span>
            </motion.div>
          )}
        </AnimatePresence>

        {timer.active && (
          <motion.div 
             initial={{ scale: 0.9, opacity: 0 }}
             animate={{ scale: 1, opacity: 1 }}
             className={cn(
               "backdrop-blur-2xl border p-4 rounded-3xl flex items-center gap-6 shadow-2xl transition-colors duration-700",
               theme === 'dark' ? "bg-black/80 border-white/5" : "bg-white/80 border-zinc-200"
             )}
          >
             <div className="flex items-center gap-3">
               <Timer className="w-4 h-4 text-blue-500" />
               <span className={cn("text-xl font-mono font-black transition-colors", theme === 'dark' ? "text-white" : "text-zinc-900")}>{formatTime(timer.seconds)}</span>
             </div>
             <div className="flex items-center gap-2">
               <button 
                 onClick={stopTimer}
                 className="p-2 hover:bg-red-500/10 rounded-xl text-zinc-500 hover:text-red-400 transition-all"
               >
                 <X className="w-4 h-4" />
               </button>
             </div>
          </motion.div>
        )}
      </div>

      {/* Session Summary Modal */}
      <AnimatePresence>
        {showSummary && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 sm:p-12">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowSummary(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className={cn(
                "relative w-full max-w-xl p-10 rounded-[3rem] border shadow-2xl space-y-8 transition-colors duration-700",
                theme === 'dark' ? "bg-zinc-900 border-white/5" : "bg-white border-zinc-200"
              )}
            >
              <div className="text-center space-y-4">
                <div className="w-20 h-20 bg-blue-500/10 rounded-3xl flex items-center justify-center mx-auto mb-6">
                  <CheckCircle2 className="w-10 h-10 text-blue-500" />
                </div>
                <h2 className={cn("text-4xl font-black uppercase tracking-tighter transition-colors", theme === 'dark' ? "text-white" : "text-zinc-900")}>Session Complete</h2>
                <p className="text-zinc-500 text-sm font-bold uppercase tracking-widest">Reflection • Momentum • Progress</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className={cn(
                  "p-6 rounded-3xl border text-center transition-colors",
                  theme === 'dark' ? "bg-zinc-800/50 border-white/5 text-white" : "bg-zinc-50 border-zinc-100 text-zinc-900"
                )}>
                  <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-1">Time Invested</p>
                  <p className="text-2xl font-black">{sessionDurationMinutes}m</p>
                </div>
                <div className="bg-zinc-800/50 p-6 rounded-3xl border border-white/5 text-center">
                  <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-1">Focus Score</p>
                  <p className="text-2xl font-black text-blue-400">92%</p>
                </div>
              </div>

              <div className="space-y-3">
                <button 
                  onClick={confirmExit}
                  className="w-full py-5 bg-white text-black font-black uppercase tracking-widest text-xs rounded-2xl hover:bg-zinc-200 transition-all shadow-xl shadow-white/5"
                >
                  End Session & Save
                </button>
                <button 
                  onClick={() => setShowSummary(false)}
                  className="w-full py-5 bg-zinc-800 text-white font-black uppercase tracking-widest text-xs rounded-2xl hover:bg-zinc-700 transition-all"
                >
                  Return to Focus
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Overlays */}
      {activeQuizId && (
        <QuizOverlay 
          quiz={activeUnit?.id === activeQuizId ? activeUnit.quiz || [] : notes.find(n => n.id === activeQuizId)?.quiz || []}
          theme={theme}
          onClose={() => setActiveQuizId(null)}
        />
      )}

      {activeFlashcardsId && (
        <FlashcardOverlay 
          flashcards={activeUnit?.id === activeFlashcardsId ? activeUnit.flashcards || [] : notes.find(n => n.id === activeFlashcardsId)?.flashcards || []}
          theme={theme}
          onClose={() => setActiveFlashcardsId(null)}
        />
      )}

    </div>
  );
};
