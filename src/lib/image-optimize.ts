// Converts uploaded raster images to WebP (max width 1200px) in the browser
// before uploading to Supabase Storage, drastically reducing Storage size & egress.
export async function optimizeImageToWebP(
  file: File,
  maxWidth = 1200,
  quality = 0.82
): Promise<{ file: File; ext: string; contentType: string }> {
  const isRasterImage =
    file.type.startsWith("image/") &&
    file.type !== "image/gif" &&
    file.type !== "image/svg+xml";

  if (!isRasterImage || typeof document === "undefined") {
    const ext = file.name.split(".").pop()?.toLowerCase() || "bin";
    return {
      file,
      ext,
      contentType: file.type || "application/octet-stream",
    };
  }

  try {
    const bitmap = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = (err) => {
        URL.revokeObjectURL(url);
        reject(err);
      };
      img.src = url;
    });

    const scale = bitmap.width > maxWidth ? maxWidth / bitmap.width : 1;
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas 2D context unavailable");
    }
    ctx.drawImage(bitmap, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", quality)
    );

    if (!blob || blob.type !== "image/webp") {
      throw new Error("WebP encoding not supported");
    }

    // Keep original only if it is already smaller and not oversized
    if (file.type === "image/webp" && scale === 1 && blob.size >= file.size) {
      return { file, ext: "webp", contentType: "image/webp" };
    }

    const baseName = file.name.replace(/\.[^.]+$/, "");
    const optimized = new File([blob], `${baseName}.webp`, {
      type: "image/webp",
      lastModified: Date.now(),
    });

    return { file: optimized, ext: "webp", contentType: "image/webp" };
  } catch {
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    return {
      file,
      ext,
      contentType: file.type || "image/jpeg",
    };
  }
}

export const LONG_CACHE_UPLOAD_OPTIONS = {
  cacheControl: "31536000",
  upsert: false,
} as const;
