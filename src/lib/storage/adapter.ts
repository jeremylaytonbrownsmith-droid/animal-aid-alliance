// No cloud storage account (S3, Cloudinary, etc.) has been chosen yet,
// and prior-record files are too big to inline as a data URL the way
// the signature pad's PNGs are (see ConsentForm.documentUrl). This
// interface exists so the rest of the app calls one thing regardless
// of where files actually live, same adapter-behind-an-interface
// pattern as the payment processor and notification adapters.
//
// The default implementation below writes to local disk rather than
// being a fake — unlike a payment processor, "store these bytes
// somewhere this server can read them back" is something a single
// self-hosted server can genuinely do without a vendor account. It is
// NOT suitable for a multi-instance/serverless deployment (the file
// would only exist on whichever instance wrote it) — swap in an S3 (or
// similar) implementation behind this same interface before deploying
// to one of those.

import { constants } from "node:fs";
import { access, mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";

export interface StoredFile {
  storageKey: string;
}

export interface FileStorage {
  /** False where files can't be kept, such as the hosted demo's read-only disk. */
  isAvailable(): Promise<boolean>;
  save(buffer: Buffer): Promise<StoredFile>;
  read(storageKey: string): Promise<Buffer>;
  delete(storageKey: string): Promise<void>;
}

// Outside src/ and public/ — never served statically. Only the
// authenticated /api/prior-records/[id]/file route reads from here.
const STORAGE_ROOT = path.join(process.cwd(), "uploads", "prior-records");

export class LocalDiskStorage implements FileStorage {
  async isAvailable(): Promise<boolean> {
    try {
      await access(process.cwd(), constants.W_OK);
      return true;
    } catch {
      return false;
    }
  }

  async save(buffer: Buffer): Promise<StoredFile> {
    await mkdir(STORAGE_ROOT, { recursive: true });
    const storageKey = randomUUID();
    await writeFile(path.join(STORAGE_ROOT, storageKey), buffer);
    return { storageKey };
  }

  async read(storageKey: string): Promise<Buffer> {
    return readFile(path.join(STORAGE_ROOT, storageKey));
  }

  async delete(storageKey: string): Promise<void> {
    await unlink(path.join(STORAGE_ROOT, storageKey));
  }
}

export const fileStorage: FileStorage = new LocalDiskStorage();
