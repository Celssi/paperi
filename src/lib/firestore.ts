import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  setDoc,
  getDocs,
  query,
  where,
  orderBy,
  onSnapshot,
  writeBatch,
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

/**
 * Pending serverTimestamp() writes read as null locally by default, which made
 * cards flip between labels (and fall back to "now") until the server answered.
 */
const SNAPSHOT_OPTIONS = { serverTimestamps: 'estimate' } as const;

/** Lists sort by real content edits only; opening a note never reorders. */
const byUpdatedAtDesc = (a: Note, b: Note) =>
  b.updatedAt.toMillis() - a.updatedAt.toMillis();

const COLLECTIONS = {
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

/**
 * Creates a note document with a caller-chosen id, so images can be uploaded
 * into `users/{uid}/notes/{noteId}/` before the document itself is written.
 * Used by the editor's first save when the note has no id yet.
 */
export const createNoteWithId = async (
  noteId: string,
  noteData: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>
) => {
  const noteRef = doc(db, COLLECTIONS.NOTES, noteId);
  await setDoc(noteRef, {
    ...noteData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return noteId;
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
      const allNotes = [...privateNotes, ...sharedNotes].sort(byUpdatedAtDesc);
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
          privateNotes.push(
            firestoreDataToNote(d.id, d.data(SNAPSHOT_OPTIONS))
          );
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
          sharedNotes.push(firestoreDataToNote(d.id, d.data(SNAPSHOT_OPTIONS)));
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
          notes.push(firestoreDataToNote(d.id, d.data(SNAPSHOT_OPTIONS)));
        });

        notes.sort(byUpdatedAtDesc);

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
        callback(firestoreDataToNote(snap.id, snap.data(SNAPSHOT_OPTIONS)));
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

const WRITE_BATCH_SIZE = 400;

/** Notes the signed-in user created, including shared notes they own. */
export const getNotesCreatedBy = async (userId: string): Promise<Note[]> => {
  const snapshot = await getDocs(
    query(collection(db, COLLECTIONS.NOTES), where('createdBy', '==', userId))
  );
  return snapshot.docs.map(d =>
    firestoreDataToNote(d.id, d.data(SNAPSHOT_OPTIONS))
  );
};

/** Shared notes from other allowed users, which stay after account deletion. */
export const getSharedNotes = async (): Promise<Note[]> => {
  const snapshot = await getDocs(
    query(collection(db, COLLECTIONS.NOTES), where('category', '==', 'shared'))
  );
  return snapshot.docs.map(d =>
    firestoreDataToNote(d.id, d.data(SNAPSHOT_OPTIONS))
  );
};

export const getVisibleNotes = async (userId: string): Promise<Note[]> => {
  const [owned, shared] = await Promise.all([
    getNotesCreatedBy(userId),
    getSharedNotes(),
  ]);
  const byId = new Map<string, Note>();
  for (const note of [...owned, ...shared]) {
    byId.set(note.id, note);
  }
  return [...byId.values()].sort(byUpdatedAtDesc);
};

export const deleteNotesByIds = async (noteIds: string[]): Promise<void> => {
  const unique = [...new Set(noteIds.filter(Boolean))];
  for (let index = 0; index < unique.length; index += WRITE_BATCH_SIZE) {
    const batch = writeBatch(db);
    for (const id of unique.slice(index, index + WRITE_BATCH_SIZE)) {
      batch.delete(doc(db, COLLECTIONS.NOTES, id));
    }
    await batch.commit();
  }
};

export const deleteUserProfile = async (email: string): Promise<void> => {
  await deleteDoc(doc(db, COLLECTIONS.USERS, email));
};
