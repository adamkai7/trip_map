export type PreparedPhoto = {
  full: Blob;
  thumb: Blob;
  width: number;
  height: number;
  byteSize: number;
};

const MAX_EDGE = 2000;
const THUMB_EDGE = 400;
const JPEG_QUALITY = 0.85;

/** Decode, strip metadata by re-encoding, resize for upload. */
export async function preparePhoto(file: File): Promise<PreparedPhoto> {
  const bitmap = await createImageBitmap(file);
  try {
    const fullDims = dimensions(bitmap.width, bitmap.height, MAX_EDGE);
    const full = await renderJpeg(bitmap, fullDims.width, fullDims.height);
    const thumbDims = dimensions(bitmap.width, bitmap.height, THUMB_EDGE);
    const thumb = await renderJpeg(bitmap, thumbDims.width, thumbDims.height);
    return {
      full,
      thumb,
      width: fullDims.width,
      height: fullDims.height,
      byteSize: full.size,
    };
  } finally {
    bitmap.close();
  }
}

function dimensions(sourceW: number, sourceH: number, maxEdge: number) {
  const scale = Math.min(1, maxEdge / Math.max(sourceW, sourceH));
  return {
    width: Math.max(1, Math.round(sourceW * scale)),
    height: Math.max(1, Math.round(sourceH * scale)),
  };
}

async function renderJpeg(source: ImageBitmap, width: number, height: number): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is unavailable");
  ctx.drawImage(source, 0, 0, width, height);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY),
  );
  if (!blob) throw new Error("Could not encode the photo");
  return blob;
}