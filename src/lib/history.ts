import type { Format, Mode, VideoFormat } from "./formats"

export interface HistoryEntry {
  id: string
  createdAt: number
  mode: Mode | "video"
  name: string
  outName: string
  from: string
  to: Format | VideoFormat
  inBytes: number
  outBytes: number
  width: number
  height: number
  blob: Blob
  /** Missing when a video frame couldn't be grabbed. */
  thumb?: Blob
  /** Seconds, videos only. */
  duration?: number
}

// ponytail: no eviction; people clear it themselves. Add an LRU cap if quota errors show up.
const DB = "faili"
const STORE = "history"
const ENABLED_KEY = "faili:history"

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () =>
      req.result.createObjectStore(STORE, { keyPath: "id" })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function tx<T>(
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await open()
  return new Promise((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE))
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

const listeners = new Set<() => void>()
const changed = () => listeners.forEach((fn) => fn())

export const history = {
  list: async () =>
    (await tx<HistoryEntry[]>("readonly", (s) => s.getAll())).sort(
      (a, b) => b.createdAt - a.createdAt
    ),
  add: (entry: HistoryEntry) =>
    tx("readwrite", (s) => s.put(entry)).then(changed),
  remove: (id: string) => tx("readwrite", (s) => s.delete(id)).then(changed),
  /** Deletes several in one transaction: all go, or none do. */
  async removeMany(ids: string[]) {
    const db = await open()
    await new Promise<void>((resolve, reject) => {
      const t = db.transaction(STORE, "readwrite")
      ids.forEach((id) => t.objectStore(STORE).delete(id))
      t.oncomplete = () => resolve()
      t.onerror = () => reject(t.error)
    })
    changed()
  },
  clear: () => tx("readwrite", (s) => s.clear()).then(changed),
  subscribe(fn: () => void) {
    listeners.add(fn)
    return () => void listeners.delete(fn)
  },
  get enabled() {
    try {
      return localStorage.getItem(ENABLED_KEY) !== "off"
    } catch {
      return false
    }
  },
  set enabled(on: boolean) {
    try {
      localStorage.setItem(ENABLED_KEY, on ? "on" : "off")
    } catch {
      // Private windows can block storage; history just stays off.
    }
    changed()
  },
}
