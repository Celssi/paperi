import type { Note } from '@/types';
import { convertNoteHtmlToMarkdown } from '@/lib/noteHtml';
import { noteCategoryLabel } from '@/lib/noteCategory';

const DEFAULT_DOCUMENT_HEADING = '# Paperi - Muistiinpanot';

export function buildNotesMarkdownExport(
  notes: Note[],
  options?: { documentHeading?: string; exportedAt?: Date },
): string {
  const documentHeading = options?.documentHeading ?? DEFAULT_DOCUMENT_HEADING;
  const exportedAt = options?.exportedAt ?? new Date();

  let markdown = `${documentHeading}\n\n`;
  markdown += `Viety: ${exportedAt.toLocaleString('fi-FI')}\n\n`;
  markdown += '---\n\n';

  notes.forEach((note, index) => {
    markdown += `## ${note.title || 'Nimetön'}\n\n`;
    markdown += `**Kategoria:** ${noteCategoryLabel(note.category)}\n\n`;
    markdown += `**Luotu:** ${note.createdAt.toDate().toLocaleString('fi-FI')}\n\n`;
    markdown += `**Päivitetty:** ${note.updatedAt.toDate().toLocaleString('fi-FI')}\n\n`;

    if (note.lastOpened) {
      markdown += `**Viimeksi avattu:** ${note.lastOpened.toDate().toLocaleString('fi-FI')}\n\n`;
    }

    markdown += `${convertNoteHtmlToMarkdown(note.content)}\n\n`;

    if (index < notes.length - 1) {
      markdown += '---\n\n';
    }
  });

  return markdown;
}
