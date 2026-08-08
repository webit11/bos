/**
 * Image Optimizer and Storage Pipeline Utility
 * Multi-tenant SaaS optimized client-side compression & pipeline using HTML5 Canvas
 */

export interface CropSettings {
  zoom: number; // 1.0 to 3.0
  xOffset: number; // percentage or pixels
  yOffset: number; // percentage or pixels
}

export type ImageModulePreset = 
  | 'attendance'
  | 'receipt'
  | 'payment_proof'
  | 'invoice'
  | 'menu'
  | 'product'
  | 'branding'
  | 'logo'
  | 'inventory'
  | 'transfer'
  | 'avatar'
  | 'general';

export interface ModuleOptimizationConfig {
  maxDimension: number;
  initialQuality: number;
  maxFileSizeBytes: number; // Max input file limit
  maxOutputBase64Bytes: number; // Target size cap after compression
  formatPreference: 'image/webp' | 'image/jpeg' | 'image/png';
}

export const MODULE_PRESETS: Record<ImageModulePreset, ModuleOptimizationConfig> = {
  attendance: {
    maxDimension: 800,
    initialQuality: 0.75,
    maxFileSizeBytes: 2 * 1024 * 1024, // 2 MB
    maxOutputBase64Bytes: 300 * 1024, // ~300 KB
    formatPreference: 'image/webp',
  },
  receipt: {
    maxDimension: 1200,
    initialQuality: 0.85, // Sharp text & QR code readability
    maxFileSizeBytes: 3 * 1024 * 1024, // 3 MB
    maxOutputBase64Bytes: 600 * 1024, // ~600 KB
    formatPreference: 'image/webp',
  },
  payment_proof: {
    maxDimension: 1200,
    initialQuality: 0.85,
    maxFileSizeBytes: 3 * 1024 * 1024, // 3 MB
    maxOutputBase64Bytes: 600 * 1024, // ~600 KB
    formatPreference: 'image/webp',
  },
  invoice: {
    maxDimension: 1200,
    initialQuality: 0.85,
    maxFileSizeBytes: 3 * 1024 * 1024, // 3 MB
    maxOutputBase64Bytes: 600 * 1024, // ~600 KB
    formatPreference: 'image/webp',
  },
  menu: {
    maxDimension: 800,
    initialQuality: 0.80,
    maxFileSizeBytes: 1 * 1024 * 1024, // 1 MB
    maxOutputBase64Bytes: 400 * 1024, // ~400 KB
    formatPreference: 'image/webp',
  },
  product: {
    maxDimension: 800,
    initialQuality: 0.80,
    maxFileSizeBytes: 1 * 1024 * 1024, // 1 MB
    maxOutputBase64Bytes: 400 * 1024, // ~400 KB
    formatPreference: 'image/webp',
  },
  branding: {
    maxDimension: 1000,
    initialQuality: 0.85,
    maxFileSizeBytes: 5 * 1024 * 1024, // 5 MB
    maxOutputBase64Bytes: 800 * 1024, // ~800 KB
    formatPreference: 'image/webp',
  },
  logo: {
    maxDimension: 1000,
    initialQuality: 0.85,
    maxFileSizeBytes: 5 * 1024 * 1024, // 5 MB
    maxOutputBase64Bytes: 800 * 1024, // ~800 KB
    formatPreference: 'image/webp',
  },
  inventory: {
    maxDimension: 1000,
    initialQuality: 0.80,
    maxFileSizeBytes: 3 * 1024 * 1024, // 3 MB
    maxOutputBase64Bytes: 500 * 1024, // ~500 KB
    formatPreference: 'image/webp',
  },
  transfer: {
    maxDimension: 1000,
    initialQuality: 0.80,
    maxFileSizeBytes: 3 * 1024 * 1024, // 3 MB
    maxOutputBase64Bytes: 500 * 1024, // ~500 KB
    formatPreference: 'image/webp',
  },
  avatar: {
    maxDimension: 400,
    initialQuality: 0.80,
    maxFileSizeBytes: 2 * 1024 * 1024, // 2 MB
    maxOutputBase64Bytes: 200 * 1024, // ~200 KB
    formatPreference: 'image/webp',
  },
  general: {
    maxDimension: 1200,
    initialQuality: 0.80,
    maxFileSizeBytes: 3 * 1024 * 1024, // 3 MB
    maxOutputBase64Bytes: 500 * 1024, // ~500 KB
    formatPreference: 'image/webp',
  },
};

/**
 * Structured Storage Folder Path Generator
 * Returns path string: tenantId/brandId/branchId/module/YYYY-MM-DD/filename.webp
 */
export function buildStoragePath(params: {
  tenantId?: string;
  brandId?: string;
  branchId?: string;
  module: ImageModulePreset | string;
  filename?: string;
}): string {
  const dateStr = new Date().toISOString().split('T')[0];
  const tenant = params.tenantId || 'default-tenant';
  const brand = params.brandId || 'global-brand';
  const branch = params.branchId || 'main-branch';
  const mod = params.module || 'general';
  const name = params.filename 
    ? params.filename.replace(/[^a-zA-Z0-9._-]/g, '_') 
    : `img_${Date.now()}.webp`;

  return `${tenant}/${brand}/${branch}/${mod}/${dateStr}/${name}`;
}

/**
 * Loads an image from a URL or base64 string
 */
export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/**
 * Automatically crops, fits, and compresses an image to a square format (e.g. 400x400)
 * at high performance and lightweight WebP size.
 */
export async function optimizeAndCropImage(
  imageSrc: string,
  crop: CropSettings = { zoom: 1, xOffset: 0, yOffset: 0 },
  targetSize: number = 400
): Promise<string> {
  const img = await loadImage(imageSrc);
  const canvas = document.createElement('canvas');
  canvas.width = targetSize;
  canvas.height = targetSize;
  const ctx = canvas.getContext('2d');
  
  if (!ctx) {
    throw new Error('Could not get 2D context from canvas');
  }

  // Clear canvas
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, targetSize, targetSize);

  // Fit image into square crop area with zoom and offsets
  const size = Math.min(img.width, img.height);
  const sWidth = size / crop.zoom;
  const sHeight = size / crop.zoom;
  
  let sX = (img.width - sWidth) / 2 + (crop.xOffset * (img.width - sWidth) / 100);
  let sY = (img.height - sHeight) / 2 + (crop.yOffset * (img.height - sHeight) / 100);

  sX = Math.max(0, Math.min(img.width - sWidth, sX));
  sY = Math.max(0, Math.min(img.height - sHeight, sY));

  // Draw image on canvas (strips EXIF metadata)
  ctx.drawImage(img, sX, sY, sWidth, sHeight, 0, 0, targetSize, targetSize);

  // Try encoding in webp first, fallback to jpeg if webp is not supported
  let format = 'image/webp';
  let dataUrl = canvas.toDataURL(format, 0.85);
  if (dataUrl.startsWith('data:image/png')) {
    format = 'image/jpeg';
    dataUrl = canvas.toDataURL(format, 0.85);
  }
  return dataUrl;
}

/**
 * Reads a File object and returns its data URL (base64)
 */
export function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/**
 * Automatically resizes and compresses an image (from a File, Blob, or base64 data URL) to WebP format.
 * - Supports presets ('attendance', 'receipt', 'menu', 'branding', etc.) or numeric maxDimension.
 * - Strips EXIF metadata.
 * - WebP primary with JPEG fallback.
 * - Enforces target file base64 size limits.
 */
export async function optimizeAndCompressImage(
  imageInput: string | File,
  maxDimensionOrPreset: number | ImageModulePreset = 1200,
  initialQuality: number = 0.8
): Promise<string> {
  let config: ModuleOptimizationConfig;

  if (typeof maxDimensionOrPreset === 'string' && MODULE_PRESETS[maxDimensionOrPreset]) {
    config = MODULE_PRESETS[maxDimensionOrPreset];
  } else {
    const dim = typeof maxDimensionOrPreset === 'number' ? maxDimensionOrPreset : 1200;
    config = {
      maxDimension: dim,
      initialQuality,
      maxFileSizeBytes: 5 * 1024 * 1024,
      maxOutputBase64Bytes: 600 * 1024,
      formatPreference: 'image/webp',
    };
  }

  let imageSrc: string;
  if (imageInput instanceof File) {
    imageSrc = await readFileAsDataURL(imageInput);
  } else {
    imageSrc = imageInput;
  }

  // If SVG or non-image, return as is
  if (typeof imageSrc === 'string' && (imageSrc.startsWith('data:image/svg') || !imageSrc.startsWith('data:image'))) {
    return imageSrc;
  }

  try {
    const img = await loadImage(imageSrc);

    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;

    if (width > config.maxDimension || height > config.maxDimension) {
      if (width > height) {
        height = Math.round((height * config.maxDimension) / width);
        width = config.maxDimension;
      } else {
        width = Math.round((width * config.maxDimension) / height);
        height = config.maxDimension;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return imageSrc;
    }

    // Drawing onto canvas strips EXIF metadata automatically
    ctx.drawImage(img, 0, 0, width, height);

    let format = config.formatPreference;
    let dataUrl = canvas.toDataURL(format, config.initialQuality);

    // Fallback if browser doesn't encode webp
    if (dataUrl.startsWith('data:image/png') && format === 'image/webp') {
      format = 'image/jpeg';
      dataUrl = canvas.toDataURL(format, config.initialQuality);
    }

    // Iteratively compress if base64 size exceeds target threshold
    const targetLength = Math.round(config.maxOutputBase64Bytes / 0.75);
    let currentQuality = config.initialQuality;
    while (dataUrl.length > targetLength && currentQuality > 0.15) {
      currentQuality -= 0.1;
      dataUrl = canvas.toDataURL(format, currentQuality);
    }

    return dataUrl;
  } catch (err) {
    console.error('Failed to optimize image, returning original:', err);
    return imageSrc;
  }
}

/**
 * Generates an optimized small thumbnail (maxDimension: 150px) for quick lists loading.
 */
export async function generateThumbnail(
  imageInput: string | File,
  maxDimension: number = 150
): Promise<string> {
  return optimizeAndCompressImage(imageInput, maxDimension, 0.65);
}

/**
 * Full Pipeline Process Helper for Uploads
 * Checks limits, optimizes WebP, generates path & thumbnail preview
 */
export async function processImageUpload(
  imageInput: File | string,
  preset: ImageModulePreset = 'general',
  metadata?: { tenantId?: string; brandId?: string; branchId?: string; filename?: string }
): Promise<{
  dataUrl: string;
  thumbnailUrl: string;
  storagePath: string;
}> {
  const config = MODULE_PRESETS[preset] || MODULE_PRESETS.general;

  // Validate File size if passed as File object
  if (imageInput instanceof File && imageInput.size > config.maxFileSizeBytes) {
    console.warn(`File size (${(imageInput.size / 1024 / 1024).toFixed(2)}MB) exceeds recommended limit for ${preset} (${(config.maxFileSizeBytes / 1024 / 1024).toFixed(2)}MB). Compressing automatically.`);
  }

  const dataUrl = await optimizeAndCompressImage(imageInput, preset);
  const thumbnailUrl = await generateThumbnail(dataUrl, 150);
  const storagePath = buildStoragePath({
    tenantId: metadata?.tenantId,
    brandId: metadata?.brandId,
    branchId: metadata?.branchId,
    module: preset,
    filename: metadata?.filename || (imageInput instanceof File ? imageInput.name : undefined)
  });

  return {
    dataUrl,
    thumbnailUrl,
    storagePath
  };
}


