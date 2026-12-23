import type { NoteCategory } from '@/types';

export interface ParsedImportedNote {
  title: string;
  category: NoteCategory;
  markdown: string;
}

const PAPER_EXPORT_HEADING = '# Paperi - Muistiinpanot';
const META_LINE =
  /^\*\*(Kategoria|Luotu|Päivitetty|Viimeksi avattu):\*\*\s*(.*)$/;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function parseCategory(label: string): NoteCategory {
  const normalized = label.trim().toLowerCase();
  if (normalized === 'jaettu' || normalized === 'shared') return 'shared';
  return 'private';
}

function isSafeHref(href: string): boolean {
  return /^(https?:|mailto:|\/)/i.test(href.trim());
}

/** Inline Markdown used by Paperi exports: code, links, bold, italic, strike. */
export function convertInlineMarkdownToHtml(text: string): string {
  const placeholders: string[] = [];
  const stash = (html: string) => {
    const token = `@@PH${placeholders.length}@@`;
    placeholders.push(html);
    return token;
  };

  let source = text.replace(/`([^`]+)`/g, (_, code: string) =>
    stash(`<code>${escapeHtml(code)}</code>`)
  );
  source = source.replace(
    /\[([^\]]+)\]\(([^)]+)\)/g,
    (_, label: string, href: string) => {
      const safeHref = href.trim();
      if (!isSafeHref(safeHref)) return escapeHtml(label);
      return stash(
        `<a href="${escapeHtml(safeHref)}">${convertInlineMarkdownToHtml(label)}</a>`
      );
    }
  );
  source = escapeHtml(source);
  source = source.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  source = source.replace(/~~([^~]+)~~/g, '<s>$1</s>');
  source = source.replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, '$1<em>$2</em>');
  return source.replace(/@@PH(\d+)@@/g, (_, index: string) => {
    return placeholders[Number(index)] ?? '';
  });
}

function headingHtml(line: string): string | null {
  const match = /^(#{1,6})\s+(.*)$/.exec(line);
  if (!match) return null;
  const level = match[1]?.length ?? 1;
  return `<h${level}>${convertInlineMarkdownToHtml(match[2] ?? '')}</h${level}>`;
}

function listItemHtml(line: string): {
  ordered: boolean;
  task: boolean;
  checked: boolean;
  html: string;
} | null {
  const task = /^[-*]\s+\[([ xX])\]\s+(.*)$/.exec(line);
  if (task) {
    return {
      ordered: false,
      task: true,
      checked: (task[1] ?? ' ').toLowerCase() === 'x',
      html: convertInlineMarkdownToHtml(task[2] ?? ''),
    };
  }
  const unordered = /^[-*]\s+(.*)$/.exec(line);
  if (unordered) {
    return {
      ordered: false,
      task: false,
      checked: false,
      html: convertInlineMarkdownToHtml(unordered[1] ?? ''),
    };
  }
  const ordered = /^\d+\.\s+(.*)$/.exec(line);
  if (ordered) {
    return {
      ordered: true,
      task: false,
      checked: false,
      html: convertInlineMarkdownToHtml(ordered[1] ?? ''),
    };
  }
  return null;
}

/**
 * Best-effort Markdown → TipTap HTML for Paperi imports. Covers the export
 * subset: headings, lists, tasks, quotes, fenced code, and inline marks.
 */
export function convertMarkdownToNoteHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: string[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index] ?? '';
    if (!line.trim()) {
      index += 1;
      continue;
    }

    if (line.startsWith('```')) {
      const code: string[] = [];
      index += 1;
      while (index < lines.length && !(lines[index] ?? '').startsWith('```')) {
        code.push(lines[index] ?? '');
        index += 1;
      }
      if (index < lines.length) index += 1;
      blocks.push(`<pre><code>${escapeHtml(code.join('\n'))}</code></pre>`);
      continue;
    }

    const heading = headingHtml(line);
    if (heading) {
      blocks.push(heading);
      index += 1;
      continue;
    }

    if (line.startsWith('>')) {
      const quote: string[] = [];
      while (index < lines.length && (lines[index] ?? '').startsWith('>')) {
        quote.push((lines[index] ?? '').replace(/^>\s?/, ''));
        index += 1;
      }
      blocks.push(
        `<blockquote><p>${convertInlineMarkdownToHtml(quote.join(' '))}</p></blockquote>`
      );
      continue;
    }

    const firstItem = listItemHtml(line);
    if (firstItem) {
      const items: string[] = [];
      const ordered = firstItem.ordered;
      const task = firstItem.task;
      while (index < lines.length) {
        const item = listItemHtml(lines[index] ?? '');
        if (!item || item.ordered !== ordered || item.task !== task) break;
        if (task) {
          items.push(
            `<li class="task-item" data-checked="${item.checked ? 'true' : 'false'}"><p>${item.html}</p></li>`
          );
        } else {
          items.push(`<li><p>${item.html}</p></li>`);
        }
        index += 1;
      }
      if (task) {
        blocks.push(`<ul class="task-list">${items.join('')}</ul>`);
      } else if (ordered) {
        blocks.push(`<ol>${items.join('')}</ol>`);
      } else {
        blocks.push(`<ul>${items.join('')}</ul>`);
      }
      continue;
    }

    if (line.trim() === '![kuva]') {
      blocks.push('<p>[kuva]</p>');
      index += 1;
      continue;
    }

    const paragraph: string[] = [line];
    index += 1;
    while (index < lines.length) {
      const next = lines[index] ?? '';
      if (
        !next.trim() ||
        headingHtml(next) ||
        listItemHtml(next) ||
        next.startsWith('>') ||
        next.startsWith('```')
      ) {
        break;
      }
      paragraph.push(next);
      index += 1;
    }
    blocks.push(`<p>${convertInlineMarkdownToHtml(paragraph.join(' '))}</p>`);
  }

  return blocks.join('') || '<p></p>';
}

function parseExportNoteBlock(block: string): ParsedImportedNote | null {
  const lines = block.replace(/\r\n/g, '\n').split('\n');
  let title = '';
  let category: NoteCategory = 'private';
  let bodyStart = 0;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? '';
    if (!title) {
      const heading = /^##\s+(.*)$/.exec(line.trim());
      if (heading) {
        title = (heading[1] ?? '').trim() || 'Nimetön';
        bodyStart = i + 1;
        continue;
      }
      if (line.trim()) return null;
      continue;
    }

    const meta = META_LINE.exec(line.trim());
    if (meta) {
      if (meta[1] === 'Kategoria') {
        category = parseCategory(meta[2] ?? '');
      }
      bodyStart = i + 1;
      continue;
    }

    if (!line.trim()) {
      bodyStart = i + 1;
      continue;
    }
    break;
  }

  if (!title) return null;
  return {
    title,
    category,
    markdown: lines.slice(bodyStart).join('\n').trim(),
  };
}

function parseLooseMarkdown(markdown: string): ParsedImportedNote[] {
  const text = markdown.replace(/\r\n/g, '\n').trim();
  if (!text) return [];

  const heading = /^#\s+(.+)$/m.exec(text);
  if (heading && text.startsWith('#')) {
    const title = (heading[1] ?? '').trim() || 'Nimetön';
    const body = text.slice(heading[0].length).trim();
    return [{ title, category: 'private', markdown: body }];
  }

  return [{ title: 'Tuotu muistiinpano', category: 'private', markdown: text }];
}

/**
 * Parses Paperi Markdown export (`buildNotesMarkdownExport`) and, as a
 * fallback, a single Markdown document.
 */
export function parseNotesMarkdownImport(
  markdown: string
): ParsedImportedNote[] {
  const text = markdown.replace(/\r\n/g, '\n').trim();
  if (!text) return [];

  const looksLikeExport =
    text.includes(PAPER_EXPORT_HEADING) || /^##\s+/m.test(text);
  if (!looksLikeExport) {
    return parseLooseMarkdown(text);
  }

  const withoutHeading = text.startsWith(PAPER_EXPORT_HEADING)
    ? text.slice(PAPER_EXPORT_HEADING.length)
    : text;
  const blocks = withoutHeading
    .split(/\n---\n/)
    .map(block => block.trim())
    .filter(Boolean);

  const notes = blocks
    .map(parseExportNoteBlock)
    .filter((note): note is ParsedImportedNote => note !== null);

  return notes.length > 0 ? notes : parseLooseMarkdown(text);
}
