import "server-only";
import { db } from "./db";
import { OpsError } from "./bookings";
import { MAX_BYTES, sniff, type Sniffed } from "@/lib/file-sniff";

/** Validates and stores an upload in MongoDB. `allow` limits the accepted kinds for the purpose. */
export async function storeUpload(file: File, o: { allow: Sniffed[]; public: boolean; userId: string }) {
  if (!(file instanceof File) || file.size === 0) throw new OpsError("Choose a file to upload.");
  if (file.size > MAX_BYTES) throw new OpsError("File is too large (max 3 MB). Resize or compress it first.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = sniff(bytes);
  if (!mime || !o.allow.includes(mime)) throw new OpsError(`Unsupported file. Allowed: ${o.allow.map((m) => m.split("/")[1].toUpperCase()).join(", ")}.`);
  const safeName = file.name.replace(/[^\w.\- ]+/g, "_").slice(0, 80) || "upload";
  const m = await db().mediaFile.create({ data: { filename: safeName, mime, sizeBytes: bytes.length, data: Buffer.from(bytes), public: o.public, uploadedBy: o.userId } });
  return m.id;
}
