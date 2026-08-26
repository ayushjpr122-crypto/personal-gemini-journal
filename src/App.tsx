import React, { useState, useEffect, useCallback } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { 
  auth, 
  signInWithGoogle, 
  signOutUser, 
  getValidIdToken,
  createJournalEntry,
  updateJournalEntry,
  deleteJournalEntry,
  subscribeToUserEntries,
  addChatMessage
} from './lib/firebase';
import type { 
  UserProfile, 
  JournalEntry, 
  ChatMessage, 
  MoodType, 
  ToastNotification 
} from './types';
import { Navbar } from './components/Navbar';
import { AuthScreen } from './components/AuthScreen';
import { JournalEditor } from './components/JournalEditor';
import { EntryDetailView } from './components/EntryDetailView';
import { JournalHistoryList } from './components/JournalHistoryList';
import { JournalInsights } from './components/JournalInsights';
import { SecurityAuditModal } from './components/SecurityAuditModal';
import { ToastContainer } from './components/Toast';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  // App View & Entry States
  const [currentView, setCurrentView] = useState<'editor' | 'history' | 'insights' | 'security'>('editor');
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [selectedEntry, setSelectedEntry] = useState<JournalEntry | null>(null);

  // Async Operation States
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [isSecurityModalOpen, setIsSecurityModalOpen] = useState(false);

  // Toast Notifications
  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  const addToast = useCallback((type: ToastNotification['type'], title: string, message: string, action?: ToastNotification['action']) => {
    const id = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const newToast: ToastNotification = { id, type, title, message, action };
    setToasts((prev) => [...prev, newToast]);

    // Auto-dismiss non-error toasts after 5 seconds
    if (type !== 'error') {
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 5000);
    }
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // 1. Firebase Auth Lifecycle Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setCurrentUser(user);
        setUserProfile({
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
          createdAt: Date.now(),
          lastLoginAt: Date.now(),
        });
      } else {
        setCurrentUser(null);
        setUserProfile(null);
        setEntries([]);
        setSelectedEntry(null);
      }
      setIsAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // 2. Real-time Firestore Subscription for Active User
  useEffect(() => {
    if (!currentUser) return;

    const unsubscribe = subscribeToUserEntries(
      currentUser.uid,
      (fetchedEntries) => {
        setEntries(fetchedEntries);
        // If an entry is currently selected, keep its reference updated
        if (selectedEntry) {
          const updated = fetchedEntries.find((e) => e.id === selectedEntry.id);
          if (updated) {
            setSelectedEntry(updated);
          }
        }
      },
      (err) => {
        console.error('Firestore entries subscription error:', err);
        addToast('error', 'Database Sync Error', 'Could not sync journal entries with Firestore. Please check permissions.');
      }
    );

    return () => unsubscribe();
  }, [currentUser, selectedEntry?.id, addToast]);

  // Handle Google Sign In
  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
      addToast('success', 'Welcome back', 'Successfully authenticated with Google.');
    } catch (err: any) {
      console.error('Sign in error:', err);
      const msg = err?.message || 'Google sign-in failed. Please try again.';
      setAuthError(msg);
      addToast('error', 'Authentication Error', msg);
    }
  };

  // Handle Sign Out
  const handleSignOut = async () => {
    try {
      await signOutUser();
      addToast('info', 'Signed Out', 'You have been safely signed out of your session.');
    } catch (err: any) {
      console.error('Sign out error:', err);
      addToast('error', 'Sign Out Error', err?.message || 'Could not complete sign out.');
    }
  };

  // 3. Save Entry with Server-Side Gemini Analysis
  const handleSaveWithGemini = async (content: string, mood: MoodType, tags: string[]): Promise<JournalEntry> => {
    if (!currentUser) throw new Error('User not authenticated');

    setIsAnalyzing(true);
    const entryId = `entry_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    
    try {
      const idToken = await getValidIdToken();
      if (!idToken) {
        throw new Error('Authentication session expired. Please sign in again.');
      }

      // Call Backend API
      const res = await fetch('/api/journal/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          content,
          userMood: mood,
          userTags: tags,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || `Server returned error (${res.status})`);
      }

      const analysis = await res.json();

      const newEntry: JournalEntry = {
        id: entryId,
        userId: currentUser.uid,
        title: analysis.title || 'Reflective Thought',
        originalContent: content,
        mood: analysis.mood || mood,
        tags: analysis.tags || tags,
        aiSummary: analysis.aiSummary || '',
        aiReflection: analysis.aiReflection || '',
        aiActionItems: analysis.aiActionItems || [],
        turnCount: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      // Persist to user's isolated Firestore subcollection
      await createJournalEntry(currentUser.uid, newEntry);
      
      addToast('success', 'Reflection Generated', 'Gemini reflection and insights saved to your private journal.');
      return newEntry;
    } catch (err: any) {
      console.error('Save with Gemini failed:', err);
      addToast(
        'error', 
        'Analysis Failed', 
        err.message || 'Gemini could not process reflection. Your draft is preserved.',
        {
          label: 'Retry Reflection',
          onClick: () => handleSaveWithGemini(content, mood, tags),
        }
      );
      throw err;
    } finally {
      setIsAnalyzing(false);
    }
  };

  // 4. Save Entry Directly as Raw Draft
  const handleSaveRaw = async (content: string, mood: MoodType, tags: string[]): Promise<JournalEntry> => {
    if (!currentUser) throw new Error('User not authenticated');

    const entryId = `entry_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const firstLine = content.split('\n')[0].slice(0, 50);
    const title = firstLine.trim() ? `${firstLine}...` : 'Unprocessed Thought';

    const newEntry: JournalEntry = {
      id: entryId,
      userId: currentUser.uid,
      title,
      originalContent: content,
      mood,
      tags,
      aiSummary: 'Saved as a raw unanalyzed reflection.',
      aiReflection: 'You can explore this reflection further using the companion dialogue below.',
      aiActionItems: [],
      turnCount: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    try {
      await createJournalEntry(currentUser.uid, newEntry);
      addToast('success', 'Entry Saved', 'Saved as raw draft in your private Firestore vault.');
      return newEntry;
    } catch (err: any) {
      console.error('Raw save failed:', err);
      addToast('error', 'Save Failed', err.message || 'Could not save entry to Firestore.');
      throw err;
    }
  };

  // 5. Send Multi-Turn Message in Companion Dialogue
  const handleSendMessage = async (
    entryId: string, 
    message: string, 
    history: ChatMessage[], 
    entryContext: string
  ): Promise<void> => {
    if (!currentUser) throw new Error('User not authenticated');

    setIsSendingChat(true);

    try {
      // First save user message to Firestore
      const userMsgId = await addChatMessage(currentUser.uid, entryId, {
        role: 'user',
        content: message,
        timestamp: Date.now(),
      });

      // Update entry turn count
      const updatedTurnCount = (selectedEntry?.turnCount || history.length) + 1;
      await updateJournalEntry(currentUser.uid, entryId, {
        turnCount: updatedTurnCount,
      });

      const idToken = await getValidIdToken();
      if (!idToken) throw new Error('Auth token expired');

      // Call Backend API
      const res = await fetch('/api/journal/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          entryContext,
          history: [...history, { id: userMsgId, role: 'user', content: message, timestamp: Date.now() }],
          message,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Server error during dialogue generation.');
      }

      const data = await res.json();

      // Save Model response to Firestore
      await addChatMessage(currentUser.uid, entryId, {
        role: 'model',
        content: data.reply,
        modelUsed: data.modelUsed,
        timestamp: Date.now(),
      });

      // Update entry turn count for model response
      await updateJournalEntry(currentUser.uid, entryId, {
        turnCount: updatedTurnCount + 1,
      });

    } catch (err: any) {
      console.error('Chat dialogue error:', err);
      addToast('error', 'Companion Reply Failed', err.message || 'Gemini could not respond. Please try sending again.');
      throw err;
    } finally {
      setIsSendingChat(false);
    }
  };

  // 6. Re-summarize Dialogue and Update Key Insights
  const handleSummarizeDialogue = async (
    entryId: string, 
    originalContent: string, 
    conversation: ChatMessage[]
  ): Promise<void> => {
    if (!currentUser) return;

    setIsSummarizing(true);
    try {
      const idToken = await getValidIdToken();
      if (!idToken) throw new Error('Auth token expired');

      const res = await fetch('/api/journal/summarize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          originalContent,
          conversation,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to synthesize conversation summary.');
      }

      const data = await res.json();

      // Update the entry with synthesized insights and updated summary
      await updateJournalEntry(currentUser.uid, entryId, {
        aiSummary: data.updatedSummary,
        aiActionItems: data.keyInsights && data.keyInsights.length > 0 
          ? data.keyInsights 
          : selectedEntry?.aiActionItems,
      });

      addToast('success', 'Summary Updated', 'Synthesized multi-turn conversation into updated insights!');
    } catch (err: any) {
      console.error('Summarization failed:', err);
      addToast('error', 'Summarization Error', err.message || 'Could not update summary.');
    } finally {
      setIsSummarizing(false);
    }
  };

  // 7. Delete Entry
  const handleDeleteEntry = async (entryId: string): Promise<void> => {
    if (!currentUser) return;
    try {
      await deleteJournalEntry(currentUser.uid, entryId);
      setSelectedEntry(null);
      setCurrentView('history');
      addToast('info', 'Entry Deleted', 'Journal reflection has been removed from your vault.');
    } catch (err: any) {
      console.error('Delete failed:', err);
      addToast('error', 'Delete Failed', err.message || 'Could not delete entry.');
    }
  };

  // Loading Screen
  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-4">
        <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white mb-4 shadow-lg shadow-indigo-900/50">
          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
        </div>
        <p className="font-semibold text-sm text-slate-200 tracking-tight">
          Personal Gemini
        </p>
        <p className="text-xs text-slate-400 font-mono mt-1">
          Authenticating secure isolation context...
        </p>
      </div>
    );
  }

  // If Not Authenticated, show Auth Landing Screen
  if (!currentUser) {
    return (
      <>
        <AuthScreen 
          onSignIn={handleSignIn} 
          authError={authError} 
          onClearError={() => setAuthError(null)} 
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col selection:bg-indigo-100 dark:selection:bg-indigo-950/60 transition-colors">
      
      {/* Navigation Header */}
      <Navbar
        currentView={selectedEntry ? 'editor' : currentView}
        onViewChange={(view) => {
          setSelectedEntry(null);
          setCurrentView(view);
        }}
        userProfile={userProfile}
        onSignOut={handleSignOut}
        onOpenSecurityModal={() => setIsSecurityModalOpen(true)}
        totalEntriesCount={entries.length}
      />

      {/* Main Content Area */}
      <main className="flex-1 pb-16">
        {selectedEntry ? (
          <EntryDetailView
            userId={currentUser.uid}
            entry={selectedEntry}
            onBack={() => {
              setSelectedEntry(null);
              setCurrentView('history');
            }}
            onSendMessage={handleSendMessage}
            onSummarizeDialogue={handleSummarizeDialogue}
            onDeleteEntry={handleDeleteEntry}
            isSendingChat={isSendingChat}
            isSummarizing={isSummarizing}
          />
        ) : currentView === 'editor' ? (
          <JournalEditor
            userId={currentUser.uid}
            onSaveWithGemini={handleSaveWithGemini}
            onSaveRaw={handleSaveRaw}
            isAnalyzing={isAnalyzing}
            onViewEntry={(entry) => setSelectedEntry(entry)}
          />
        ) : currentView === 'history' ? (
          <JournalHistoryList
            entries={entries}
            onSelectEntry={(entry) => setSelectedEntry(entry)}
            onNewEntry={() => {
              setSelectedEntry(null);
              setCurrentView('editor');
            }}
          />
        ) : currentView === 'insights' ? (
          <JournalInsights
            entries={entries}
            onSelectMoodFilter={(mood) => {
              setCurrentView('history');
            }}
          />
        ) : null}
      </main>

      {/* Security Audit Modal */}
      <SecurityAuditModal
        isOpen={isSecurityModalOpen}
        onClose={() => setIsSecurityModalOpen(false)}
        userId={currentUser.uid}
      />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

    </div>
  );
}
