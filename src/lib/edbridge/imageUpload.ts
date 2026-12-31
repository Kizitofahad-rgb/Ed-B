const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_RAW_BYTES = 10 * 1024 * 1024; // 10 MB before client resize

/**
 * Resizes and compresses a user-selected avatar image into a tiny square JPEG/WebP
 * data URL (<= 65 KB) safe to persist in a Firestore user profile document across devices.
 *
 * Note: Never use this for sensitive identity documents or fee slips.
 */
export async function compressAvatarToDataUrl(
  file: File,
  targetSize = 200,
  maxChars = 88_000,
): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error("Please choose a JPG, PNG, or WebP photo.");
  }
  if (file.size > MAX_RAW_BYTES) {
    throw new Error("Please pick a photo smaller than 10 MB.");
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read that image file."));
      el.src = bitmapUrl;
    });

    const canvas = document.createElement("canvas");
    const side = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
    const sx = Math.max(0, Math.round(((img.naturalWidth || img.width) - side) / 2));
    const sy = Math.max(0, Math.round(((img.naturalHeight || img.height) - side) / 2));

    let size = targetSize;
    for (let pass = 0; pass < 4; pass++) {
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Image processing is unavailable in this browser.");
      ctx.fillStyle = "#FAF8F5";
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);

      for (const quality of [0.8, 0.66, 0.52]) {
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        if (dataUrl.length <= maxChars) {
          return dataUrl;
        }
      }
      size = Math.round(size * 0.78);
    }

    throw new Error("Photo could not be compressed small enough. Try a simpler image.");
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export async function compressPostPreviewToDataUrl(file: File, maxEdge = 960): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error("Please choose a JPG, PNG, or WebP photo.");
  }
  if (file.size > MAX_RAW_BYTES) {
    throw new Error("Please pick a photo smaller than 10 MB.");
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read that image file."));
      el.src = bitmapUrl;
    });

    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const scale = Math.min(1, maxEdge / Math.max(w, h));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Image processing is unavailable in this browser.");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.78);
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}
