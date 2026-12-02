import type { Question } from "../data/questions";

const KEY = "gate-da:imported-pyq:v1";

export function loadImported(): Question[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Returns false if the browser refused to store it (quota full / private mode). */
export function saveImported(questions: Question[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(questions));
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
