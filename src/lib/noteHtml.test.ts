import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NOTE_EXCERPT_MAX_LENGTH, noteExcerpt } from './noteHtml.ts';

test('noteExcerpt drops tags, images and other markup', () => {
  const html =
    '<p>Luettelo:<br>ostokset</p>' +
    '<img src="data:image/png;base64,iVBORw0KGgo=" alt="kuva">' +
    '<img src="blob:https://example.com/abc">' +
    '<ul><li>maito</li><li> voileipä</li></ul>' +
    '<a href="https://example.com">linkki</a> ' +
    '<strong>lihaa</strong> ja <em>kala</em>';
  const excerpt = noteExcerpt(html);
  assert.equal(
    excerpt,
    'Luettelo: ostokset maito voileipä linkki lihaa ja kala'
  );
  assert.ok(!excerpt.includes('<'));
  assert.ok(!excerpt.includes('>'));
  assert.ok(!excerpt.includes('data:image'));
  assert.ok(!excerpt.includes('blob:'));
  assert.ok(!excerpt.includes('href'));
});

test('noteExcerpt collapses whitespace including line breaks and tabs', () => {
  const html = '<p>Rivi 1</p>\n<p>\tRivi 2&nbsp;&nbsp;  loppu</p>';
  assert.equal(noteExcerpt(html), 'Rivi 1 Rivi 2 loppu');
});

test('noteExcerpt decodes entities', () => {
  assert.equal(noteExcerpt('<p>a &amp; b</p>'), 'a & b');
  assert.equal(
    noteExcerpt('<p>&lt;tag&gt; &quot;main&quot;</p>'),
    '<tag> "main"'
  );
  assert.equal(noteExcerpt('<p>&apos;apostrof&apos;</p>'), "'apostrof'");
  assert.equal(noteExcerpt('<p>&nbsp;välimerkki&nbsp;</p>'), 'välimerkki');
  assert.equal(noteExcerpt('<p>&#228;&#246;&#228;</p>'), 'äöä');
  assert.equal(noteExcerpt('<p>&#xE4;&#xF6;&#xE4;</p>'), 'äöä');
  assert.equal(noteExcerpt('<p>&#xE4;&#xE4;</p>'), 'ää');
  assert.equal(noteExcerpt('<p>&hellip;</p>'), '…');
});

test('noteExcerpt handles nested and unknown tags', () => {
  const html =
    '<div><section><p>Sisäkkäisiä <span>taageja <b>sisällä</b></span></p></section></div>' +
    '<custom-tag>ei näy</custom-tag>';
  assert.equal(noteExcerpt(html), 'Sisäkkäisiä taageja sisällä ei näy');
});

test('noteExcerpt is capped at 180 characters', () => {
  const longText = 'a'.repeat(400);
  const excerpt = noteExcerpt(`<p>${longText}</p>`);
  assert.equal(excerpt.length, NOTE_EXCERPT_MAX_LENGTH);
  assert.equal(excerpt, 'a'.repeat(180));
});

test('noteExcerpt survives out-of-range and control numeric entities', () => {
  // Note content is user-controllable, so a bogus entity must not throw and
  // crash the whole notes list render.
  assert.equal(noteExcerpt('<p>&#99999999;</p>'), '');
  assert.equal(noteExcerpt('<p>&#x110000;</p>'), '');
  assert.equal(noteExcerpt('<p>&#x110000000;</p>'), '');
  assert.equal(noteExcerpt('<p>a&#0;b</p>'), 'a b');
  assert.equal(noteExcerpt('<p>a&#7;b</p>'), 'a b');
  assert.equal(noteExcerpt('<p>&#xD800;</p>'), '');
  // Valid code points still decode, including emoji.
  assert.equal(noteExcerpt('<p>&#128512;</p>'), '😀');
  assert.equal(noteExcerpt('<p>&#x1F600;</p>'), '😀');
  assert.equal(noteExcerpt('<p>a&#xE4;b</p>'), 'aäb');
});

test('noteExcerpt returns an empty string for empty input', () => {
  assert.equal(noteExcerpt(''), '');
  assert.equal(noteExcerpt('<p></p>'), '');
  assert.equal(noteExcerpt('<p>   </p>'), '');
  assert.equal(noteExcerpt('&nbsp;&nbsp;'), '');
  assert.equal(noteExcerpt('<img src="data:image/png;base64,AAAA">'), '');
  assert.equal(noteExcerpt('   \n\t  '), '');
});
