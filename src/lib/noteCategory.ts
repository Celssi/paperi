import type { NoteCategory } from '@/types';

/** Chakra colorPalette — pehmeämpi pari paperi/ink-teemaan */
export type NoteCategoryPalette = 'teal' | 'amber';

export function noteCategoryLabel(cat: NoteCategory): string {
  return cat === 'shared' ? 'Jaettu' : 'Yksityinen';
}

export function noteCategoryColorPalette(
  cat: NoteCategory
): NoteCategoryPalette {
  return cat === 'shared' ? 'teal' : 'amber';
}
