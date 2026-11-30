import type Dexie from 'dexie';
import type { Table } from 'dexie';
import type { DatasetRecord } from './types';

type RisetDB = Dexie & {
  kv: Table<{ key: string; value: unknown }, string>;
  datasets: Table<DatasetRecord, string>;
};

let dbPromise: Promise<RisetDB> | null = null;
let activeScope = 'legacy';
const scopedKey = (key: string, scope = activeScope) => `${scope}::${key}`;
const scopedDatasetId = (id: string) => `${activeScope}::${id}`;

/** Memisahkan data kerja per akun yang sedang masuk pada perangkat ini. */
export function setDbUserScope(userId: string | null) {
  activeScope = userId ? `user:${userId}` : 'legacy';
}

export function getDbScope() {
  return activeScope;
}

export function getDb(): Promise<RisetDB> {
  dbPromise ??= import('dexie').then(({ default: DexieCtor }) => {
    const db = new DexieCtor('risetku') as RisetDB;
    db.version(1).stores({ kv: 'key', datasets: 'id' });
    return db;
  });
  return dbPromise;
}

export async function loadState<T>(key: string): Promise<T | undefined> {
  const db = await getDb();
  const currentKey = scopedKey(key);
  const row = await db.kv.get(currentKey);
  if (row) return row.value as T;

  // Data demo sebelum ada autentikasi dipindahkan satu kali ke akun pertama,
  // agar pekerjaan lama tetap bisa dipakai tanpa dibagikan ke akun berikutnya.
  if (activeScope !== 'legacy' && key === 'state') {
    const marker = await db.kv.get('__migration:legacy-state-claimed');
    if (!marker) {
      const legacy = await db.kv.get('state');
      if (legacy) {
        await db.kv.put({ key: currentKey, value: legacy.value });
        await db.kv.put({ key: '__migration:legacy-state-claimed', value: activeScope });
        return legacy.value as T;
      }
      await db.kv.put({ key: '__migration:legacy-state-claimed', value: activeScope });
    }
  }
  return undefined;
}

export async function saveState(key: string, value: unknown, scope = activeScope): Promise<void> {
  const db = await getDb();
  await db.kv.put({ key: scopedKey(key, scope), value });
}

export async function getUserDatasets(): Promise<DatasetRecord[]> {
  const db = await getDb();
  const prefix = `${activeScope}::`;
  if (activeScope !== 'legacy') {
    const marker = await db.kv.get('__migration:legacy-datasets-claimed');
    if (!marker) {
      const legacy = (await db.datasets.toArray()).filter((record) => !record.id.includes('::'));
      for (const record of legacy) await db.datasets.put({ ...record, id: `${prefix}${record.id}` });
      await db.kv.put({ key: '__migration:legacy-datasets-claimed', value: activeScope });
    }
  }
  const records = await db.datasets.toArray();
  return records
    .filter((record) => record.id.startsWith(prefix))
    .map((record) => {
      const id = record.id.slice(prefix.length);
      return { ...record, id, meta: { ...record.meta, id } };
    });
}

export async function saveUserDataset(record: DatasetRecord): Promise<void> {
  const db = await getDb();
  await db.datasets.put({ ...record, id: scopedDatasetId(record.id) });
}

export async function deleteUserDataset(id: string): Promise<void> {
  const db = await getDb();
  await db.datasets.delete(scopedDatasetId(id));
}

export async function clearCurrentUserData(): Promise<void> {
  const db = await getDb();
  const prefix = `${activeScope}::`;
  const keys = await db.kv.toCollection().primaryKeys();
  await db.kv.bulkDelete(keys.filter((key) => String(key).startsWith(prefix)));
  const records = await db.datasets.toArray();
  await db.datasets.bulkDelete(records.filter((record) => record.id.startsWith(prefix)).map((record) => record.id));
}
