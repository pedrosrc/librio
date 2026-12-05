export type PersistenceStatus = "persisted" | "denied" | "unsupported";

/**
 * Space taken by a book compared with its PDF: the original file plus the
 * extracted text, the cover and IndexedDB overhead.
 */
const STORAGE_OVERHEAD_RATIO = 1.5;

/** Asks the browser to protect Librio's data from eviction. Call it from a user gesture. */
export async function requestPersistentStorage(): Promise<PersistenceStatus> {
  const storage = getStorageManager();
  if (!storage?.persist || !storage.persisted) return "unsupported";

  try {
    if (await storage.persisted()) return "persisted";

    return (await storage.persist()) ? "persisted" : "denied";
  } catch {
    return "unsupported";
  }
}

/** Whether the browser quota seems to fit a book imported from a file of this size. */
export async function hasStorageRoomFor(fileSize: number): Promise<boolean> {
  const storage = getStorageManager();
  if (!storage?.estimate) return true;

  try {
    const { quota, usage } = await storage.estimate();
    if (quota === undefined || usage === undefined) return true;

    return quota - usage >= fileSize * STORAGE_OVERHEAD_RATIO;
  } catch {
    return true;
  }
}

function getStorageManager(): StorageManager | undefined {
  return typeof navigator === "undefined" ? undefined : navigator.storage;
}
