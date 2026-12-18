import type { ChapterDocument } from './documentTypes';

export const DOCUMENTS_DB_NAME = 'chillinga_study_docs_db';
export const DOCUMENTS_DB_VERSION = 1;
export const DOCUMENTS_STORE_NAME = 'chapter_documents';
export const DOCUMENTS_CHAPTER_INDEX = 'by_chapterId';

export interface DocumentRepository {
  save(doc: ChapterDocument): Promise<ChapterDocument>;
  getById(id: string): Promise<ChapterDocument | null>;
  listByChapter(chapterId: string): Promise<ChapterDocument[]>;
  listAll(): Promise<ChapterDocument[]>;
  delete(id: string): Promise<void>;
  deleteByChapter(chapterId: string): Promise<void>;
}

function sortDocuments(docs: ChapterDocument[]): ChapterDocument[] {
  return [...docs].sort((a, b) => a.uploadedAt.localeCompare(b.uploadedAt));
}

/**
 * In-memory fallback repository for environments without IndexedDB (e.g., jsdom tests).
 */
export class MemoryDocumentRepository implements DocumentRepository {
  private readonly store = new Map<string, ChapterDocument>();

  async save(doc: ChapterDocument): Promise<ChapterDocument> {
    const copy: ChapterDocument = { ...doc };
    this.store.set(copy.id, copy);
    return copy;
  }

  async getById(id: string): Promise<ChapterDocument | null> {
    return this.store.get(id) ?? null;
  }

  async listByChapter(chapterId: string): Promise<ChapterDocument[]> {
    const matched = Array.from(this.store.values()).filter(
      (doc) => doc.chapterId === chapterId,
    );
    return sortDocuments(matched);
  }

  async listAll(): Promise<ChapterDocument[]> {
    return sortDocuments(Array.from(this.store.values()));
  }

  async delete(id: string): Promise<void> {
    this.store.delete(id);
  }

  async deleteByChapter(chapterId: string): Promise<void> {
    for (const [id, doc] of this.store.entries()) {
      if (doc.chapterId === chapterId) {
        this.store.delete(id);
      }
    }
  }
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('IndexedDB request failed'));
  });
}

function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () =>
      reject(tx.error ?? new Error('IndexedDB transaction failed'));
    tx.onabort = () =>
      reject(tx.error ?? new Error('IndexedDB transaction aborted'));
  });
}

/**
 * Browser IndexedDB repository storing chapter documents (.txt, .md, .pdf) locally.
 */
export class IndexedDbDocumentRepository implements DocumentRepository {
  private dbPromise: Promise<IDBDatabase> | null = null;
  private readonly idbFactory: IDBFactory;
  private readonly dbName: string;

  constructor(
    idbFactory: IDBFactory,
    dbName: string = DOCUMENTS_DB_NAME,
  ) {
    this.idbFactory = idbFactory;
    this.dbName = dbName;
  }

  private openDatabase(): Promise<IDBDatabase> {
    if (this.dbPromise) {
      return this.dbPromise;
    }

    this.dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      const request = this.idbFactory.open(this.dbName, DOCUMENTS_DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(DOCUMENTS_STORE_NAME)) {
          const store = db.createObjectStore(DOCUMENTS_STORE_NAME, {
            keyPath: 'id',
          });
          store.createIndex(DOCUMENTS_CHAPTER_INDEX, 'chapterId', {
            unique: false,
          });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        this.dbPromise = null;
        reject(request.error ?? new Error('Không thể mở IndexedDB'));
      };
    });

    return this.dbPromise;
  }

  async save(doc: ChapterDocument): Promise<ChapterDocument> {
    const db = await this.openDatabase();
    const tx = db.transaction(DOCUMENTS_STORE_NAME, 'readwrite');
    const store = tx.objectStore(DOCUMENTS_STORE_NAME);
    store.put(doc);
    await transactionDone(tx);
    return doc;
  }

  async getById(id: string): Promise<ChapterDocument | null> {
    const db = await this.openDatabase();
    const tx = db.transaction(DOCUMENTS_STORE_NAME, 'readonly');
    const store = tx.objectStore(DOCUMENTS_STORE_NAME);
    const result = await requestToPromise(
      store.get(id) as IDBRequest<ChapterDocument | undefined>,
    );
    return result ?? null;
  }

  async listByChapter(chapterId: string): Promise<ChapterDocument[]> {
    const db = await this.openDatabase();
    const tx = db.transaction(DOCUMENTS_STORE_NAME, 'readonly');
    const store = tx.objectStore(DOCUMENTS_STORE_NAME);
    const index = store.index(DOCUMENTS_CHAPTER_INDEX);
    const docs = await requestToPromise(
      index.getAll(chapterId) as IDBRequest<ChapterDocument[]>,
    );
    return sortDocuments(docs ?? []);
  }

  async listAll(): Promise<ChapterDocument[]> {
    const db = await this.openDatabase();
    const tx = db.transaction(DOCUMENTS_STORE_NAME, 'readonly');
    const store = tx.objectStore(DOCUMENTS_STORE_NAME);
    const docs = await requestToPromise(
      store.getAll() as IDBRequest<ChapterDocument[]>,
    );
    return sortDocuments(docs ?? []);
  }

  async delete(id: string): Promise<void> {
    const db = await this.openDatabase();
    const tx = db.transaction(DOCUMENTS_STORE_NAME, 'readwrite');
    const store = tx.objectStore(DOCUMENTS_STORE_NAME);
    store.delete(id);
    await transactionDone(tx);
  }

  async deleteByChapter(chapterId: string): Promise<void> {
    const existing = await this.listByChapter(chapterId);
    if (existing.length === 0) {
      return;
    }
    const db = await this.openDatabase();
    const tx = db.transaction(DOCUMENTS_STORE_NAME, 'readwrite');
    const store = tx.objectStore(DOCUMENTS_STORE_NAME);
    for (const doc of existing) {
      store.delete(doc.id);
    }
    await transactionDone(tx);
  }
}

/**
 * Create a DocumentRepository backed by IndexedDB when available, or MemoryDocumentRepository otherwise.
 */
export function createDocumentRepository(options?: {
  idbFactory?: IDBFactory;
  dbName?: string;
}): DocumentRepository {
  const factory =
    options?.idbFactory ??
    (typeof globalThis !== 'undefined' && 'indexedDB' in globalThis
      ? globalThis.indexedDB
      : undefined);

  if (factory && typeof factory.open === 'function') {
    return new IndexedDbDocumentRepository(factory, options?.dbName);
  }
  return new MemoryDocumentRepository();
}

export const defaultDocumentRepository: DocumentRepository =
  createDocumentRepository();
