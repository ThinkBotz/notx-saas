const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'image/avif',
  'image/heic',
  'image/heif',
]);

const ALLOWED_IMAGE_EXT_RE = /\.(jpe?g|png|webp|gif|svg|avif|heic|heif)$/i;
const UPLOAD_TIMEOUT_MS = 35000;
const COMPRESS_MAX_DIM = 1600;
const COMPRESS_QUALITY = 0.82;
const SKIP_COMPRESS_BYTES = 250 * 1024;

export function isSupportedImageFile(file: File): boolean {
  if (!file) return false;
  if (file.type && (file.type.startsWith('image/') || ALLOWED_MIME_TYPES.has(file.type.toLowerCase()))) {
    return true;
  }
  return ALLOWED_IMAGE_EXT_RE.test(file.name || '');
}

/**
 * Downscales large phone/camera images on a canvas before upload while preserving aspect ratio.
 * Keeps SVGs, animated GIFs, small files (<250 KB), and browser-undecodable formats (e.g. HEIC) untouched.
 */
async function compressImageForUpload(file: File): Promise<File> {
  const lowerType = (file.type || '').toLowerCase();
  const isSkipType =
    lowerType === 'image/svg+xml' ||
    lowerType === 'image/gif' ||
    lowerType === 'image/heic' ||
    lowerType === 'image/heif' ||
    /\.(svg|gif|heic|heif)$/i.test(file.name || '');

  if (isSkipType || file.size <= SKIP_COMPRESS_BYTES || typeof document === 'undefined') {
    return file;
  }

  let bitmap: ImageBitmap | null = null;
  let objectUrl: string | null = null;

  try {
    let width = 0;
    let height = 0;
    let drawSource: CanvasImageSource;

    if (typeof createImageBitmap === 'function') {
      bitmap = await createImageBitmap(file);
      width = bitmap.width;
      height = bitmap.height;
      drawSource = bitmap;
    } else {
      objectUrl = URL.createObjectURL(file);
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Decode failed'));
        el.src = objectUrl!;
      });
      width = img.naturalWidth;
      height = img.naturalHeight;
      drawSource = img;
    }

    if (!width || !height) return file;

    const longestSide = Math.max(width, height);
    const scale = longestSide > COMPRESS_MAX_DIM ? COMPRESS_MAX_DIM / longestSide : 1;
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    // Skip re-encoding if dimensions are already compact and file is modest (<600 KB)
    if (scale === 1 && file.size < 600 * 1024) {
      return file;
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.drawImage(drawSource, 0, 0, targetW, targetH);

    // Prefer WebP when supported; fall back to JPEG for broad mobile browser compatibility
    const targetMime = lowerType === 'image/png' ? 'image/webp' : 'image/jpeg';
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(
        (b) => {
          if (b || targetMime === 'image/jpeg') {
            resolve(b);
          } else {
            canvas.toBlob(resolve, 'image/jpeg', COMPRESS_QUALITY);
          }
        },
        targetMime,
        COMPRESS_QUALITY
      );
    });

    if (!blob || blob.size >= file.size) {
      return file;
    }

    const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
    const baseName = (file.name || 'photo').replace(/\.[^/.]+$/, '');
    return new File([blob], `${baseName}.${ext}`, {
      type: blob.type,
      lastModified: file.lastModified,
    });
  } catch {
    // Gracefully fall back to the original file if browser canvas decode isn't supported
    return file;
  } finally {
    bitmap?.close?.();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}

export const uploadToCloudinary = async (file: File, uploadPresetOverride?: string): Promise<string> => {
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = uploadPresetOverride || import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

  if (!file) {
    throw new Error('No file provided for upload.');
  }

  if (!isSupportedImageFile(file)) {
    throw new Error(`Invalid file type "${file.type || file.name}". Only JPEG, PNG, WebP, GIF, AVIF, HEIC, and SVG images are permitted.`);
  }

  // Enforce 10MB maximum original file size limit before compression
  const MAX_SIZE_BYTES = 10 * 1024 * 1024;
  if (file.size > MAX_SIZE_BYTES) {
    throw new Error(`File size ${(file.size / (1024 * 1024)).toFixed(1)}MB exceeds maximum allowed limit of 10MB.`);
  }

  if (
    !cloudName ||
    cloudName.trim() === '' ||
    cloudName.includes('your_') ||
    !uploadPreset ||
    uploadPreset.trim() === '' ||
    uploadPreset.includes('your_unsigned_upload_preset_here')
  ) {
    throw new Error('Please configure valid Cloudinary credentials in .env (VITE_CLOUDINARY_CLOUD_NAME & VITE_CLOUDINARY_UPLOAD_PRESET)');
  }

  const optimizedFile = await compressImageForUpload(file);

  const formData = new FormData();
  formData.append('file', optimizedFile);
  formData.append('upload_preset', uploadPreset.trim());

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName.trim()}/image/upload`, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      throw new Error(`Upload timed out for "${file.name}". Please check your connection and try again.`);
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    let errMsg = errorData.error?.message || 'Failed to upload image to Cloudinary';
    const lower = errMsg.toLowerCase();
    if (lower.includes('unsigned') || lower.includes('unknown api key') || lower.includes('must supply api_key') || lower.includes('preset')) {
      errMsg = 'Cloudinary error: Ensure "' + uploadPreset.trim() + '" exists as an "Unsigned" upload preset in your Cloudinary console for cloud "' + cloudName.trim() + '".';
    }
    throw new Error(errMsg);
  }

  const data = await response.json();
  return getOptimizedImageUrl(data.secure_url);
};

/**
 * Automatically optimizes Cloudinary image URLs for high performance (WebP/AVIF format and auto-compression).
 */
export const getOptimizedImageUrl = (url: string, width?: number): string => {
  if (!url || typeof url !== 'string') return url;
  if (!url.includes('res.cloudinary.com') || url.includes('f_auto')) return url;
  
  const transformation = width ? `f_auto,q_auto,w_${width}` : 'f_auto,q_auto';
  return url.replace('/upload/', `/upload/${transformation}/`);
};
