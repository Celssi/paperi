/**
 * Note images live in Firebase Storage under `users/{uid}/notes/{noteId}/`;
 * the note HTML keeps only the returned download URLs. `imageId` is random,
 * never taken from the user's file name.
 */

import {
  deleteObject,
  getDownloadURL,
  listAll,
  ref,
  uploadBytes,
  uploadString,
  type StorageReference,
} from 'firebase/storage';
import { getNoteStorage } from './firebase';
import { compressImageFile } from './noteImage';

export function noteStorageDir(uid: string, noteId: string): StorageReference {
  const storage = getNoteStorage();
  if (!storage) {
    throw new Error('Kuvavarasto ei ole käytössä.');
  }
  return ref(storage, `users/${uid}/notes/${noteId}`);
}

/** Random object name; the original file name never reaches the storage path. */
export function generateImageId(): string {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi?.randomUUID) {
    return cryptoApi.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function contentTypeOf(image: Blob | string): string {
  if (typeof image === 'string') {
    const match = /^data:([^;,]+)/.exec(image);
    return match?.[1] ?? 'application/octet-stream';
  }
  return image.type || 'application/octet-stream';
}

/**
 * Validates and compresses an image file into a Blob ready for upload, or
 * returns null when no storage bucket is configured so the caller can reject
 * the image instead of storing base64 inline.
 */
export async function compressImageFileAsBlob(
  file: File
): Promise<Blob | null> {
  if (!getNoteStorage()) return null;
  const dataUrl = await compressImageFile(file);
  const response = await fetch(dataUrl);
  if (!response.ok) {
    throw new Error(`Failed to read compressed image: ${response.status}`);
  }
  return response.blob();
}

/**
 * Uploads a local blob (or a base64 data URL for older notes) into
 * `users/{uid}/notes/{noteId}/{imageId}` and returns its download URL.
 * Callers must not write the note document unless this resolves.
 */
export async function uploadNoteImage(
  uid: string,
  noteId: string,
  image: Blob | string,
  imageId: string
): Promise<string> {
  const objectRef = ref(noteStorageDir(uid, noteId), imageId);
  const metadata = { contentType: contentTypeOf(image) };

  if (typeof image === 'string') {
    // Data URLs hold base64 after the comma; plain base64 is accepted as-is.
    const payload = image.startsWith('data:')
      ? image.slice(image.indexOf(',') + 1)
      : image;
    await uploadString(objectRef, payload, 'base64', metadata);
  } else {
    await uploadBytes(objectRef, image, metadata);
  }

  return getDownloadURL(objectRef);
}

/**
 * Best-effort cleanup of objects written during a failed multi-image upload:
 * each delete error is logged and swallowed so one bad reference can never
 * fail the whole cleanup.
 */
export async function deleteUploadedImages(
  uid: string,
  noteId: string,
  imageIds: string[]
): Promise<void> {
  if (imageIds.length === 0) return;
  const storage = getNoteStorage();
  if (!storage) return;

  await Promise.all(
    imageIds.map(imageId =>
      deleteObject(
        ref(storage, `users/${uid}/notes/${noteId}/${imageId}`)
      ).catch(error => {
        console.error('Orphaned image delete failed:', error);
      })
    )
  );
}

/**
 * Removes every object under `users/{uid}/notes/{noteId}/`. A failed listing
 * or individual delete is logged but never blocks the caller, so note
 * deletion can still complete.
 */
export async function deleteNoteImages(
  uid: string,
  noteId: string
): Promise<void> {
  const storage = getNoteStorage();
  if (!storage) return;

  try {
    const { items } = await listAll(
      ref(storage, `users/${uid}/notes/${noteId}`)
    );
    await Promise.all(
      items.map(item =>
        deleteObject(item).catch(error => {
          console.error('Note image delete failed:', error);
        })
      )
    );
  } catch (error) {
    console.error('Note image listing failed:', error);
  }
}
