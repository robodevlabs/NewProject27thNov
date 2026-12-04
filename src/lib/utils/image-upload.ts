export const ACCEPTED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const MAX_IMAGE_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const ACCEPTED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp']);

export interface ImageValidationMessages {
  invalidType: string;
  fileTooLarge: string;
}

/**
 * Validates that a selected File is a supported image format (JPEG, JPG, PNG, WebP)
 * and within the 5 MB size limit. Returns an error string or null if valid.
 */
export function validateImageFile(
  file: File,
  messages: ImageValidationMessages
): string | null {
  const mime = file.type.toLowerCase();
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const hasValidMime = (ACCEPTED_IMAGE_MIME_TYPES as readonly string[]).includes(mime);
  const hasValidExt = ACCEPTED_EXTENSIONS.has(ext);

  if (!hasValidMime && !(mime === '' && hasValidExt)) {
    return messages.invalidType;
  }

  if (file.size <= 0 || file.size > MAX_IMAGE_FILE_SIZE_BYTES) {
    return messages.fileTooLarge;
  }

  return null;
}

/**
 * Resizes oversized portrait images (above maxDimension px) using an offscreen canvas
 * while preserving aspect ratio and portrait quality. Falls back to the original file
 * if resizing fails or does not reduce file size.
 */
export async function optimizePortraitImage(
  file: File,
  maxDimension = 1200,
  quality = 0.86
): Promise<File> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return file;
  }

  try {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('Failed to load image'));
        image.src = objectUrl;
      });

      const { naturalWidth: width, naturalHeight: height } = img;
      if (!width || !height) return file;

      const needsResize = width > maxDimension || height > maxDimension;
      const needsReencode = file.size > 1.5 * 1024 * 1024;

      if (!needsResize && !needsReencode) {
        return file;
      }

      const scale = needsResize ? Math.min(maxDimension / width, maxDimension / height) : 1;
      const targetWidth = Math.max(1, Math.round(width * scale));
      const targetHeight = Math.max(1, Math.round(height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;

      const ctx = canvas.getContext('2d');
      if (!ctx) return file;

      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

      const outputMime =
        file.type === 'image/png' && !needsReencode ? 'image/png' : 'image/jpeg';

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, outputMime, quality)
      );

      if (!blob || blob.size === 0 || blob.size >= file.size) {
        return file;
      }

      const ext = outputMime === 'image/png' ? 'png' : 'jpg';
      const baseName = file.name.replace(/\.[^.]+$/, '') || 'portrait';
      return new File([blob], `${baseName}.${ext}`, {
        type: outputMime,
        lastModified: Date.now(),
      });
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return file;
  }
}
