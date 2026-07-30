import fs from "node:fs/promises";
import path from "node:path";

const LOCAL_UPLOAD_ROOT = path.join(process.cwd(), ".uploads", "payment-proofs");

export type StoredPaymentProof = {
  buffer: Buffer;
  fileName: string;
  contentType: string;
};

function localFilePath(storageKey: string): string {
  return path.join(LOCAL_UPLOAD_ROOT, storageKey);
}

function sanitiseStorageKey(storageKey: string): string {
  return storageKey.replace(/^(\.\.(\/|\\|$))+/, "").replace(/^[/\\]+/, "");
}

/**
 * Persist payment proof bytes to local disk (dev).
 * On Vercel the filesystem is ephemeral — use Blob storage later if needed.
 */
export async function storePaymentProof(
  file: File,
  storageKey: string,
): Promise<void> {
  const key = sanitiseStorageKey(storageKey);
  const buffer = Buffer.from(await file.arrayBuffer());
  const target = localFilePath(key);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, buffer);
}

/**
 * Load payment proof bytes for emailing or admin review.
 */
export async function readPaymentProof(
  storageKey: string,
  fileName: string,
): Promise<StoredPaymentProof | null> {
  const key = sanitiseStorageKey(storageKey);

  try {
    const buffer = await fs.readFile(localFilePath(key));
    return {
      buffer,
      fileName,
      contentType: guessContentType(fileName),
    };
  } catch {
    return null;
  }
}

function guessContentType(fileName: string): string {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".webp")) return "image/webp";
  return "application/octet-stream";
}

export function buildProofStorageKey(
  flatId: string,
  splitId: string,
  fileName: string,
): string {
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  return `flats/${flatId}/splits/${splitId}/${safeName}`;
}
