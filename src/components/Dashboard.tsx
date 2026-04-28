import React from 'react';
import { motion } from 'motion/react';
import { useCognitiveSystem } from '../lib/CognitiveProvider';
import { useAuth } from './AuthContext';
import { Note, LearningUnit } from '../types';
import { XAxis, Tooltip, ResponsiveContainer, AreaChart, Area, Radar, RadarChart, PolarGrid, PolarAngleAxis } from 'recharts';
import { Battery, Zap, Brain, MousePointer2, Timer, AlertCircle, Sparkles, MessageCircle, Play, Eye, Target, BookOpen } from 'lucide-react';
import { cn } from '../lib/utils';
import { AppLogo } from './AppLogo';
import { EyeTracker } from './EyeTracker';
import { getFirstTinyStep } from '../lib/gemini';

const DailyRestart: React.FC = () => {
  const { 
    notes, 
    theme, 
    setCurrentUnitIndex, 
    addLearningUnit, 
    units, 
    setActiveTab, 
    setOnboardingConfirmed,
    setActiveTinyStep
  } = useCognitiveSystem();
  const topNotes = notes
    .filter(n => !n.archived)
    .sort((a, b) => b.createdAt - a.createdAt) // Recent first
    .slice(0, 5);
  
  if (topNotes.length === 0) return null;

  const handleStart = async (note: Note) => {
    const targetContent = note.optimizedContent || note.content;
    const existingIdx = units.findIndex(u => u.title === note.title && u.content === targetContent);
    
    // Fetch and set tiny step immediately
    getFirstTinyStep(targetContent).then(step => {
      setActiveTinyStep(step);
    });

    if (existingIdx !== -1) {
      setCurrentUnitIndex(existingIdx);
    } else {
      addLearningUnit({ 
        title: note.title, 
        content: targetContent, 
        format: 'text', 
        difficulty: 'standard',
        sources: note.sources
      });
      setCurrentUnitIndex(units.length); // Point to the newly added unit
    }
    setActiveTab('library');
    setOnboardingConfirmed(true);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "p-6 rounded-[2.5rem] border-2 border-blue-500/20 mb-8 relative overflow-hidden",
        theme === 'dark' ? "bg-blue-500/5 shadow-[0_0_50px_-20px_rgba(59,130,246,0.1)]" : "bg-blue-50"
      )}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-500 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/30">
            <Play className="text-white fill-current w-5 h-5 ml-0.5" />
          </div>
          <div>
            <h3 className="text-lg font-black uppercase tracking-tight">Pick one tiny thing to start</h3>
            <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">Beat the friction with a 2-minute win</p>
          </div>
        </div>
        
        <button 
          onClick={() => handleStart(topNotes[0])}
          className="bg-blue-600 text-white px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-widest shadow-xl shadow-blue-500/30 hover:scale-[1.02] active:scale-95 transition-all flex items-center gap-2"
        >
          <Sparkles className="w-4 h-4" />
          Start for Me
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {topNotes.slice(0, 3).map((note, idx) => (
          <button
            key={note.id}
            onClick={() => handleStart(note)}
            className={cn(
              "p-5 rounded-2xl border-2 text-left transition-all hover:scale-[1.02] active:scale-95 group relative overflow-hidden",
              theme === 'dark' ? "bg-zinc-900 border-zinc-800 hover:border-blue-500" : "bg-white border-zinc-200 hover:border-blue-500"
            )}
          >
            {idx === 0 && (
              <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-100 transition-opacity">
                <Sparkles className="w-8 h-8 text-blue-500" />
              </div>
            )}
            <div className="flex items-center gap-2 mb-3">
              <div className={cn(
                "px-2 py-0.5 rounded-full text-[8px] font-black uppercase",
                idx === 0 ? "bg-blue-500/20 text-blue-400" : "bg-zinc-500/10 text-zinc-500"
              )}>
                {idx === 0 ? 'AI Recommended: Start' : 'Queue'}
              </div>
              <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest">{note.readingTime || 2}m</span>
            </div>
            <p className={cn("text-xs font-black uppercase tracking-tight line-clamp-1 mb-1", theme === 'dark' ? "text-white" : "text-zinc-900")}>{note.title}</p>
          </button>
        ))}
        
        <button
          onClick={() => setActiveTab('chat')}
          className={cn(
            "p-5 rounded-2xl border-2 border-dashed text-left transition-all hover:scale-[1.02] active:scale-95 group flex flex-col justify-center gap-3",
            theme === 'dark' ? "bg-blue-500/5 border-blue-500/20 hover:border-blue-500" : "bg-blue-50 border-blue-200 hover:border-blue-500 shadow-sm"
          )}
        >
          <div className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-blue-500" />
            <span className="text-[8px] font-black uppercase tracking-[0.2em] text-blue-500">Collaborate</span>
          </div>
          <p className={cn("text-xs font-black uppercase tracking-tight", theme === 'dark' ? "text-white" : "text-zinc-900")}>Start a Brain Sync</p>
        </button>
      </div>
    </motion.div>
  );
};

const ChatPreview: React.FC = () => {
  const { conversations, setActiveTab, setActiveChatId, theme } = useCognitiveSystem();
  const { user } = useAuth();
  
  const recentConversations = conversations.slice(0, 3);

  return (
    <div className={cn(
      "p-6 rounded-[2.5rem] border h-full flex flex-col",
      theme === 'dark' ? "bg-zinc-900/50 border-zinc-800 text-zinc-100" : "bg-white border-zinc-100 text-zinc-900 shadow-xl"
    )}>
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">Chats</h3>
        <button 
          onClick={() => setActiveTab('chat')}
          className="text-[10px] font-black uppercase tracking-widest text-blue-500 hover:text-blue-400"
        >
          View All
        </button>
      </div>

      <div className="space-y-4 flex-1">
        {recentConversations.length > 0 ? (
          recentConversations.map(conv => {
            const other = conv.participantDetails.find(p => p.uid !== user?.uid) || conv.participantDetails[0];
            return (
              <button 
                key={conv.id} 
                onClick={() => {
                  setActiveTab('chat');
                  setActiveChatId(conv.id);
                }}
                className={cn(
                  "w-full p-4 rounded-2xl border text-left transition-all hover:scale-[1.02] flex items-center gap-4 group",
                  theme === 'dark' ? "bg-zinc-800/50 border-zinc-700 hover:border-blue-500" : "bg-zinc-50 border-zinc-200 hover:border-blue-500 shadow-sm"
                )}
              >
                <div className="relative">
                  {other.photoURL ? (
                    <img src={other.photoURL} alt="" className="w-10 h-10 rounded-full border border-zinc-700 object-cover" />
                  ) : (
                    <img src={`https://api.dicebear.com/7.x/bottts/svg?seed=${other.uid || 'anon'}`} alt="" className="w-10 h-10 rounded-full border border-zinc-700 object-cover opacity-80" />
                  )}
                  <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-zinc-900 shadow-lg shadow-green-500/20" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-black uppercase tracking-tight truncate">{other.displayName}</p>
                  <p className="text-[9px] text-zinc-500 truncate opacity-60 font-bold tracking-tight">
                    {conv.lastMessage || 'Channel established...'}
                  </p>
                </div>
              </button>
            )
          })
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-center flex-1">
            <MessageCircle className="w-8 h-8 mb-2 opacity-30" />
            <p className="text-[10px] font-bold uppercase tracking-widest leading-tight opacity-30 mb-4">No active<br/>channels</p>
            <button 
              onClick={() => setActiveTab('chat')}
              className="px-4 py-2 rounded-xl bg-blue-600/10 text-blue-500 border border-blue-500/20 text-[10px] font-black uppercase tracking-widest hover:bg-blue-600 hover:text-white transition-all active:scale-95"
            >
              Start New Sync
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export const Dashboard: React.FC = () => {
  const { 
    batteryLevel, 
    metrics, 
    focusLevel, 
    theme, 
    mode, 
    setActiveTab,
    setShowAddNoteModal
  } = useCognitiveSystem();
  const { user } = useAuth();
  const firstName = user?.displayName?.split(' ')[0] || 'Learner';

  const patternData = [
    { subject: 'Numerical', A: metrics.patternBreakdown?.numerical || 20, fullMark: 100 },
    { subject: 'Textual', A: metrics.patternBreakdown?.textual || 40, fullMark: 100 },
    { subject: 'Spatial', A: metrics.patternBreakdown?.spatial || 60, fullMark: 100 },
    { subject: 'Recall', A: 80 - metrics.interferenceScore, fullMark: 100 },
    { subject: 'Velocity', A: metrics.inputVelocity, fullMark: 100 },
  ];

  const historyData = [
    { time: '0m', focus: 80, load: 20 },
    { time: '5m', focus: 85, load: 25 },
    { time: '10m', focus: 70, load: 45 },
    { time: '15m', focus: 60, load: 60 },
    { time: '20m', focus: 40, load: 80 },
    { time: 'Now', focus: 100 - metrics.interferenceScore, load: metrics.interferenceScore },
  ];

  return (
    <div className={cn(
      "space-y-6 p-6 rounded-[2rem] border transition-all duration-500",
      theme === 'dark' 
        ? "bg-zinc-950 border-zinc-800 text-zinc-100" 
        : "bg-white border-zinc-200 text-zinc-900 shadow-2xl"
    )}>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-black flex items-center gap-2 uppercase tracking-tighter">
            <Sparkles className="w-6 h-6 text-blue-500" />
            Greetings, {firstName}
          </h2>
          <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest">Your neural state is optimized and ready</p>
        </div>
        
        <div className="flex items-center gap-3">
          <button 
            onClick={() => {
              setActiveTab('archive');
              setShowAddNoteModal(true);
            }}
            className={cn(
              "px-4 py-1.5 rounded-xl border transition-all flex items-center gap-2 text-[10px] font-black uppercase tracking-widest active:scale-95 group",
              theme === 'dark' ? "bg-blue-600 border-blue-500 text-white" : "bg-blue-600 border-blue-500 text-white shadow-xl shadow-blue-500/20"
            )}
          >
            <AppLogo size="sm" className="rounded-md border-none shadow-none group-hover:scale-110 transition-transform" />
            New Note
          </button>
          <button 
            onClick={() => setActiveTab('chat')}
            className={cn(
              "px-4 py-1.5 rounded-xl border transition-all flex items-center gap-2 text-[10px] font-black uppercase tracking-widest active:scale-95 group",
              theme === 'dark' ? "bg-zinc-800 border-zinc-700 text-zinc-300 hover:text-white" : "bg-white border-zinc-200 text-zinc-600 hover:text-blue-500 shadow-sm"
            )}
          >
            <MessageCircle className="w-3.5 h-3.5" />
            Chats
          </button>
          <div className={cn(
            "px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-colors",
            focusLevel === 'high' ? "bg-green-500/10 text-green-500 border-green-500/20" :
            focusLevel === 'medium' ? "bg-yellow-500/10 text-yellow-500 border-yellow-500/20" :
            "bg-red-500/10 text-red-500 border-red-500/20 shadow-[0_0_15px_rgba(239,68,68,0.2)]"
          )}>
            State: {focusLevel}
          </div>
          <div className="flex items-center gap-2 px-4 py-1.5 rounded-xl bg-blue-500/10 text-blue-500 border border-blue-500/20 text-[10px] font-black uppercase tracking-widest">
            {mode === 'deep-focus' && <Target className="w-3 h-3" />}
            {mode === 'adhd' && <Zap className="w-3 h-3" />}
            {mode === 'dyslexia' && <Brain className="w-3 h-3" />}
            {mode === 'standard' && <BookOpen className="w-3 h-3" />}
            {mode} Mode
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3">
           <DailyRestart />
        </div>
        <div className="lg:col-span-1">
           <ChatPreview />
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-1 gap-6">
        <EyeTracker />
      </div>
      
      {(focusLevel as string) !== 'fatigued' ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Module A: Focus Fuel Gauge */}
            <div className={cn(
              "p-5 rounded-3xl border relative overflow-hidden group transition-all",
              theme === 'dark' ? "bg-zinc-900/50 border-zinc-800" : "bg-zinc-50 border-zinc-200"
            )}>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Focus Fuel</span>
                <Battery className={cn(
                  "w-5 h-5",
                  batteryLevel > 50 ? "text-green-400" : batteryLevel > 20 ? "text-yellow-400" : "text-red-400"
                )} />
              </div>
              <div className="space-y-2">
                <div className="text-3xl font-black tracking-tighter">{Math.round(batteryLevel)}%</div>
                <div className="h-2 w-full bg-zinc-800 dark:bg-zinc-800 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${batteryLevel}%` }}
                    className={cn(
                      "h-full rounded-full transition-all duration-1000",
                      batteryLevel > 50 ? "bg-green-500" : batteryLevel > 20 ? "bg-yellow-500" : "bg-red-500"
                    )}
                  />
                </div>
              </div>
              <p className="text-[9px] text-zinc-500 mt-4 leading-tight uppercase font-bold">
                {batteryLevel < 30 ? "⚠️ Critical Fatigue: Triggering 5-min brain break" : "Stable reserves for high-depth processing"}
              </p>
            </div>

            {/* Module B: Processing Speed Analysis */}
            <div className={cn(
              "p-5 rounded-3xl border transition-all",
              theme === 'dark' ? "bg-zinc-900/50 border-zinc-800" : "bg-zinc-50 border-zinc-200"
            )}>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Processing Speed</span>
                <Timer className="w-5 h-5 text-blue-400" />
              </div>
              <div className="space-y-1">
                <div className="text-3xl font-black tracking-tighter">{metrics.wpm || '0'} WPM</div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold text-zinc-500 uppercase">Baseline: {metrics.readingBaseline}</span>
                  {metrics.wpm < metrics.readingBaseline * 0.5 && (
                    <div className="flex items-center gap-1 text-orange-400 bg-orange-400/10 px-2 py-0.5 rounded-full text-[8px] font-black uppercase">
                      <AlertCircle className="w-2.5 h-2.5" /> Reading Block
                    </div>
                  )}
                </div>
              </div>
              <p className="text-[9px] text-zinc-500 mt-4 leading-tight uppercase font-bold">
                {metrics.wpm < metrics.readingBaseline * 0.5 ? "Detected text looping. Suggesting Audio Mode." : "Decoding speed within optimal variance."}
              </p>
            </div>

            {/* Module C: Sensory Sensitivity Meter */}
            <div className={cn(
              "p-5 rounded-3xl border transition-all",
              theme === 'dark' ? "bg-zinc-900/50 border-zinc-800" : "bg-zinc-50 border-zinc-200"
            )}>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Sensory Meter</span>
                <MousePointer2 className="w-5 h-5 text-purple-400" />
              </div>
              <div className="space-y-4">
                <div className="flex justify-between items-end">
                  <div className="text-3xl font-black tracking-tighter">{Math.round(metrics.sensoryVolatility)}</div>
                  <span className="text-[10px] font-bold text-zinc-500 uppercase mb-1">Index</span>
                </div>
                <div className="flex gap-1 h-3">
                  {[...Array(10)].map((_, i) => (
                    <div 
                      key={i} 
                      className={cn(
                        "flex-1 rounded-sm transition-colors",
                        i < (metrics.sensoryVolatility / 10) 
                          ? (metrics.sensoryVolatility > 70 ? "bg-red-500" : "bg-purple-500") 
                          : "bg-zinc-800"
                      )} 
                    />
                  ))}
                </div>
              </div>
              <p className="text-[9px] text-zinc-500 mt-4 leading-tight uppercase font-bold">
                {metrics.sensoryVolatility > 60 ? "Erratic patterns. Activating Minimalist Mode." : "Sensory environment is well-balanced."}
              </p>
            </div>

            {/* Module D: Retention Friction */}
            <div className={cn(
              "p-5 rounded-3xl border transition-all",
              theme === 'dark' ? "bg-zinc-900/50 border-zinc-800" : "bg-zinc-50 border-zinc-200"
            )}>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Recall Friction</span>
                <Brain className="w-5 h-5 text-indigo-400" />
              </div>
              <div className="space-y-1">
                <div className="text-3xl font-black tracking-tighter">{Math.round(metrics.interferenceScore)}</div>
                <div className="text-[10px] font-bold text-zinc-500 uppercase">Interference Delta</div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {metrics.errorRate > 0.3 && <span className="bg-red-500/10 text-red-500 border border-red-500/20 px-2 py-0.5 rounded text-[8px] font-black uppercase">Pattern Errors Detected</span>}
                {(focusLevel as string) === 'fatigued' && <span className="bg-orange-500/10 text-orange-500 border border-orange-500/20 px-2 py-0.5 rounded text-[8px] font-black uppercase">Skewed Response Latency</span>}
              </div>
            </div>

            {/* Module E: Biological Focus Stability */}
            <div className={cn(
              "p-5 rounded-3xl border transition-all overflow-hidden relative",
              theme === 'dark' ? "bg-zinc-900/50 border-zinc-800" : "bg-zinc-50 border-zinc-200"
            )}>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Biological Focus</span>
                <Eye className={cn("w-5 h-5", metrics.gazeStability > 70 ? "text-blue-400" : "text-yellow-400")} />
              </div>
              <div className="space-y-2">
                <div className="text-3xl font-black tracking-tighter">{Math.round(metrics.gazeStability)}%</div>
                <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
                  <motion.div 
                    className="h-full bg-blue-500"
                    animate={{ width: `${metrics.gazeStability}%` }}
                  />
                </div>
              </div>
              <p className="text-[9px] text-zinc-500 mt-4 leading-tight uppercase font-bold">
                {metrics.gazeStability < 60 ? "⚠️ Focus drifting. Detected looping eye movements." : "Steady biological engagement detected."}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-4">
            {/* Error Pattern Spider Chart */}
            <div className={cn(
              "p-6 rounded-[2.5rem] border",
              theme === 'dark' ? "bg-zinc-900/30 border-zinc-800" : "bg-zinc-50/50 border-zinc-200"
            )}>
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 mb-6">Cognitive Pattern Recognition</h3>
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="80%" data={patternData}>
                    <PolarGrid stroke={theme === 'dark' ? "#3f3f46" : "#e5e5e5"} />
                    <PolarAngleAxis 
                      dataKey="subject" 
                      tick={{ fill: theme === 'dark' ? '#71717a' : '#52525b', fontSize: 10, fontWeight: 700 }} 
                    />
                    <Radar
                      name="Cognitive Profile"
                      dataKey="A"
                      stroke="#3b82f6"
                      fill="#3b82f6"
                      fillOpacity={0.3}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Cognitive Load History */}
            <div className={cn(
              "p-6 rounded-[2.5rem] border",
              theme === 'dark' ? "bg-zinc-900/30 border-zinc-800" : "bg-zinc-50/50 border-zinc-200"
            )}>
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 mb-6">Friction vs Flow History</h3>
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={historyData}>
                    <defs>
                      <linearGradient id="colorFocus" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorLoad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="time" stroke="#52525b" fontSize={10} axisLine={false} tickLine={false} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: theme === 'dark' ? '#09090b' : '#ffffff', border: '1px solid #27272a', borderRadius: '16px', fontSize: '10px' }}
                    />
                    <Area type="monotone" dataKey="focus" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorFocus)" />
                    <Area type="monotone" dataKey="load" stroke="#ef4444" strokeWidth={2} fillOpacity={1} fill="url(#colorLoad)" strokeDasharray="5 5" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      ) : (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="p-12 text-center space-y-6"
        >
          <div className="w-16 h-16 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto">
            <Zap className="text-blue-500 w-8 h-8 opacity-50" />
          </div>
          <p className="text-zinc-500 font-bold uppercase text-xs tracking-widest max-w-xs mx-auto">
            Interface simplified to reduce cognitive strain. Take a short 5-minute break or pick a tiny task above.
          </p>
        </motion.div>
      )}
    </div>
  );
};
