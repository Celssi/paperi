import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  matchesFinnishQuery,
  normalizeFinnish,
  stemFinnish,
} from './finnishSearch.ts';

test('case and diacritics fold, ä/ö stay distinct', () => {
  assert.equal(normalizeFinnish('Café ÄÖ'), 'cafe äö');
  assert.ok(matchesFinnishQuery('Café Kääpä', 'cafe'));
  assert.ok(!matchesFinnishQuery('Saari', 'sää'));
  assert.ok(!matchesFinnishQuery('kova', 'kö'));
});

test('tokens match word starts only', () => {
  assert.ok(matchesFinnishQuery('Kauppalista', 'kaup'));
  assert.ok(!matchesFinnishQuery('Kauppalista', 'lista'));
  assert.ok(matchesFinnishQuery('Osta maitoa ja leipää', 'leip mait'));
  assert.ok(!matchesFinnishQuery('Osta maitoa', 'maito kahvi'));
});

test('light stemming of case endings', () => {
  assert.equal(stemFinnish('talossa'), 'talo');
  assert.equal(stemFinnish('autoista'), 'autoi');
  assert.equal(stemFinnish('kissan'), 'kissa');
  assert.equal(stemFinnish('ui'), 'ui');
  assert.ok(matchesFinnishQuery('Muista käydä kaupassa', 'kaupasta'));
  assert.ok(matchesFinnishQuery('Lauri kirjoitti', 'laurille'));
  assert.ok(matchesFinnishQuery('Treeni salilla', 'salille'));
  assert.ok(matchesFinnishQuery('Muistiinpanot', 'muistiinpanoja'));
});

test('empty query matches everything', () => {
  assert.ok(matchesFinnishQuery('mitä tahansa', '   '));
});
