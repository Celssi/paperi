import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  MAX_IMAGE_DIMENSION,
  MAX_NOTE_CONTENT_BYTES,
  canInsertImage,
  findBlobImageSources,
  findDataImageSources,
  fitWithin,
  imageHtmlByteSize,
  isAllowedImageDataUrl,
  isAllowedImageType,
  isBlobImageSource,
  noteByteSize,
  replaceImageSources,
  utf8ByteLength,
} from './noteImage.ts';

test('only raster image types are allowed', () => {
  assert.ok(isAllowedImageType('image/png'));
  assert.ok(isAllowedImageType('image/JPEG'));
  assert.ok(isAllowedImageType('image/webp'));
  assert.ok(isAllowedImageType('image/gif'));
  assert.ok(!isAllowedImageType('image/svg+xml'));
  assert.ok(!isAllowedImageType('application/pdf'));
  assert.ok(!isAllowedImageType(''));
});

test('only base64 raster data URLs are accepted as image sources', () => {
  assert.ok(isAllowedImageDataUrl('data:image/png;base64,iVBORw0KGgo='));
  assert.ok(isAllowedImageDataUrl('data:image/webp;base64,UklGRg=='));
  assert.ok(!isAllowedImageDataUrl('data:image/svg+xml;base64,PHN2Zz4='));
  assert.ok(!isAllowedImageDataUrl('https://example.com/a.png'));
  assert.ok(!isAllowedImageDataUrl('javascript:alert(1)'));
  assert.ok(!isAllowedImageDataUrl(null));
});

test('fitWithin downscales keeping aspect ratio and never upscales', () => {
  assert.deepEqual(fitWithin(4000, 3000), {
    width: MAX_IMAGE_DIMENSION,
    height: 1200,
  });
  assert.deepEqual(fitWithin(1000, 4000, 1600), { width: 400, height: 1600 });
  assert.deepEqual(fitWithin(800, 600), { width: 800, height: 600 });
  assert.deepEqual(fitWithin(10000, 1), { width: 1600, height: 1 });
  assert.deepEqual(fitWithin(0, 100), { width: 0, height: 0 });
});

test('byte sizes count UTF-8 bytes like Firestore', () => {
  assert.equal(utf8ByteLength('abc'), 3);
  assert.equal(utf8ByteLength('äö'), 4);
  assert.equal(noteByteSize({ title: 'Ä', content: '<p>a</p>' }), 10);
  assert.equal(noteByteSize({}), 0);
});

test('canInsertImage respects the note content limit', () => {
  const image = 'data:image/png;base64,' + 'A'.repeat(1000);
  assert.ok(canInsertImage(0, image));
  assert.ok(
    canInsertImage(MAX_NOTE_CONTENT_BYTES - imageHtmlByteSize(image), image)
  );
  assert.ok(
    !canInsertImage(
      MAX_NOTE_CONTENT_BYTES - imageHtmlByteSize(image) + 1,
      image
    )
  );
});

test('findDataImageSources finds data URL images and skips plain URLs', () => {
  const html =
    '<p>a</p><img src="data:image/png;base64,iVBORw0KGgo=">' +
    '<img src="https://example.com/b.png">' +
    "<img src='data:image/webp;base64,UklGRg=='>" +
    '<img src="data:image/svg+xml;base64,PHN2Zz4=">';
  assert.deepEqual(findDataImageSources(html), [
    'data:image/png;base64,iVBORw0KGgo=',
    'data:image/webp;base64,UklGRg==',
  ]);
});

test('isBlobImageSource accepts real blob:https URLs the parser must keep', () => {
  // URL.createObjectURL produces blob:<origin>/<uuid> where the origin is a
  // full URL — a scheme-only check is required, not a host-like pattern.
  assert.ok(isBlobImageSource('blob:https://example.com/abc-123'));
  assert.ok(
    isBlobImageSource('blob:https://paperi.web.app/550e8400-e29b-41d4-a716')
  );
  assert.ok(isBlobImageSource('blob:http://localhost:3000/abc'));
  assert.ok(!isBlobImageSource('https://example.com/b.png'));
  assert.ok(!isBlobImageSource('data:image/png;base64,iVBORw0KGgo='));
  assert.ok(!isBlobImageSource('blobbing:https://example.com/abc'));
  assert.ok(!isBlobImageSource(''));
  assert.ok(!isBlobImageSource(null));
  assert.ok(!isBlobImageSource(undefined));
});

test('findBlobImageSources finds blob URLs only', () => {
  const html =
    '<img src="blob:https://example.com/abc">' +
    '<img src="data:image/png;base64,iVBORw0KGgo=">' +
    '<img src="https://example.com/b.png">';
  assert.deepEqual(findBlobImageSources(html), [
    'blob:https://example.com/abc',
  ]);
});

test('replaceImageSources swaps data URL sources for download URLs', () => {
  const dataA = 'data:image/png;base64,AAAA';
  const dataB = 'data:image/webp;base64,BBBB';
  const html = `<p>text</p><img src="${dataA}" alt="a"><img src="${dataB}"><img src="https://example.com/c.png">`;
  const mapping = new Map<string, string>([
    [dataA, 'https://firebasestorage.googleapis.com/o/a'],
    [dataB, 'https://firebasestorage.googleapis.com/o/b'],
  ]);
  const next = replaceImageSources(html, mapping);
  assert.ok(next.includes('https://firebasestorage.googleapis.com/o/a'));
  assert.ok(next.includes('https://firebasestorage.googleapis.com/o/b'));
  assert.ok(!next.includes(dataA));
  assert.ok(!next.includes(dataB));
  // Plain https sources are untouched.
  assert.ok(next.includes('https://example.com/c.png'));
});

test('replaceImageSources returns the HTML unchanged when nothing matches', () => {
  const html = '<img src="https://example.com/c.png">';
  assert.equal(replaceImageSources(html, new Map()), html);
  assert.equal(
    replaceImageSources(html, new Map([['data:image/png;base64,AAA', 'x']])),
    html
  );
});
