import { buildNotesMarkdownExport } from '@/lib/noteContent';
import {
  convertMarkdownToNoteHtml,
  parseNotesMarkdownImport,
} from '@/lib/noteMarkdown';
import { downloadBlob } from '@/lib/downloadFile';
import {
  createNote,
  deleteNotesByIds,
  deleteUserProfile,
  getNotesCreatedBy,
  getVisibleNotes,
} from '@/lib/firestore';
import { deleteNoteImages } from '@/lib/noteStorage';
import { MAX_SAVEABLE_NOTE_BYTES, noteByteSize } from '@/lib/noteImage';

export async function exportVisibleNotesMarkdown(
  userId: string
): Promise<number> {
  const notes = await getVisibleNotes(userId);
  if (notes.length === 0) {
    throw new Error('Ei muistiinpanoja vietäväksi.');
  }
  const markdown = buildNotesMarkdownExport(notes);
  downloadBlob(
    new Blob([markdown], { type: 'text/markdown;charset=utf-8' }),
    `paperi-muistiinpanot-${new Date().toISOString().split('T')[0]}.md`
  );
  return notes.length;
}

export async function importNotesFromMarkdown(
  userId: string,
  markdown: string
): Promise<number> {
  const parsed = parseNotesMarkdownImport(markdown);
  if (parsed.length === 0) {
    throw new Error('Tiedostosta ei löytynyt tuotavia muistiinpanoja.');
  }

  const prepared = parsed.map(note => {
    const content = convertMarkdownToNoteHtml(note.markdown);
    if (
      noteByteSize({ title: note.title, content }) > MAX_SAVEABLE_NOTE_BYTES
    ) {
      throw new Error(
        `Muistiinpano "${note.title}" on liian suuri tallennettavaksi.`
      );
    }
    return {
      title: note.title,
      content,
      category: note.category,
      createdBy: userId,
    };
  });

  await Promise.all(prepared.map(note => createNote(note)));
  return prepared.length;
}

/**
 * Deletes notes created by the user and their images. Shared notes owned by
 * someone else stay in the collection. Then removes the profile document.
 */
export async function deleteAccountData(
  userId: string,
  email: string
): Promise<number> {
  const owned = await getNotesCreatedBy(userId);
  await deleteNotesByIds(owned.map(note => note.id));
  await Promise.all(owned.map(note => deleteNoteImages(userId, note.id)));
  await deleteUserProfile(email);
  return owned.length;
}
