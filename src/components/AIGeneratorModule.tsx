import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useCognitiveSystem } from '../lib/CognitiveProvider';
import { LucideIcon, Sparkles, Brain, CheckCircle2, LayoutGrid, FileText, Loader2, Eye, RefreshCw } from 'lucide-react';
import Markdown from 'react-markdown';
import { cn } from '../lib/utils';
import { LearningUnit } from '../types';

interface GeneratorCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  status: 'idle' | 'generating' | 'completed' | 'error';
  hasContent: boolean;
  onGenerate: () => void;
  onView: () => void;
  theme: 'light' | 'dark';
  color: string;
}

const GeneratorCard: React.FC<GeneratorCardProps> = ({ 
  title, 
  description, 
  icon: Icon, 
  status, 
  hasContent, 
  onGenerate, 
  onView, 
  theme, 
  color 
}) => {
  const isGenerating = status === 'generating';
  
  return (
    <motion.div
      whileHover={{ y: -4 }}
      className={cn(
        "p-5 rounded-3xl border-2 transition-all relative overflow-hidden group",
        theme === 'dark' ? "bg-zinc-900 border-zinc-800" : "bg-white border-zinc-100 shadow-sm"
      )}
    >
      <div className={cn(
        "absolute top-0 right-0 w-24 h-24 blur-3xl opacity-10 transition-opacity group-hover:opacity-20",
        color
      )} />
      
      <div className="flex items-center justify-between mb-3 relative z-10">
        <div className={cn(
          "w-10 h-10 rounded-xl flex items-center justify-center transition-colors",
          theme === 'dark' ? "bg-zinc-800" : "bg-zinc-50"
        )}>
          <Icon className={cn("w-5 h-5", hasContent ? "text-blue-500" : "text-zinc-400")} />
        </div>
        {hasContent && (
          <span className="flex items-center gap-1 text-[8px] font-black uppercase tracking-[0.2em] text-green-500 bg-green-500/10 px-2 py-0.5 rounded-full border border-green-500/20">
            <CheckCircle2 className="w-2.5 h-2.5" />
            Ready
          </span>
        )}
      </div>
      
      <div className="space-y-1 mb-6 relative z-10">
        <h4 className={cn(
          "font-black uppercase tracking-tight text-sm",
          theme === 'dark' ? "text-white" : "text-zinc-900"
        )}>
          {title}
        </h4>
        <p className="text-zinc-500 text-[9px] font-bold uppercase tracking-widest leading-relaxed">
          {description}
        </p>
      </div>

      <div className="relative z-10">
        {hasContent ? (
          <button
            onClick={onView}
            className={cn(
              "w-full py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all",
              theme === 'dark' ? "bg-blue-600 text-white hover:bg-blue-500" : "bg-blue-600 text-white hover:bg-blue-500 shadow-lg shadow-blue-500/20"
            )}
          >
            <Eye className="w-3.5 h-3.5" />
            Launch Module
          </button>
        ) : (
          <button
            disabled={isGenerating}
            onClick={onGenerate}
            className={cn(
              "w-full py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all",
              isGenerating 
                ? (theme === 'dark' ? "bg-zinc-800 text-zinc-500" : "bg-zinc-100 text-zinc-400")
                : (theme === 'dark' ? "bg-zinc-800 text-white hover:bg-zinc-700" : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200")
            )}
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <RefreshCw className="w-3.5 h-3.5" />
                Initialize AI
              </>
            )}
          </button>
        )}
      </div>
    </motion.div>
  );
};

export const AIGeneratorModule: React.FC<{ contentId: string; content: string; unit: LearningUnit }> = ({ contentId, unit }) => {
  const { 
    theme, 
    mode,
    generateQuizAction, 
    generateFlashcardsAction, 
    generateSummaryAction,
    setActiveQuizId,
    setActiveFlashcardsId
  } = useCognitiveSystem();

  const [generatingTypes, setGeneratingTypes] = useState<Set<string>>(new Set());

  const getStatus = (type: 'summary' | 'flashcards' | 'quiz'): 'idle' | 'generating' | 'completed' => {
    if (generatingTypes.has(type)) return 'generating';
    if (type === 'summary' && unit?.summary) return 'completed';
    if (type === 'flashcards' && unit?.flashcards?.length > 0) return 'completed';
    if (type === 'quiz' && unit?.quiz?.length > 0) return 'completed';
    return 'idle';
  };

  const handleGenerate = async (type: 'summary' | 'flashcards' | 'quiz') => {
    setGeneratingTypes(prev => {
      const next = new Set(prev);
      next.add(type);
      return next;
    });
    try {
      if (type === 'summary') await generateSummaryAction(contentId);
      if (type === 'flashcards') await generateFlashcardsAction(contentId);
      if (type === 'quiz') await generateQuizAction(contentId);
    } catch (error) {
      console.error(`Generation failed for ${type}:`, error);
    } finally {
      setGeneratingTypes(prev => {
        const next = new Set(prev);
        next.delete(type);
        return next;
      });
    }
  };

  const [showSummary, setShowSummary] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-500/10 rounded-xl">
            <Sparkles className="w-5 h-5 text-blue-500" />
          </div>
          <div>
            <h3 className={cn("text-lg font-black uppercase tracking-tighter", theme === 'dark' ? "text-white" : "text-zinc-900")}>
              Neural Augmentation
            </h3>
            <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest flex items-center gap-1.5">
              Current Focus: <span className="text-blue-500">{mode.toUpperCase()} Optimized</span>
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <GeneratorCard 
          title="Concise Summary"
          description="Distilled core concepts and high-level mapping."
          icon={FileText}
          status={getStatus('summary')}
          hasContent={!!unit?.summary}
          onGenerate={() => handleGenerate('summary')}
          onView={() => setShowSummary(!showSummary)}
          theme={theme}
          color="bg-blue-500"
        />
        <GeneratorCard 
          title="Active Cards"
          description="Spaced repetition cards for retention."
          icon={LayoutGrid}
          status={getStatus('flashcards')}
          hasContent={unit?.flashcards?.length > 0}
          onGenerate={() => handleGenerate('flashcards')}
          onView={() => setActiveFlashcardsId(unit.id)}
          theme={theme}
          color="bg-purple-500"
        />
        <GeneratorCard 
          title="Focus Quiz"
          description="Quick diagnostic session for testing depth."
          icon={Brain}
          status={getStatus('quiz')}
          hasContent={unit?.quiz?.length > 0}
          onGenerate={() => handleGenerate('quiz')}
          onView={() => setActiveQuizId(unit.id)}
          theme={theme}
          color="bg-orange-500"
        />
      </div>

      <AnimatePresence>
        {showSummary && unit?.summary && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className={cn(
              "p-8 rounded-[2.5rem] border overflow-hidden",
              theme === 'dark' ? "bg-zinc-900/50 border-zinc-800" : "bg-blue-50/50 border-blue-100"
            )}
          >
            <div className="flex items-center gap-2 mb-6">
              <FileText className="w-4 h-4 text-blue-500" />
              <h4 className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Concise Core Summary</h4>
            </div>
            <div className={cn(
              "markdown-body text-sm",
              theme === 'dark' ? "text-zinc-300" : "text-zinc-700"
            )}>
              <div className="prose prose-sm prose-zinc dark:prose-invert max-w-none">
                <Markdown>{unit.summary}</Markdown>
              </div>
            </div>
            <button 
              onClick={() => setShowSummary(false)}
              className="mt-6 text-[10px] font-black uppercase tracking-widest text-blue-500 hover:text-blue-400 transition-colors"
            >
              Hide Summary
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
