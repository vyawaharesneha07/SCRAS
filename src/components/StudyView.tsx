import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useCognitiveSystem } from '../lib/CognitiveProvider';
import { BookOpen, Brain, LayoutGrid, CheckCircle2, Search, Sparkles } from 'lucide-react';
import { cn } from '../lib/utils';

export const StudyView: React.FC = () => {
  const { notes, theme, setActiveQuizId, setActiveFlashcardsId } = useCognitiveSystem();
  const [filter, setFilter ] = useState<'all' | 'quiz' | 'flashcards'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const studyNotes = notes.filter(n => {
    const hasQuiz = (n.quiz && n.quiz.length > 0);
    const hasFlashcards = (n.flashcards && n.flashcards.length > 0);
    const matchesSearch = n.title.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (filter === 'quiz') return hasQuiz && matchesSearch;
    if (filter === 'flashcards') return hasFlashcards && matchesSearch;
    return (hasQuiz || hasFlashcards) && matchesSearch;
  });

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-3xl font-black uppercase tracking-tighter flex items-center gap-3">
            <Brain className="w-8 h-8 text-blue-500" />
            Neural Training Lab
          </h2>
          <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest">Strengthen your recall with interactive sessions</p>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input 
              type="text"
              placeholder="Search concepts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={cn(
                "pl-10 pr-4 py-2 rounded-xl text-xs font-bold transition-all outline-none border",
                theme === 'dark' ? "bg-zinc-900 border-zinc-800 text-white focus:border-blue-500" : "bg-white border-zinc-200 text-zinc-900 focus:border-blue-500"
              )}
            />
          </div>
          
          <div className={cn(
            "flex p-1 rounded-xl border",
            theme === 'dark' ? "bg-zinc-900 border-zinc-800" : "bg-zinc-100 border-zinc-200"
          )}>
            {(['all', 'quiz', 'flashcards'] as const).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn(
                  "px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all",
                  filter === f 
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20" 
                    : "text-zinc-500 hover:text-zinc-300"
                )}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {studyNotes.length > 0 ? (
          studyNotes.map((note) => (
            <motion.div
              layout
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              key={note.id}
              className={cn(
                "p-8 rounded-[2.5rem] border-2 group transition-all hover:scale-[1.02]",
                theme === 'dark' ? "bg-zinc-900/50 border-zinc-800 hover:border-blue-500/50" : "bg-white border-zinc-100 hover:border-blue-500 shadow-xl shadow-zinc-200/50"
              )}
            >
              <div className="space-y-4 mb-8">
                <div className="flex justify-between items-start">
                  <div className={cn(
                    "w-12 h-12 rounded-2xl flex items-center justify-center transition-colors px-3",
                    theme === 'dark' ? "bg-zinc-800 group-hover:bg-blue-600 text-zinc-400 group-hover:text-white" : "bg-zinc-50 group-hover:bg-blue-600 text-zinc-400 group-hover:text-white"
                  )}>
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <div className="flex gap-2">
                    {note.quiz && note.quiz.length > 0 && (
                      <span className="px-2 py-1 bg-green-500/10 text-green-500 rounded-lg text-[8px] font-black uppercase tracking-widest border border-green-500/20">Quiz</span>
                    )}
                    {note.flashcards && note.flashcards.length > 0 && (
                      <span className="px-2 py-1 bg-orange-500/10 text-orange-500 rounded-lg text-[8px] font-black uppercase tracking-widest border border-orange-500/20">Cards</span>
                    )}
                  </div>
                </div>
                <div>
                  <h3 className={cn("text-lg font-black uppercase tracking-tight leading-tight mb-2 line-clamp-2", theme === 'dark' ? "text-white" : "text-zinc-900")}>
                    {note.title}
                  </h3>
                  <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">
                    {new Date(note.createdAt).toLocaleDateString()} • {note.readingTime || 2}m Read
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  disabled={!note.quiz || note.quiz.length === 0}
                  onClick={() => setActiveQuizId(note.id)}
                  className={cn(
                    "py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 disabled:opacity-20",
                    theme === 'dark' ? "bg-zinc-800 text-white hover:bg-zinc-700" : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                  )}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Take Quiz
                </button>
                <button
                  disabled={!note.flashcards || note.flashcards.length === 0}
                  onClick={() => setActiveFlashcardsId(note.id)}
                  className={cn(
                    "py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 disabled:opacity-20",
                    theme === 'dark' ? "bg-zinc-800 text-white hover:bg-zinc-700" : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                  )}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  Study Cards
                </button>
              </div>
            </motion.div>
          ))
        ) : (
          <div className="col-span-full py-20 text-center space-y-6">
            <div className="w-20 h-20 bg-zinc-500/10 rounded-[2.5rem] flex items-center justify-center mx-auto opacity-40">
              <Sparkles className="w-10 h-10 text-zinc-500" />
            </div>
            <div className="space-y-2">
              <p className="text-xl font-black uppercase tracking-tighter text-zinc-500">No training modules found</p>
              <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest max-w-xs mx-auto leading-relaxed">
                Generate quizzes or flashcards from your notes to see them appear here in your centralized training lab.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
