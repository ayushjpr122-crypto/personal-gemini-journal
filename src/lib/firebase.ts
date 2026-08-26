import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged,
  User 
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  deleteDoc, 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  serverTimestamp,
  addDoc
} from 'firebase/firestore';
import type { JournalEntry, ChatMessage, UserProfile } from '../types';
import firebaseConfigJson from '../../firebase-applet-config.json';

// Initialize Firebase App singleton
const firebaseConfig = {
  apiKey: firebaseConfigJson.apiKey,
  authDomain: firebaseConfigJson.authDomain,
  projectId: firebaseConfigJson.projectId,
  storageBucket: firebaseConfigJson.storageBucket,
  messagingSenderId: firebaseConfigJson.messagingSenderId,
  appId: firebaseConfigJson.appId,
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// In Firebase JS SDK, getFirestore accepts optional databaseId
export const db = firebaseConfigJson.firestoreDatabaseId && firebaseConfigJson.firestoreDatabaseId !== '(default)'
  ? getFirestore(app, firebaseConfigJson.firestoreDatabaseId)
  : getFirestore(app);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

/**
 * Strict undefined-stripper to guarantee zero-crash Firestore payloads
 */
export function sanitizePayload<T>(obj: T): T {
  return JSON.parse(
    JSON.stringify(obj, (_, value) => (value === undefined ? null : value))
  );
}

// Authentication Helpers
export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  const user = result.user;
  
  // Persist / update user profile in Firestore
  try {
    const userDocRef = doc(db, 'users', user.uid);
    const userSnapshot = await getDoc(userDocRef);
    const now = Date.now();

    const profileData: UserProfile = {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName || 'Journaler',
      photoURL: user.photoURL,
      createdAt: userSnapshot.exists() ? (userSnapshot.data().createdAt || now) : now,
      lastLoginAt: now,
    };

    await setDoc(userDocRef, sanitizePayload(profileData), { merge: true });
  } catch (err) {
    console.error('Error updating user profile in Firestore:', err);
    // Non-blocking for auth flow
  }

  return user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function getValidIdToken(): Promise<string | null> {
  const currentUser = auth.currentUser;
  if (!currentUser) return null;
  return await currentUser.getIdToken(false);
}

// Firestore Database Operations (Strictly owner-isolated under /users/{userId})

export async function createJournalEntry(userId: string, entry: JournalEntry): Promise<void> {
  if (!userId || !entry.id) {
    throw new Error('Missing userId or entry ID for journal creation');
  }
  const entryDocRef = doc(db, 'users', userId, 'entries', entry.id);
  const payload = sanitizePayload({
    ...entry,
    userId,
    createdAt: entry.createdAt || Date.now(),
    updatedAt: Date.now(),
  });
  await setDoc(entryDocRef, payload);
}

export async function updateJournalEntry(
  userId: string, 
  entryId: string, 
  updates: Partial<JournalEntry>
): Promise<void> {
  if (!userId || !entryId) {
    throw new Error('Missing userId or entryId for journal update');
  }
  const entryDocRef = doc(db, 'users', userId, 'entries', entryId);
  const payload = sanitizePayload({
    ...updates,
    updatedAt: Date.now(),
  });
  await updateDoc(entryDocRef, payload);
}

export async function deleteJournalEntry(userId: string, entryId: string): Promise<void> {
  if (!userId || !entryId) {
    throw new Error('Missing userId or entryId for journal deletion');
  }
  const entryDocRef = doc(db, 'users', userId, 'entries', entryId);
  await deleteDoc(entryDocRef);
}

export function subscribeToUserEntries(
  userId: string,
  onData: (entries: JournalEntry[]) => void,
  onError: (error: Error) => void
) {
  if (!userId) return () => {};

  const entriesCollectionRef = collection(db, 'users', userId, 'entries');
  const q = query(entriesCollectionRef, orderBy('createdAt', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const entries: JournalEntry[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          userId: data.userId || userId,
          title: data.title || 'Untitled Thought',
          originalContent: data.originalContent || '',
          mood: data.mood || 'reflective',
          tags: Array.isArray(data.tags) ? data.tags : [],
          aiSummary: data.aiSummary || '',
          aiReflection: data.aiReflection || '',
          aiActionItems: Array.isArray(data.aiActionItems) ? data.aiActionItems : [],
          turnCount: typeof data.turnCount === 'number' ? data.turnCount : 0,
          createdAt: data.createdAt || Date.now(),
          updatedAt: data.updatedAt || Date.now(),
        } as JournalEntry;
      });
      onData(entries);
    },
    (err) => {
      console.error('Firestore entries subscription error:', err);
      onError(err);
    }
  );
}

export function subscribeToConversation(
  userId: string,
  entryId: string,
  onData: (messages: ChatMessage[]) => void,
  onError: (error: Error) => void
) {
  if (!userId || !entryId) return () => {};

  const conversationRef = collection(db, 'users', userId, 'entries', entryId, 'conversation');
  const q = query(conversationRef, orderBy('timestamp', 'asc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const messages: ChatMessage[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          role: data.role === 'user' ? 'user' : 'model',
          content: data.content || '',
          timestamp: data.timestamp || Date.now(),
          modelUsed: data.modelUsed,
        };
      });
      onData(messages);
    },
    (err) => {
      console.error('Firestore conversation subscription error:', err);
      onError(err);
    }
  );
}

export async function addChatMessage(
  userId: string,
  entryId: string,
  message: Omit<ChatMessage, 'id'>
): Promise<string> {
  if (!userId || !entryId) {
    throw new Error('Missing userId or entryId for adding chat message');
  }
  const conversationRef = collection(db, 'users', userId, 'entries', entryId, 'conversation');
  const payload = sanitizePayload({
    ...message,
    timestamp: message.timestamp || Date.now(),
  });
  const docRef = await addDoc(conversationRef, payload);
  return docRef.id;
}
