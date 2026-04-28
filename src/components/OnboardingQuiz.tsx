import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useCognitiveSystem } from '../lib/CognitiveProvider';
import { CheckCircle2, AlertTriangle, Info, Sun, Moon, LogOut, User, ChevronLeft } from 'lucide-react';
import { AdaptiveMode } from '../types';
import { cn } from '../lib/utils';
import { db, handleFirestoreError, logout as firebaseLogout } from '../lib/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { useAuth } from './AuthContext';
import { AppLogo } from './AppLogo';

interface Question {
  id: string;
  category: string;
  text: string;
  options: { text: string; value: string; weight: Partial<Record<AdaptiveMode, number>> }[];
}

const QUESTIONS: Question[] = [
  {
    id: 'direct_selection',
    category: 'Manual Profiling',
    text: "Which of the following best describes your primary cognitive processing style or neurotype?",
    options: [
      { text: "ADHD (Difficulty with focus/executive function)", value: 'adhd', weight: { adhd: 10 } },
      { text: "Dyslexia (Specific reading/decoding needs)", value: 'dyslexia', weight: { dyslexia: 10 } },
      { text: "Standard / Neurotypical", value: 'standard', weight: { standard: 10 } },
      { text: "Help me detect my profile (Take the diagnostic quiz)", value: 'quiz', weight: { standard: 0.1 } }
    ]
  },
  {
    id: 'adhd_screening',
    category: 'Attention & Executive Function',
    text: "How often do you find yourself skipping to the end of a long paragraph or losing your place because your mind has moved on to a different thought?",
    options: [
      { text: "Never", value: 'never', weight: { standard: 3 } },
      { text: "Rarely", value: 'rarely', weight: { standard: 1 } },
      { text: "Sometimes", value: 'sometimes', weight: { adhd: 2 } },
      { text: "Often", value: 'often', weight: { adhd: 4 } },
      { text: "Very Often", value: 'very_often', weight: { adhd: 6 } }
    ]
  },
  {
    id: 'dyslexia_screening',
    category: 'Reading & Decoding',
    text: "When reading a new page, do the letters ever seem to 'jump,' blur, or do you find yourself needing to re-read the same sentence 3 or 4 times to understand it?",
    options: [
      { text: "No, never", value: 'never', weight: { standard: 3 } },
      { text: "Occasionally", value: 'occasionally', weight: { dyslexia: 2 } },
      { text: "Frequently", value: 'frequently', weight: { dyslexia: 6 } },
      { text: "Only when I'm tired", value: 'tired', weight: { dyslexia: 3 } }
    ]
  },
  {
    id: 'fatigue_screening',
    category: 'Cognitive Baseline',
    text: "On average, how long can you maintain deep focus on a single difficult topic before you feel the need to physically get up or switch tabs?",
    options: [
      { text: "Less than 10 mins", value: 'critical', weight: { adhd: 3, standard: -1 } },
      { text: "10–20 mins", value: 'low', weight: { standard: 1 } },
      { text: "20–40 mins", value: 'medium', weight: { standard: 3 } },
      { text: "I can go for over an hour", value: 'high', weight: { 'deep-focus': 5 } }
    ]
  }
];

export const OnboardingQuiz: React.FC<{ userId: string; onComplete: (mode: AdaptiveMode) => void }> = ({ userId, onComplete }) => {
  const { theme, setTheme, setActiveTab, setOnboardingConfirmed } = useCognitiveSystem();
  const { user } = useAuth();
  const [step, setStep] = useState(0);
  const [scores, setScores] = useState<Record<AdaptiveMode, number>>({
    adhd: 0,
    dyslexia: 0,
    'deep-focus': 0,
    standard: 0
  });
  const [isFinishing, setIsFinishing] = useState(false);
  const [results, setResults] = useState<{ mode: AdaptiveMode; severity: string } | null>(null);

  const handleSelect = (weight: Partial<Record<AdaptiveMode, number>>, value: string) => {
    // If it's the direct selection step and they chose a specific mode (not 'quiz')
    if (step === 0 && value !== 'quiz') {
      const selectedMode = value as AdaptiveMode;
      processResults({
        adhd: selectedMode === 'adhd' ? 10 : 0,
        dyslexia: selectedMode === 'dyslexia' ? 10 : 0,
        'deep-focus': 0,
        standard: selectedMode === 'standard' ? 10 : 0
      });
      return;
    }

    const newScores = { ...scores };
    Object.entries(weight).forEach(([mode, value]) => {
      newScores[mode as AdaptiveMode] += value!;
    });
    setScores(newScores);

    if (step < QUESTIONS.length - 1) {
      setStep(prev => prev + 1);
    } else {
      processResults(newScores);
    }
  };

  const processResults = async (finalScores: Record<AdaptiveMode, number>) => {
    setIsFinishing(true);
    
    // Determine winner
    const sortedScores = Object.entries(finalScores).sort((a, b) => b[1] - a[1]);
    const winningMode = sortedScores[0][0] as AdaptiveMode;
    const maxScore = sortedScores[0][1];

    // Determine severity
    const severity = (winningMode !== 'standard' && winningMode !== 'deep-focus')
      ? (maxScore >= 10 ? 'chronic' : (maxScore >= 5 ? 'mild' : 'low'))
      : 'none';

    setResults({ mode: winningMode, severity });

    try {
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        onboardingCompleted: true,
        detectedProfile: winningMode,
        disorderSeverity: severity
      }).catch(e => handleFirestoreError(e, 'update', userRef.path));
    } catch (error) {
      console.error("Failed to save profile:", error);
    }
  };

  const currentQuestion = QUESTIONS[step];
  const progress = ((step + 1) / QUESTIONS.length) * 100;

  if (results) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-6 bg-[radial-gradient(circle_at_50%_0%,#1e1b4b,transparent_50%)]">
        {/* Profile & Logout Persistence */}
        <div className="absolute top-8 right-8 flex items-center gap-3 z-20">
          <button 
            onClick={() => firebaseLogout()}
            className="p-3 rounded-2xl border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-red-400 hover:scale-110 transition-all shadow-lg"
            title="Logout"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>

        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="max-w-md w-full bg-zinc-900 border border-zinc-800 p-8 rounded-3xl space-y-8 text-center shadow-2xl"
        >
          <div className="w-20 h-20 bg-blue-500 rounded-full flex items-center justify-center mx-auto shadow-xl shadow-blue-500/20">
            <CheckCircle2 className="text-white w-10 h-10" />
          </div>
          
          <div className="space-y-2">
            <h2 className="text-sm font-black uppercase tracking-[0.2em] text-blue-400">Diagnosis Complete</h2>
            <h1 className="text-3xl font-black text-white uppercase tracking-tight">Profile Detected</h1>
            <div className="inline-block px-4 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 font-bold uppercase text-xs">
              {results.mode} mode • {results.severity} indicators
            </div>
          </div>

          <p className="text-zinc-400 text-sm leading-relaxed">
            Based on your responses, SCRAS has initialized its adaptive engine for <span className="text-white font-bold">{results.mode}</span> logic. Your layout, font, and interaction speed have been optimized.
          </p>

          <div className="p-4 bg-zinc-800/50 rounded-2xl border border-zinc-700/50 flex gap-3 text-left">
            <Info className="w-5 h-5 text-zinc-500 shrink-0" />
            <p className="text-[10px] text-zinc-500 leading-tight uppercase font-bold tracking-wider">
              Disclaimer: These results are for educational personalization and cognitive load balancing only. This is not a medical diagnosis.
            </p>
          </div>

          <button
            onClick={() => onComplete(results.mode)}
            className="w-full bg-blue-500 text-white py-4 rounded-2xl font-black uppercase text-sm hover:bg-blue-400 transition-all shadow-xl shadow-blue-500/20 active:scale-[0.98]"
          >
            Enter Adaptive System
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className={cn(
      "min-h-screen flex flex-col items-center justify-center p-6 relative transition-colors duration-1000",
      theme === 'dark' 
        ? "bg-zinc-950 bg-[radial-gradient(circle_at_50%_0%,#1e1b4b,transparent_50%)]" 
        : "bg-white bg-[radial-gradient(circle_at_50%_0%,#dbeafe,transparent_50%)]"
    )}>
      {/* Profile & Logout Persistence */}
      <div className="absolute top-8 left-8 flex items-center gap-3 z-20">
         {user && (
           <div className={cn(
             "flex items-center gap-2 px-3 py-2 rounded-2xl border backdrop-blur-md transition-all shadow-lg",
             theme === 'dark' ? "bg-zinc-900/50 border-zinc-800" : "bg-white/50 border-zinc-200"
           )}>
             <img src={user.photoURL || ''} alt="" className="w-5 h-5 rounded-full border border-zinc-700" />
             <span className={cn("text-[10px] font-black uppercase tracking-widest", theme === 'dark' ? "text-white" : "text-zinc-900")}>
               Ready to sync
             </span>
           </div>
         )}
      </div>

      {/* Theme & Actions Selection */}
      <div className="absolute top-8 right-8 flex items-center gap-3 z-20">
        <button 
          onClick={() => {
            // Handle profile click even in onboarding - maybe just shows we can't yet?
            // Or just logout
          }}
          className={cn(
            "p-3 rounded-2xl border transition-all hover:scale-110",
            theme === 'dark' ? "bg-zinc-900 border-zinc-800 text-zinc-400" : "bg-zinc-50 border-zinc-200 text-zinc-600 shadow-lg"
          )}
          title="Profile"
        >
          <User className="w-5 h-5" />
        </button>
        <button 
          onClick={() => firebaseLogout()}
          className={cn(
            "p-3 rounded-2xl border transition-all hover:scale-110 text-zinc-400 hover:text-red-400",
            theme === 'dark' ? "bg-zinc-900 border-zinc-800" : "bg-zinc-50 border-zinc-200 shadow-lg"
          )}
          title="Logout"
        >
          <LogOut className="w-5 h-5" />
        </button>
        <div className="w-px h-6 bg-zinc-800 mx-1" />
        <button 
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className={cn(
            "p-3 rounded-2xl border transition-all hover:scale-110",
            theme === 'dark' ? "bg-zinc-900 border-zinc-800 text-zinc-400" : "bg-zinc-50 border-zinc-200 text-zinc-600 shadow-lg"
          )}
        >
          {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>
      </div>

      <div className="max-w-xl w-full space-y-8">
        <div className="text-center space-y-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="mx-auto"
          >
            <AppLogo size="lg" className="mx-auto shadow-blue-500/10" />
          </motion.div>
          <div className="space-y-1">
            <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-blue-400">Cognitive Mechanics Scanner</h2>
            <h1 className={cn(
              "text-2xl font-bold uppercase tracking-tight",
              theme === 'dark' ? "text-white" : "text-zinc-900"
            )}>Calibrating your learning bridge</h1>
          </div>
        </div>

        <div className="relative">
          <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-3xl blur opacity-20" />
          <div className={cn(
            "relative border p-8 rounded-3xl space-y-8 shadow-2xl",
            theme === 'dark' ? "bg-zinc-900 border-zinc-800" : "bg-white border-zinc-100"
          )}>
            <div className="flex items-center justify-between mb-4">
               <div className="flex items-center gap-2">
                 {step > 0 && (
                   <button 
                     onClick={() => setStep(prev => prev - 1)}
                     className="p-1 hover:bg-zinc-800 rounded-md transition-colors"
                   >
                     <ChevronLeft className="w-4 h-4 text-zinc-500" />
                   </button>
                 )}
                 <span className="text-[10px] font-mono text-zinc-400 uppercase font-black">{currentQuestion.category}</span>
               </div>
               <div className="flex items-center gap-4">
                 <div className="w-24 h-1 bg-zinc-800 rounded-full overflow-hidden">
                   <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    className="h-full bg-blue-500 shadow-[0_0_8px_#3b82f6]"
                   />
                 </div>
               </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={currentQuestion.id}
                initial={{ x: 20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -20, opacity: 0 }}
                className="space-y-6"
              >
                <h3 className={cn(
                  "text-xl font-bold leading-tight",
                  theme === 'dark' ? "text-zinc-100" : "text-zinc-900"
                )}>
                  {currentQuestion.text}
                </h3>

                <div className="grid gap-3">
                  {currentQuestion.options.map((opt, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSelect(opt.weight, opt.value)}
                      disabled={isFinishing}
                      className={cn(
                        "group w-full text-left p-4 rounded-2xl border transition-all flex items-center justify-between",
                        theme === 'dark' 
                          ? "bg-zinc-800/50 border-zinc-800 hover:border-blue-500 hover:bg-blue-500/5" 
                          : "bg-zinc-50 border-zinc-200 hover:border-blue-500 hover:bg-blue-50"
                      )}
                    >
                      <span className={cn(
                        "transition-colors text-sm font-medium",
                        theme === 'dark' ? "text-zinc-300 group-hover:text-white" : "text-zinc-700 group-hover:text-zinc-900"
                      )}>{opt.text}</span>
                      <div className="w-6 h-6 rounded-full border border-zinc-700 flex items-center justify-center group-hover:border-blue-500 group-hover:bg-blue-500 transition-all">
                        <CheckCircle2 className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                    </button>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        <div className="flex flex-col items-center gap-4">
          <div className="flex items-center gap-2 px-4 py-2 bg-red-500/5 border border-red-500/20 rounded-xl">
             <AlertTriangle className="w-3 h-3 text-red-500/70" />
             <p className="text-[9px] text-red-400/70 uppercase font-black tracking-widest">
               Educational Personalization Tool • Not for medical diagnosis
             </p>
          </div>
          <p className="text-center text-[10px] text-zinc-600 uppercase font-black tracking-widest">
            SCRAS adjusts interaction architecture based on your processing mechanics.
          </p>
        </div>
      </div>
    </div>
  );
};
