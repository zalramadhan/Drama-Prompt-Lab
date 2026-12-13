import { DramaProject } from '../types/drama';

const PROJECTS_KEY = 'dramatik_studio_projects_v1';
const ACTIVE_PROJECT_KEY = 'dramatik_studio_active_id_v1';
const DB_NAME = 'dramatik_studio_media_v1';
const DB_VERSION = 1;
const STORE_NAME = 'assets';

export interface MediaAssetRecord {
  key: string;
  dataUrl: string;
  mimeType: string;
  updatedAt: number;
}

export function createEmptyProject(title = 'Proyek Drama Baru'): DramaProject {
  return {
    id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title,
    culturalStyle: 'campuran',
    customPremise: '',
    activeStage: 1,
    ideas: [],
    selectedIdeaIndex: null,
    totalDurationSec: 90,
    sceneDurationSec: 10,
    aspectRatio: '9:16',
    characters: [],
    locations: [],
    scenes: [],
    updatedAt: Date.now(),
  };
}

export function loadProjects(): DramaProject[] {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveProjects(projects: DramaProject[]): void {
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
  } catch (err) {
    console.error('Gagal menyimpan proyek ke localStorage:', err);
  }
}

export function loadActiveProjectId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_PROJECT_KEY);
  } catch {
    return null;
  }
}

export function saveActiveProjectId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_PROJECT_KEY, id);
  } catch {
    // ignore storage quota errors on ID pointer
  }
}

function openMediaDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB tidak tersedia di browser ini.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Gagal membuka IndexedDB'));
  });
}

export async function saveMediaAsset(
  key: string,
  dataUrl: string,
  mimeType: string
): Promise<void> {
  const db = await openMediaDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const record: MediaAssetRecord = {
      key,
      dataUrl,
      mimeType,
      updatedAt: Date.now(),
    };
    const req = store.put(record);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error ?? new Error('Gagal menyimpan aset media'));
  });
}

export async function getMediaAsset(key: string): Promise<MediaAssetRecord | null> {
  try {
    const db = await openMediaDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as MediaAssetRecord) ?? null);
      req.onerror = () => reject(req.error ?? new Error('Gagal membaca aset media'));
    });
  } catch {
    return null;
  }
}

export async function getMediaAssetsBatch(
  keys: string[]
): Promise<Record<string, MediaAssetRecord>> {
  const result: Record<string, MediaAssetRecord> = {};
  if (keys.length === 0) return result;
  await Promise.all(
    keys.map(async (key) => {
      const record = await getMediaAsset(key);
      if (record) {
        result[key] = record;
      }
    })
  );
  return result;
}

export async function deleteMediaAsset(key: string): Promise<void> {
  try {
    const db = await openMediaDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error ?? new Error('Gagal menghapus aset media'));
    });
  } catch {
    // ignore cleanup failure
  }
}

export async function deleteProjectMedia(project: DramaProject): Promise<void> {
  const keys: string[] = [];
  for (const c of project.characters) {
    if (c.imageAssetKey) keys.push(c.imageAssetKey);
  }
  for (const l of project.locations) {
    if (l.imageAssetKey) keys.push(l.imageAssetKey);
  }
  for (const s of project.scenes) {
    if (s.videoAssetKey) keys.push(s.videoAssetKey);
  }
  await Promise.all(keys.map((k) => deleteMediaAsset(k)));
}
