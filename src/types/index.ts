import { Timestamp } from 'firebase/firestore';

export type NoteCategory = 'shared' | 'private';

export interface Note {
  id: string;
  title: string;
  content: string; // TipTap HTML
  category: NoteCategory;
  createdBy: string; // user ID
  createdAt: Timestamp;
  updatedAt: Timestamp;
  lastOpened?: Timestamp; // last opened timestamp
}

export interface User {
  id: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  createdAt: Timestamp;
}
