import React, { useState, useEffect, useRef } from 'react';
import { useCognitiveSystem } from '../lib/CognitiveProvider';
import { motion, AnimatePresence, useScroll, useSpring } from 'motion/react';
import { summarizeContent, optimizeNoteContent } from '../lib/gemini';
import { Sparkles, BookOpen, Play, VolumeX, Loader2 } from 'lucide-react';
import Markdown from 'react-markdown';
import { cn, sanitizeForSpeech } from '../lib/utils';
import { BionicText } from './BionicText';
import { DyslexiaControls } from './DyslexiaControls';

import { AIGeneratorModule } from './AIGeneratorModule';

export const ContentArea: React.FC = () => {
  const { 
    currentUnitIndex, 
    units, 
    mode, 
    theme, 
    focusLevel, 
    metrics, 
    updateMetrics,
    dyslexiaSettings,
    updateLearningUnit
  } = useCognitiveSystem();

  const unit = units[currentUnitIndex];
  const [content, setContent] = useState(unit ? unit.content : "");
  const [prevUnitId, setPrevUnitId] = useState(unit?.id);

  if (unit?.id !== prevUnitId) {
    setPrevUnitId(unit?.id);
    setContent(unit?.content || "");
  }

  const [isSummarizing, setIsSummarizing] = useState(false);
  const [isSimplifying, setIsSimplifying] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const speakingRef = useRef<boolean>(false);
  const [isTTSLoading, setIsTTSLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  
  const wordCount = React.useMemo(() => content.split(/\s+/).filter(Boolean).length, [content]);
  const startTimeRef = React.useRef<number | null>(null);
  const [rulerY, setRulerY] = useState(0);
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  
  const { scrollYProgress } = useScroll({
    target: container ? { current: container } as React.RefObject<HTMLDivElement> : undefined,
    offset: ["start start", "end end"]
  });

  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  // Initialize start time on mount
  useEffect(() => {
    startTimeRef.current = Date.now();
  }, []);

  // Clean up TTS on unmount
  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  // Handle Reading Ruler Position
  useEffect(() => {
    if (!dyslexiaSettings.readingRuler) return;

    const handleMouseMove = (e: MouseEvent) => {
      setRulerY(e.clientY);
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [dyslexiaSettings.readingRuler]);

  const handleSimplify = async () => {
    if (!unit) return;
    
    // 1. Toggle back if already simplified
    if (content !== unit.content) {
      setContent(unit.content);
      return;
    }

    // 2. Check cache first for "immediate" satisfaction
    if (unit.simplifiedContent) {
      setContent(unit.simplifiedContent);
      return;
    }

    // 3. Fallback to AI generation
    setIsSimplifying(true);
    try {
      const result = await optimizeNoteContent(unit.content, 'simplify');
      setContent(result.optimizedContent);
      // Cache it for immediate retrieval next time
      updateLearningUnit(unit.id, { simplifiedContent: result.optimizedContent });
    } catch (e) {
      console.error("Simplification error:", e);
    } finally {
      setIsSimplifying(false);
    }
  };

  const isSimplified = unit ? content !== unit.content : false;

  const handleTTS = async () => {
    if (!content) return;
    
    // 1. Always stop current speech and browser TTS immediately
    window.speechSynthesis.cancel();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    // 2. Toggling off if already speaking
    if (speakingRef.current) {
      setIsSpeaking(false);
      speakingRef.current = false;
      setIsTTSLoading(false);
      return;
    }

    const cleanText = sanitizeForSpeech(content);
    setIsSpeaking(true);
    speakingRef.current = true;
    
    // 3. IMMEDIATE Browser TTS Response
    const utterance = new SpeechSynthesisUtterance(cleanText);
    if (mode === 'dyslexia') utterance.rate = dyslexiaSettings.ttsSpeed;
    
    utterance.onstart = () => {
      // Ensure we haven't toggled off 
      if (!speakingRef.current) window.speechSynthesis.cancel();
    };

    utterance.onend = () => {
       // Only clear if Gemini hasn't taken over and we're still supposed to be speaking
       if (!audioRef.current && speakingRef.current) {
         setIsSpeaking(false);
         speakingRef.current = false;
       }
    };
    utterance.onerror = () => {
      if (!audioRef.current) {
        setIsSpeaking(false);
        speakingRef.current = false;
        setIsTTSLoading(false);
      }
    };
    
    window.speechSynthesis.speak(utterance);

    // 4. Background High-Quality Fetching
    setIsTTSLoading(true);
    try {
      const { generateSpeech } = await import('../lib/gemini');
      const blob = await generateSpeech(cleanText);
      
      // Check if user hasn't toggled off while fetching
      if (blob && speakingRef.current) {
        window.speechSynthesis.cancel();
        
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audioRef.current = audio;
        if (mode === 'dyslexia') audio.playbackRate = dyslexiaSettings.ttsSpeed;
        
        audio.onended = () => {
          setIsSpeaking(false);
          speakingRef.current = false;
          URL.revokeObjectURL(url);
          audioRef.current = null;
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
    } finally {
      setIsTTSLoading(false);
    }
  };

  // Track Reading Speed (WPM)
  useEffect(() => {
    const handleScroll = () => {
      if (!wordCount || !startTimeRef.current) return;
      const duration = (Date.now() - startTimeRef.current) / 60000; // minutes
      if (duration > 0.05) { 
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const progress = Math.min(1, window.scrollY / (docHeight || 1));
        const wordsRead = wordCount * progress;
        const currentWpm = Math.round(wordsRead / duration);
        
        updateMetrics({ 
          wpm: Math.max(10, currentWpm)
        });
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [wordCount, updateMetrics]);

  // Update dwell time independently
  useEffect(() => {
    const interval = setInterval(() => {
      updateMetrics({ dwellTime: metrics.dwellTime + 1000 });
    }, 1000);
    return () => clearInterval(interval);
  }, [updateMetrics, metrics.dwellTime]);

  // Summarize if fatigue is detected
  useEffect(() => {
    async function adapt() {
      if (!unit) return;
      if (focusLevel === 'fatigued' && content.length > 200) {
        setIsSummarizing(true);
        const summarized = await summarizeContent(unit.content, 'concise');
        setContent(summarized);
        setIsSummarizing(false);
      } else if (focusLevel === 'high') {
        setContent(unit.content);
      }
    }
    adapt();
  }, [focusLevel, unit, content.length]);

  // Dyslexia Mode style computation
  const getDyslexiaStyles = () => {
    if (mode !== 'dyslexia') return {};
    return {
      fontFamily: dyslexiaSettings.fontSelection === 'open-dyslexic' ? 'OpenDyslexic, sans-serif' : 
                   dyslexiaSettings.fontSelection === 'lexend' ? 'Lexend, sans-serif' : 'inherit',
      letterSpacing: `${dyslexiaSettings.letterSpacing}em`,
      lineHeight: dyslexiaSettings.lineSpacing,
      fontSize: `${dyslexiaSettings.fontSize}px`,
    };
  };

  const bodyStyle = getDyslexiaStyles();

  const backgroundTintStyle = mode === 'dyslexia' && dyslexiaSettings.backgroundTint !== 'none' ? {
    cream: theme === 'dark' ? 'bg-[#3b3a2f] text-[#fefce8]' : 'bg-[#fffdec] text-zinc-900',
    blue: theme === 'dark' ? 'bg-[#0f172a] text-[#f0f9ff]' : 'bg-[#f0f9ff] text-zinc-900',
    sepia: theme === 'dark' ? 'bg-[#2a241e] text-[#faf7f2]' : 'bg-[#fdf6e3] text-zinc-900',
    none: ''
  }[dyslexiaSettings.backgroundTint] : '';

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
        <p 
          style={mode === 'dyslexia' ? { fontSize: 'inherit', lineHeight: 'inherit' } : {}}
          className={cn(
            "mb-6", 
            mode === 'dyslexia' && dyslexiaSettings.fontSelection === 'open-dyslexic' && "font-open-dyslexic font-bold", 
            mode === 'dyslexia' && dyslexiaSettings.fontSelection === 'lexend' && "font-lexend", 
            mode === 'adhd' && "font-medium text-zinc-900 leading-relaxed"
          )}
        >
          {wrapWithBionic(children)}
        </p>
      ),
      li: ({ children }: { children: React.ReactNode }) => (
        <li 
          style={mode === 'dyslexia' ? { fontSize: 'inherit', lineHeight: 'inherit' } : {}}
          className={cn(
            "mb-3", 
            mode === 'dyslexia' && dyslexiaSettings.fontSelection === 'open-dyslexic' && "font-open-dyslexic font-bold", 
            mode === 'dyslexia' && dyslexiaSettings.fontSelection === 'lexend' && "font-lexend", 
            mode === 'adhd' && "font-medium text-zinc-900 leading-relaxed"
          )}
        >
          {wrapWithBionic(children)}
        </li>
      ),
      h1: ({ children }: { children: React.ReactNode }) => {
        const scale = mode === 'dyslexia' ? (dyslexiaSettings.fontSize / 18) : 1;
        return (
          <h1 
            style={mode === 'dyslexia' ? { fontSize: `${Math.round(26 * scale)}px`, lineHeight: 1.2 } : {}}
            className={cn(
              "font-black mb-6 uppercase tracking-tight", 
              mode === 'dyslexia' && dyslexiaSettings.fontSelection === 'open-dyslexic' && "font-open-dyslexic font-bold tracking-normal",
              mode === 'dyslexia' && dyslexiaSettings.fontSelection === 'lexend' && "font-lexend tracking-normal",
              mode !== 'dyslexia' && "text-3xl"
            )}
          >
            {wrapWithBionic(children)}
          </h1>
        );
      },
      h2: ({ children }: { children: React.ReactNode }) => {
        const scale = mode === 'dyslexia' ? (dyslexiaSettings.fontSize / 18) : 1;
        return (
          <h2 
            style={mode === 'dyslexia' ? { fontSize: `${Math.round(22 * scale)}px`, lineHeight: 1.2 } : {}}
            className={cn(
              "font-black mb-4 uppercase tracking-tight", 
              mode === 'dyslexia' && dyslexiaSettings.fontSelection === 'open-dyslexic' && "font-open-dyslexic font-bold tracking-normal",
              mode === 'dyslexia' && dyslexiaSettings.fontSelection === 'lexend' && "font-lexend tracking-normal",
              mode !== 'dyslexia' && "text-2xl"
            )}
          >
            {wrapWithBionic(children)}
          </h2>
        );
      },
      h3: ({ children }: { children: React.ReactNode }) => {
        const scale = mode === 'dyslexia' ? (dyslexiaSettings.fontSize / 18) : 1;
        return (
          <h3 
            style={mode === 'dyslexia' ? { fontSize: `${Math.round(18 * scale)}px`, lineHeight: 1.2 } : {}}
            className={cn(
              "font-bold mb-3 uppercase tracking-tight", 
              mode === 'dyslexia' && dyslexiaSettings.fontSelection === 'open-dyslexic' && "font-open-dyslexic font-bold tracking-normal",
              mode === 'dyslexia' && dyslexiaSettings.fontSelection === 'lexend' && "font-lexend tracking-normal",
              mode !== 'dyslexia' && "text-xl"
            )}
          >
            {wrapWithBionic(children)}
          </h3>
        );
      },
    };
  }, [mode, dyslexiaSettings.fontSelection, dyslexiaSettings.fontSize]);

  if (!unit) {
    return (
      <div 
        ref={setContainer}
        className={cn(
        "w-full max-w-4xl mx-auto min-h-[40vh] flex flex-col items-center justify-center p-12 rounded-[2.5rem] border-2 border-dashed transition-all",
        theme === 'dark' ? "bg-zinc-900/20 border-zinc-800" : "bg-zinc-50 border-zinc-200"
      )}>
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center space-y-4"
        >
          <div className="w-16 h-16 bg-blue-500/10 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <BookOpen className="text-blue-500 w-8 h-8" />
          </div>
          <h2 className={cn("text-2xl font-black uppercase tracking-tight", theme === 'dark' ? "text-white" : "text-zinc-900")}>SCRAS Workspace Empty</h2>
          <p className="text-zinc-500 text-sm max-w-xs mx-auto leading-relaxed">
            Your adaptive learning engine is ready. Upload study materials in the <span className="text-blue-500 font-bold">SCRAS Workspace</span> to begin.
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div 
      ref={setContainer}
      className={cn(
        "w-full max-w-4xl mx-auto min-h-[60vh] transition-all duration-700 p-8 rounded-3xl relative",
        backgroundTintStyle,
        theme === 'dark' ? (
          mode === 'adhd' ? "bg-zinc-100 shadow-2xl border-4 border-yellow-400 text-zinc-900" :
          mode === 'deep-focus' ? "bg-black text-zinc-400 border border-zinc-900" :
          (backgroundTintStyle ? "shadow-inner backdrop-blur-sm" : "bg-zinc-900 border border-zinc-800 text-zinc-300")
        ) : (
          mode === 'adhd' ? "bg-white shadow-2xl border-4 border-yellow-400 text-zinc-900" :
          mode === 'deep-focus' ? "bg-white text-zinc-600 border border-zinc-100" :
          (backgroundTintStyle ? "shadow-inner backdrop-blur-sm" : "bg-white border border-zinc-200 text-zinc-800 shadow-sm")
        )
      )}
    >
      {/* Progress Bar Top */}
      <motion.div 
        className="fixed top-0 left-0 right-0 h-1 bg-blue-600 origin-left z-[100]"
        style={{ scaleX }}
      />

      {/* Reading Ruler */}
      {mode === 'dyslexia' && dyslexiaSettings.readingRuler && (
        <motion.div 
          animate={{ y: rulerY - 24 }} 
          className="fixed left-0 right-0 h-12 bg-blue-500/20 border-y-2 border-blue-500/50 pointer-events-none z-50 backdrop-blur-[2px]"
          transition={{ type: "spring", damping: 30, stiffness: 300, mass: 0.5 }}
        />
      )}

      {mode === 'dyslexia' && <DyslexiaControls onSimplify={handleSimplify} isSimplifying={isSimplifying} isSimplified={isSimplified} />}
      
      <AnimatePresence mode="wait">
        <motion.div
          key={`${unit.id}-${mode}`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="space-y-8"
        >
          {/* Header Section */}
          <div className="flex items-center justify-between border-b border-zinc-700/50 pb-6">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-400">Unit {currentUnitIndex + 1}</span>
                {isSummarizing && (
                  <motion.span 
                    animate={{ opacity: [0.5, 1, 0.5] }}
                    transition={{ repeat: Infinity, duration: 1.5 }}
                    className="text-[10px] font-black uppercase bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded"
                  >
                    AI Distilling...
                  </motion.span>
                )}
              </div>
              <div className="flex items-center gap-4">
                <h1 className={cn(
                  "text-3xl md:text-4xl font-black uppercase tracking-tight transition-colors",
                  theme === 'dark' ? "text-zinc-100" : "text-zinc-900",
                  mode === 'adhd' && "text-zinc-900",
                  mode === 'dyslexia' && dyslexiaSettings.fontSelection === 'open-dyslexic' && "font-open-dyslexic font-bold tracking-normal",
                  mode === 'dyslexia' && dyslexiaSettings.fontSelection === 'lexend' && "font-lexend tracking-normal",
                  mode === 'deep-focus' && (theme === 'dark' ? "text-zinc-500" : "text-zinc-400")
                )}>
                  {unit.title}
                </h1>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={handleTTS}
                      className={cn(
                        "p-2 rounded-xl border transition-all flex items-center gap-2 px-3",
                        theme === 'dark' ? "bg-zinc-800 border-zinc-700 text-zinc-300" : "bg-white border-zinc-200 text-zinc-600",
                        isSpeaking && "border-blue-500/50 text-blue-500"
                      )}
                      title={isSpeaking ? "Stop Reading" : "Read Aloud"}
                    >
                      {isSpeaking ? (
                        isTTSLoading ? <Loader2 className="w-4 h-4 animate-spin text-blue-500" /> : <VolumeX className="w-4 h-4 text-blue-500" />
                      ) : (
                        <Play className="w-4 h-4" />
                      )}
                      <span className="text-[10px] font-black uppercase tracking-widest hidden sm:inline">
                        {isSpeaking ? "Stop" : "Read Aloud"}
                      </span>
                    </button>

                    <button 
                      onClick={handleSimplify}
                      disabled={isSimplifying}
                      className={cn(
                        "p-2 rounded-xl border transition-all disabled:opacity-50 flex items-center gap-2 px-3",
                        theme === 'dark' ? "bg-blue-500/10 border-blue-500/20 text-blue-400" : "bg-blue-50 border-blue-100 text-blue-600",
                        isSimplified && "bg-blue-500 text-white border-blue-600 shadow-md"
                      )}
                      title={isSimplified ? "Show Original" : "Simplify this unit"}
                    >
                      {isSimplifying ? <Sparkles className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                      <span className="text-[10px] font-black uppercase tracking-widest hidden sm:inline">
                        {isSimplified ? "Original" : "Simplify"}
                      </span>
                    </button>
                  </div>
              </div>
            </div>
            
            {mode !== 'dyslexia' && (
              <div className="hidden md:flex flex-col items-end">
                <span className="text-xs text-zinc-500 font-mono">{wordCount} words</span>
                <span className="text-xs text-zinc-500 font-mono">Est {Math.ceil(wordCount / 200)} min read</span>
              </div>
            )}
          </div>

          <AIGeneratorModule contentId={unit.id} content={content} unit={unit} />

          {/* Main Content Area */}
          <div 
            style={bodyStyle}
            className={cn(
              "selection:bg-blue-500/30 transition-colors markdown-body",
              mode === 'adhd' && "text-zinc-800 font-medium text-lg",
              mode === 'dyslexia' ? (backgroundTintStyle ? "text-inherit" : (theme === 'dark' ? "text-zinc-100" : "text-zinc-900")) :
              theme === 'dark' ? "text-zinc-300 text-lg" : "text-zinc-700 text-lg",
              mode === 'deep-focus' && "filter grayscale opacity-80"
            )}
          >
            <Markdown components={MarkdownComponents}>{content}</Markdown>
          </div>

          {/* Sources Section */}
          {unit.sources && unit.sources.length > 0 && (
            <div className={cn(
              "p-6 rounded-2xl transition-all border",
              theme === 'dark' ? "bg-zinc-800/50 border-zinc-700/50" : "bg-zinc-50 border-zinc-200"
            )}>
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="w-4 h-4 text-blue-500" />
                <h3 className="text-xs font-black uppercase tracking-widest text-zinc-500">External Reinforcement</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {unit.sources.map((source, i) => (
                  <a 
                    key={i}
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      "group p-3 rounded-xl border flex items-center gap-3 transition-all",
                      theme === 'dark' 
                        ? "bg-zinc-900 border-zinc-800 hover:border-blue-500" 
                        : "bg-white border-zinc-100 hover:border-blue-500 shadow-sm"
                    )}
                  >
                    <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center shrink-0 group-hover:bg-blue-500 transition-colors">
                      <BookOpen className="w-4 h-4 text-blue-500 group-hover:text-white" />
                    </div>
                    <div className="min-w-0">
                      <div className={cn(
                        "text-[10px] font-black uppercase tracking-tight truncate",
                        theme === 'dark' ? "text-zinc-100" : "text-zinc-900"
                      )}>
                        {source.title}
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
