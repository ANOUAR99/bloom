export const DB_NAME = 'bloom-db';
export const DB_VERSION = 1;

export type StoreName =
  | 'tasks'
  | 'sessions'
  | 'settings'
  | 'achievements'
  | 'flowers'
  | 'timerState'
  | 'progress';

export const ALL_STORES: readonly StoreName[] = [
  'tasks',
  'sessions',
  'settings',
  'achievements',
  'flowers',
  'timerState',
  'progress',
] as const;

let dbPromise: Promise<IDBDatabase> | null = null;

function createDatabaseError(message: string, cause?: unknown): Error {
  const err = new Error(message);
  if (cause !== undefined) {
    (err as Error & { cause?: unknown }).cause = cause;
  }
  return err;
}

export function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  if (typeof indexedDB === 'undefined') {
    return Promise.reject(
      createDatabaseError('IndexedDB is not available in this browser.')
    );
  }

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains('tasks')) {
        const taskStore = db.createObjectStore('tasks', { keyPath: 'id' });
        taskStore.createIndex('completed', 'completed', { unique: false });
        taskStore.createIndex('deadline', 'deadline', { unique: false });
      }

      if (!db.objectStoreNames.contains('sessions')) {
        const sessionStore = db.createObjectStore('sessions', { keyPath: 'id' });
        sessionStore.createIndex('dateKey', 'dateKey', { unique: false });
        sessionStore.createIndex('taskId', 'taskId', { unique: false });
      }

      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'id' });
      }

      if (!db.objectStoreNames.contains('achievements')) {
        const achStore = db.createObjectStore('achievements', { keyPath: 'id' });
        achStore.createIndex('key', 'key', { unique: false });
      }

      if (!db.objectStoreNames.contains('flowers')) {
        const flowerStore = db.createObjectStore('flowers', { keyPath: 'id' });
        flowerStore.createIndex('dateKey', 'dateKey', { unique: false });
      }

      if (!db.objectStoreNames.contains('timerState')) {
        db.createObjectStore('timerState', { keyPath: 'id' });
      }

      if (!db.objectStoreNames.contains('progress')) {
        db.createObjectStore('progress', { keyPath: 'id' });
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(createDatabaseError('Could not open Bloom local database.', request.error));
    };

    request.onblocked = () => {
      dbPromise = null;
      reject(
        createDatabaseError(
          'Database upgrade was blocked by another open tab. Please close other Bloom tabs and reload.'
        )
      );
    };
  });

  return dbPromise;
}

export async function closeDatabase(): Promise<void> {
  if (!dbPromise) return;
  try {
    const db = await dbPromise;
    db.close();
  } catch {
    // ignore failed open
  } finally {
    dbPromise = null;
  }
}

export async function deleteDatabaseForTests(): Promise<void> {
  await closeDatabase();
  if (typeof indexedDB === 'undefined') return;
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(createDatabaseError('Failed to delete database.', req.error));
    req.onblocked = () => resolve();
  });
}

export function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(createDatabaseError('IndexedDB request failed.', request.error));
  });
}

export async function getAll<T>(storeName: StoreName): Promise<T[]> {
  const db = await openDatabase();
  const tx = db.transaction(storeName, 'readonly');
  const store = tx.objectStore(storeName);
  return requestToPromise<T[]>(store.getAll() as IDBRequest<T[]>);
}

export async function getByKey<T>(
  storeName: StoreName,
  key: IDBValidKey
): Promise<T | undefined> {
  const db = await openDatabase();
  const tx = db.transaction(storeName, 'readonly');
  const store = tx.objectStore(storeName);
  return requestToPromise<T | undefined>(store.get(key) as IDBRequest<T | undefined>);
}

export async function putItem<T>(storeName: StoreName, item: T): Promise<void> {
  const db = await openDatabase();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () =>
      reject(createDatabaseError(`Failed to save item in "${storeName}".`, tx.error));
    tx.onabort = () =>
      reject(createDatabaseError(`Transaction aborted for "${storeName}".`, tx.error));
  });
}

export async function deleteItem(storeName: StoreName, key: IDBValidKey): Promise<void> {
  const db = await openDatabase();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () =>
      reject(createDatabaseError(`Failed to delete item from "${storeName}".`, tx.error));
    tx.onabort = () =>
      reject(createDatabaseError(`Delete transaction aborted for "${storeName}".`, tx.error));
  });
}

export async function runTransaction<T>(
  storeNames: readonly StoreName[],
  mode: IDBTransactionMode,
  fn: (tx: IDBTransaction) => Promise<T> | T
): Promise<T> {
  const db = await openDatabase();
  const tx = db.transaction([...storeNames], mode);

  const txDone = new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () =>
      reject(createDatabaseError('Database transaction failed.', tx.error));
    tx.onabort = () =>
      reject(createDatabaseError('Database transaction aborted.', tx.error));
  });

  const result = await fn(tx);
  await txDone;
  return result;
}
