const HEIC_MIME_TYPES = [
  "image/heic",
  "image/heif",
  "image/heic-sequence",
  "image/heif-sequence",
];

const HEIC_EXTENSIONS = [".heic", ".heif"];

export function isHeicFile(file: File): boolean {
  if (HEIC_MIME_TYPES.includes(file.type)) {
    return true;
  }

  // Windows often reports empty MIME or application/octet-stream for .heic files
  if (file.type === "" || file.type === "application/octet-stream") {
    const name = file.name.toLowerCase();
    return HEIC_EXTENSIONS.some((ext) => name.endsWith(ext));
  }

  return false;
}

/**
 * Try converting HEIF via the browser's native decoder + canvas.
 * Works on Safari and browsers with native HEIF support.
 */
async function convertHeicViaBrowser(file: File): Promise<File | null> {
  try {
    const bitmap = await createImageBitmap(file);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.drawImage(bitmap, 0, 0);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.92),
      );
      if (!blob) return null;

      const name = file.name
        .replace(/\.heic$/i, ".jpg")
        .replace(/\.heif$/i, ".jpg");
      return new File([blob], name, { type: "image/jpeg" });
    } finally {
      bitmap.close();
    }
  } catch {
    return null;
  }
}

export async function convertHeicToJpeg(file: File): Promise<File> {
  // Try heic2any first (works cross-browser via software decoding)
  try {
    const heic2any = (await import("heic2any")).default;

    const blob = await heic2any({
      blob: file,
      toType: "image/jpeg",
      quality: 0.92,
    });

    // heic2any can return a single blob or an array (for sequences)
    const resultBlob = Array.isArray(blob) ? blob[0] : blob;

    const name = file.name
      .replace(/\.heic$/i, ".jpg")
      .replace(/\.heif$/i, ".jpg");

    return new File([resultBlob], name, { type: "image/jpeg" });
  } catch (heic2anyError) {
    // heic2any failed — try browser-native HEIF decoding as fallback
    try {
      const nativeResult = await convertHeicViaBrowser(file);
      if (nativeResult) return nativeResult;

      // Both methods failed - throw error with context
      throw new Error(
        "Could not convert HEIC file. The format may not be supported.",
        { cause: heic2anyError }
      );
    } catch (browserError) {
      // If browser conversion also threw, preserve both error contexts
      if (browserError instanceof Error && browserError.message.includes("Could not convert")) {
        throw browserError;
      }
      throw new Error(
        "Could not convert HEIC file. The format may not be supported.",
        { cause: { heic2anyError, browserError } }
      );
    }
  }
}
