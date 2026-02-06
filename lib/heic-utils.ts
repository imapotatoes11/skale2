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

export async function convertHeicToJpeg(file: File): Promise<File> {
  const heic2any = (await import("heic2any")).default;

  const blob = await heic2any({
    blob: file,
    toType: "image/jpeg",
    quality: 0.92,
  });

  // heic2any can return a single blob or an array (for sequences)
  const resultBlob = Array.isArray(blob) ? blob[0] : blob;

  const name = file.name.replace(/\.heic$/i, ".jpg").replace(/\.heif$/i, ".jpg");

  return new File([resultBlob], name, { type: "image/jpeg" });
}
