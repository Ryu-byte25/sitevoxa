const DB_NAME = "buildsync-offline";
const DB_VERSION = 2;
const CACHE_STORE = "api-cache";
const QUEUE_STORE = "mutation-queue";
const SITE_PACKAGE_STORE = "site-packages";

let dbPromise;

function openDb() {
  if (typeof indexedDB === "undefined") return Promise.reject(new Error("IndexedDB unavailable"));
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(CACHE_STORE)) db.createObjectStore(CACHE_STORE, { keyPath: "key" });
      if (!db.objectStoreNames.contains(QUEUE_STORE)) db.createObjectStore(QUEUE_STORE, { keyPath: "id", autoIncrement: true });
      if (!db.objectStoreNames.contains(SITE_PACKAGE_STORE)) db.createObjectStore(SITE_PACKAGE_STORE, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Unable to open offline database"));
  });
  return dbPromise;
}

async function transaction(storeName, mode, callback) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    let result;
    try { result = callback(store); } catch (error) { reject(error); return; }
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error || new Error("Offline database transaction failed"));
    tx.onabort = () => reject(tx.error || new Error("Offline database transaction aborted"));
  });
}

export async function putCache(entry) { return transaction(CACHE_STORE, "readwrite", (store) => store.put(entry)); }

export async function getCache(key) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(CACHE_STORE, "readonly").objectStore(CACHE_STORE).get(key);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

export async function clearCacheForCompany(companyId) {
  if (!companyId) return;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(CACHE_STORE, "readwrite");
    const store = tx.objectStore(CACHE_STORE);
    const request = store.openCursor();
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) return;
      if (cursor.value.companyId === String(companyId)) cursor.delete();
      cursor.continue();
    };
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearAllOfflineData() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([CACHE_STORE, QUEUE_STORE, SITE_PACKAGE_STORE], "readwrite");
    tx.objectStore(CACHE_STORE).clear();
    tx.objectStore(QUEUE_STORE).clear();
    tx.objectStore(SITE_PACKAGE_STORE).clear();
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}

export async function enqueueMutation(item) { return transaction(QUEUE_STORE, "readwrite", (store) => store.add(item)); }

export async function getQueuedMutations() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(QUEUE_STORE, "readonly").objectStore(QUEUE_STORE).getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}

export async function updateQueuedMutation(item) { return transaction(QUEUE_STORE, "readwrite", (store) => store.put(item)); }
export async function deleteQueuedMutation(id) { return transaction(QUEUE_STORE, "readwrite", (store) => store.delete(id)); }

export async function countQueuedMutations() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(QUEUE_STORE, "readonly").objectStore(QUEUE_STORE).count();
    request.onsuccess = () => resolve(request.result || 0);
    request.onerror = () => reject(request.error);
  });
}

export async function saveSitePackage(pkg) { return transaction(SITE_PACKAGE_STORE, "readwrite", (store) => store.put(pkg)); }

export async function getSitePackages(companyId) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(SITE_PACKAGE_STORE, "readonly").objectStore(SITE_PACKAGE_STORE).getAll();
    request.onsuccess = () => {
      const rows = request.result || [];
      resolve(companyId ? rows.filter((row) => row.companyId === String(companyId)) : rows);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function getSitePackage(id) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(SITE_PACKAGE_STORE, "readonly").objectStore(SITE_PACKAGE_STORE).get(id);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

export async function deleteSitePackage(id) { return transaction(SITE_PACKAGE_STORE, "readwrite", (store) => store.delete(id)); }
