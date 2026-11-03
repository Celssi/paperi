/**
 * Small client-side Finnish-friendly search helpers.
 *
 * - case- and diacritic-insensitive (é → e, ü → u), but ä, ö and å stay distinct
 * - every query token must match the start of some word in the text
 * - light stemming of common case endings so "kaupassa" finds "kauppa"-ish
 *   words via a 4–5 character stem prefix
 */

const KEEP = /[äöå]/g;
const PLACEHOLDERS: Record<string, string> = {
  ä: '\u0001',
  ö: '\u0002',
  å: '\u0003',
};
const RESTORE: Record<string, string> = {
  '\u0001': 'ä',
  '\u0002': 'ö',
  '\u0003': 'å',
};

export function normalizeFinnish(text: string): string {
  return text
    .toLowerCase()
    .replace(KEEP, ch => PLACEHOLDERS[ch])
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u0001-\u0003]/g, ch => RESTORE[ch]);
}

export function tokenize(text: string): string[] {
  return normalizeFinnish(text)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

// Longest first so "-iden" wins over "-n".
const SUFFIXES = [
  'itten',
  'iden',
  'ssa',
  'ssä',
  'sta',
  'stä',
  'lla',
  'llä',
  'lta',
  'ltä',
  'lle',
  'ksi',
  'ja',
  'jä',
  'in',
  'n',
  'a',
  'ä',
  't',
];

const MIN_STEM = 3;
const STEM_PREFIX = 5;

export function stemFinnish(word: string): string {
  for (const suffix of SUFFIXES) {
    if (word.endsWith(suffix) && word.length - suffix.length >= MIN_STEM) {
      return word.slice(0, -suffix.length);
    }
  }
  return word;
}

function tokenMatches(queryToken: string, words: string[]): boolean {
  const stem = stemFinnish(queryToken);
  const key = stem.length >= 4 ? stem.slice(0, STEM_PREFIX) : null;
  return words.some(
    word =>
      word.startsWith(queryToken) ||
      (key !== null &&
        (word.startsWith(key) || stemFinnish(word).startsWith(key)))
  );
}

/** True when every query token matches the start of a word in `text`. */
export function matchesFinnishQuery(text: string, query: string): boolean {
  const queryTokens = tokenize(query);
  if (queryTokens.length === 0) return true;
  const words = tokenize(text);
  return queryTokens.every(token => tokenMatches(token, words));
}
