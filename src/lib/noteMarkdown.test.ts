import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  convertMarkdownToNoteHtml,
  parseNotesMarkdownImport,
} from './noteMarkdown.ts';

const EXPORT_SAMPLE = `# Paperi - Muistiinpanot

Viety: 23.12.2026 klo 11.00.00

---

## Ostoslista

**Kategoria:** Jaettu

**Luotu:** 1.1.2026 klo 10.00.00

**Päivitetty:** 2.1.2026 klo 11.00.00

- [ ] maito
- [x] leipä

---

## Muistio

**Kategoria:** Yksityinen

**Luotu:** 3.1.2026 klo 9.00.00

**Päivitetty:** 3.1.2026 klo 9.00.00

Hei **maailma**
`;

test('parses Paperi export notes, categories, and body markdown', () => {
  const notes = parseNotesMarkdownImport(EXPORT_SAMPLE);
  assert.equal(notes.length, 2);
  assert.equal(notes[0]?.title, 'Ostoslista');
  assert.equal(notes[0]?.category, 'shared');
  assert.match(notes[0]?.markdown ?? '', /maito/);
  assert.equal(notes[1]?.title, 'Muistio');
  assert.equal(notes[1]?.category, 'private');
  assert.match(notes[1]?.markdown ?? '', /\*\*maailma\*\*/);
});

test('falls back to a single private note for loose markdown', () => {
  const notes = parseNotesMarkdownImport('# Oma otsikko\n\nSisältö');
  assert.equal(notes.length, 1);
  assert.equal(notes[0]?.title, 'Oma otsikko');
  assert.equal(notes[0]?.category, 'private');
  assert.equal(notes[0]?.markdown, 'Sisältö');
});

test('markdown converts lists, tasks, and inline marks to TipTap HTML', () => {
  assert.equal(
    convertMarkdownToNoteHtml('- yksi\n- kaksi'),
    '<ul><li><p>yksi</p></li><li><p>kaksi</p></li></ul>'
  );
  assert.equal(
    convertMarkdownToNoteHtml('- [ ] tehtävä\n- [x] valmis'),
    '<ul class="task-list"><li class="task-item" data-checked="false"><p>tehtävä</p></li><li class="task-item" data-checked="true"><p>valmis</p></li></ul>'
  );
  assert.equal(
    convertMarkdownToNoteHtml('Hei **maailma**'),
    '<p>Hei <strong>maailma</strong></p>'
  );
});
