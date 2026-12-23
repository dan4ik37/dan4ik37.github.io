const STORE = 'worlds';
const MAX_WORLDS = 8;
const MAX_WORLD_BYTES = 68 * 1024 * 1024;
const MAX_TOTAL_BYTES = 128 * 1024 * 1024;
const LOOKUP_BUDGET_MS = 150;

function openStore() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('d37-generated-world', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE, { keyPath: 'key' }).createIndex('age', ['used', 'size']);
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    request.onerror = request.onblocked = () => reject(request.error);
  });
}

function readWorld(db, key) {
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE).objectStore(STORE).get(key);
    request.onsuccess = () => {
      const record = request.result;
      const valid = record?.graph instanceof Uint8Array
        && record.graph.byteLength > 0 && record.graph.byteLength <= MAX_WORLD_BYTES
        && record.basins instanceof Uint8Array
        && record.graph.byteLength + record.basins.byteLength <= MAX_WORLD_BYTES;
      resolve(valid ? record : null);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function worldCacheEntry(key) {
  let timer;
  const db = Promise.resolve().then(openStore).catch(() => null);
  try {
    const deadline = new Promise(resolve => { timer = setTimeout(() => resolve(null), LOOKUP_BUDGET_MS); });
    const lookup = db.then(store => store && readWorld(store, key)).catch(() => null);
    return { db, key, record: await Promise.race([lookup, deadline]) };
  } finally {
    clearTimeout(timer);
  }
}

export async function rememberWorld(entry, graph, basins) {
  const db = await entry.db;
  if (!db) return;
  try {
    if (!graph?.byteLength) return;
    const size = graph.byteLength + basins.byteLength;
    if (size > MAX_WORLD_BYTES) return;
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    store.put({ key: entry.key, graph, basins, size, used: Date.now() });
    let count = 1;
    let total = size;
    const recent = store.index('age').openKeyCursor(null, 'prev');
    recent.onsuccess = () => {
      const row = recent.result;
      if (!row) return;
      if (row.primaryKey !== entry.key) {
        const [, savedSize] = row.key;
        if (count >= MAX_WORLDS || total + savedSize > MAX_TOTAL_BYTES) {
          store.delete(row.primaryKey);
        } else {
          count++;
          total += savedSize;
        }
      }
      row.continue();
    };
  } catch {
    // Generated data remains usable when storage is blocked or at capacity.
  } finally {
    db.close();
  }
}

