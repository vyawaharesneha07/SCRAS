import React, { useState, useEffect } from 'react';
import { useCognitiveSystem } from './lib/CognitiveProvider';
import { getFirstTinyStep } from './lib/gemini';
import { Dashboard } from './components/Dashboard';
import { ContentArea } from './components/ContentArea';
import { MicroQuiz } from './components/MicroQuiz';
import { LoginPage } from './components/LoginPage';
import { AppLogo } from './components/AppLogo';
import { OnboardingQuiz } from './components/OnboardingQuiz';
import { NotesManagement } from './components/NotesManagement';
import { QuizOverlay } from './components/QuizOverlay';
import { FlashcardOverlay } from './components/FlashcardOverlay';
import { FloatingActionHub } from './components/FloatingActionHub';
import { DeepFocusView } from './components/DeepFocusView';
import { ProfileView } from './components/ProfileView';
import { ChatView } from './components/ChatView';
import { StudyView } from './components/StudyView';
import { useAuth } from './components/AuthContext';
import { logout as firebaseLogout } from './lib/firebase';
import { motion, AnimatePresence } from 'motion/react';
import { LucideIcon, Brain, ChevronRight, ChevronLeft, LayoutDashboard, BookOpen, Zap, LogOut, Sun, Moon, Search, User, MessageCircle, Target } from 'lucide-react';
import { cn } from './lib/utils';
import { AdaptiveMode } from './types';

const AdaptiveModeSelector = () => {
  const { mode, setMode } = useCognitiveSystem();
  
  const modes: { id: AdaptiveMode; label: string; icon: LucideIcon }[] = [
    { id: 'standard', label: 'Standard', icon: BookOpen },
    { id: 'adhd', label: 'ADHD', icon: Zap },
    { id: 'dyslexia', label: 'Dyslexia', icon: Brain },
    { id: 'deep-focus', label: 'Deep Focus', icon: Target },
  ];

  return (
    <div className="flex gap-2 p-1 bg-zinc-800 rounded-xl">
      {modes.map(m => (
        <button
          key={m.id}
          onClick={() => setMode(m.id)}
          className={cn(
            "flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all",
            mode === m.id ? "bg-white text-zinc-900 shadow-lg" : "text-zinc-500 hover:text-zinc-300"
          )}
        >
          <m.icon className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{m.label}</span>
        </button>
      ))}
    </div>
  );
};

const TABS = ['library', 'dashboard', 'study', 'chat', 'archive', 'profile'] as const;

const NavigationFooter = () => {
  const { activeTab, setActiveTab, theme } = useCognitiveSystem();
  const currentIndex = TABS.indexOf(activeTab as typeof TABS[number]);
  
  const handlePrev = () => {
    const prevIndex = (currentIndex - 1 + TABS.length) % TABS.length;
    setActiveTab(TABS[prevIndex]);
    window.scrollTo(0, 0);
  };

  const handleNext = () => {
    const nextIndex = (currentIndex + 1) % TABS.length;
    setActiveTab(TABS[nextIndex]);
    window.scrollTo(0, 0);
  };

  const getLabel = (index: number) => {
    const id = TABS[index];
    return id.charAt(0).toUpperCase() + id.slice(1);
  };

  return (
    <div className={cn(
      "mt-16 pt-8 border-t flex items-center justify-between",
      theme === 'dark' ? "border-zinc-900" : "border-zinc-200"
    )}>
      <button
        onClick={handlePrev}
        className={cn(
          "group flex flex-col items-start gap-1 p-4 rounded-2xl transition-all",
          theme === 'dark' ? "hover:bg-zinc-900" : "hover:bg-zinc-100"
        )}
      >
        <div className="flex items-center gap-2 text-zinc-500 group-hover:text-zinc-300">
          <ChevronLeft className="w-4 h-4" />
          <span className="text-[10px] font-black uppercase tracking-widest">Back to</span>
        </div>
        <span className="text-sm font-black uppercase tracking-tight ml-6">
          {getLabel((currentIndex - 1 + TABS.length) % TABS.length)}
        </span>
      </button>

      <div className="hidden sm:flex gap-1">
        {TABS.map((tab, idx) => (
          <div 
            key={tab}
            className={cn(
              "w-1.5 h-1.5 rounded-full transition-all duration-500",
              idx === currentIndex ? "bg-blue-500 w-4" : (theme === 'dark' ? "bg-zinc-800" : "bg-zinc-200")
            )}
          />
        ))}
      </div>

      <button
        onClick={handleNext}
        className={cn(
          "group flex flex-col items-end gap-1 p-4 rounded-2xl transition-all",
          theme === 'dark' ? "hover:bg-zinc-900" : "hover:bg-zinc-100"
        )}
      >
        <div className="flex items-center gap-2 text-zinc-500 group-hover:text-blue-400">
          <span className="text-[10px] font-black uppercase tracking-widest">Next up</span>
          <ChevronRight className="w-4 h-4" />
        </div>
        <span className="text-sm font-black uppercase tracking-tight mr-6">
          {getLabel((currentIndex + 1) % TABS.length)}
        </span>
      </button>
    </div>
  );
};

export default function MainContent() {
  const { user, profile } = useAuth();
  const { 
    currentUnitIndex, 
    nextUnit, 
    prevUnit, 
    mode, 
    setMode,
    theme,
    setTheme,
    activeTab,
    setActiveTab,
    onboardingConfirmed,
    setOnboardingConfirmed,
    notes,
    addLearningUnit,
    setCurrentUnitIndex,
    units,
    setActiveTinyStep,
    dyslexiaSettings,
    activeQuizId,
    setActiveQuizId,
    activeFlashcardsId,
    setActiveFlashcardsId
  } = useCognitiveSystem();

  // Sync font selection to document body for global pervasiveness
  useEffect(() => {
    const isDyslexic = mode === 'dyslexia' && dyslexiaSettings.fontSelection === 'open-dyslexic';
    const isLexend = mode === 'dyslexia' && dyslexiaSettings.fontSelection === 'lexend';

    if (isDyslexic) {
      document.body.classList.add('font-open-dyslexic');
    } else {
      document.body.classList.remove('font-open-dyslexic');
    }

    if (isLexend) {
      document.body.classList.add('font-lexend');
    } else {
      document.body.classList.remove('font-lexend');
    }

    return () => {
      document.body.classList.remove('font-open-dyslexic');
      document.body.classList.remove('font-lexend');
    };
  }, [mode, dyslexiaSettings.fontSelection]);

  const backgroundTintStyle = mode === 'dyslexia' && dyslexiaSettings.backgroundTint !== 'none' ? {
    cream: theme === 'dark' ? 'bg-[#3b3a2f]' : 'bg-[#fffdec]',
    blue: theme === 'dark' ? 'bg-[#0f172a]' : 'bg-[#f0f9ff]',
    sepia: theme === 'dark' ? 'bg-[#2a241e]' : 'bg-[#fdf6e3]',
    none: ''
  }[dyslexiaSettings.backgroundTint] : (
    theme === 'dark' 
      ? "bg-zinc-950" 
      : (mode === 'adhd' ? "bg-zinc-200" : "bg-zinc-50")
  );

  const [showQuiz, setShowQuiz] = useState(false);

  if (!user) {
    return <LoginPage />;
  }

  if (profile && !profile.onboardingCompleted) {
    return (
      <OnboardingQuiz 
        userId={user.uid} 
        onComplete={(detectedMode) => {
          setMode(detectedMode);
        }} 
      />
    );
  }

  // Show focus reveal dashboard if just finished or first time seeing profile
  if (profile?.onboardingCompleted && !onboardingConfirmed) {
    return (
      <div className={cn(
        "min-h-screen flex flex-col items-center justify-center p-6 relative space-y-12 transition-colors duration-1000",
        theme === 'dark' ? "bg-zinc-950" : "bg-zinc-50"
      )}>
        {/* Persistent Utilities */}
        <div className="absolute top-8 right-8 flex items-center gap-3">
          <button 
            onClick={() => firebaseLogout()}
            className={cn(
              "p-3 rounded-2xl border transition-all hover:scale-110 text-zinc-400 hover:text-red-400",
              theme === 'dark' ? "bg-zinc-900 border-zinc-800" : "bg-white border-zinc-200 shadow-lg"
            )}
            title="Logout"
          >
            <LogOut className="w-5 h-5" />
          </button>
          <button 
            onClick={() => {
              setActiveTab('profile');
              setOnboardingConfirmed(true);
            }}
            className={cn(
              "p-3 rounded-2xl border transition-all hover:scale-110",
              theme === 'dark' ? "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-blue-400" : "bg-white border-zinc-200 text-zinc-600 shadow-lg hover:text-blue-500"
            )}
            title="Profile"
          >
            <User className="w-5 h-5" />
          </button>
          <div className="w-px h-6 bg-zinc-800 mx-1" />
          <button 
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className={cn(
              "p-3 rounded-2xl border transition-all hover:scale-110",
              theme === 'dark' ? "bg-zinc-900 border-zinc-800 text-zinc-400" : "bg-white border-zinc-200 text-zinc-600 shadow-lg"
            )}
          >
            {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
        </div>
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-4xl w-full space-y-8"
        >
          <div className="text-center space-y-2">
            <h1 className="text-4xl font-black uppercase tracking-tighter">Your Cognitive Signature</h1>
            <p className="text-zinc-500 font-bold uppercase text-xs tracking-widest">Diagnostics summarized • System calibrated</p>
          </div>
          
          <Dashboard />
          <NotesManagement hideSources={true} />

          <div className="flex justify-center">
            <button
               onClick={() => {
                const topNote = notes.filter(n => !n.archived).sort((a, b) => (a.readingTime || 0) - (b.readingTime || 0))[0];
                if (topNote) {
                  const targetContent = topNote.optimizedContent || topNote.content;
                  
                  // Fetch tiny step
                  getFirstTinyStep(targetContent).then(step => {
                    setActiveTinyStep(step);
                  });
                  addLearningUnit({ 
                    title: topNote.title, 
                    content: targetContent, 
                    format: 'text', 
                    difficulty: 'standard',
                    sources: topNote.sources
                  });
                  setCurrentUnitIndex(units.length);
                  setActiveTab('library');
                }
                setOnboardingConfirmed(true);
              }}
              className="px-12 py-4 bg-blue-600 text-white rounded-2xl font-black uppercase tracking-widest hover:bg-blue-500 transition-all shadow-xl shadow-blue-500/20 active:scale-95"
            >
              Start First Learning Unit
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  const handleNext = () => {
    nextUnit(); // Remove quiz gate as per user request
  };

  const onQuizComplete = (success: boolean) => {
    setShowQuiz(false);
    if (success) nextUnit();
  };

  if (mode === 'deep-focus') {
    return <DeepFocusView />;
  }

  return (
    <div className={cn(
      "min-h-screen transition-all duration-1000 flex flex-col",
      backgroundTintStyle || (
        theme === 'dark' 
          ? "bg-zinc-950" 
          : (mode === 'adhd' ? "bg-zinc-200" : "bg-zinc-50")
      ),
      mode === 'dyslexia' && dyslexiaSettings.fontSelection === 'open-dyslexic' && "font-open-dyslexic",
      mode === 'dyslexia' && dyslexiaSettings.fontSelection === 'lexend' && "font-lexend"
    )}>
      {/* Navigation */}
      <header className={cn(
        "sticky top-0 z-40 border-b transition-colors",
        theme === 'dark' ? "bg-zinc-950/80 border-zinc-800/50" : "bg-white/80 border-zinc-200",
        "backdrop-blur-md px-6 py-4"
      )}>
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <AppLogo size="lg" className="shadow-blue-500/10 border-blue-500/5" />
            <div>
              <h2 className={cn("text-lg font-black uppercase tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-teal-500")}>SCRAS</h2>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-[10px] text-zinc-500 font-mono">
                  {profile?.detectedProfile 
                    ? `${profile.detectedProfile.toUpperCase()} ${profile.disorderSeverity !== 'none' ? `(${profile.disorderSeverity})` : ''}` 
                    : 'Cognitive Bridge Active'}
                </span>
              </div>
            </div>
          </div>

          {/* Desktop & Mobile Navigation (Scrollable on mobile) */}
          <div className="flex items-center gap-4 overflow-x-auto no-scrollbar py-2">
            <div className="flex items-center gap-3">
              <AdaptiveModeSelector />
              <div className="hidden sm:block h-4 w-px bg-zinc-800/20" />
            </div>

            <div className="flex gap-1 p-1 bg-zinc-800/10 dark:bg-zinc-800/50 rounded-xl border border-zinc-200 dark:border-zinc-800">
               {[
                 { id: 'library', label: 'Library', icon: BookOpen },
                 { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
                 { id: 'study', label: 'Study', icon: Brain },
                 { id: 'chat', label: 'Chats', icon: MessageCircle },
                 { id: 'archive', label: 'Archive', icon: Search },
                 { id: 'profile', label: 'Profile', icon: User }
               ].map(tab => (
                 <button
                   key={tab.id}
                   onClick={() => setActiveTab(tab.id as 'library' | 'dashboard' | 'archive' | 'profile' | 'chat' | 'study')}
                   className={cn(
                     "flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all shrink-0 active:scale-95",
                     activeTab === tab.id 
                       ? "bg-blue-600 text-white shadow-lg shadow-blue-500/20" 
                       : "text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
                   )}
                 >
                   <tab.icon className="w-3 h-3" />
                   <span className={cn(activeTab === tab.id ? "inline" : "hidden sm:inline")}>{tab.label}</span>
                 </button>
               ))}
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <button 
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className={cn(
                  "p-2 rounded-lg border transition-all",
                  theme === 'dark' ? "bg-zinc-900 border-zinc-800 text-zinc-400" : "bg-white border-zinc-200 text-zinc-600 shadow-sm"
                )}
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <button 
                onClick={() => firebaseLogout()}
                className="p-2 rounded-lg border border-red-500/20 text-red-500 hover:bg-red-500/10 transition-all"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className={cn(
        "max-w-7xl mx-auto flex-1 w-full",
        activeTab === 'chat' ? "px-0 py-0 sm:px-6 sm:py-6" : "px-6 py-6 md:py-12"
      )}>
        <AnimatePresence>
          {activeTab === 'library' && (
            <motion.div 
              key="library"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
              className="max-w-4xl mx-auto w-full"
            >
              <ContentArea />

              {/* Controls */}
              <div className="mt-12 flex items-center justify-between max-w-4xl mx-auto">
                <button
                  onClick={() => { prevUnit(); window.scrollTo(0, 0); }}
                  disabled={currentUnitIndex === 0}
                  className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white transition-all disabled:opacity-30"
                >
                  <ChevronLeft className="w-5 h-5" />
                  <span className="font-bold uppercase text-xs">Previous</span>
                </button>

                <div className="flex-1 max-w-[200px] h-1.5 bg-zinc-900 rounded-full mx-8 overflow-hidden">
                   <motion.div 
                     initial={{ width: 0 }}
                     animate={{ width: `${((currentUnitIndex + 1) / (units.length || 1)) * 100}%` }}
                     className="h-full bg-blue-500"
                   />
                </div>

                <button
                  onClick={() => { handleNext(); window.scrollTo(0, 0); }}
                  disabled={currentUnitIndex === units.length - 1}
                  className="group flex items-center gap-2 px-8 py-3 rounded-2xl bg-blue-500 text-white font-black uppercase text-xs hover:bg-blue-400 transition-all shadow-xl shadow-blue-500/20 disabled:opacity-30"
                >
                  <span>Next Unit</span>
                  <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
              
              <NavigationFooter />
            </motion.div>
          )}

          {activeTab === 'dashboard' && (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
              className="space-y-8"
            >
              <Dashboard />
              <NavigationFooter />
            </motion.div>
          )}

          {activeTab === 'archive' && (
            <motion.div 
              key="archive"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
            >
              <NotesManagement />
              <NavigationFooter />
            </motion.div>
          )}

          {activeTab === 'profile' && (
            <motion.div 
              key="profile"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
            >
              <ProfileView />
              <NavigationFooter />
            </motion.div>
          )}

          {activeTab === 'chat' && (
            <motion.div 
              key="chat"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
              className="h-full"
            >
              <ChatView />
            </motion.div>
          )}

          {activeTab === 'study' && (
            <motion.div 
              key="study"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
            >
              <StudyView />
              <NavigationFooter />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Overlays */}
      {showQuiz && <MicroQuiz onComplete={onQuizComplete} />}
      
      {activeQuizId && (
        <QuizOverlay 
          quiz={notes.find(n => n.id === activeQuizId)?.quiz || units.find(u => u.id === activeQuizId)?.quiz || []}
          theme={theme}
          onClose={() => setActiveQuizId(null)}
        />
      )}

      {activeFlashcardsId && (
        <FlashcardOverlay 
          flashcards={notes.find(n => n.id === activeFlashcardsId)?.flashcards || units.find(u => u.id === activeFlashcardsId)?.flashcards || []}
          theme={theme}
          onClose={() => setActiveFlashcardsId(null)}
        />
      )}
      
      <FloatingActionHub />
      
      {/* Mobile Mode Selector */}
      <div className="md:hidden fixed bottom-6 left-1/2 -translate-x-1/2 z-40">
        <AdaptiveModeSelector />
      </div>
    </div>
  );
}
