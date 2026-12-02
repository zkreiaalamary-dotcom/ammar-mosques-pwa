import Dexie, { type Table } from 'dexie';
import type { AmmarDatabaseSnapshot } from './schema';

interface SnapshotRow {
  id: string;
  snapshot: AmmarDatabaseSnapshot;
  updatedAt: string;
}

class AmmarDexieDatabase extends Dexie {
  state!: Table<SnapshotRow, string>;

  constructor() {
    super('AmmarMosquesDB');
    this.version(1).stores({
      state: 'id, updatedAt',
    });
  }
}

export const dexieDb = new AmmarDexieDatabase();
const SNAPSHOT_KEY = 'primary-snapshot';

export async function loadSnapshotFromIndexedDB(): Promise<AmmarDatabaseSnapshot | null> {
  try {
    const row = await dexieDb.state.get(SNAPSHOT_KEY);
    return row?.snapshot ?? null;
  } catch {
    return null;
  }
}

export async function saveSnapshotToIndexedDB(snapshot: AmmarDatabaseSnapshot): Promise<void> {
  try {
    await dexieDb.state.put({
      id: SNAPSHOT_KEY,
      snapshot,
      updatedAt: new Date().toISOString(),
    });
  } catch {
    // Graceful no-op if storage quota or private mode blocks IndexedDB
  }
}

export async function clearIndexedDBSnapshot(): Promise<void> {
  try {
    await dexieDb.state.delete(SNAPSHOT_KEY);
  } catch {
    // Ignore cleanup errors
  }
}
