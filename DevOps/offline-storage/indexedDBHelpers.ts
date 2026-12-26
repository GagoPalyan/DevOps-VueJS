import {
  CONFLICTS_DB_COMPONENTS_STORE_NAME,
  CONFLICTS_DB_FILES_STORE_NAME,
  CONFLICTS_DB_NAME,
} from './constants';

const openConflictsDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(CONFLICTS_DB_NAME, 1);

    request.onupgradeneeded = (event: IDBVersionChangeEvent): void => {
      const db = (event.target as IDBOpenDBRequest).result;

      if (!db.objectStoreNames.contains(CONFLICTS_DB_COMPONENTS_STORE_NAME)) {
        db.createObjectStore(CONFLICTS_DB_COMPONENTS_STORE_NAME, { keyPath: 'conflictId' });
      }

      if (!db.objectStoreNames.contains(CONFLICTS_DB_FILES_STORE_NAME)) {
        const filesStore = db.createObjectStore(CONFLICTS_DB_FILES_STORE_NAME, {
          keyPath: ['conflictId', 'modifiedComponentId', 'filePath'],
        });

        filesStore.createIndex('conflictId', 'conflictId', { unique: false });
        filesStore.createIndex('modifiedComponentId', 'modifiedComponentId', { unique: false });
        filesStore.createIndex(
          'conflictId_modifiedComponentId',
          ['conflictId', 'modifiedComponentId'],
          {
            unique: false,
          },
        );
      }
    };

    request.onsuccess = (event: Event): void => resolve((event.target as IDBOpenDBRequest).result);
    request.onerror = (event: Event): void => reject((event.target as IDBOpenDBRequest).error);
  });
};

const withTransaction = async <T>(
  storeNames: string | string[],
  mode: IDBTransactionMode,
  operation: (store: IDBTransaction) => Promise<T>,
): Promise<T> => {
  const db = await openConflictsDB();
  const transaction = db.transaction(storeNames, mode);
  return operation(transaction);
};

const withTransactionStore = async <T>(
  storeName: string,
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => Promise<T>,
): Promise<T> => {
  return withTransaction(storeName, mode, transaction => {
    const store = transaction.objectStore(storeName);
    return operation(store);
  });
};

const handleRequest = <T>(request: IDBRequest<T>): Promise<T> => {
  return new Promise((resolve, reject) => {
    request.onsuccess = (): void => resolve(request.result);
    request.onerror = (event: IDBRequestEventMap['error']): void =>
      reject((event.target as IDBRequest).error);
  });
};

const handleVoidRequest = (request: IDBRequest): Promise<void> => {
  return new Promise((resolve, reject) => {
    request.onsuccess = (): void => resolve();
    request.onerror = (event: IDBRequestEventMap['error']): void =>
      reject((event.target as IDBRequest).error);
  });
};

const clearStores = async (storeNames: string[]): Promise<void> => {
  return withTransaction(storeNames, 'readwrite', async transaction => {
    await Promise.all(
      storeNames.map(storeName => {
        const store = transaction.objectStore(storeName);
        return handleVoidRequest(store.clear());
      }),
    );
  });
};

export {
  openConflictsDB,
  withTransaction,
  withTransactionStore,
  handleRequest,
  handleVoidRequest,
  clearStores,
};
