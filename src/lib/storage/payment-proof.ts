/** Max proof size (Vercel request body limit is ~4.5MB on Hobby). */
export const MAX_PROOF_BYTES = 4 * 1024 * 1024;

export type StoredPaymentProof = {
  buffer: Buffer;
  fileName: string;
  contentType: string;
};

/**
 * Read proof bytes from an upload. Files are persisted in Postgres/SQLite
 * (`RentSplit.proofBytes`) — Vercel serverless has no writable app disk.
 */
export async function bufferFromProofFile(file: File): Promise<Buffer> {
  if (file.size > MAX_PROOF_BYTES) {
    throw new Error("PROOF_TOO_LARGE");
  }
  return Buffer.from(await file.arrayBuffer());
}

export function storedProofFromBytes(
  bytes: Uint8Array | Buffer | null | undefined,
  fileName: string | null | undefined,
): StoredPaymentProof | null {
  if (!bytes || !fileName) return null;
  return {
    buffer: Buffer.from(bytes),
    fileName,
    contentType: guessContentType(fileName),
  };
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
  return `db/flats/${flatId}/splits/${splitId}/${safeName}`;
}
