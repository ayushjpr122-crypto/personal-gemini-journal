export type MoodType = 
  | 'joyful'
  | 'calm'
  | 'reflective'
  | 'grateful'
  | 'motivated'
  | 'anxious'
  | 'melancholy'
  | 'frustrated'
  | 'neutral';

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  createdAt: number;
  lastLoginAt: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: number;
  modelUsed?: string;
}

export interface JournalEntry {
  id: string;
  userId: string;
  title: string;
  originalContent: string;
  mood: MoodType;
  tags: string[];
  aiSummary: string;
  aiReflection: string;
  aiActionItems: string[];
  turnCount: number;
  createdAt: number;
  updatedAt: number;
}

export interface JournalAnalysisResult {
  title: string;
  mood: MoodType;
  tags: string[];
  aiSummary: string;
  aiReflection: string;
  aiActionItems: string[];
  modelUsed: string;
}

export interface ChatCompletionResult {
  reply: string;
  modelUsed: string;
}

export interface SummarizeResult {
  updatedSummary: string;
  keyInsights: string[];
  modelUsed: string;
}

export interface FilterOptions {
  searchQuery: string;
  selectedMood: MoodType | 'all';
  selectedTag: string | 'all';
  sortBy: 'newest' | 'oldest' | 'most_turns';
}

export interface ToastNotification {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  message: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}
