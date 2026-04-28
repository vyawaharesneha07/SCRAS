import React, { useState } from 'react';
import { motion } from 'motion/react';
import { X, ChevronLeft, ChevronRight, RotateCcw, LayoutGrid, Sparkles } from 'lucide-react';
import { Flashcard, Theme } from '../types';
import { cn } from '../lib/utils';

interface FlashcardOverlayProps {
  flashcards: Flashcard[];
  theme: Theme;
  onClose: () => void;
}

export const FlashcardOverlay: React.FC<FlashcardOverlayProps> = ({ flashcards, theme, onClose }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  if (!flashcards || flashcards.length === 0) {
    return (
      <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
        <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-3xl text-center space-y-4">
          <p className="text-white font-bold">No flashcards available yet.</p>
          <button onClick={onClose} className="px-6 py-2 bg-blue-600 rounded-xl text-white text-xs font-black uppercase">Close</button>
        </div>
      </div>
    );
  }

  const currentCard = flashcards[currentIndex];

  const nextCard = () => {
    if (currentIndex < flashcards.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setIsFlipped(false);
    }
  };

  const prevCard = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
      setIsFlipped(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-xl flex flex-col gap-8"
      >
        <div className="flex justify-between items-center px-4">
          <div className="flex items-center gap-3">
             <div className="p-2 bg-blue-500/10 rounded-xl">
               <LayoutGrid className="w-5 h-5 text-blue-500" />
             </div>
             <div className="space-y-0.5">
               <h3 className="text-white font-black uppercase tracking-tighter text-lg leading-none">Active Recall</h3>
               <p className="text-zinc-500 text-[10px] uppercase font-bold tracking-widest leading-none">Card {currentIndex + 1} of {flashcards.length}</p>
             </div>
          </div>
          <button 
            onClick={onClose}
            className="p-3 bg-zinc-800 hover:bg-zinc-700 text-white rounded-2xl transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div 
          className="relative h-96 perspective-1000 cursor-pointer"
          onClick={() => setIsFlipped(!isFlipped)}
        >
          <motion.div
            className="w-full h-full relative preserve-3d"
            animate={{ rotateY: isFlipped ? 180 : 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
          >
            {/* Front */}
            <div className={cn(
              "absolute inset-0 backface-hidden w-full h-full p-12 flex flex-col items-center justify-center text-center rounded-[3rem] border-2 transition-all",
              theme === 'dark' ? "bg-zinc-900 border-zinc-800" : "bg-white border-zinc-100"
            )}>
              <span className="text-blue-500 font-black uppercase text-[10px] tracking-[0.3em] mb-6 block">Concept / Question</span>
              <p className={cn("text-2xl md:text-3xl font-black leading-tight tracking-tight", theme === 'dark' ? "text-white" : "text-zinc-900")}>
                {currentCard.front}
              </p>
              <div className="mt-12 flex items-center gap-2 text-zinc-500 text-[10px] font-black uppercase tracking-widest animate-pulse">
                <RotateCcw className="w-3 h-3" />
                Tap to reveal
              </div>
            </div>

            {/* Back */}
            <div className={cn(
              "absolute inset-0 backface-hidden w-full h-full p-12 flex flex-col items-center justify-center text-center rounded-[3rem] border-2 transition-all [transform:rotateY(180deg)]",
              theme === 'dark' ? "bg-blue-600 border-blue-500" : "bg-blue-600 border-blue-700"
            )}>
              <Sparkles className="w-8 h-8 text-white/20 mb-6" />
              <p className="text-xl md:text-2xl font-bold leading-relaxed text-white">
                {currentCard.back}
              </p>
              <div className="mt-12 flex items-center gap-2 text-white/50 text-[10px] font-black uppercase tracking-widest">
                <RotateCcw className="w-3 h-3" />
                Tap to flip back
              </div>
            </div>
          </motion.div>
        </div>

        <div className="flex items-center justify-between px-2">
          <button 
            disabled={currentIndex === 0}
            onClick={(e) => { e.stopPropagation(); prevCard(); }}
            className="p-4 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-20 text-white rounded-[2rem] transition-all"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          <div className="flex gap-2">
            {flashcards.map((_, i) => (
              <div 
                key={i}
                className={cn(
                  "h-1.5 rounded-full transition-all duration-300",
                  i === currentIndex ? "w-8 bg-blue-500" : "w-1.5 bg-zinc-800"
                )}
              />
            ))}
          </div>

          <button 
            disabled={currentIndex === flashcards.length - 1}
            onClick={(e) => { e.stopPropagation(); nextCard(); }}
            className="p-4 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-20 text-white rounded-[2rem] transition-all"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>
      </motion.div>
    </div>
  );
};
