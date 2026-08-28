import type { LibraryItem } from "./types";

const DB_NAME = "lumen-archive";
const STORE = "photographs";
const DB_VERSION = 1;
const MAX_ITEMS = 36;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Archive unavailable"));
  });
}

export async function listLibrary(): Promise<LibraryItem[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).getAll();
    req.onsuccess = () => {
      const items = (req.result as LibraryItem[]).sort((a, b) => b.createdAt - a.createdAt);
      resolve(items);
    };
    req.onerror = () => reject(req.error ?? new Error("Could not read archive"));
  });
}

export async function saveLibraryItem(item: LibraryItem): Promise<void> {
  const db = await openDb();
  const existing = await listLibrary();
  if (existing.length >= MAX_ITEMS) {
    const drop = existing.slice(MAX_ITEMS - 1);
    await Promise.all(drop.map((d) => deleteLibraryItem(d.id)));
  }
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Could not save"));
  });
}

export async function deleteLibraryItem(id: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Could not delete"));
  });
}
