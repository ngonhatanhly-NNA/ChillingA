import { describe, expect, it } from 'vitest';
import {
  DOCUMENTS_CHAPTER_INDEX,
  DOCUMENTS_STORE_NAME,
  IndexedDbDocumentRepository,
  MemoryDocumentRepository,
} from './documentStorage';
import type { ChapterDocument } from './documentTypes';

function makeDoc(
  id: string,
  chapterId: string,
  uploadedAt: string,
): ChapterDocument {
  return {
    id,
    chapterId,
    name: `${id}.md`,
    format: 'md',
    mimeType: 'text/markdown',
    sizeBytes: 64,
    textContent: `# Doc ${id}`,
    uploadedAt,
  };
}

/**
 * Lightweight mock IDBFactory to verify IndexedDbDocumentRepository transaction & index behavior.
 */
function createMockIdbFactory(): IDBFactory {
  const stores = new Map<string, Map<string, ChapterDocument>>();
  const createdIndexes = new Set<string>();

  const makeRequest = <T,>(run: () => T): IDBRequest<T> => {
    const req = {
      onsuccess: null as ((ev: Event) => void) | null,
      onerror: null as ((ev: Event) => void) | null,
      result: undefined as unknown as T,
      error: null,
    } as unknown as IDBRequest<T>;

    queueMicrotask(() => {
      try {
        (req as unknown as { result: T }).result = run();
        req.onsuccess?.(new Event('success'));
      } catch (err) {
        (req as unknown as { error: unknown }).error = err;
        req.onerror?.(new Event('error'));
      }
    });
    return req;
  };

  return {
    open: () => {
      const openReq = {
        onupgradeneeded: null as ((ev: IDBVersionChangeEvent) => void) | null,
        onsuccess: null as ((ev: Event) => void) | null,
        onerror: null as ((ev: Event) => void) | null,
        result: null as unknown as IDBDatabase,
      } as unknown as IDBOpenDBRequest;

      const db = {
        objectStoreNames: {
          contains: (name: string) => stores.has(name),
        },
        createObjectStore: (name: string) => {
          stores.set(name, new Map());
          return {
            createIndex: (indexName: string) => {
              createdIndexes.add(indexName);
            },
          };
        },
        transaction: (storeName: string) => {
          const tx = {
            oncomplete: null as ((ev: Event) => void) | null,
            onerror: null as ((ev: Event) => void) | null,
            onabort: null as ((ev: Event) => void) | null,
            objectStore: () => {
              const table = stores.get(storeName)!;
              return {
                put: (doc: ChapterDocument) => {
                  table.set(doc.id, doc);
                  queueMicrotask(() => tx.oncomplete?.(new Event('complete')));
                },
                get: (id: string) => makeRequest(() => table.get(id)),
                getAll: () => makeRequest(() => Array.from(table.values())),
                delete: (id: string) => {
                  table.delete(id);
                  queueMicrotask(() => tx.oncomplete?.(new Event('complete')));
                },
                index: (indexName: string) => {
                  if (!createdIndexes.has(indexName)) {
                    throw new Error(`Missing index ${indexName}`);
                  }
                  return {
                    getAll: (chapterId: string) =>
                      makeRequest(() =>
                        Array.from(table.values()).filter(
                          (doc) => doc.chapterId === chapterId,
                        ),
                      ),
                  };
                },
              };
            },
          } as unknown as IDBTransaction;
          return tx;
        },
      } as unknown as IDBDatabase;

      queueMicrotask(() => {
        (openReq as unknown as { result: IDBDatabase }).result = db;
        openReq.onupgradeneeded?.(new Event('upgradeneeded') as IDBVersionChangeEvent);
        openReq.onsuccess?.(new Event('success'));
      });

      return openReq;
    },
  } as unknown as IDBFactory;
}

describe('documentStorage', () => {
  it('saves, queries by chapter, and deletes documents in MemoryDocumentRepository', async () => {
    const repo = new MemoryDocumentRepository();
    const d1 = makeDoc('d1', 'ch_1', '2026-12-17T10:00:00.000Z');
    const d2 = makeDoc('d2', 'ch_1', '2026-12-17T10:05:00.000Z');
    const d3 = makeDoc('d3', 'ch_2', '2026-12-17T10:06:00.000Z');

    await repo.save(d2);
    await repo.save(d1);
    await repo.save(d3);

    const ch1Docs = await repo.listByChapter('ch_1');
    expect(ch1Docs.map((d) => d.id)).toEqual(['d1', 'd2']);
    expect(await repo.getById('d3')).toMatchObject({ id: 'd3' });

    await repo.delete('d1');
    expect((await repo.listByChapter('ch_1')).map((d) => d.id)).toEqual(['d2']);

    await repo.deleteByChapter('ch_1');
    expect(await repo.listByChapter('ch_1')).toEqual([]);
    expect((await repo.listAll()).map((d) => d.id)).toEqual(['d3']);
  });

  it('persists and queries documents through IndexedDbDocumentRepository', async () => {
    const repo = new IndexedDbDocumentRepository(createMockIdbFactory());
    const d1 = makeDoc('doc_a', 'ch_10', '2026-12-17T11:00:00.000Z');
    const d2 = makeDoc('doc_b', 'ch_20', '2026-12-17T11:01:00.000Z');

    await repo.save(d1);
    await repo.save(d2);

    expect(DOCUMENTS_STORE_NAME).toBe('chapter_documents');
    expect(DOCUMENTS_CHAPTER_INDEX).toBe('by_chapterId');

    const ch10 = await repo.listByChapter('ch_10');
    expect(ch10).toHaveLength(1);
    expect(ch10[0].id).toBe('doc_a');

    expect((await repo.getById('doc_b'))?.name).toBe('doc_b.md');
    expect(await repo.listAll()).toHaveLength(2);

    await repo.deleteByChapter('ch_10');
    expect(await repo.listByChapter('ch_10')).toEqual([]);
    expect(await repo.listAll()).toHaveLength(1);
  });
});
