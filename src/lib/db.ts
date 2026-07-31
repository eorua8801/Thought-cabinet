import { Reflection, Task, Character } from './types';
import { DEFAULT_LLM_SETTINGS, LlmSettings } from './llm';
import { SkillXp } from './progression';
import { Thought } from './thoughts';

export interface DiaryEntry {
  id: string;
  timestamp: number;
  content: string;
  reflections: Reflection[];
}

export interface TaskLog {
  timestamp: number;
  message: string;
  type: 'success' | 'failure' | 'update';
}

export interface AppTask extends Task {
  id: string;
  status: 'active' | 'success' | 'failure' | 'deferred';
  logs: TaskLog[];
}

export interface AppCharacter extends Character {
  id: string;
}

export interface Meta {
  health: number;
  morale: number;
  themeColor: string;
  llm: LlmSettings;
  /** Skill ids most recently heard from, newest first — used to rotate voices. */
  recentSkills: string[];
  /** Experience per skill id. Levels and attributes are derived from this. */
  skillXp: SkillXp;
  /** The cabinet: thoughts being carried, and those already settled. */
  thoughts: Thought[];
}

export interface Snapshot {
  entries: DiaryEntry[];
  tasks: AppTask[];
  characters: AppCharacter[];
  meta: Meta;
}

export const DEFAULT_META: Meta = {
  health: 2,
  morale: 1,
  themeColor: 'disco-accent',
  llm: DEFAULT_LLM_SETTINGS,
  recentSkills: [],
  skillXp: {},
  thoughts: [],
};

const DB_NAME = 'thought-cabinet';
const DB_VERSION = 1;
const META_KEY = 'current';

type StoreName = 'entries' | 'tasks' | 'characters' | 'meta';
const STORES: StoreName[] = ['entries', 'tasks', 'characters', 'meta'];

// crypto.randomUUID is undefined outside secure contexts, which includes
// reaching the dev server over a LAN IP from a phone.
export function newId(): string {
  return crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const store of STORES) {
        if (!db.objectStoreNames.contains(store)) {
          db.createObjectStore(store, { keyPath: 'id' });
        }
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function tx<T>(store: StoreName, mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDB().then(
    db =>
      new Promise<T>((resolve, reject) => {
        const transaction = db.transaction(store, mode);
        const req = run(transaction.objectStore(store));
        req.onsuccess = () => resolve(req.result);
        transaction.onerror = () => reject(transaction.error);
      })
  );
}

export async function loadSnapshot(): Promise<Snapshot> {
  const [entries, tasks, characters, meta] = await Promise.all([
    tx<DiaryEntry[]>('entries', 'readonly', s => s.getAll()),
    tx<AppTask[]>('tasks', 'readonly', s => s.getAll()),
    tx<AppCharacter[]>('characters', 'readonly', s => s.getAll()),
    tx<(Partial<Meta> & { id: string }) | undefined>('meta', 'readonly', s => s.get(META_KEY)),
  ]);

  return {
    entries: entries.sort((a, b) => a.timestamp - b.timestamp),
    tasks,
    characters,
    meta: mergeMeta(meta),
  };
}

/** Journals written before a field existed simply fall back to its default. */
function mergeMeta(stored: Partial<Meta> | undefined): Meta {
  return {
    ...DEFAULT_META,
    ...stored,
    llm: { ...DEFAULT_LLM_SETTINGS, ...stored?.llm },
    recentSkills: stored?.recentSkills ?? [],
    skillXp: stored?.skillXp ?? {},
    thoughts: stored?.thoughts ?? [],
  };
}

export function saveEntry(entry: DiaryEntry): Promise<IDBValidKey> {
  return tx('entries', 'readwrite', s => s.put(entry));
}

export function saveMeta(meta: Meta): Promise<IDBValidKey> {
  return tx('meta', 'readwrite', s => s.put({ id: META_KEY, ...meta }));
}

// Tasks and characters are mutated from many places and stay small, so the
// whole collection is rewritten instead of tracking per-item deltas.
async function replaceAll(store: StoreName, items: { id: string }[]): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(store, 'readwrite');
    const objectStore = transaction.objectStore(store);
    objectStore.clear();
    for (const item of items) objectStore.put(item);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
}

export const saveTasks = (tasks: AppTask[]) => replaceAll('tasks', tasks);
export const saveCharacters = (characters: AppCharacter[]) => replaceAll('characters', characters);

interface Backup extends Snapshot {
  format: string;
  version: number;
  exportedAt: number;
}

const BACKUP_FORMAT = 'thought-cabinet-backup';

export async function exportBackup(): Promise<Blob> {
  const snapshot = await loadSnapshot();
  const backup: Backup = { format: BACKUP_FORMAT, version: DB_VERSION, exportedAt: Date.now(), ...snapshot };
  return new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
}

export async function importBackup(file: File): Promise<Snapshot> {
  const parsed = JSON.parse(await file.text());

  if (parsed?.format !== BACKUP_FORMAT) {
    throw new Error('사건수첩 백업 파일이 아닙니다.');
  }
  if (!Array.isArray(parsed.entries) || !Array.isArray(parsed.tasks) || !Array.isArray(parsed.characters)) {
    throw new Error('백업 파일이 손상되었습니다.');
  }

  const snapshot: Snapshot = {
    entries: parsed.entries,
    tasks: parsed.tasks,
    characters: parsed.characters,
    meta: mergeMeta(parsed.meta),
  };

  await Promise.all([
    replaceAll('entries', snapshot.entries),
    replaceAll('tasks', snapshot.tasks),
    replaceAll('characters', snapshot.characters),
    saveMeta(snapshot.meta),
  ]);

  return { ...snapshot, entries: snapshot.entries.sort((a, b) => a.timestamp - b.timestamp) };
}
