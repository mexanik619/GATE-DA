import type { Question } from "../data/questions";

// Imported questions can now carry cropped figures (images), which blow past localStorage's ~5 MB limit.
// They live in IndexedDB instead. Old data saved under the localStorage key is migrated automatically.

const LEGACY_KEY = "gate-da:imported-pyq:v1";
const DB_NAME = "gate-da";
const STORE = "imported-pyq";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

function readLegacy(): Question[] {
  try {
    const raw = localStorage.getItem(LEGACY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function loadImported(): Promise<Question[]> {
  try {
    const db = await openDb();
    const tx = db.transaction(STORE, "readonly");
    const all = await new Promise<Question[]>((resolve, reject) => {
      const req = tx.objectStore(STORE).getAll();
      req.onsuccess = () => resolve(req.result as Question[]);
      req.onerror = () => reject(req.error);
    });
    db.close();

    const legacy = readLegacy();
    if (legacy.length > 0) {
      const merged = mergeById(legacy, all);
      if (await saveImported(merged)) {
        try {
          localStorage.removeItem(LEGACY_KEY);
        } catch {}
      }
      return merged;
    }
    return all;
  } catch {
    return readLegacy(); // IndexedDB unavailable (private mode etc.)
  }
}

/** Replaces the stored set with `questions`. Returns false if the browser refused. */
export async function saveImported(questions: Question[]): Promise<boolean> {
  try {
    const db = await openDb();
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    store.clear();
    questions.forEach((q) => store.put(q));
    await done(tx);
    db.close();
    return true;
  } catch {
    return false;
  }
}

/** Merge by id: newly imported questions replace older ones with the same id. */
export function mergeById(existing: Question[], incoming: Question[]): Question[] {
  const map = new Map(existing.map((q) => [q.id, q]));
  incoming.forEach((q) => map.set(q.id, q));
  return Array.from(map.values());
}
