import React, { useState } from 'react';
import { useCognitiveSystem } from '../lib/CognitiveProvider';
import { CheckCircle2, Circle } from 'lucide-react';
import { cn } from '../lib/utils';

const QUIZ_BANK = [
  {
    question: "What is the main limitation of working memory according to the text?",
    options: ["Infinite capacity", "Transitory and limited capacity", "Stored in muscles", "Unaffected by stress"],
    correct: 1
  },
  {
    question: "Which type of cognitive load refers to the effort required to build mental schemas?",
    options: ["Intrinsic", "Extraneous", "Germane", "Static"],
    correct: 2
  }
];

export const MicroQuiz: React.FC<{ onComplete: (success: boolean) => void }> = ({ onComplete }) => {
  const { currentUnitIndex, updateMetrics, theme } = useCognitiveSystem();
  const [selected, setSelected] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  
  const question = QUIZ_BANK[currentUnitIndex % QUIZ_BANK.length];

  const handleSubmit = () => {
    if (selected === null) return;
    setSubmitted(true);
    const isCorrect = selected === question.correct;
    
    // Impact metrics
    updateMetrics({ errorRate: isCorrect ? 0 : 50 });
    
    setTimeout(() => {
      onComplete(isCorrect);
    }, 1500);
  };

  return (
    <div className={cn(
      "p-8 rounded-[2.5rem] border max-w-lg mx-auto fixed inset-0 m-auto h-fit z-50 shadow-2xl transition-colors duration-500",
      theme === 'dark' ? "bg-zinc-950 border-zinc-800" : "bg-white border-zinc-200"
    )}>
      <h3 className="text-[10px] font-black text-blue-500 uppercase tracking-[0.2em] mb-4">Focus Check Calibration</h3>
      <p className={cn(
        "text-xl font-bold mb-6 tracking-tight",
        theme === 'dark' ? "text-white" : "text-zinc-900"
      )}>{question.question}</p>
      
      <div className="space-y-3">
        {question.options.map((option, idx) => (
          <button
            key={idx}
            disabled={submitted}
            onClick={() => setSelected(idx)}
            className={cn(
              "w-full p-4 rounded-2xl flex items-center justify-between border transition-all",
              theme === 'dark' 
                ? (selected === idx ? "border-blue-500 bg-blue-500/10 text-white shadow-[0_0_15px_rgba(59,130,246,0.1)]" : "border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:border-zinc-700")
                : (selected === idx ? "border-blue-500 bg-blue-50 text-zinc-900" : "border-zinc-200 bg-zinc-50 text-zinc-600 hover:border-zinc-300"),
              submitted && idx === question.correct ? "!border-green-500 !bg-green-500/10" : "",
              submitted && selected === idx && idx !== question.correct ? "!border-red-500 !bg-red-500/10" : ""
            )}
          >
            <span className="text-sm font-bold">{option}</span>
            {selected === idx ? <CheckCircle2 className="w-5 h-5" /> : <Circle className={cn("w-5 h-5", theme === 'dark' ? "text-zinc-800" : "text-zinc-300")} />}
          </button>
        ))}
      </div>

      <button
        onClick={handleSubmit}
        disabled={selected === null || submitted}
        className={cn(
          "w-full mt-8 py-4 rounded-2xl font-black uppercase tracking-widest transition-all shadow-xl active:scale-95 disabled:opacity-30",
          theme === 'dark' ? "bg-white text-black hover:bg-zinc-200" : "bg-zinc-900 text-white hover:bg-black shadow-zinc-900/20"
        )}
      >
        {submitted ? "Verifying Cognition..." : "Finalize Response"}
      </button>
    </div>
  );
};
