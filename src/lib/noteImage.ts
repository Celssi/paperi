/**
 * Images are stored inline in the note HTML as base64 data URLs, so they live
 * in the same Firestore document as the text. Firestore caps a document at
 * 1 MiB, which is why every image is downscaled and re-encoded in the browser
 * before it is inserted, and why note size is checked before insert and save.
 */

export const ALLOWED_IMAGE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
] as const;

/** Longest side of a stored image, in pixels. */
export const MAX_IMAGE_DIMENSION = 1600;
export const IMAGE_QUALITY = 0.8;
/** Refuse to decode absurdly large source files at all. */
export const MAX_SOURCE_IMAGE_BYTES = 25 * 1024 * 1024;
/** New images are not inserted if the note content would grow past this. */
export const MAX_NOTE_CONTENT_BYTES = 900_000;
/**
 * Hard ceiling checked before saving. Leaves room under Firestore's
 * 1 048 576 byte document limit for title, timestamps and field names.
 */
export const MAX_SAVEABLE_NOTE_BYTES = 1_000_000;

const DATA_URL_IMAGE_PATTERN = /^data:image\/(png|jpeg|webp|gif);base64,/i;

export function isAllowedImageType(type: string): boolean {
  return (ALLOWED_IMAGE_TYPES as readonly string[]).includes(
    type.toLowerCase()
  );
}

/** Only raster base64 images are accepted as image sources (no SVG, no URLs). */
export function isAllowedImageDataUrl(src: string | null | undefined): boolean {
  return typeof src === 'string' && DATA_URL_IMAGE_PATTERN.test(src);
}

/** Scales (width, height) down to fit inside a max×max box; never upscales. */
export function fitWithin(
  width: number,
  height: number,
  max: number = MAX_IMAGE_DIMENSION
): { width: number; height: number } {
  if (width <= 0 || height <= 0) return { width: 0, height: 0 };
  const scale = Math.min(1, max / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** Firestore measures strings as UTF-8 bytes. */
export function utf8ByteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}

/** Approximate stored size of a note's text fields, in bytes. */
export function noteByteSize(fields: {
  title?: string;
  content?: string;
}): number {
  return (
    utf8ByteLength(fields.title ?? '') + utf8ByteLength(fields.content ?? '')
  );
}

/** Rough byte cost of an image node in TipTap HTML (`<img src="...">`). */
export function imageHtmlByteSize(dataUrl: string): number {
  // Data URLs are ASCII; add some slack for the tag and attributes.
  return dataUrl.length + 64;
}

export function canInsertImage(
  currentContentBytes: number,
  dataUrl: string
): boolean {
  return (
    currentContentBytes + imageHtmlByteSize(dataUrl) <= MAX_NOTE_CONTENT_BYTES
  );
}

export class NoteImageError extends Error {}

function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new NoteImageError('Kuvaa ei voitu lukea.'));
    };
    img.src = url;
  });
}

function encodeCanvas(
  img: HTMLImageElement,
  width: number,
  height: number,
  type: 'image/webp' | 'image/jpeg'
): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new NoteImageError('Kuvan käsittely ei onnistunut.');
  if (type === 'image/jpeg') {
    // JPEG has no alpha; transparent areas would otherwise turn black.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL(type, IMAGE_QUALITY);
}

/**
 * Validates, downscales and re-encodes an image file into a base64 data URL.
 * Browser only.
 */
export async function compressImageFile(file: File): Promise<string> {
  if (!isAllowedImageType(file.type)) {
    throw new NoteImageError(
      'Tiedostotyyppiä ei tueta. Sallitut: PNG, JPEG, WebP ja GIF.'
    );
  }
  if (file.size > MAX_SOURCE_IMAGE_BYTES) {
    throw new NoteImageError('Kuvatiedosto on liian suuri.');
  }

  const img = await loadImage(file);
  const { naturalWidth, naturalHeight } = img;
  const { width, height } = fitWithin(naturalWidth, naturalHeight);
  if (width === 0 || height === 0) {
    throw new NoteImageError('Kuvaa ei voitu lukea.');
  }
  const needsResize = width !== naturalWidth || height !== naturalHeight;

  // Keep small, already-fitting files as they are (also keeps GIF animation).
  if (!needsResize && file.size <= 200 * 1024) {
    const original = await readFileAsDataUrl(file);
    if (isAllowedImageDataUrl(original)) return original;
  }

  // Safari < 17 cannot encode WebP and silently returns PNG instead.
  let encoded = encodeCanvas(img, width, height, 'image/webp');
  if (!encoded.startsWith('data:image/webp')) {
    encoded = encodeCanvas(img, width, height, 'image/jpeg');
  }

  // Re-encoding can make already well-compressed files bigger.
  if (!needsResize && Math.ceil(file.size / 3) * 4 < encoded.length) {
    const original = await readFileAsDataUrl(file);
    if (isAllowedImageDataUrl(original) && original.length < encoded.length) {
      return original;
    }
  }

  return encoded;
}
