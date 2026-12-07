import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  MAX_IMAGE_DIMENSION,
  MAX_NOTE_CONTENT_BYTES,
  canInsertImage,
  fitWithin,
  imageHtmlByteSize,
  isAllowedImageDataUrl,
  isAllowedImageType,
  noteByteSize,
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
