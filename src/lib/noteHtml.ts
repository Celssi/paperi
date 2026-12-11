/**
 * Parses note HTML into an inert document. Unlike innerHTML on a live element,
 * DOMParser does not load or decode `<img>` sources, which matters now that
 * notes can embed large base64 images and search runs on every keystroke.
 */
function parseNoteHtml(html: string): HTMLElement {
  return new DOMParser().parseFromString(html, 'text/html').body;
}

/**
 * Plain text from note HTML (e.g. for search).
 */
export function extractPlainTextFromNoteHtml(html: string): string {
  return parseNoteHtml(html).textContent || '';
}

/**
 * Plain-text excerpt cap for note cards.
 */
const EXCERPT_MAX_LENGTH = 180;

/**
 * Plain-text excerpt for note cards (≤ 180 chars, single-spaced).
 * DOM-free on purpose: the Node test runner has no DOMParser, and this runs
 * for every visible card. Tags and images are dropped, entities are decoded,
 * and all whitespace collapses to single spaces. Empty or whitespace-only
 * notes return ''.
 */
const HTML_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ensp: ' ',
  emsp: ' ',
  thinsp: ' ',
  hellip: '…',
  mdash: '—',
  ndash: '–',
  laquo: '«',
  raquo: '»',
  bull: '•',
  middot: '·',
  copy: '©',
  reg: '®',
  trade: '™',
  deg: '°',
  times: '×',
  divide: '÷',
  frac12: '½',
  larr: '←',
  rarr: '→',
  uarr: '↑',
  darr: '↓',
  harr: '↔',
  check: '✓',
  star: '★',
};

/**
 * Numeric HTML entities must never throw: note content is user-controllable,
 * so an out-of-range value (&#99999999;, &#x110000;) would crash the whole
 * notes list render. Control characters (including the NUL that &#0;
 * produces) and lone surrogates carry no readable text either, so anything
 * outside printable characters becomes a space.
 */
function decodeNumericEntity(raw: string): string {
  const isHex = raw[0] === 'x' || raw[0] === 'X';
  const code = isHex ? parseInt(raw.slice(1), 16) : Number(raw);
  if (!Number.isSafeInteger(code) || code <= 0 || code > 0x10ffff) return ' ';
  const char = String.fromCodePoint(code);
  const printable =
    code < 0x7f
      ? code >= 0x20 && code !== 0x7f
      : // Drop surrogates and other unassigned/control planes; keep letters,
        // digits, punctuation and symbols.
        !/[\p{Cc}\p{Cs}\p{Cf}\p{Co}\p{Cn}]/u.test(char);
  return printable ? char : ' ';
}

export function noteExcerpt(html: string): string {
  const decoded = (html || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(
      /&(?:#([xX][0-9a-fA-F]+)|#(\d+)|([a-zA-Z][a-zA-Z0-9]*));/g,
      (_match, hex, numeric, named) => {
        if (hex) return decodeNumericEntity(hex);
        if (numeric) return decodeNumericEntity(numeric);
        const known = HTML_ENTITIES[named.toLowerCase()];
        return known ?? ' ';
      }
    );

  return decoded.replace(/\s+/g, ' ').trim().slice(0, EXCERPT_MAX_LENGTH);
}

export const NOTE_EXCERPT_MAX_LENGTH = EXCERPT_MAX_LENGTH;

/**
 * Best-effort HTML → Markdown for export (TipTap output).
 */
export function convertNoteHtmlToMarkdown(html: string): string {
  const root = parseNoteHtml(html);

  const processNode = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent || '';
    }

    if (node.nodeType !== Node.ELEMENT_NODE) {
      return '';
    }

    const element = node as HTMLElement;
    const children = Array.from(element.childNodes).map(processNode).join('');

    switch (element.tagName.toLowerCase()) {
      case 'p':
        return children + '\n\n';
      case 'br':
        return '\n';
      case 'img':
        // Base64 image data would bloat the export; leave a placeholder.
        return '![kuva]\n\n';
      case 'strong':
      case 'b':
        return `**${children}**`;
      case 'em':
      case 'i':
        return `*${children}*`;
      case 'u':
      case 's':
        return `~~${children}~~`;
      case 'a': {
        const href = element.getAttribute('href');
        return href ? `[${children}](${href})` : children;
      }
      case 'h1':
        return `# ${children}\n\n`;
      case 'h2':
        return `## ${children}\n\n`;
      case 'h3':
        return `### ${children}\n\n`;
      case 'h4':
        return `#### ${children}\n\n`;
      case 'h5':
        return `##### ${children}\n\n`;
      case 'h6':
        return `###### ${children}\n\n`;
      case 'ul':
        if (element.classList.contains('task-list')) {
          return (
            Array.from(element.children)
              .map(li => processNode(li))
              .join('') + '\n'
          );
        }
        return (
          Array.from(element.children)
            .map(li => processNode(li))
            .join('') + '\n'
        );
      case 'ol':
        return (
          Array.from(element.children)
            .map((li, index) => {
              const content = processNode(li).replace(/^- /, '');
              return `${index + 1}. ${content}`;
            })
            .join('') + '\n'
        );
      case 'li':
        if (element.classList.contains('task-item')) {
          const checkbox = element.querySelector('input[type="checkbox"]');
          const taskItem = element as HTMLElement;
          const isChecked =
            checkbox?.hasAttribute('checked') ||
            taskItem.getAttribute('data-checked') === 'true';
          let textContent = '';
          for (const n of Array.from(element.childNodes)) {
            if (
              n.nodeType === Node.TEXT_NODE ||
              (n.nodeType === Node.ELEMENT_NODE &&
                (n as HTMLElement).tagName !== 'INPUT')
            ) {
              textContent += processNode(n);
            }
          }
          textContent = textContent.trim();
          return `- [${isChecked ? 'x' : ' '}] ${textContent}\n`;
        }
        return `- ${children.trim()}\n`;
      case 'code':
        return `\`${children}\``;
      case 'pre':
        return `\`\`\`\n${children}\n\`\`\`\n\n`;
      case 'blockquote':
        return (
          children
            .split('\n')
            .map(line => (line ? `> ${line}` : '>'))
            .join('\n') + '\n\n'
        );
      default:
        return children;
    }
  };

  return processNode(root).trim();
}
