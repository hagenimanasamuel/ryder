const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // Reject huge camera files early.
const MAX_DATA_URL_CHARS = 150_000; // Keeps 4 photos under the 1 MB JSON budget.
const MAX_DIMENSION = 1200;

/**
 * Reads an image file and returns a small JPEG data URL.
 * Resizes and compresses until the encoded string fits the size cap.
 */
export async function compressImageFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Choose an image file (JPEG, PNG or WebP).');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('That image is too large. Choose one under 8 MB.');
  }

  const bitmap = await loadBitmap(file);
  let maxDimension = MAX_DIMENSION;
  let quality = 0.72;
  let result = '';

  for (let attempt = 0; attempt < 8; attempt += 1) {
    result = drawToDataUrl(bitmap, maxDimension, quality);
    if (result.length <= MAX_DATA_URL_CHARS) break;
    if (quality > 0.4) {
      quality -= 0.12;
    } else {
      maxDimension = Math.round(maxDimension * 0.8);
    }
  }

  bitmap.close();
  if (result.length > MAX_DATA_URL_CHARS) {
    throw new Error('This photo is too detailed. Try another photo.');
  }
  return result;
}

async function loadBitmap(file: File): Promise<ImageBitmap> {
  if (typeof createImageBitmap === 'function') {
    return createImageBitmap(file);
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('Could not read this image.'));
      element.src = url;
    });
    return {
      width: img.naturalWidth,
      height: img.naturalHeight,
      close: () => undefined,
    } as unknown as ImageBitmap;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function drawToDataUrl(bitmap: ImageBitmap, maxDimension: number, quality: number): string {
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Could not process this image.');
  }
  context.drawImage(bitmap, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', quality);
}
