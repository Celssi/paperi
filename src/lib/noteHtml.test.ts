import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { convertNoteHtmlToMarkdown } from './noteHtml.ts';

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
Object.assign(globalThis, {
  DOMParser: dom.window.DOMParser,
  Node: dom.window.Node,
  HTMLElement: dom.window.HTMLElement,
});

test('ul and ul.task-list export the same list structure as before', () => {
  assert.equal(
    convertNoteHtmlToMarkdown('<ul><li>yksi</li><li>kaksi</li></ul>'),
    '- yksi\n- kaksi'
  );
  assert.equal(
    convertNoteHtmlToMarkdown(
      '<ul class="task-list">' +
        '<li class="task-item" data-checked="false">' +
        '<input type="checkbox"><p>tehtävä</p></li>' +
        '<li class="task-item" data-checked="true">' +
        '<input type="checkbox" checked><p>valmis</p></li>' +
        '</ul>'
    ),
    '- [ ] tehtävä\n- [x] valmis'
  );
});

test('strike stays markdown strike, underline and strong stay distinct', () => {
  assert.equal(convertNoteHtmlToMarkdown('<s>hello</s>'), '~~hello~~');
  assert.equal(convertNoteHtmlToMarkdown('<u>hello</u>'), 'hello');
  assert.equal(
    convertNoteHtmlToMarkdown('<strong>hello</strong>'),
    '**hello**'
  );
});
