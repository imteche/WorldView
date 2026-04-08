// Scenario Save/Load — IndexedDB persistence for WorldView sessions
// Allows users to save snapshots, bookmarks, and full scenario state for later replay

const DB_NAME = 'worldview-scenarios';
const DB_VERSION = 1;
const STORE_SCENARIOS = 'scenarios';
const STORE_BOOKMARKS = 'bookmarks';

export interface SavedScenario {
  id: string;
  name: string;
  description: string;
  createdAt: number;
  updatedAt: number;
  // Snapshot of all layer states
  state: {
    aircraft: any[];
    vessels: any[];
    satellites: any[];
    groundEvents: any[];
    jammingCells: any[];
    airspaceZones: any[];
    blackouts: any[];
    militaryBases: any[];
    correlations: any[];
  };
  // View state
  view: {
    cameraPosition: { lon: number; lat: number; height: number };
    cameraHeading: number;
    cameraPitch: number;
    activeBaseMap: string;
    visibleLayers: string[];
    playbackTime: number;
    playbackRate: number;
  };
  tags: string[];
  thumbnail?: string;   // Base64 canvas screenshot
}

export interface Bookmark {
  id: string;
  scenarioId: string;
  name: string;
  timestamp: number;
  cameraPosition: { lon: number; lat: number; height: number };
  description: string;
}

// ─── IndexedDB Helpers ───

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_SCENARIOS)) {
        const store = db.createObjectStore(STORE_SCENARIOS, { keyPath: 'id' });
        store.createIndex('name', 'name', { unique: false });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_BOOKMARKS)) {
        const store = db.createObjectStore(STORE_BOOKMARKS, { keyPath: 'id' });
        store.createIndex('scenarioId', 'scenarioId', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// ─── Scenario Operations ───

export async function saveScenario(scenario: SavedScenario): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_SCENARIOS, 'readwrite');
    tx.objectStore(STORE_SCENARIOS).put(scenario);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadScenario(id: string): Promise<SavedScenario | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_SCENARIOS, 'readonly');
    const request = tx.objectStore(STORE_SCENARIOS).get(id);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

export async function listScenarios(): Promise<SavedScenario[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_SCENARIOS, 'readonly');
    const request = tx.objectStore(STORE_SCENARIOS).index('createdAt').getAll();
    request.onsuccess = () => resolve(request.result.reverse());
    request.onerror = () => reject(request.error);
  });
}

export async function deleteScenario(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_SCENARIOS, STORE_BOOKMARKS], 'readwrite');
    tx.objectStore(STORE_SCENARIOS).delete(id);
    // Also delete associated bookmarks
    const bookmarkStore = tx.objectStore(STORE_BOOKMARKS);
    const idx = bookmarkStore.index('scenarioId');
    const range = IDBKeyRange.only(id);
    const cursorReq = idx.openCursor(range);
    cursorReq.onsuccess = () => {
      const cursor = cursorReq.result;
      if (cursor) {
        cursor.delete();
        cursor.continue();
      }
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// ─── Bookmark Operations ───

export async function saveBookmark(bookmark: Bookmark): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_BOOKMARKS, 'readwrite');
    tx.objectStore(STORE_BOOKMARKS).put(bookmark);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getBookmarks(scenarioId: string): Promise<Bookmark[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_BOOKMARKS, 'readonly');
    const idx = tx.objectStore(STORE_BOOKMARKS).index('scenarioId');
    const request = idx.getAll(IDBKeyRange.only(scenarioId));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// ─── Quick Snapshot ───
// Creates a scenario from current state without full metadata

export function createQuickSnapshot(
  name: string,
  state: SavedScenario['state'],
  view: SavedScenario['view'],
): SavedScenario {
  const now = Date.now();
  return {
    id: `scenario-${now}`,
    name,
    description: `Quick snapshot taken at ${new Date(now).toISOString()}`,
    createdAt: now,
    updatedAt: now,
    state,
    view,
    tags: ['quick-save'],
  };
}

// ─── Export/Import (JSON file) ───

export function exportScenarioAsJSON(scenario: SavedScenario): string {
  return JSON.stringify(scenario, null, 2);
}

export function importScenarioFromJSON(json: string): SavedScenario | null {
  try {
    const parsed = JSON.parse(json);
    if (!parsed.id || !parsed.state || !parsed.view) return null;
    return {
      ...parsed,
      id: `imported-${Date.now()}`,
      updatedAt: Date.now(),
    };
  } catch {
    return null;
  }
}
