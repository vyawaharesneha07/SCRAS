import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker?url';
import { Upload, FolderPlus, FileText, Brain, ExternalLink, Filter, Folder, File, ArrowRight, Search, RotateCcw, Sparkles, Loader2, AlertCircle, Download, ListTodo, Trash2, Mic, MicOff, Volume2, VolumeX, Split, Star, Target, X, Languages, LayoutGrid, HelpCircle, Bold, Italic, List, Heading2, Pencil, MoreVertical, Archive, ArchiveRestore } from 'lucide-react';
import { useCognitiveSystem } from '../lib/CognitiveProvider';
import { getFirstTinyStep } from '../lib/gemini';
import { generateSpeech, splitIntoChunks } from '../lib/gemini';
import Markdown from 'react-markdown';
import { cn, sanitizeForSpeech } from '../lib/utils';
import { BionicText } from './BionicText';
import { Note } from '../types';

// Set worker for pdfjs using Vite asset URL
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

interface NotesManagementProps {
  hideSources?: boolean;
}

export const NotesManagement: React.FC<NotesManagementProps> = ({ hideSources = false }) => {
  const { 
    theme, 
    mode, 
    notes, 
    folders, 
    addNote, 
    addFolder, 
    updateNote, 
    addLearningUnit,
    archiveNote,
    deleteNote,
    convertToChecklistAction,
    generateQuizAction,
    generateFlashcardsAction,
    units, 
    setCurrentUnitIndex,
    setActiveTab,
    setOnboardingConfirmed,
    setActiveTinyStep,
    dyslexiaSettings,
    setMode,
    showAddNoteModal,
    setShowAddNoteModal,
    setActiveQuizId,
    setActiveFlashcardsId
  } = useCognitiveSystem();
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [viewLimit, setViewLimit] = useState(4);
  const [showArchived, setShowArchived] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [newFolderName, setNewFolderName] = useState('');
  const [showFolderInput, setShowFolderInput] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [showBrainDump, setShowBrainDump] = useState(false);
  const [brainDumpText, setBrainDumpText] = useState('');
  const [newNoteTitle, setNewNoteTitle] = useState('');
  const [newNoteContent, setNewNoteContent] = useState('');
  const [isSpeaking, setIsSpeaking] = useState<string | null>(null);
  const [isTTSLoading, setIsTTSLoading] = useState<string | null>(null);
  const [lowEffortOnly, setLowEffortOnly] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);
  const transcriptRef = useRef('');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const speakingRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const startVoiceCapture = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Voice capture not supported in this browser.");
      return;
    }

    recognitionRef.current = new SpeechRecognition();
    recognitionRef.current.continuous = true;
    recognitionRef.current.interimResults = true;
    
    let finalTranscript = '';
    setTranscript('');
    transcriptRef.current = '';

    recognitionRef.current.onresult = (event: any) => {
      let interimTranscript = '';
      let currentFinal = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          currentFinal += event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }
      finalTranscript += currentFinal;
      const fullText = finalTranscript + interimTranscript;
      setTranscript(fullText);
      transcriptRef.current = fullText;
    };

    recognitionRef.current.onend = () => {
      const fullContent = transcriptRef.current.trim();
      if (fullContent) {
        addNote({
          title: `Voice Note ${new Date().toLocaleTimeString()}`,
          content: fullContent,
          originalContent: fullContent,
          folderId: activeFolderId || undefined,
          format: mode === 'standard' ? 'standard' : mode,
          readingTime: Math.ceil(fullContent.split(/\s+/).length / 200)
        });
      }
      setIsRecording(false);
      setTranscript('');
    };

    recognitionRef.current.start();
    setIsRecording(true);
  };

  const stopVoiceCapture = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  };

  const handleBrainDumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (brainDumpText.trim()) {
      addNote({
        title: `Brain Dump ${new Date().toLocaleTimeString()}`,
        content: brainDumpText.trim(),
        originalContent: brainDumpText.trim(),
        folderId: activeFolderId || undefined,
        format: mode === 'standard' ? 'standard' : mode,
        readingTime: Math.ceil(brainDumpText.trim().split(/\s+/).length / 200)
      });
      setBrainDumpText('');
      setShowBrainDump(false);
    }
  };

  const handleManualNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newNoteTitle.trim() && newNoteContent.trim()) {
      if (editingNoteId) {
        updateNote(editingNoteId, {
          title: newNoteTitle.trim(),
          content: newNoteContent.trim(),
          originalContent: newNoteContent.trim(),
          readingTime: Math.ceil(newNoteContent.trim().split(/\s+/).length / 200)
        });
        setEditingNoteId(null);
      } else {
        addNote({
          title: newNoteTitle.trim(),
          content: newNoteContent.trim(),
          originalContent: newNoteContent.trim(),
          folderId: activeFolderId || undefined,
          format: mode === 'standard' ? 'standard' : mode,
          readingTime: Math.ceil(newNoteContent.trim().split(/\s+/).length / 200)
        });
      }
      setNewNoteTitle('');
      setNewNoteContent('');
      setShowAddNoteModal(false);
    }
  };

  const handleEditNote = (note: Note) => {
    setEditingNoteId(note.id);
    setNewNoteTitle(note.title);
    setNewNoteContent(note.content);
    setShowAddNoteModal(true);
  };

  const handleTTS = async (note: Note) => {
    // 1. Always stop current speech immediately
    window.speechSynthesis.cancel();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    // 2. Toggling off if clicking the same note
    if (speakingRef.current === note.id) {
      setIsSpeaking(null);
      speakingRef.current = null;
      setIsTTSLoading(null);
      return;
    }

    const cleanText = sanitizeForSpeech(note.content);
    setIsSpeaking(note.id);
    speakingRef.current = note.id;
    setIsTTSLoading(note.id);

    // 3. IMMEDIATE Browser TTS Response
    const utterance = new SpeechSynthesisUtterance(cleanText);
    if (mode === 'dyslexia') utterance.rate = dyslexiaSettings.ttsSpeed;
    
    utterance.onstart = () => {
      // Safety check: if user toggled off between click and speech start
      if (speakingRef.current !== note.id) window.speechSynthesis.cancel();
    };

    utterance.onend = () => {
      // Only clear if Gemini hasn't taken over and we're still on this note
      if (!audioRef.current && speakingRef.current === note.id) {
        setIsSpeaking(null);
        speakingRef.current = null;
      }
    };
    utterance.onerror = () => {
      if (speakingRef.current === note.id) {
        setIsSpeaking(null);
        speakingRef.current = null;
      }
    };
    window.speechSynthesis.speak(utterance);

    // 4. Background High-Quality Fetching
    try {
      const speechBlob = await generateSpeech(cleanText);
      
      // Check if user hasn't toggled off or switched notes during fetch
      if (speechBlob && speakingRef.current === note.id) {
        window.speechSynthesis.cancel();
        
        const url = URL.createObjectURL(speechBlob);
        const audio = new Audio(url);
        audioRef.current = audio;
        if (mode === 'dyslexia') audio.playbackRate = dyslexiaSettings.ttsSpeed;
        
        audio.onended = () => {
          if (speakingRef.current === note.id) {
            setIsSpeaking(null);
            speakingRef.current = null;
          }
          audioRef.current = null;
          URL.revokeObjectURL(url);
        };
        
        audio.play().catch(e => {
          if (e.name !== 'AbortError') console.error("Audio play failed:", e);
        });
      }
    } catch (e) {
      console.error("Gemini TTS failed, sticking with browser:", e);
    } finally {
      if (speakingRef.current === note.id) {
        setIsTTSLoading(null);
      }
    }
  };

  const handleSimplify = async (note: Note) => {
    if (note.status === 'optimizing') return;
    
    // 1. Toggle back if already simplified
    if (note.content !== note.originalContent) {
      updateNote(note.id, {
        content: note.originalContent,
        isOptimized: false,
        status: 'idle'
      });
      return;
    }

    // 2. Immediate retrieval from cache
    if (note.optimizedContent) {
      updateNote(note.id, {
        content: note.optimizedContent,
        isOptimized: true,
        status: 'completed'
      });
      return;
    }

    // 3. Fallback to AI generation
    updateNote(note.id, { status: 'optimizing' });
    try {
      const { optimizeNoteContent } = await import('../lib/gemini');
      const result = await optimizeNoteContent(note.content, 'simplify' as any);
      updateNote(note.id, {
        content: result.optimizedContent,
        optimizedContent: result.optimizedContent,
        isOptimized: true,
        status: 'completed',
        sources: result.sources
      });
    } catch (e) {
      console.error("Simplification error:", e);
      updateNote(note.id, { status: 'error' });
    }
  };

  const handleSplit = async (note: Note) => {
    setIsUploading(true);
    const chunks = await splitIntoChunks(note.content);
    chunks.forEach((chunk, i) => {
      addNote({
        title: `${note.title} [Part ${i + 1}]`,
        content: chunk,
        originalContent: chunk,
        folderId: activeFolderId || undefined,
        format: mode,
        readingTime: 1
      });
    });
    setIsUploading(false);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check file size (Firestore limit is 1MB total doc size)
    // We'll limit to 800KB for text, but allow larger PDFs as we only extract text
    if (file.type !== 'application/pdf' && file.size > 800 * 1024) {
      setUploadError('Text file exceeds 800KB limit for live cognitive bridging. Please split large notes.');
      setTimeout(() => setUploadError(null), 5000);
      return;
    }

    setUploadError(null);
    setIsUploading(true);

    try {
      let text = "";
      if (file.type === 'application/pdf') {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        let fullText = '';
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          const strings = content.items.map((item: any) => item.str);
          fullText += strings.join(' ') + '\n';
        }
        text = fullText;
      } else {
        text = await file.text();
      }

      if (!text.trim()) {
        throw new Error("No readable text found in file.");
      }

      if (text.length > 800000) { // Safety check for extracted text size
        throw new Error("Extracted text exceeds the limit. Please upload a smaller portion.");
      }
      
      // Auto-formatting based on mode
      const format = mode === 'dyslexia' ? 'dyslexia' : 
                     mode === 'adhd' ? 'adhd' : 'standard';

      addNote({
        title: file.name,
        content: text,
        originalContent: text,
        folderId: activeFolderId || undefined,
        format: format,
        readingTime: Math.ceil(text.split(/\s+/).length / 200)
      });
    } catch (err: any) {
      console.error("Upload failed:", err);
      setUploadError(err.message || "Failed to process file. Make sure it's a valid text or PDF file.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleStudy = (note: Note) => {
    const targetContent = note.optimizedContent || note.content;
    
    // Fetch tiny step
    getFirstTinyStep(targetContent).then(step => {
      setActiveTinyStep(step);
    });

    // Check if it's already a unit (by title/content match for simplicity)
    const existingIdx = units.findIndex(u => u.title === note.title && u.content === targetContent);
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
      setCurrentUnitIndex(units.length);
    }
    setActiveTab('library');
    setOnboardingConfirmed(true);
  };

  const handleDeepFocus = (note: Note) => {
    handleStudy(note);
    setMode('deep-focus');
  };

  const handleDownload = (note: Note) => {
    const blob = new Blob([note.content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${note.title.replace(/\.[^/.]+$/, "")}_optimized.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleAddFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (newFolderName.trim()) {
      addFolder(newFolderName.trim());
      setNewFolderName('');
      setShowFolderInput(false);
    }
  };

  // Relevant sources based on mode - filtered for valid content
  const sources = [
    { title: "CHADD: ADHD Support & Resources", url: "https://chadd.org", tags: ["adhd"] },
    { title: "ADDitude: Inside the ADHD Mind", url: "https://www.additudemag.com", tags: ["adhd"] },
    { title: "ADDA: ADHD for Adults", url: "https://add.org", tags: ["adhd"] },
    { title: "International Dyslexia Association", url: "https://dyslexiaida.org", tags: ["dyslexia"] },
    { title: "British Dyslexia Association", url: "https://www.bdadyslexia.org.uk", tags: ["dyslexia"] },
    { title: "Understood: Neurodiversity Support", url: "https://www.understood.org", tags: ["dyslexia", "adhd", "standard"] },
    { title: "CDC: ADHD Information and Basics", url: "https://www.cdc.gov/ncbddd/adhd/index.html", tags: ["standard", "adhd"] },
  ].filter(s => 
    s.url && 
    s.url !== "https://" && 
    !s.url.includes("reliable-site.com") &&
    s.title && 
    (s.tags.includes(mode) || s.tags.includes('standard'))
  );

  const filteredNotes = notes.filter(n => {
    const inFolder = activeFolderId ? n.folderId === activeFolderId : true;
    const isArchived = n.archived ?? false;
    const matchesSearch = n.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         n.content.toLowerCase().includes(searchTerm.toLowerCase());
    return inFolder && matchesSearch && (showArchived ? isArchived : !isArchived);
  });

  const visibleNotes = filteredNotes.slice(0, viewLimit);

  const MarkdownComponents = React.useMemo(() => {
    const wrapWithBionic = (children: React.ReactNode) => {
      if (mode !== 'adhd') return children;
      
      const process = (node: React.ReactNode): React.ReactNode => {
        if (typeof node === 'string') return <BionicText text={node} />;
        if (Array.isArray(node)) return node.map(process);
        if (React.isValidElement(node)) {
          return React.cloneElement(node as React.ReactElement<any>, {
            children: React.Children.map((node.props as any).children, process)
          });
        }
        return node;
      };
      
      return React.Children.map(children, process);
    };

    return {
      p: ({ children }: any) => <p className="mb-2 last:mb-0">{wrapWithBionic(children)}</p>,
      li: ({ children }: any) => <li className="mb-1">{wrapWithBionic(children)}</li>,
      h1: ({ children }: any) => <h1 className="font-bold text-base mb-2">{wrapWithBionic(children)}</h1>,
      h2: ({ children }: any) => <h2 className="font-bold text-sm mb-1">{wrapWithBionic(children)}</h2>,
      h3: ({ children }: any) => <h3 className="font-bold text-xs mb-1">{wrapWithBionic(children)}</h3>,
    };
  }, [mode]);

  return (
    <div className="space-y-8 mt-12 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-2xl font-black flex items-center gap-2 uppercase tracking-tighter">
            <FileText className="w-6 h-6 text-blue-500" />
            SCRAS Workspace
          </h2>
          <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest">Personalized note management & cognitive conversion</p>
        </div>

        <div className="flex flex-col md:flex-row md:items-center gap-4 w-full md:w-auto">
          <div className="relative group flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600 group-focus-within:text-blue-500 transition-colors" />
            <input 
              type="text" 
              placeholder="Search archive..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={cn(
                "w-full pl-10 pr-4 py-3 rounded-2xl border text-xs font-bold transition-all focus:outline-none focus:ring-2 focus:ring-blue-500/20",
                theme === 'dark' ? "bg-zinc-950 border-zinc-800 text-white" : "bg-white border-zinc-200 text-zinc-900"
              )}
            />
          </div>

          <div className="flex items-center gap-3">
            <button 
              onClick={() => setShowAddNoteModal(true)}
              className={cn(
                "p-3 rounded-2xl border transition-all flex items-center gap-2 text-xs font-black uppercase tracking-widest active:scale-95",
                theme === 'dark' ? "bg-blue-600 border-blue-500 text-white hover:bg-blue-500" : "bg-blue-600 border-blue-500 text-white hover:bg-blue-500"
              )}
              title="New Note"
            >
              <FileText className="w-4 h-4" />
              <span className="hidden md:inline">New Note</span>
            </button>

            <button 
              onClick={() => setShowBrainDump(true)}
              className={cn(
                "p-3 rounded-2xl border transition-all flex items-center gap-2 text-xs font-black uppercase tracking-widest active:scale-95",
                theme === 'dark' ? "bg-zinc-900 border-zinc-800 text-blue-400 hover:bg-blue-500/10" : "bg-blue-50 border-blue-100 text-blue-600 hover:bg-blue-100"
              )}
              title="Brain Dump (Text)"
            >
              <Brain className="w-4 h-4" />
              <span className="hidden md:inline">Brain Dump</span>
            </button>

            <button 
              onClick={isRecording ? stopVoiceCapture : startVoiceCapture}
              className={cn(
                "p-3 rounded-2xl border transition-all flex items-center gap-2 text-xs font-black uppercase tracking-widest active:scale-95",
                isRecording 
                  ? "bg-red-500 border-red-400 text-white animate-pulse" 
                  : (theme === 'dark' ? "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white" : "bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50")
              )}
            >
              {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              <span>{isRecording ? 'Listening...' : 'Voice'}</span>
            </button>

            <button 
              onClick={() => setLowEffortOnly(!lowEffortOnly)}
              className={cn(
                "p-3 rounded-2xl border transition-all flex items-center gap-2 text-xs font-black uppercase tracking-widest active:scale-95",
                lowEffortOnly
                  ? "bg-amber-500/10 border-amber-500/50 text-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.2)]"
                  : (theme === 'dark' ? "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white" : "bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50")
              )}
            >
              <Star className={cn("w-4 h-4", lowEffortOnly && "fill-current")} />
            </button>

            <button 
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                "p-3 rounded-2xl border transition-all flex items-center gap-2 text-xs font-black uppercase tracking-widest active:scale-95",
                theme === 'dark' ? "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white" : "bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50"
              )}
            >
              <Upload className="w-4 h-4" />
            </button>
            <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept=".txt,.md,.pdf" />

            <button 
              onClick={() => setShowFolderInput(true)}
              className={cn(
                "p-3 rounded-2xl border transition-all flex items-center gap-2 text-xs font-black uppercase tracking-widest active:scale-95",
                theme === 'dark' ? "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white" : "bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50"
              )}
            >
              <FolderPlus className="w-4 h-4" />
            </button>

            <AnimatePresence>
              {uploadError && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="absolute top-full mt-2 right-0 px-4 py-2 bg-red-500/10 border border-red-500/20 text-red-500 text-[10px] font-black uppercase rounded-xl flex items-center gap-2 z-10"
                >
                  <AlertCircle className="w-3 h-3" />
                  {uploadError}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showBrainDump && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className={cn(
                "w-full max-w-2xl p-8 rounded-[2.5rem] border-2 shadow-2xl relative overflow-hidden",
                theme === 'dark' ? "bg-zinc-900 border-zinc-800" : "bg-white border-zinc-100"
              )}
            >
              {/* ... Brain Dump Modal Content ... */}
              <div className="absolute top-0 right-0 p-12 opacity-[0.03] pointer-events-none">
                <Brain className="w-48 h-48 text-blue-500" />
              </div>

              <div className="flex justify-between items-start mb-6">
                <div className="space-y-1">
                  <h3 className="text-2xl font-black uppercase tracking-tighter">Messy Thoughts Dump</h3>
                  <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest">Type freely. We'll structure it for you later.</p>
                </div>
                <button 
                  onClick={() => setShowBrainDump(false)}
                  className="p-2 hover:bg-zinc-500/10 rounded-full transition-all"
                >
                  <X className="w-5 h-5 text-zinc-500" />
                </button>
              </div>

              <form onSubmit={handleBrainDumpSubmit} className="space-y-6">
                <textarea 
                  autoFocus
                  value={brainDumpText}
                  onChange={(e) => setBrainDumpText(e.target.value)}
                  placeholder="What's on your mind? Don't worry about formatting..."
                  className={cn(
                    "w-full h-64 p-6 rounded-3xl border-2 text-lg focus:outline-none focus:ring-4 transition-all resize-none",
                    theme === 'dark' 
                      ? "bg-zinc-950 border-zinc-800 text-zinc-100 focus:ring-blue-500/20 focus:border-blue-500/50" 
                      : "bg-zinc-50 border-zinc-200 text-zinc-900 focus:ring-blue-500/10 focus:border-blue-200"
                  )}
                />
                <div className="flex justify-end gap-3">
                  <button 
                    type="button"
                    onClick={() => setShowBrainDump(false)}
                    className="px-8 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-zinc-500 hover:bg-zinc-500/10 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={!brainDumpText.trim()}
                    className="px-10 py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-lg shadow-blue-500/20 active:scale-95 transition-all disabled:opacity-50"
                  >
                    Store Archive
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {showAddNoteModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className={cn(
                "w-full max-w-2xl p-8 rounded-[2.5rem] border-2 shadow-2xl relative overflow-hidden",
                theme === 'dark' ? "bg-zinc-900 border-zinc-800" : "bg-white border-zinc-100"
              )}
            >
              <div className="absolute top-0 right-0 p-12 opacity-[0.03] pointer-events-none">
                <FileText className="w-48 h-48 text-blue-500" />
              </div>

              <div className="flex justify-between items-start mb-6">
                <div className="space-y-1">
                  <h3 className="text-2xl font-black uppercase tracking-tighter">
                    {editingNoteId ? 'Update Note' : 'New Structured Note'}
                  </h3>
                  <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest">Create a note with a specific title and content.</p>
                </div>
                <button 
                  onClick={() => {
                    setShowAddNoteModal(false);
                    setEditingNoteId(null);
                    setNewNoteTitle('');
                    setNewNoteContent('');
                  }}
                  className="p-2 hover:bg-zinc-500/10 rounded-full transition-all"
                >
                  <X className="w-5 h-5 text-zinc-500" />
                </button>
              </div>

              <form onSubmit={handleManualNoteSubmit} className="space-y-6">
                <input 
                  autoFocus
                  type="text"
                  value={newNoteTitle}
                  onChange={(e) => setNewNoteTitle(e.target.value)}
                  placeholder="Note Title"
                  className={cn(
                    "w-full p-4 rounded-2xl border-2 text-xl font-black focus:outline-none focus:ring-4 transition-all",
                    theme === 'dark' 
                      ? "bg-zinc-950 border-zinc-800 text-zinc-100 focus:ring-blue-500/20 focus:border-blue-500/50" 
                      : "bg-zinc-50 border-zinc-200 text-zinc-900 focus:ring-blue-500/10 focus:border-blue-200"
                  )}
                />

                <div className="space-y-2">
                  <div className="flex items-center gap-2 p-2 border-2 rounded-2xl bg-zinc-900/10 border-zinc-800/50">
                    <button
                      type="button"
                      onClick={() => {
                        const start = (document.querySelector('textarea') as HTMLTextAreaElement).selectionStart;
                        const end = (document.querySelector('textarea') as HTMLTextAreaElement).selectionEnd;
                        const text = newNoteContent;
                        const before = text.substring(0, start);
                        const selection = text.substring(start, end);
                        const after = text.substring(end);
                        setNewNoteContent(`${before}**${selection}**${after}`);
                      }}
                      className="p-2 hover:bg-zinc-500/10 rounded-xl transition-all"
                      title="Bold"
                    >
                      <Bold className="w-4 h-4 text-zinc-400 hover:text-white" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const start = (document.querySelector('textarea') as HTMLTextAreaElement).selectionStart;
                        const end = (document.querySelector('textarea') as HTMLTextAreaElement).selectionEnd;
                        const text = newNoteContent;
                        const before = text.substring(0, start);
                        const selection = text.substring(start, end);
                        const after = text.substring(end);
                        setNewNoteContent(`${before}*${selection}*${after}`);
                      }}
                      className="p-2 hover:bg-zinc-500/10 rounded-xl transition-all"
                      title="Italic"
                    >
                      <Italic className="w-4 h-4 text-zinc-400 hover:text-white" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const start = (document.querySelector('textarea') as HTMLTextAreaElement).selectionStart;
                        const text = newNoteContent;
                        const before = text.substring(0, start);
                        const after = text.substring(start);
                        setNewNoteContent(`${before}\n- ${after}`);
                      }}
                      className="p-2 hover:bg-zinc-500/10 rounded-xl transition-all"
                      title="Bullet List"
                    >
                      <List className="w-4 h-4 text-zinc-400 hover:text-white" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const start = (document.querySelector('textarea') as HTMLTextAreaElement).selectionStart;
                        const text = newNoteContent;
                        const before = text.substring(0, start);
                        const after = text.substring(start);
                        setNewNoteContent(`${before}\n# ${after}`);
                      }}
                      className="p-2 hover:bg-zinc-500/10 rounded-xl transition-all"
                      title="Heading"
                    >
                      <Heading2 className="w-4 h-4 text-zinc-400 hover:text-white" />
                    </button>
                  </div>
                  
                  <textarea 
                    value={newNoteContent}
                    onChange={(e) => setNewNoteContent(e.target.value)}
                    placeholder="Note Content (Markdown supported)..."
                    className={cn(
                      "w-full h-64 p-6 rounded-3xl border-2 text-lg focus:outline-none focus:ring-4 transition-all resize-none",
                      theme === 'dark' 
                        ? "bg-zinc-950 border-zinc-800 text-zinc-100 focus:ring-blue-500/20 focus:border-blue-500/50" 
                        : "bg-zinc-50 border-zinc-200 text-zinc-900 focus:ring-blue-500/10 focus:border-blue-200"
                    )}
                  />
                </div>
                <div className="flex justify-end gap-3">
                  <button 
                    type="button"
                    onClick={() => setShowAddNoteModal(false)}
                    className="px-8 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-zinc-500 hover:bg-zinc-500/10 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={!newNoteTitle.trim() || !newNoteContent.trim()}
                    className="px-10 py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-lg shadow-blue-500/20 active:scale-95 transition-all disabled:opacity-50"
                  >
                    {editingNoteId ? 'Update Note' : 'Create Note'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {isRecording && transcript && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={cn(
              "p-4 rounded-2xl border-2 border-dashed mb-6 flex flex-col gap-2",
              theme === 'dark' ? "bg-zinc-900/50 border-zinc-800" : "bg-blue-50 border-blue-100 shadow-lg shadow-blue-500/5"
            )}
          >
            <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-blue-500">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              Live Transcription
            </div>
            <p className={cn("text-sm font-medium italic leading-relaxed", theme === 'dark' ? "text-zinc-300" : "text-zinc-600")}>
              "{transcript}"
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="lg:col-span-3 space-y-4">
          <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 ml-2">File System</h3>
          <nav className="space-y-1">
            <button
              onClick={() => { setActiveFolderId(null); setShowArchived(false); }}
              className={cn(
                "w-full flex items-center gap-3 p-3 rounded-xl transition-all font-bold text-sm",
                !activeFolderId && !showArchived 
                  ? "bg-blue-500/10 text-blue-500 border border-blue-500/20" 
                  : "text-zinc-500 hover:bg-zinc-800/50"
              )}
            >
              <Filter className="w-4 h-4" /> All Active
            </button>
            <button
              onClick={() => { setShowArchived(true); setActiveFolderId(null); }}
              className={cn(
                "w-full flex items-center gap-3 p-3 rounded-xl transition-all font-bold text-sm",
                showArchived 
                  ? "bg-zinc-500/10 text-zinc-500 border border-zinc-500/20" 
                  : "text-zinc-500 hover:bg-zinc-800/50"
              )}
            >
              <Trash2 className="w-4 h-4" /> Archive
            </button>
          </nav>
          
          <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 ml-2 mt-6">Folders</h3>
          <nav className="space-y-1">
            {folders.map(folder => (
              <button
                key={folder.id}
                onClick={() => setActiveFolderId(folder.id)}
                className={cn(
                  "w-full flex items-center gap-3 p-3 rounded-xl transition-all font-bold text-sm",
                  activeFolderId === folder.id 
                    ? "bg-blue-500/10 text-blue-500 border border-blue-500/20" 
                    : "text-zinc-500 hover:bg-zinc-800/50"
                )}
              >
                <Folder className="w-4 h-4" /> {folder.name}
              </button>
            ))}
          </nav>

          {showFolderInput && (
            <motion.form 
              initial={{ opacity: 0, y: 10 }} 
              animate={{ opacity: 1, y: 0 }}
              onSubmit={handleAddFolder}
              className="p-4 rounded-xl bg-zinc-900 border border-zinc-800 space-y-3"
            >
              <input 
                autoFocus
                type="text" 
                placeholder="Folder Name..." 
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-blue-500"
              />
              <div className="flex gap-2">
                <button type="submit" className="flex-1 bg-blue-600 text-white rounded-lg py-2 text-[10px] font-black uppercase">Create</button>
                <button type="button" onClick={() => setShowFolderInput(false)} className="flex-1 bg-zinc-800 text-zinc-400 rounded-lg py-2 text-[10px] font-black uppercase">Cancel</button>
              </div>
            </motion.form>
          )}

          {/* Recommended Sources */}
          {!hideSources && (
            <div className="pt-8 space-y-4">
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 ml-2">Recommended Sources</h3>
              <div className="space-y-3">
                {sources.map((source, i) => (
                  <a 
                    key={i}
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      "block p-4 rounded-2xl border transition-all hover:bg-blue-500/5 hover:border-blue-500/30",
                      theme === 'dark' ? "bg-zinc-900/50 border-zinc-800" : "bg-white border-zinc-200"
                    )}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-[8px] font-black uppercase bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded">Adaptive Learning</span>
                      <ExternalLink className="w-3 h-3 text-zinc-600" />
                    </div>
                    <p className={cn("text-xs font-bold leading-tight", theme === 'dark' ? "text-zinc-300" : "text-zinc-700")}>{source.title}</p>
                  </a>
                ))}
              </div>
            </div>
          )}
        </aside>

        <main className="lg:col-span-9 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <AnimatePresence>
              {filteredNotes.length === 0 ? (
                <div className="col-span-2 py-20 text-center space-y-4">
                  <div className="w-16 h-16 bg-zinc-900 rounded-full flex items-center justify-center mx-auto border border-zinc-800">
                    <Search className="w-8 h-8 text-zinc-700" />
                  </div>
                  <p className="text-zinc-500 text-sm font-bold uppercase">No notes found here</p>
                </div>
              ) : (
                <>
                  {visibleNotes.map(note => (
                    <motion.div
                      layout
                      key={note.id}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className={cn(
                        "p-6 rounded-[2rem] border group hover:shadow-2xl transition-all duration-300 relative overflow-hidden flex flex-col justify-between",
                        theme === 'dark' 
                          ? (note.isOptimized 
                              ? "bg-zinc-900 border-blue-500/50 shadow-[0_0_40px_-15px_rgba(59,130,246,0.3)]" 
                              : "bg-zinc-900/50 border-zinc-800") 
                          : (note.isOptimized 
                              ? "bg-blue-50 border-blue-200 shadow-xl shadow-blue-500/10" 
                              : "bg-white border-zinc-100 shadow-xl")
                      )}
                    >
                      {note.isOptimized && (
                        <div className="absolute top-0 right-0 p-8 opacity-[0.03] pointer-events-none transition-opacity group-hover:opacity-10">
                          <Sparkles className="w-32 h-32 text-blue-500 rotate-12" />
                        </div>
                      )}
                      <div>
                        <div className="flex justify-between items-start mb-6">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                               <File className="w-4 h-4 text-blue-500" />
                               <h4 className={cn("font-black uppercase tracking-tight", theme === 'dark' ? "text-white" : "text-zinc-900")}>{note.title}</h4>
                            </div>
                            <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">{new Date(note.createdAt).toLocaleDateString()}</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className={cn(
                              "flex items-center gap-2 px-3 py-1 rounded-full text-[8px] font-black uppercase transition-all",
                              note.status === 'optimizing' ? "bg-orange-500/10 text-orange-500 border border-orange-500/20" :
                              note.isOptimized ? "bg-blue-600 text-white shadow-lg shadow-blue-500/20 border border-blue-400/50" :
                              "bg-zinc-500/10 text-zinc-500 border border-zinc-500/20"
                            )}>
                              {note.status === 'optimizing' ? <Loader2 className="w-2.5 h-2.5 animate-spin" /> : <Sparkles className="w-2.5 h-2.5" />}
                              {note.status === 'optimizing' ? 'Optimizing...' : note.isOptimized ? `${note.format} Optimized` : 'Raw View'}
                            </div>

                            <div className="relative">
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveMenuId(activeMenuId === note.id ? null : note.id);
                                }}
                                className="p-1.5 hover:bg-zinc-500/10 rounded-lg transition-all text-zinc-500 hover:text-white"
                              >
                                <MoreVertical className="w-4 h-4" />
                              </button>

                              <AnimatePresence>
                                {activeMenuId === note.id && (
                                  <>
                                    <div 
                                      className="fixed inset-0 z-40" 
                                      onClick={() => setActiveMenuId(null)}
                                    />
                                    <motion.div 
                                      initial={{ opacity: 0, scale: 0.95, y: 10 }}
                                      animate={{ opacity: 1, scale: 1, y: 0 }}
                                      exit={{ opacity: 0, scale: 0.95, y: 10 }}
                                      className="absolute right-0 top-full mt-2 w-48 bg-zinc-900 border border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden backdrop-blur-xl"
                                    >
                                      <div className="p-1.5 grid grid-cols-1 gap-1">
                                        <button 
                                          onClick={() => {
                                            handleEditNote(note);
                                            setActiveMenuId(null);
                                          }}
                                          className="flex items-center gap-3 w-full p-2.5 text-left rounded-xl hover:bg-white/5 text-zinc-400 hover:text-white transition-all group"
                                        >
                                          <Pencil className="w-4 h-4 group-hover:text-blue-400 transition-colors" />
                                          <span className="text-[10px] font-black uppercase tracking-widest">Edit Note</span>
                                        </button>

                                        <button 
                                          onClick={() => {
                                            handleDownload(note);
                                            setActiveMenuId(null);
                                          }}
                                          className="flex items-center gap-3 w-full p-2.5 text-left rounded-xl hover:bg-white/5 text-zinc-400 hover:text-white transition-all group"
                                        >
                                          <Download className="w-4 h-4 group-hover:text-amber-400 transition-colors" />
                                          <span className="text-[10px] font-black uppercase tracking-widest">Download MD</span>
                                        </button>

                                        {!note.archived && (
                                          <button 
                                            onClick={() => {
                                              convertToChecklistAction(note.id);
                                              setActiveMenuId(null);
                                            }}
                                            className="flex items-center gap-3 w-full p-2.5 text-left rounded-xl hover:bg-white/5 text-zinc-400 hover:text-white transition-all group"
                                          >
                                            <ListTodo className="w-4 h-4 group-hover:text-blue-400 transition-colors" />
                                            <span className="text-[10px] font-black uppercase tracking-widest">To Checklist</span>
                                          </button>
                                        )}

                                        <button 
                                          onClick={() => {
                                            archiveNote(note.id);
                                            setActiveMenuId(null);
                                          }}
                                          className="flex items-center gap-3 w-full p-2.5 text-left rounded-xl hover:bg-white/5 text-zinc-400 hover:text-white transition-all group"
                                        >
                                          {note.archived ? (
                                            <>
                                              <ArchiveRestore className="w-4 h-4 group-hover:text-green-400 transition-colors" />
                                              <span className="text-[10px] font-black uppercase tracking-widest">Restore Note</span>
                                            </>
                                          ) : (
                                            <>
                                              <Archive className="w-4 h-4 group-hover:text-amber-400 transition-colors" />
                                              <span className="text-[10px] font-black uppercase tracking-widest">Archive Note</span>
                                            </>
                                          )}
                                        </button>

                                        <div className="h-px bg-white/5 mx-2 my-1" />

                                        <button 
                                          onClick={() => {
                                            deleteNote(note.id);
                                            setActiveMenuId(null);
                                          }}
                                          className="flex items-center gap-3 w-full p-2.5 text-left rounded-xl hover:bg-red-500/10 text-red-400/60 hover:text-red-400 transition-all group"
                                        >
                                          <Trash2 className="w-4 h-4" />
                                          <span className="text-[10px] font-black uppercase tracking-widest">Delete Forever</span>
                                        </button>
                                      </div>
                                    </motion.div>
                                  </>
                                )}
                              </AnimatePresence>
                            </div>
                          </div>
                        </div>

                        <div className={cn(
                          "text-sm line-clamp-4 transition-all mb-6 relative markdown-body",
                          theme === 'dark' ? "text-zinc-400" : "text-zinc-600",
                          (mode === 'dyslexia' || note.format === 'dyslexia') && dyslexiaSettings.fontSelection === 'open-dyslexic' && "font-open-dyslexic",
                          (mode === 'adhd' || note.format === 'adhd') && "font-bold"
                        )}>
                          {note.status === 'optimizing' ? (
                            <div className="animate-pulse space-y-2">
                              <div className="h-4 bg-zinc-800 rounded w-full" />
                              <div className="h-4 bg-zinc-800 rounded w-5/6" />
                              <div className="h-4 bg-zinc-800 rounded w-4/6" />
                            </div>
                          ) : <Markdown components={MarkdownComponents}>{note.content}</Markdown>}
                        </div>
                      </div>

                      <div className="space-y-4">
                        {note.sources && note.sources.filter(s => s.url && s.title && !s.url.includes('reliable-site.com')).length > 0 && (
                          <div className="flex flex-wrap gap-2 mb-2">
                            {note.sources
                              .filter(s => s.url && s.title && !s.url.includes('reliable-site.com'))
                              .map((s, idx) => (
                                <a 
                                  key={idx} 
                                href={s.url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-[9px] font-bold text-blue-500 bg-blue-500/10 px-2 py-0.5 rounded-full hover:bg-blue-500/20 transition-all flex items-center gap-1"
                              >
                                <ExternalLink className="w-2 h-2" />
                                {s.title}
                              </a>
                            ))}
                          </div>
                        )}

                        <div className="flex items-center justify-between pt-6 border-t border-zinc-800/50">
                          <div className="flex items-center gap-4">
                            <button 
                              disabled={note.status === 'optimizing'}
                              onClick={() => handleTTS(note)}
                              className="flex items-center gap-1.5 cursor-pointer hover:bg-zinc-500/10 p-1.5 rounded-xl transition-all"
                              title={isSpeaking === note.id ? "Stop Reading" : "Read Aloud"}
                            >
                              {isSpeaking === note.id ? (
                                isTTSLoading === note.id ? (
                                  <Loader2 className="w-3 h-3 text-blue-500 animate-spin" />
                                ) : (
                                  <VolumeX className="w-3 h-3 text-blue-500" />
                                )
                              ) : (
                                <Volume2 className="w-3 h-3 text-zinc-600" />
                              )}
                              <span className={cn("text-[10px] font-black uppercase", isSpeaking === note.id ? "text-blue-500" : "text-zinc-500")}>
                                {isSpeaking === note.id ? "Stop" : "Read"}
                              </span>
                            </button>

                            <button 
                              disabled={note.status === 'optimizing'}
                              onClick={() => handleDeepFocus(note)}
                              className="flex items-center gap-1.5 cursor-pointer hover:bg-blue-500/10 p-1.5 rounded-xl transition-all"
                              title="Deep Focus Mode"
                            >
                              <Target className="w-3 h-3 text-blue-500" />
                              <span className="text-[10px] font-black uppercase text-blue-500">Focus</span>
                            </button>

                            <button 
                              disabled={note.status === 'optimizing'}
                              onClick={() => handleSimplify(note)}
                              className={cn(
                                "flex items-center gap-1.5 cursor-pointer p-1.5 rounded-xl transition-all",
                                note.content !== note.originalContent 
                                  ? "hover:bg-amber-500/10" 
                                  : "hover:bg-green-500/10"
                              )}
                              title={note.content !== note.originalContent ? "Revert to Original" : "Simplify Language"}
                            >
                              {note.content !== note.originalContent ? (
                                <RotateCcw className="w-3 h-3 text-amber-500" />
                              ) : (
                                <Languages className="w-3 h-3 text-green-500" />
                              )}
                              <span className={cn(
                                "text-[10px] font-black uppercase",
                                note.content !== note.originalContent ? "text-amber-500" : "text-green-500"
                              )}>
                                {note.content !== note.originalContent ? 'Original' : 'Simplify'}
                              </span>
                            </button>

                            <button
                                disabled={note.status === 'optimizing'}
                                onClick={async () => {
                                  if (note.flashcards) {
                                    setActiveFlashcardsId(note.id);
                                  } else {
                                    await generateFlashcardsAction(note.id);
                                    setActiveFlashcardsId(note.id);
                                  }
                                }}
                                className="flex items-center gap-1.5 cursor-pointer hover:bg-purple-500/10 p-1.5 rounded-xl transition-all"
                                title={note.flashcards ? "View Flashcards" : "Generate Flashcards"}
                              >
                                <LayoutGrid className={cn("w-3 h-3", note.flashcards ? "text-purple-500" : "text-zinc-600")} />
                                <span className={cn("text-[10px] font-black uppercase", note.flashcards ? "text-purple-500" : "text-zinc-500")}>
                                  Cards
                                </span>
                              </button>

                              <button
                                disabled={note.status === 'optimizing'}
                                onClick={async () => {
                                  if (note.quiz) {
                                    setActiveQuizId(note.id);
                                  } else {
                                    await generateQuizAction(note.id);
                                    setActiveQuizId(note.id);
                                  }
                                }}
                                className="flex items-center gap-1.5 cursor-pointer hover:bg-orange-500/10 p-1.5 rounded-xl transition-all"
                                title={note.quiz ? "Start Quiz" : "Generate Quiz"}
                              >
                                <HelpCircle className={cn("w-3 h-3", note.quiz ? "text-orange-500" : "text-zinc-600")} />
                                <span className={cn("text-[10px] font-black uppercase", note.quiz ? "text-orange-500" : "text-zinc-500")}>
                                  Quiz
                                </span>
                              </button>

                            <button 
                              disabled={note.status === 'optimizing'}
                              onClick={() => handleSplit(note)}
                              className="flex items-center gap-1.5 cursor-pointer hover:bg-zinc-500/10 p-1.5 rounded-xl transition-all"
                              title="Split into chunks"
                            >
                              <Split className="w-3 h-3 text-zinc-600" />
                              <span className="text-[10px] font-black uppercase text-zinc-500">Split</span>
                            </button>
                           </div>
                            {!note.archived && (
                              <button 
                                disabled={note.status === 'optimizing'}
                                onClick={() => handleStudy(note)}
                              className="p-3 bg-zinc-800 hover:bg-blue-600 text-white rounded-2xl transition-all group-hover:px-6 flex items-center gap-2 disabled:opacity-30 shadow-lg active:scale-95"
                            >
                               <span className="hidden group-hover:block text-[10px] font-black uppercase">Study Unit</span>
                               <ArrowRight className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                  
                  {filteredNotes.length > viewLimit && (
                    <div className="col-span-2 flex justify-center pt-8">
                      <button 
                        onClick={() => setViewLimit(prev => prev + 4)}
                        className="px-12 py-4 rounded-2xl border-2 border-dashed border-zinc-800 text-zinc-500 font-black uppercase tracking-widest hover:border-blue-500 hover:text-blue-500 transition-all"
                      >
                        Show {filteredNotes.length - viewLimit} More Notes
                      </button>
                    </div>
                  )}
                </>
              )}
            </AnimatePresence>
          </div>
        </main>
      </div>
    </div>
  );
};
