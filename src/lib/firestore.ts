import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  setDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  Timestamp,
  serverTimestamp,
  type DocumentData,
} from 'firebase/firestore';
import { db } from './firebase';
import { Note, NoteCategory, User } from '@/types';

function firestoreDataToNote(id: string, data: DocumentData): Note {
  return {
    ...data,
    id,
    createdAt: data.createdAt || Timestamp.now(),
    updatedAt: data.updatedAt || Timestamp.now(),
  } as Note;
}

export const COLLECTIONS = {
  NOTES: 'notes',
  USERS: 'users',
} as const;

export const createUser = async (userData: Omit<User, 'id' | 'createdAt'>) => {
  const userRef = doc(db, COLLECTIONS.USERS, userData.email);
  await setDoc(
    userRef,
    {
      ...userData,
      createdAt: serverTimestamp(),
    },
    { merge: true }
  );
  return userRef.id;
};

export const getUser = async (email: string): Promise<User | null> => {
  const userRef = doc(db, COLLECTIONS.USERS, email);
  const userSnap = await getDoc(userRef);

  if (userSnap.exists()) {
    return { id: userSnap.id, ...userSnap.data() } as User;
  }
  return null;
};

export const createNote = async (
  noteData: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>
) => {
  const notesRef = collection(db, COLLECTIONS.NOTES);
  const docRef = await addDoc(notesRef, {
    ...noteData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
};

export const updateNote = async (
  noteId: string,
  updates: Partial<Omit<Note, 'id' | 'createdAt' | 'createdBy'>>
) => {
  const noteRef = doc(db, COLLECTIONS.NOTES, noteId);
  await updateDoc(noteRef, {
    ...updates,
    updatedAt: serverTimestamp(),
  });
};

export const deleteNote = async (noteId: string) => {
  const noteRef = doc(db, COLLECTIONS.NOTES, noteId);
  await deleteDoc(noteRef);
};

export const getNote = async (noteId: string): Promise<Note | null> => {
  const noteRef = doc(db, COLLECTIONS.NOTES, noteId);
  const noteSnap = await getDoc(noteRef);

  if (noteSnap.exists()) {
    return firestoreDataToNote(noteSnap.id, noteSnap.data());
  }
  return null;
};

export const getUserNotes = (
  userId: string,
  category: NoteCategory | 'all' = 'all',
  callback: (notes: Note[]) => void,
  onError?: (error: Error) => void
) => {
  const reportError = (error: Error) => {
    console.error('Firestore notes subscription error:', error);
    onError?.(error);
  };
  if (category === 'all') {
    const unsubscribers: (() => void)[] = [];
    let privateNotes: Note[] = [];
    let sharedNotes: Note[] = [];

    const mergeAndCallback = () => {
      const allNotes = [...privateNotes, ...sharedNotes].sort((a, b) => {
        const aTime = a.lastOpened?.toMillis() || a.updatedAt.toMillis();
        const bTime = b.lastOpened?.toMillis() || b.updatedAt.toMillis();
        return bTime - aTime;
      });
      callback(allNotes);
    };

    const privateQuery = query(
      collection(db, COLLECTIONS.NOTES),
      where('createdBy', '==', userId),
      where('category', '==', 'private'),
      orderBy('updatedAt', 'desc')
    );

    const unsubPrivate = onSnapshot(
      privateQuery,
      snapshot => {
        privateNotes = [];
        snapshot.forEach(d => {
          privateNotes.push(firestoreDataToNote(d.id, d.data()));
        });
        mergeAndCallback();
      },
      err => reportError(err as Error)
    );

    const sharedQuery = query(
      collection(db, COLLECTIONS.NOTES),
      where('category', '==', 'shared'),
      orderBy('updatedAt', 'desc')
    );

    const unsubShared = onSnapshot(
      sharedQuery,
      snapshot => {
        sharedNotes = [];
        snapshot.forEach(d => {
          sharedNotes.push(firestoreDataToNote(d.id, d.data()));
        });
        mergeAndCallback();
      },
      err => reportError(err as Error)
    );

    unsubscribers.push(unsubPrivate, unsubShared);

    return () => {
      unsubscribers.forEach(unsub => unsub());
    };
  } else {
    let q;

    if (category === 'private') {
      q = query(
        collection(db, COLLECTIONS.NOTES),
        where('createdBy', '==', userId),
        where('category', '==', 'private'),
        orderBy('updatedAt', 'desc')
      );
    } else {
      q = query(
        collection(db, COLLECTIONS.NOTES),
        where('category', '==', 'shared'),
        orderBy('updatedAt', 'desc')
      );
    }

    return onSnapshot(
      q,
      snapshot => {
        const notes: Note[] = [];
        snapshot.forEach(d => {
          notes.push(firestoreDataToNote(d.id, d.data()));
        });

        notes.sort((a, b) => {
          const aTime = a.lastOpened?.toMillis() || a.updatedAt.toMillis();
          const bTime = b.lastOpened?.toMillis() || b.updatedAt.toMillis();
          return bTime - aTime;
        });

        callback(notes);
      },
      err => reportError(err as Error)
    );
  }
};

export const subscribeToNote = (
  noteId: string,
  callback: (note: Note | null) => void,
  onError?: (error: Error) => void
) => {
  const noteRef = doc(db, COLLECTIONS.NOTES, noteId);
  return onSnapshot(
    noteRef,
    snap => {
      if (snap.exists()) {
        callback(firestoreDataToNote(snap.id, snap.data()));
      } else {
        callback(null);
      }
    },
    err => {
      console.error('Firestore note subscription error:', err);
      onError?.(err as Error);
    }
  );
};

export const updateLastOpened = async (noteId: string): Promise<void> => {
  const noteRef = doc(db, COLLECTIONS.NOTES, noteId);
  await updateDoc(noteRef, {
    lastOpened: serverTimestamp(),
  });
};
