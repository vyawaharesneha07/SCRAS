import React, { createContext, useContext, useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { optimizeNoteContent, processBrainDump, convertToChecklist, generateFlashcards, generateQuiz, summarizeContent, getChatResponse } from './gemini';
import { CognitiveMetrics, AdaptiveMode, FocusLevel, Theme, AppState, LearningUnit, Note, Folder, DyslexiaSettings, DeepFocusSettings, Conversation, Friend } from '../types';
import { useAuth } from '../components/AuthContext';
import { db, handleFirestoreError } from './firebase';
import { collection, doc, addDoc, updateDoc, serverTimestamp, setDoc, onSnapshot, query, orderBy, deleteDoc, where, getDocs, limit } from 'firebase/firestore';

interface CognitiveContextType extends AppState {
  updateMetrics: (newMetrics: Partial<CognitiveMetrics>) => void;
  setMode: (mode: AdaptiveMode) => void;
  setTheme: (theme: Theme) => void;
  nextUnit: () => void;
  prevUnit: () => void;
  setCurrentUnitIndex: (index: number) => void;
  eyeTrackingActive: boolean;
  setEyeTrackingActive: (active: boolean) => void;
  addNote: (note: Omit<Note, 'id' | 'createdAt' | 'status' | 'isOptimized'>) => void;
  updateNote: (id: string, updates: Partial<Note>) => void;
  deleteNote: (id: string) => Promise<void>;
  updateLearningUnit: (id: string, updates: Partial<LearningUnit>) => void;
  revertNote: (id: string) => void;
  addFolder: (name: string) => void;
  addLearningUnit: (unit: Omit<LearningUnit, 'id'>) => string;
  addBrainDump: (content: string) => Promise<void>;
  archiveNote: (id: string) => void;
  convertToChecklistAction: (id: string) => Promise<void>;
  generateQuizAction: (id: string) => Promise<void>;
  generateFlashcardsAction: (id: string) => Promise<void>;
  generateSummaryAction: (id: string) => Promise<void>;
  updateDyslexiaSettings: (settings: Partial<DyslexiaSettings>) => void;
  updateDeepFocusSettings: (settings: Partial<DeepFocusSettings>) => void;
  activeTab: 'library' | 'dashboard' | 'archive' | 'profile' | 'chat' | 'study';
  setActiveTab: (tab: 'library' | 'dashboard' | 'archive' | 'profile' | 'chat' | 'study') => void;
  conversations: Conversation[];
  sendMessage: (conversationId: string, text: string) => Promise<void>;
  createConversation: (invitedEmail: string) => Promise<string>;
  onboardingConfirmed: boolean;
  setOnboardingConfirmed: (confirmed: boolean) => void;
  activeTinyStep: string | null;
  setActiveTinyStep: (step: string | null) => void;
  showAddNoteModal: boolean;
  setShowAddNoteModal: (show: boolean) => void;
  activeQuizId: string | null;
  setActiveQuizId: (id: string | null) => void;
  activeFlashcardsId: string | null;
  setActiveFlashcardsId: (id: string | null) => void;
  activeChatId: string | null;
  setActiveChatId: (id: string | null) => void;
  timer: { active: boolean; seconds: number; initialSeconds: number };
  startTimer: (seconds: number) => void;
  stopTimer: () => void;
}

const CognitiveContext = createContext<CognitiveContextType | undefined>(undefined);

const INITIAL_UNITS: LearningUnit[] = [];

export const CognitiveProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile } = useAuth();
  
  const [metrics, setMetrics] = useState<CognitiveMetrics>({
    dwellTime: 0,
    inputVelocity: 0,
    errorRate: 0,
    scrollErraticism: 0,
    interferenceScore: 0,
    wpm: 0,
    readingBaseline: 200,
    sensoryVolatility: 0,
    thinkTime: 0,
    gazeStability: 100,
    patternBreakdown: {
      numerical: 0,
      textual: 0,
      spatial: 0,
    }
  });

  const [mode, setModeState] = useState<AdaptiveMode>('standard');
  const modeRef = useRef<AdaptiveMode>('standard');
  const [theme, setTheme] = useState<Theme>('dark');
  const [batteryLevel, setBatteryLevel] = useState(100);
  const [currentUnitIndex, setCurrentUnitIndex] = useState(0);
  const [units, setUnits] = useState<LearningUnit[]>(INITIAL_UNITS);
  const [notes, setNotes] = useState<Note[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [activeTab, setActiveTabState] = useState<'library' | 'dashboard' | 'archive' | 'profile' | 'chat' | 'study'>('library');
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  
  const setActiveTab = useCallback((tab: 'library' | 'dashboard' | 'archive' | 'profile' | 'chat' | 'study') => {
    setActiveTabState(tab);
    if (tab === 'chat' && !activeChatId && conversations.length > 0) {
      setActiveChatId(conversations[0].id);
    }
  }, [activeChatId, conversations]);

  // Remove the problematic useEffect that syncs activeChatId
  
  const [onboardingConfirmed, setOnboardingConfirmed] = useState(false);
  const [activeTinyStep, setActiveTinyStep] = useState<string | null>(null);
  const [showAddNoteModal, setShowAddNoteModal] = useState(false);
  const [activeQuizId, setActiveQuizId] = useState<string | null>(null);
  const [activeFlashcardsId, setActiveFlashcardsId] = useState<string | null>(null);
  const [eyeTrackingActive, setEyeTrackingActive] = useState(false);
  const [autoSwitchDisabled, setAutoSwitchDisabled] = useState(false);

  // Robust mode setting with persistence
  const setMode = useCallback((newMode: AdaptiveMode) => {
    setModeState(newMode);
    modeRef.current = newMode;
    setAutoSwitchDisabled(true); // User manually interacted
    if (user) {
      const userRef = doc(db, 'users', user.uid);
      updateDoc(userRef, { detectedProfile: newMode }).catch(() => {});
    }
  }, [user]);
  
  const [dyslexiaSettings, setDyslexiaSettings] = useState<DyslexiaSettings>({
    fontSize: 18,
    lineSpacing: 1.8,
    letterSpacing: 0.05,
    backgroundTint: 'none',
    readingRuler: false,
    ttsSpeed: 1.0,
    fontSelection: 'open-dyslexic',
  });

  const [deepFocusSettings, setDeepFocusSettings] = useState<DeepFocusSettings>({
    ambientSound: 'none',
    ambientVolume: 0.5,
    ambientLoop: true,
    anchorGoal: '',
    showTimer: true,
    driftDetection: true,
    isSoftLockActive: false,
    isSilentProtocol: false,
  });

  // Analyze focus level and trigger mode shifts (Derived Focus Level)
  const focusLevel = useMemo<FocusLevel>(() => {
    const isOverworked = metrics.dwellTime > 60 * 60000; // 1 hour threshold
    if (metrics.interferenceScore > 70 || batteryLevel < 20 || isOverworked) {
      return 'fatigued';
    } else if (metrics.interferenceScore > 40) {
      return 'low';
    } else if (metrics.interferenceScore > 20) {
      return 'medium';
    }
    return 'high';
  }, [metrics.interferenceScore, metrics.dwellTime, batteryLevel]);

  const [timer, setTimer] = useState({ active: false, seconds: 0, initialSeconds: 0 });
  const timerIntervalRef = useRef<NodeJS.Timeout|number | null>(null);

  const lastPosRef = useRef(0);
  const activityRef = useRef(0);
  const lastMousePos = useRef<({ x: number, y: number, time: number }) | null>(null);
  const lastScrollTimeRef = useRef<number>(0);
  const lastScrollPosRef = useRef<number>(0);

  // Detection Logic: Interaction Micro-Behaviors
  useEffect(() => {
    lastMousePos.current = { x: 0, y: 0, time: Date.now() };
    lastScrollTimeRef.current = Date.now();
    lastScrollPosRef.current = window.scrollY;

    const handleMove = (e: MouseEvent) => {
      activityRef.current += 1;
      
      if (!lastMousePos.current) return;
      const now = Date.now();
      const dt = now - lastMousePos.current.time;
      if (dt > 10) {
        const dx = e.clientX - lastMousePos.current.x;
        const dy = e.clientY - lastMousePos.current.y;
        const speed = Math.sqrt(dx * dx + dy * dy) / dt;
        
        if (speed > 2) { // High velocity threshold
          setMetrics(prev => ({
            ...prev,
            sensoryVolatility: Math.min(100, prev.sensoryVolatility + 1)
          }));
        }
      }
      lastMousePos.current = { x: e.clientX, y: e.clientY, time: now };
    };

    const handleScroll = () => {
      const currentPos = window.scrollY;
      const now = Date.now();
      const dt = now - lastScrollTimeRef.current;
      const dy = Math.abs(currentPos - lastScrollPosRef.current);
      
      if (dt > 50) {
        const scrollSpeed = (dy / dt) * 1000; // pixels per second
        if (scrollSpeed > 0) {
          setMetrics(prev => ({
            ...prev,
            inputVelocity: Math.min(100, prev.inputVelocity + (scrollSpeed / 500))
          }));
        }
        lastScrollTimeRef.current = now;
        lastScrollPosRef.current = currentPos;
      }

      if (Math.abs(currentPos - lastPosRef.current) > 50) {
        setMetrics(prev => ({
          ...prev,
          scrollErraticism: prev.scrollErraticism + 1
        }));
      }
      lastPosRef.current = currentPos;
    };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('scroll', handleScroll);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  // Initialize from profile (adjusting state during render)
  const [prevProfileId, setPrevProfileId] = useState(profile?.uid);
  if (profile && profile.uid !== prevProfileId) {
    setPrevProfileId(profile.uid);
    if (profile.detectedProfile && mode === 'standard' && !autoSwitchDisabled) {
      setModeState(profile.detectedProfile);
    }
    if (profile.currentUnitIndex !== undefined) setCurrentUnitIndex(profile.currentUnitIndex);
    if (profile.dyslexiaSettings) setDyslexiaSettings(profile.dyslexiaSettings);
    if (profile.deepFocusSettings) setDeepFocusSettings(profile.deepFocusSettings);
  }

  // Update metrics periodically
  useEffect(() => {
    const interval = setInterval(() => {
      setMetrics(prev => {
        const decayedVelocity = Math.max(0, prev.inputVelocity - 1);
        const baseScore = (prev.scrollErraticism * 5) + (prev.errorRate * 20) + (prev.dwellTime / 10000);
        const bioInterference = eyeTrackingActive ? Math.max(0, 100 - prev.gazeStability) * 0.8 : 0;
        const score = Math.min(100, baseScore + bioInterference);
        
        return {
          ...prev,
          inputVelocity: decayedVelocity,
          interferenceScore: score,
          dwellTime: prev.dwellTime + 1000,
        };
      });

      setBatteryLevel(prev => Math.max(0, prev - 0.1));
    }, 1000);

    return () => clearInterval(interval);
  }, [eyeTrackingActive]);

  // Save session snapshots occasionally (e.g., every 30 seconds)
  useEffect(() => {
    if (!user) return;

    const snapshotInterval = setInterval(async () => {
      const sessionRef = collection(db, 'users', user.uid, 'sessions');
      try {
        await addDoc(sessionRef, {
          userId: user.uid,
          timestamp: serverTimestamp(),
          metrics,
          batteryLevel,
          mode,
          focusLevel
        }).catch(e => handleFirestoreError(e, 'create', sessionRef.path));
      } catch (e) {
        console.error("Session sync failed:", e);
      }
    }, 30000);

    return () => clearInterval(snapshotInterval);
  }, [user, metrics, batteryLevel, mode, focusLevel]);

  // Analyze focus level logic was here, moved up

  useEffect(() => {
    if (focusLevel === 'fatigued' && mode === 'standard' && !autoSwitchDisabled) {
      setTimeout(() => setMode('adhd'), 0);
    }
  }, [focusLevel, mode, autoSwitchDisabled, setMode]);

  // Real-time Firestore Sync for Notes and Folders
  useEffect(() => {
    if (!user) {
      setTimeout(() => {
        setNotes(prev => prev.length > 0 ? [] : prev);
        setFolders(prev => prev.length > 0 ? [] : prev);
      }, 0);
      return;
    }

    const notesRef = collection(db, 'users', user.uid, 'notes');
    const foldersRef = collection(db, 'users', user.uid, 'folders');

    const unsubNotes = onSnapshot(query(notesRef, orderBy('createdAt', 'desc')), (snapshot) => {
      const fetchedNotes = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Note));
      setNotes(fetchedNotes);
    }, (error) => {
      handleFirestoreError(error, 'list', notesRef.path);
    });

    const unsubFolders = onSnapshot(query(foldersRef, orderBy('createdAt', 'asc')), (snapshot) => {
      const fetchedFolders = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Folder));
      setFolders(fetchedFolders);
    }, (error) => {
      handleFirestoreError(error, 'list', foldersRef.path);
    });

    const chatsRef = collection(db, 'conversations');
    const q = query(chatsRef, where('participants', 'array-contains', user.uid));
    
    // Ensure AI Assistant chat exists in Firestore for the user
    const ensureAIChat = async () => {
      const aiChatId = `ai-assistant-${user.uid}`;
      const aiChatRef = doc(db, 'conversations', aiChatId);
      try {
        await setDoc(aiChatRef, {
          participants: [user.uid, 'ai-system'],
          participantDetails: [
            {
              uid: user.uid,
              displayName: user.displayName || 'Learner',
              email: user.email || '',
              photoURL: user.photoURL || ''
            },
            {
              uid: 'ai-system',
              displayName: 'Neural Assistant',
              email: 'ai@scras.internal',
              photoURL: 'https://api.dicebear.com/7.x/bottts/svg?seed=scras-ai'
            }
          ],
          lastMessage: 'Neural bridge established. How can I augment your learning today?',
          createdAt: serverTimestamp()
        }, { merge: true });
      } catch (e) {
        console.warn("Could not ensure AI chat in Firestore:", e);
      }
    };
    ensureAIChat();

    const unsubChats = onSnapshot(q, (snapshot) => {
      const fetchedChats = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Conversation));
      
      // AI chat is now handled by Firestore, but we can still fallback just in case
      const hasAI = fetchedChats.some(c => c.id === `ai-assistant-${user.uid}`);
      if (!hasAI) {
        const aiChat: Conversation = {
          id: `ai-assistant-${user.uid}`,
          participants: [user.uid, 'ai-system'],
          participantDetails: [
            {
              uid: user.uid,
              displayName: user.displayName || 'Learner',
              email: user.email || '',
              photoURL: user.photoURL || ''
            },
            {
              uid: 'ai-system',
              displayName: 'Neural Assistant',
              email: 'ai@scras.internal',
              photoURL: 'https://api.dicebear.com/7.x/bottts/svg?seed=scras-ai'
            }
          ],
          lastMessage: 'Neural bridge established. How can I augment your learning today?',
          createdAt: { seconds: Date.now() / 1000 }
        };
        fetchedChats.push(aiChat);
      }

      // Sort in memory: lastTimestamp > createdAt > id
      fetchedChats.sort((a, b) => {
        const timeA = a.lastTimestamp?.seconds || a.createdAt?.seconds || 0;
        const timeB = b.lastTimestamp?.seconds || b.createdAt?.seconds || 0;
        return timeB - timeA;
      });
      setConversations(fetchedChats);
    }, (error) => {
          try {
            handleFirestoreError(error, 'list', chatsRef.path);
          } catch (e) {
            console.error("Conversation sync error:", e);
          }
        });

    return () => {
      unsubNotes();
      unsubFolders();
      unsubChats();
    };
  }, [user]);

  const updateMetrics = useCallback((newMetrics: Partial<CognitiveMetrics>) => {
    setMetrics(prev => ({ ...prev, ...newMetrics }));
  }, []);

  const addNote = useCallback(async (noteData: Omit<Note, 'id' | 'createdAt' | 'status' | 'isOptimized'>) => {
    if (!user) return;
    const noteId = Math.random().toString(36).substring(7);
    const noteRef = doc(db, 'users', user.uid, 'notes', noteId);

    const initialNote: Partial<Note> & { createdAt: number } = {
      title: noteData.title,
      content: noteData.content,
      originalContent: noteData.originalContent,
      format: noteData.format,
      readingTime: noteData.readingTime,
      id: noteId,
      createdAt: Date.now(),
      status: 'optimizing',
      isOptimized: false,
    };

    if (noteData.folderId) initialNote.folderId = noteData.folderId;
    
    try {
      await setDoc(noteRef, initialNote);

      const result = await optimizeNoteContent(noteData.originalContent, mode);
      await updateDoc(noteRef, {
        content: result.optimizedContent,
        optimizedContent: result.optimizedContent,
        sources: result.sources,
        status: 'completed',
        isOptimized: true
      });
    } catch (e) {
      console.error("Note upload/optimization failed:", e);
      await updateDoc(noteRef, { status: 'error' }).catch(() => {});
    }
  }, [user, mode]);

  const updateNote = useCallback(async (id: string, updates: Partial<Note>) => {
    if (!user) return;
    const noteRef = doc(db, 'users', user.uid, 'notes', id);
    // Clean undefined values from updates
    const cleanUpdates = Object.fromEntries(
      Object.entries(updates).filter(([, v]) => v !== undefined)
    );
    try {
      await updateDoc(noteRef, cleanUpdates);
    } catch (e) {
      console.error("Note update failed:", e);
    }
  }, [user]);

  const updateLearningUnit = useCallback((id: string, updates: Partial<LearningUnit>) => {
    setUnits(prev => prev.map(u => u.id === id ? { ...u, ...updates } : u));
  }, []);

  const revertNote = useCallback(async (id: string) => {
    if (!user) return;
    const noteRef = doc(db, 'users', user.uid, 'notes', id);
    const note = notes.find(n => n.id === id);
    if (!note) return;

    try {
      const currentlyOptimized = note.isOptimized;
      await updateDoc(noteRef, {
        content: currentlyOptimized ? note.originalContent : (note.optimizedContent || note.originalContent),
        isOptimized: !currentlyOptimized
      });
    } catch (e) {
      console.error("Note revert failed:", e);
    }
  }, [user, notes]);

  const addFolder = useCallback(async (name: string) => {
    if (!user) return;
    const folderId = Math.random().toString(36).substring(7);
    const folderRef = doc(db, 'users', user.uid, 'folders', folderId);
    
    try {
      await setDoc(folderRef, {
        id: folderId,
        name,
        createdAt: Date.now(),
      });
    } catch (e) {
      console.error("Folder creation failed:", e);
    }
  }, [user]);

  const addLearningUnit = useCallback((unitData: Omit<LearningUnit, 'id'>) => {
    const newId = Math.random().toString(36).substring(7);
    const newUnit: LearningUnit = {
      ...unitData,
      id: newId,
    };
    setUnits(prev => [...prev, newUnit]);
    return newId;
  }, []);

  const archiveNote = useCallback(async (id: string) => {
    if (!user) return;
    const noteRef = doc(db, 'users', user.uid, 'notes', id);
    const note = notes.find(n => n.id === id);
    if (!note) return;
    try {
      await updateDoc(noteRef, {
        archived: !note.archived
      });
    } catch (e) {
      console.error("Note archive failed:", e);
    }
  }, [user, notes]);

  const deleteNote = useCallback(async (id: string) => {
    if (!user) return;
    if (!window.confirm("Are you sure you want to permanently delete this note?")) return;
    const noteRef = doc(db, 'users', user.uid, 'notes', id);
    try {
      await deleteDoc(noteRef);
    } catch (e) {
      console.error("Note deletion failed:", e);
    }
  }, [user]);

  const convertToChecklistAction = useCallback(async (id: string) => {
    if (!user) return;
    const noteRef = doc(db, 'users', user.uid, 'notes', id);
    const note = notes.find(n => n.id === id);
    if (!note) return;
    try {
      const checklist = await convertToChecklist(note.content);
      await updateDoc(noteRef, {
        content: checklist,
        isOptimized: true
      });
    } catch (e) {
      console.error("Checklist conversion failed:", e);
    }
  }, [user, notes]);

  const generateQuizAction = useCallback(async (id: string) => {
    if (!user) return;
    const note = notes.find(n => n.id === id);
    const unit = units.find(u => u.id === id);
    const content = note?.content || unit?.content;
    if (!content) return;

    try {
      if (note) await updateNote(id, { status: 'optimizing' });
      const quiz = await generateQuiz(content, mode);
      
      if (note) {
        const noteRef = doc(db, 'users', user.uid, 'notes', id);
        await updateDoc(noteRef, {
          quiz,
          status: 'completed'
        });
      } else if (unit) {
        updateLearningUnit(id, { quiz });
      }
    } catch (e: unknown) {
      const err = e as Error;
      console.error("Quiz generation failed:", err);
      if (err.message === 'QUOTA_EXCEEDED') {
        alert("Daily AI limit reached. Please try again tomorrow or upgrade your plan.");
      }
      if (note) await updateNote(id, { status: 'error' });
    }
  }, [user, notes, units, mode, updateNote, updateLearningUnit]);

  const generateFlashcardsAction = useCallback(async (id: string) => {
    if (!user) return;
    const note = notes.find(n => n.id === id);
    const unit = units.find(u => u.id === id);
    const content = note?.content || unit?.content;
    if (!content) return;

    try {
      if (note) await updateNote(id, { status: 'optimizing' });
      const flashcards = await generateFlashcards(content, mode);
      
      if (note) {
        const noteRef = doc(db, 'users', user.uid, 'notes', id);
        await updateDoc(noteRef, {
          flashcards,
          status: 'completed'
        });
      } else if (unit) {
        updateLearningUnit(id, { flashcards });
      }
    } catch (e: unknown) {
      const err = e as Error;
      console.error("Flashcard generation failed:", err);
      if (err.message === 'QUOTA_EXCEEDED') {
        alert("Daily AI limit reached. Please try again tomorrow or upgrade your plan.");
      }
      if (note) await updateNote(id, { status: 'error' });
    }
  }, [user, notes, units, mode, updateNote, updateLearningUnit]);

  const generateSummaryAction = useCallback(async (id: string) => {
    if (!user) return;
    const note = notes.find(n => n.id === id);
    const unit = units.find(u => u.id === id);
    const content = note?.content || unit?.content;
    if (!content) return;

    try {
      if (note) await updateNote(id, { status: 'optimizing' });
      const summary = await summarizeContent(content, 'balanced', mode);
      
      if (note) {
        const noteRef = doc(db, 'users', user.uid, 'notes', id);
        await updateDoc(noteRef, {
          summary,
          status: 'completed'
        });
      } else if (unit) {
        updateLearningUnit(id, { summary });
      }
    } catch (e: unknown) {
      const err = e as Error;
      console.error("Summary generation failed:", err);
      if (err.message === 'QUOTA_EXCEEDED') {
        alert("Daily AI limit reached. Please try again tomorrow or upgrade your plan.");
      }
      if (note) await updateNote(id, { status: 'error' });
    }
  }, [user, notes, units, mode, updateNote, updateLearningUnit]);
  const updateRemoteUnitIndex = async (index: number) => {
    if (!user) return;
    const userRef = doc(db, 'users', user.uid);
    try {
      await updateDoc(userRef, { currentUnitIndex: index })
        .catch(e => handleFirestoreError(e, 'update', userRef.path));
    } catch (e) {
      console.error("Failed to sync unit index:", e);
    }
  };

  const nextUnit = () => {
    if (units.length === 0) return;
    const newIdx = Math.min(units.length - 1, currentUnitIndex + 1);
    setCurrentUnitIndex(newIdx);
    updateRemoteUnitIndex(newIdx);
  };

  const prevUnit = () => {
    if (units.length === 0) return;
    const newIdx = Math.max(0, currentUnitIndex - 1);
    setCurrentUnitIndex(newIdx);
    updateRemoteUnitIndex(newIdx);
  };

  const startTimer = useCallback((seconds: number) => {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    setTimer({ active: true, seconds, initialSeconds: seconds });
    timerIntervalRef.current = setInterval(() => {
      setTimer(prev => {
        if (prev.seconds <= 1) {
          if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
          return { ...prev, active: false, seconds: 0 };
        }
        return { ...prev, seconds: prev.seconds - 1 };
      });
    }, 1000);
  }, []);

  const stopTimer = useCallback(() => {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    setTimer({ active: false, seconds: 0, initialSeconds: 0 });
  }, []);

  const addBrainDump = useCallback(async (content: string) => {
    if (!user) return;
    const noteId = Math.random().toString(36).substring(7);
    const noteRef = doc(db, 'users', user.uid, 'notes', noteId);

    const initialNote: Partial<Note> & { createdAt: number } = {
      title: "Messy Note: " + new Date().toLocaleTimeString(),
      content: content, // Save messy thought first
      originalContent: content,
      format: mode,
      readingTime: 1,
      id: noteId,
      createdAt: Date.now(),
      status: 'optimizing',
      isOptimized: false,
    };

    try {
      await setDoc(noteRef, initialNote);
      const organized = await processBrainDump(content);
      await updateDoc(noteRef, {
        title: organized.split('\n')[0].replace('#', '').trim() || initialNote.title,
        content: organized,
        optimizedContent: organized,
        status: 'completed',
        isOptimized: true
      });
    } catch (e) {
      console.error("Brain dump processing failed:", e);
      await updateDoc(noteRef, { status: 'error' }).catch(() => {});
    }
  }, [user, mode]);

  const updateDyslexiaSettings = useCallback((updates: Partial<DyslexiaSettings>) => {
    setDyslexiaSettings(prev => ({ ...prev, ...updates }));
    setAutoSwitchDisabled(true);
  }, []);

  const updateDeepFocusSettings = useCallback((updates: Partial<DeepFocusSettings>) => {
    setDeepFocusSettings(prev => ({ ...prev, ...updates }));
    setAutoSwitchDisabled(true);
  }, []);

  // Debounced Firestore sync for settings
  useEffect(() => {
    if (!profile) return;
    const timer = setTimeout(() => {
      const userRef = doc(db, 'users', profile.uid);
      updateDoc(userRef, {
        dyslexiaSettings,
        deepFocusSettings
      }).catch(e => console.error("Settings sync failed:", e));
    }, 1000);
    return () => clearTimeout(timer);
  }, [dyslexiaSettings, deepFocusSettings, profile]);

  return (
    <CognitiveContext.Provider value={{
      metrics,
      mode,
      theme,
      focusLevel,
      batteryLevel,
      currentUnitIndex,
      units,
      notes,
      folders,
      timer,
      dyslexiaSettings,
      deepFocusSettings,
      updateMetrics,
      setMode,
      setTheme,
      nextUnit,
      prevUnit,
      setCurrentUnitIndex,
      addNote,
      updateNote,
      deleteNote,
      updateLearningUnit,
      revertNote,
      addFolder,
      addLearningUnit,
      addBrainDump,
      archiveNote,
      convertToChecklistAction,
      generateQuizAction,
      generateFlashcardsAction,
      generateSummaryAction,
      updateDyslexiaSettings,
      updateDeepFocusSettings,
      startTimer,
      stopTimer,
      eyeTrackingActive,
      setEyeTrackingActive,
      activeTab,
      setActiveTab,
      onboardingConfirmed,
      setOnboardingConfirmed,
      activeTinyStep,
      setActiveTinyStep,
      showAddNoteModal,
      setShowAddNoteModal,
      activeQuizId,
      setActiveQuizId,
      activeFlashcardsId,
      setActiveFlashcardsId,
      activeChatId,
      setActiveChatId,
      conversations,
      sendMessage: async (conversationId: string, text: string) => {
        if (!user) return;
        
        const isAISync = conversationId === `ai-assistant-${user.uid}`;
        const chatDocRef = doc(db, 'conversations', conversationId);
        const msgRef = collection(db, 'conversations', conversationId, 'messages');
        
        // Ensure AI chat document exists in Firestore on first message
        if (isAISync) {
          try {
            await setDoc(chatDocRef, {
              id: conversationId,
              participants: [user.uid, 'ai-system'],
              participantDetails: [
                {
                  uid: user.uid,
                  displayName: user.displayName || 'Learner',
                  email: user.email || '',
                  photoURL: user.photoURL || ''
                },
                {
                  uid: 'ai-system',
                  displayName: 'Neural Assistant',
                  email: 'ai@scras.internal',
                  photoURL: 'https://api.dicebear.com/7.x/bottts/svg?seed=scras-ai'
                }
              ],
              createdAt: serverTimestamp()
            }, { merge: true }).catch(e => handleFirestoreError(e, 'write' as any, chatDocRef.path));
          } catch (e) {
            console.error("Failed to ensure AI chat doc:", e);
          }
        }

        // Add user message
        await addDoc(msgRef, {
          senderId: user.uid,
          senderName: user.displayName || 'Anonymous',
          text,
          timestamp: serverTimestamp()
        });
        
        // Update last message in conversation
        await updateDoc(chatDocRef, {
          lastMessage: text,
          lastTimestamp: serverTimestamp()
        }).catch(e => console.warn("Failed to update last message:", e));

        // Trigger AI Response if it's the AI chat
        if (isAISync) {
          try {
            const contextText = notes.slice(0, 3).map(n => n.content).join('\n\n');
            const response = await getChatResponse(text, contextText);
            
            await addDoc(msgRef, {
              senderId: 'ai-system',
              senderName: 'Neural Assistant',
              text: response,
              timestamp: serverTimestamp()
            });

            await updateDoc(chatDocRef, {
              lastMessage: response.substring(0, 50) + (response.length > 50 ? '...' : ''),
              lastTimestamp: serverTimestamp()
            }).catch(() => {});
          } catch (error) {
            console.error("AI Chat response failed:", error);
          }
        }
      },
      createConversation: async (invitedEmail: string) => {
        if (!user) throw new Error("Not authenticated");
        
        const canonicalEmail = invitedEmail.trim().toLowerCase();
        
        // Find user by email
        const usersRef = collection(db, 'users');
        const q = query(usersRef, where('email', '==', canonicalEmail), limit(1));
        const querySnapshot = await getDocs(q);
        
        if (querySnapshot.empty) {
          throw new Error(`The mind associated with "${invitedEmail}" hasn't joined the Scras network yet. Ask them to sign up so you can sync!`);
        }
        
        const otherUserDoc = querySnapshot.docs[0];
        const otherUid = otherUserDoc.id;
        const otherUserData = otherUserDoc.data();
        
        const participants = [user.uid, otherUid].sort();
        
        // Check if conversation already exists
        const existing = conversations.find(c => {
          if (c.participants.length !== 2 || c.participants.includes('ai-system')) return false;
          const sortedP = [...c.participants].sort();
          return sortedP[0] === participants[0] && sortedP[1] === participants[1];
        });
        
        if (existing) return existing.id;
        
        // Create new
        const chatRef = collection(db, 'conversations');
        const newChat = await addDoc(chatRef, {
          participants,
          participantDetails: [
            {
              uid: user.uid,
              displayName: user.displayName || 'Anonymous',
              email: user.email || '',
              photoURL: user.photoURL || ''
            },
            {
              uid: otherUid,
              displayName: otherUserData.displayName || invitedEmail,
              email: otherUserData.email || invitedEmail,
              photoURL: otherUserData.photoURL || ''
            }
          ],
          createdAt: serverTimestamp()
        });
        
        return newChat.id;
      }
    }}>
      {children}
    </CognitiveContext.Provider>
  );
};

export const useCognitiveSystem = () => {
  const context = useContext(CognitiveContext);
  if (!context) throw new Error('useCognitiveSystem must be used within a CognitiveProvider');
  return context;
};

export const UNITS = INITIAL_UNITS;
