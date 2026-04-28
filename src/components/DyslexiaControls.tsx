import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sliders, Type, Ruler, CheckCircle2, Play, Sparkles, Loader2, RotateCcw, Minimize2 } from 'lucide-react';
import { useCognitiveSystem } from '../lib/CognitiveProvider';
import { cn } from '../lib/utils';

interface DyslexiaControlsProps {
  onSimplify: () => Promise<void>;
  isSimplifying: boolean;
  isSimplified: boolean;
}

export const DyslexiaControls: React.FC<DyslexiaControlsProps> = ({ onSimplify, isSimplifying, isSimplified }) => {
  const { theme, dyslexiaSettings, updateDyslexiaSettings } = useCognitiveSystem();
  const [activeToolkitTab, setActiveToolkitTab] = useState<'text' | 'layout' | 'audio'>('text');
  const [isMinimized, setIsMinimized] = useState(false);

  return (
    <>
      <AnimatePresence mode="wait">
        {isMinimized ? (
          <motion.button
            key="minimized"
            initial={{ opacity: 0, scale: 0.8, x: 20 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.8, x: 20 }}
            onClick={() => setIsMinimized(false)}
            className={cn(
              "fixed right-8 top-32 z-[60] p-4 rounded-full backdrop-blur-xl shadow-2xl border transition-all active:scale-95 group",
              theme === 'dark' ? "bg-blue-600/90 border-blue-500/50" : "bg-blue-500 border-blue-200"
            )}
            title="Expand Toolkit"
          >
            <Sliders className="w-6 h-6 text-white group-hover:rotate-12 transition-transform" />
            <motion.div 
              layoutId="expand-hint"
              className="absolute -top-1 -right-1 w-3 h-3 bg-white rounded-full shadow-sm animate-pulse" 
            />
          </motion.button>
        ) : (
          <motion.div 
            key="expanded"
            drag
            dragMomentum={false}
            initial={{ opacity: 0, scale: 0.95, x: 20 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.95, x: 20 }}
            className={cn(
              "fixed right-8 top-32 z-[60] p-0 rounded-[2rem] backdrop-blur-xl shadow-2xl space-y-0 w-72 border flex flex-col overflow-hidden cursor-move",
              theme === 'dark' ? "bg-zinc-900/95 border-zinc-800" : "bg-white/95 border-zinc-200"
            )}
          >
            {/* Header - Drag Handle */}
            <div className="p-6 pb-4 border-b border-zinc-800/50 select-none">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-blue-500/10 rounded-xl">
                    <Sliders className="w-4 h-4 text-blue-500" />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 font-lexend">Dyslexia Toolkit</span>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => updateDyslexiaSettings({
                      fontSize: 18,
                      lineSpacing: 1.8,
                      letterSpacing: 0.05,
                      backgroundTint: 'none',
                      readingRuler: false,
                      ttsSpeed: 1.0,
                      fontSelection: 'open-dyslexic',
                    })}
                    className="p-1.5 hover:bg-zinc-500/10 rounded-lg text-zinc-500 hover:text-blue-500 transition-all"
                    title="Reset to Defaults"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <button 
                    onClick={() => setIsMinimized(true)}
                    className="p-1.5 hover:bg-zinc-500/10 rounded-lg text-zinc-500 hover:text-blue-500 transition-all"
                    title="Minimize Toolkit"
                  >
                    <Minimize2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

        {/* Tab Selector */}
        <div className="flex p-1 bg-zinc-800/50 rounded-xl gap-1">
          {(['text', 'layout', 'audio'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveToolkitTab(tab)}
              className={cn(
                "flex-1 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all",
                activeToolkitTab === tab 
                  ? "bg-blue-600 text-white shadow-lg" 
                  : "text-zinc-500 hover:text-zinc-300"
              )}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>
      
      <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto custom-scrollbar">
        {activeToolkitTab === 'text' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <div className="p-4 rounded-2xl bg-zinc-800/20 border border-zinc-800/50 space-y-4">
              <div className="space-y-3">
                 <div className="flex justify-between items-center">
                   <div className="flex items-center gap-2">
                     <Type className="w-3 h-3 text-zinc-500" />
                     <span className="text-[10px] font-bold text-zinc-400 uppercase">Text Scale</span>
                   </div>
                   <span className="text-[10px] font-mono text-blue-400 bg-blue-400/10 px-2 py-0.5 rounded">{dyslexiaSettings.fontSize}px</span>
                 </div>
                 <input 
                   type="range" min="14" max="32" value={dyslexiaSettings.fontSize}
                   onChange={(e) => updateDyslexiaSettings({ fontSize: parseInt(e.target.value) })}
                   className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                 />
              </div>

              <div className="space-y-3">
                 <div className="flex justify-between items-center">
                   <div className="flex items-center gap-2">
                     <div className="w-3 h-1 bg-zinc-500 rounded" />
                     <span className="text-[10px] font-bold text-zinc-400 uppercase">Line Height</span>
                   </div>
                   <span className="text-[10px] font-mono text-blue-400 bg-blue-400/10 px-2 py-0.5 rounded">{dyslexiaSettings.lineSpacing}</span>
                 </div>
                 <input 
                   type="range" min="1.2" max="3.0" step="0.1" value={dyslexiaSettings.lineSpacing}
                   onChange={(e) => updateDyslexiaSettings({ lineSpacing: parseFloat(e.target.value) })}
                   className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                 />
              </div>

              <div className="space-y-3">
                 <div className="flex justify-between items-center">
                   <div className="flex items-center gap-2">
                     <div className="flex gap-0.5">
                        <div className="w-1 h-3 bg-zinc-500 rounded" />
                        <div className="w-1 h-3 bg-zinc-500 rounded" />
                     </div>
                     <span className="text-[10px] font-bold text-zinc-400 uppercase">Letter Spacing</span>
                   </div>
                   <span className="text-[10px] font-mono text-blue-400 bg-blue-400/10 px-2 py-0.5 rounded">{dyslexiaSettings.letterSpacing}</span>
                 </div>
                 <input 
                   type="range" min="0" max="0.3" step="0.01" value={dyslexiaSettings.letterSpacing}
                   onChange={(e) => updateDyslexiaSettings({ letterSpacing: parseFloat(e.target.value) })}
                   className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                 />
              </div>
            </div>

            <div className="space-y-3">
              <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1 font-bold">Type Selection</span>
              <div className="relative">
                <select
                  value={dyslexiaSettings.fontSelection}
                  onChange={(e) => updateDyslexiaSettings({ fontSelection: e.target.value as any })}
                  className={cn(
                    "w-full p-3 rounded-xl text-[10px] font-black uppercase transition-all border appearance-none outline-none cursor-pointer pr-10",
                    theme === 'dark' 
                      ? "bg-zinc-800/50 border-zinc-800 text-zinc-300 hover:border-zinc-700" 
                      : "bg-zinc-50 border-zinc-200 text-zinc-600 hover:border-zinc-300"
                  )}
                >
                  <option value="open-dyslexic">OpenDyslexic (Recommended)</option>
                  <option value="lexend">Lexend (Weighted)</option>
                  <option value="standard">Arial (System Default)</option>
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                  <Type className="w-3.5 h-3.5 text-zinc-500" />
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {activeToolkitTab === 'layout' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <div className="space-y-3">
              <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1 font-bold">Focus Tools</span>
              <div className="flex items-center justify-between p-3 rounded-2xl bg-zinc-800/30 border border-zinc-800/50">
                <div className="flex items-center gap-2">
                  <Ruler className="w-4 h-4 text-zinc-500" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Reading Ruler</span>
                </div>
                <button 
                  onClick={() => updateDyslexiaSettings({ readingRuler: !dyslexiaSettings.readingRuler })}
                  className={cn("w-10 h-6 rounded-full transition-all relative", dyslexiaSettings.readingRuler ? "bg-blue-600" : "bg-zinc-700")}
                >
                  <motion.div 
                    animate={{ x: dyslexiaSettings.readingRuler ? 18 : 2 }}
                    className="absolute top-1 left-0 w-4 h-4 bg-white rounded-full"
                  />
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 ml-1 font-bold">Background Tint</span>
              <div className="grid grid-cols-4 gap-2 bg-zinc-800/30 p-2 rounded-2xl border border-zinc-800/50">
                {(['none', 'cream', 'blue', 'sepia'] as const).map(tint => (
                  <button
                    key={tint}
                    onClick={() => updateDyslexiaSettings({ backgroundTint: tint })}
                    className={cn(
                      "h-10 rounded-xl border-2 transition-all relative overflow-hidden",
                      dyslexiaSettings.backgroundTint === tint ? "border-blue-500" : "border-transparent",
                      tint === 'none' ? (theme === 'dark' ? "bg-zinc-800" : "bg-zinc-200") :
                      tint === 'cream' ? "bg-[#fffdd0]" :
                      tint === 'blue' ? "bg-[#e0f2fe]" : "bg-[#f4ebe0]"
                    )}
                    title={`${tint} overlay`}
                  >
                    {dyslexiaSettings.backgroundTint === tint && (
                      <div className="absolute inset-0 flex items-center justify-center bg-blue-500/20">
                        <CheckCircle2 className="w-4 h-4 text-blue-500" />
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {activeToolkitTab === 'audio' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <div className="space-y-3">
               <div className="flex justify-between items-center">
                 <div className="flex items-center gap-2">
                   <Play className="w-3 h-3 text-zinc-500" />
                   <span className="text-[10px] font-bold text-zinc-400 uppercase">Reading Speed</span>
                 </div>
                 <span className="text-[10px] font-mono text-blue-400 bg-blue-400/10 px-2 py-0.5 rounded">{dyslexiaSettings.ttsSpeed}x</span>
               </div>
               <input 
                 type="range" min="0.5" max="2.0" step="0.1" value={dyslexiaSettings.ttsSpeed}
                 onChange={(e) => updateDyslexiaSettings({ ttsSpeed: parseFloat(e.target.value) })}
                 className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
               />
            </div>

            <div className="p-4 rounded-2xl bg-blue-500/5 border border-blue-500/10">
              <p className="text-[9px] text-zinc-500 leading-relaxed font-bold uppercase italic tracking-tighter">
                * Adjusting speed helps synchronize auditory and visual tracking, reducing cognitive load for dyslexic learners.
              </p>
            </div>
          </motion.div>
        )}

        <div className="pt-2 border-t border-zinc-800/50">
          <button 
            onClick={onSimplify}
            disabled={isSimplifying}
            className={cn(
              "w-full py-4 rounded-2xl flex items-center justify-center gap-2 transition-all disabled:opacity-50 font-black uppercase tracking-[0.2em] text-[10px] shadow-lg",
              isSimplified ? "bg-amber-600 hover:bg-amber-500 shadow-amber-500/20" : "bg-blue-600 hover:bg-blue-500 shadow-blue-500/20",
              "text-white"
            )}
          >
            {isSimplifying ? <Loader2 className="w-4 h-4 animate-spin" /> : (isSimplified ? <RotateCcw className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />)}
            <span>{isSimplified ? 'Revert to Original' : 'Simplify Content'}</span>
          </button>
        </div>
      </div>
    </motion.div>
  )}
</AnimatePresence>
</>
);
};
