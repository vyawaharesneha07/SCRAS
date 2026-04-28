import { Timestamp } from 'firebase/firestore';

export type FocusLevel = 'high' | 'medium' | 'low' | 'fatigued';

export type AdaptiveMode = 'standard' | 'adhd' | 'dyslexia' | 'deep-focus';

export type Theme = 'dark' | 'light';

export interface CognitiveMetrics {
  dwellTime: number; // ms spent on current segment
  inputVelocity: number; // interaction frequency
  errorRate: number; // error rate in micro-quizzes
  scrollErraticism: number; // measure of scrolling back and forth
  interferenceScore: number; // 0-100 calculated score
  wpm: number; // current reading speed
  readingBaseline: number; // established baseline
  sensoryVolatility: number; // 0-100 score of erratic movement
  thinkTime: number; // latency before response
  gazeStability: number; // 0-100 bio-focus score
  patternBreakdown: {
    numerical: number;
    textual: number;
    spatial: number;
  };
}

export interface UserProfileMetadata {
  uid: string;
  onboardingCompleted: boolean;
  detectedProfile: AdaptiveMode | null;
  disorderSeverity: 'low' | 'mild' | 'chronic' | 'none' | null;
  currentUnitIndex: number;
  dyslexiaSettings?: DyslexiaSettings;
  deepFocusSettings?: DeepFocusSettings;
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: 'create' | 'update' | 'delete' | 'list' | 'get' | 'write';
  path: string | null;
  authInfo: {
    userId: string;
    email: string;
    emailVerified: boolean;
    isAnonymous: boolean;
    providerInfo: { providerId: string; displayName: string; email: string; }[];
  }
}

export interface LearningUnit {
  id: string;
  title: string;
  content: string;
  summary?: string;
  simplifiedContent?: string;
  format: 'text' | 'bullet' | 'audio' | 'infographic';
  difficulty: 'sprint' | 'standard' | 'deep-dive';
  sources?: { title: string; url: string }[];
  flashcards?: Flashcard[];
  quiz?: QuizQuestion[];
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}

export interface Note {
  id: string;
  title: string;
  content: string; // This will act as the "active" content
  originalContent: string;
  summary?: string;
  optimizedContent?: string;
  folderId?: string;
  createdAt: number;
  format: AdaptiveMode;
  readingTime: number; // minutes
  isOptimized: boolean;
  archived?: boolean;
  status: 'idle' | 'optimizing' | 'completed' | 'error';
  sources?: { title: string; url: string }[];
  flashcards?: Flashcard[];
  quiz?: QuizQuestion[];
}

export interface Folder {
  id: string;
  name: string;
  createdAt: number;
}

export interface DyslexiaSettings {
  fontSize: number;
  lineSpacing: number;
  letterSpacing: number;
  backgroundTint: 'none' | 'cream' | 'blue' | 'sepia';
  readingRuler: boolean;
  ttsSpeed: number;
  fontSelection: 'standard' | 'open-dyslexic' | 'lexend';
}

export interface DeepFocusSettings {
  ambientSound: 'none' | 'rain' | 'forest';
  ambientVolume: number;
  ambientLoop: boolean;
  anchorGoal: string;
  showTimer: boolean;
  driftDetection: boolean;
  isSoftLockActive: boolean;
  isSilentProtocol: boolean;
}

export interface AppState {
  metrics: CognitiveMetrics;
  mode: AdaptiveMode;
  theme: Theme;
  focusLevel: FocusLevel;
  batteryLevel: number; // 0-100 indicating cognitive energy
  currentUnitIndex: number;
  units: LearningUnit[];
  notes: Note[];
  folders: Folder[];
  dyslexiaSettings: DyslexiaSettings;
  deepFocusSettings: DeepFocusSettings;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: Timestamp | { seconds: number; nanoseconds: number };
}

export interface Friend {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  status?: 'online' | 'offline';
}

export interface Conversation {
  id: string;
  participants: string[];
  participantDetails: Friend[];
  lastMessage?: string;
  lastTimestamp?: Timestamp | { seconds: number; nanoseconds: number };
  createdAt?: Timestamp | { seconds: number; nanoseconds: number };
}
