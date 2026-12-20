import type { AdjustmentSettings, ImageAsset } from '../types/studio';

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const ALLOWED_EXTENSIONS = /\.(jpe?g|png|webp)$/i;
const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB

export const DEFAULT_ADJUSTMENTS: AdjustmentSettings = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  sharpness: 0,
};

export function validateImageFile(file: File): string | null {
  const hasValidMime = ALLOWED_TYPES.has(file.type.toLowerCase());
  const hasValidExt = ALLOWED_EXTENSIONS.test(file.name);
  if (!hasValidMime && !hasValidExt) {
    return 'Unsupported image format. Please upload a JPG, JPEG, PNG, or WEBP file.';
  }
  if (file.size === 0) {
    return 'The selected file is empty.';
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `File size (${formatBytes(file.size)}) exceeds the 20 MB limit.`;
  }
  return null;
}

export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const val = bytes / Math.pow(1024, i);
  return `${val.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export function readFileAsImageAsset(file: File): Promise<ImageAsset> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read the image file.'));
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onload = () => {
        resolve({
          dataUrl,
          width: img.naturalWidth,
          height: img.naturalHeight,
          sizeBytes: file.size,
          name: file.name,
          mimeType: file.type,
        });
      };
      img.onerror = () =>
        reject(new Error('Unable to decode image. The file may be corrupted.'));
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function hasActiveAdjustments(adj: AdjustmentSettings): boolean {
  return (
    adj.brightness !== 100 ||
    adj.contrast !== 100 ||
    adj.saturation !== 100 ||
    adj.sharpness !== 0
  );
}

/**
 * Renders an image with client-side brightness, contrast, saturation, and sharpness
 * onto an offscreen canvas and returns a PNG data URL without mutating the source.
 */
export function renderAdjustedImage(
  dataUrl: string,
  adjustments: AdjustmentSettings
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas 2D context unavailable.'));
        return;
      }

      ctx.filter = `brightness(${adjustments.brightness}%) contrast(${adjustments.contrast}%) saturate(${adjustments.saturation}%)`;
      ctx.drawImage(img, 0, 0);
      ctx.filter = 'none';

      if (adjustments.sharpness > 0) {
        applySharpnessConvolution(ctx, canvas.width, canvas.height, adjustments.sharpness / 100);
      }

      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => reject(new Error('Failed to load image for adjustment export.'));
    img.src = dataUrl;
  });
}

function applySharpnessConvolution(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  amount: number
): void {
  const imageData = ctx.getImageData(0, 0, width, height);
  const src = imageData.data;
  const copy = new Uint8ClampedArray(src);
  const strength = amount * 0.85;

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = (y * width + x) * 4;
      const up = ((y - 1) * width + x) * 4;
      const down = ((y + 1) * width + x) * 4;
      const left = (y * width + (x - 1)) * 4;
      const right = (y * width + (x + 1)) * 4;

      for (let c = 0; c < 3; c++) {
        const laplacian =
          4 * copy[idx + c] -
          copy[up + c] -
          copy[down + c] -
          copy[left + c] -
          copy[right + c];
        src[idx + c] = Math.min(255, Math.max(0, copy[idx + c] + strength * laplacian));
      }
    }
  }
  ctx.putImageData(imageData, 0, 0);
}
