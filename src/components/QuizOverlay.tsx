import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, CheckCircle2, AlertCircle, ChevronRight, RotateCcw, Brain } from 'lucide-react';
import { QuizQuestion, Theme } from '../types';
import { cn } from '../lib/utils';

interface QuizOverlayProps {
  quiz: QuizQuestion[];
  theme: Theme;
  onClose: () => void;
}

export const QuizOverlay: React.FC<QuizOverlayProps> = ({ quiz, theme, onClose }) => {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  if (!quiz || quiz.length === 0) {
    return (
      <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
        <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-3xl text-center space-y-4">
          <p className="text-white font-bold">No quiz questions available yet.</p>
          <button onClick={onClose} className="px-6 py-2 bg-blue-600 rounded-xl text-white text-xs font-black uppercase">Close</button>
        </div>
      </div>
    );
  }

  const currentQuestion = quiz[currentQuestionIndex];

  const handleOptionSelect = (index: number) => {
    if (showResult) return;
    setSelectedOption(index);
    setShowResult(true);
    if (index === currentQuestion.correctAnswer) {
      setScore(prev => prev + 1);
    }
  };

  const handleNext = () => {
    if (currentQuestionIndex < quiz.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setSelectedOption(null);
      setShowResult(false);
    } else {
      setQuizFinished(true);
    }
  };

  const resetQuiz = () => {
    setCurrentQuestionIndex(0);
    setSelectedOption(null);
    setShowResult(false);
    setScore(0);
    setQuizFinished(false);
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className={cn(
          "w-full max-w-2xl p-8 rounded-[3rem] border-2 shadow-2xl relative overflow-hidden",
          theme === 'dark' ? "bg-zinc-900 border-zinc-800" : "bg-white border-zinc-100"
        )}
      >
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 p-2 hover:bg-zinc-500/10 rounded-full transition-all z-10"
        >
          <X className="w-6 h-6 text-zinc-500" />
        </button>

        <div className="absolute top-0 right-0 p-12 opacity-[0.03] pointer-events-none">
          <Brain className={cn("w-64 h-64", theme === 'dark' ? "text-blue-500" : "text-blue-900")} />
        </div>

        {!quizFinished ? (
          <div className="space-y-8 relative">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 bg-blue-500/10 text-blue-500 rounded-full text-[10px] font-black uppercase tracking-widest">
                  Question {currentQuestionIndex + 1} of {quiz.length}
                </span>
              </div>
              <h3 className={cn("text-2xl font-black leading-tight", theme === 'dark' ? "text-white" : "text-zinc-900")}>
                {currentQuestion.question}
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {currentQuestion.options.map((option, idx) => (
                <button
                  key={idx}
                  onClick={() => handleOptionSelect(idx)}
                  disabled={showResult}
                  className={cn(
                    "p-5 rounded-2xl border-2 text-left transition-all duration-300 flex items-center justify-between group",
                    selectedOption === idx 
                      ? (idx === currentQuestion.correctAnswer ? "border-green-500 bg-green-500/10" : "border-red-500 bg-red-500/10")
                      : (showResult && idx === currentQuestion.correctAnswer ? "border-green-500/50 bg-green-500/5" : "hover:border-blue-500/50 hover:bg-blue-500/5"),
                    theme === 'dark' ? "border-zinc-800 bg-zinc-900" : "border-zinc-100 bg-zinc-50"
                  )}
                >
                  <span className={cn("font-bold", theme === 'dark' ? "text-zinc-300" : "text-zinc-700")}>{option}</span>
                  {showResult && idx === currentQuestion.correctAnswer && <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0" />}
                  {showResult && selectedOption === idx && idx !== currentQuestion.correctAnswer && <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />}
                </button>
              ))}
            </div>

            <AnimatePresence>
              {showResult && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    "p-6 rounded-2xl border-l-4",
                    selectedOption === currentQuestion.correctAnswer ? "bg-green-500/10 border-green-500" : "bg-zinc-500/5 border-zinc-500"
                  )}
                >
                  <p className={cn("text-sm font-medium", theme === 'dark' ? "text-zinc-400" : "text-zinc-600")}>
                    <span className="font-black uppercase text-[10px] tracking-widest block mb-1">Explanation</span>
                    {currentQuestion.explanation}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {showResult && (
              <div className="flex justify-end">
                <button
                  onClick={handleNext}
                  className="px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 shadow-xl shadow-blue-600/20"
                >
                  {currentQuestionIndex === quiz.length - 1 ? "Finish Quiz" : "Next Question"}
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center space-y-8 py-8 relative">
            <div className="space-y-4">
              <div className="w-24 h-24 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto border-4 border-blue-500/20">
                <CheckCircle2 className="w-12 h-12 text-blue-500" />
              </div>
              <div className="space-y-1">
                <h3 className={cn("text-4xl font-black uppercase tracking-tighter", theme === 'dark' ? "text-white" : "text-zinc-900")}>
                  Quiz Completed!
                </h3>
                <p className="text-zinc-500 font-bold uppercase text-xs tracking-widest">Neural retention verified</p>
              </div>
            </div>

            <div className="inline-block p-8 bg-zinc-500/5 rounded-[2rem] border border-zinc-500/10">
              <div className="text-5xl font-black tracking-tighter text-blue-500 mb-1">{score}/{quiz.length}</div>
              <div className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Correct Answers</div>
            </div>

            <div className="flex justify-center gap-4">
              <button
                onClick={resetQuiz}
                className="px-8 py-4 bg-zinc-800 hover:bg-zinc-700 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                Try Again
              </button>
              <button
                onClick={onClose}
                className="px-12 py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl shadow-blue-600/20"
              >
                Close Results
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};
