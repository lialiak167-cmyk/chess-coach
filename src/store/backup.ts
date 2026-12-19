// Progress backup (AUDIT: Safari can evict a site's IndexedDB; progress is the whole motivation system).
// Export writes every saved store into one JSON file; Import validates it, writes it back and reloads the app.
import { get, getMany, set, setMany } from 'idb-keyval';
import { create } from 'zustand';

/** Every IndexedDB key the app saves (one per store). */
export const BACKUP_KEYS = ['progress-v1', 'learn-v1', 'puzzles-v1', 'openings-v1', 'settings-v1'] as const;
const META = 'backup-v1';
const WEEK = 7 * 24 * 3600 * 1000;

export interface BackupFile {
  app: 'chess-coach';
  version: 1;
  exportedAt: string; // ISO time
  data: Partial<Record<(typeof BACKUP_KEYS)[number], unknown>>;
}
export interface BackupMeta {
  last: string | null; // ISO time of the last export
  snoozed: string | null; // ISO time until which the reminder is hidden
  persisted: boolean | null; // navigator.storage.persist() result
}

export function makeBackup(values: unknown[], now = new Date()): BackupFile {
  const data: BackupFile['data'] = {};
  BACKUP_KEYS.forEach((k, i) => {
    if (values[i] !== undefined) data[k] = values[i];
  });
  return { app: 'chess-coach', version: 1, exportedAt: now.toISOString(), data };
}

/** Check a backup file's text. Throws an Error with a plain-words message when it is not a Chess Coach backup. */
export function parseBackup(text: string): BackupFile {
  let j: unknown;
  try {
    j = JSON.parse(text);
  } catch {
    throw new Error('This file is not a Chess Coach backup (it is not JSON).');
  }
  const b = j as Partial<BackupFile>;
  if (!b || typeof b !== 'object' || b.app !== 'chess-coach' || typeof b.data !== 'object' || !b.data) throw new Error('This file is not a Chess Coach backup.');
  if (b.version !== 1) throw new Error('This backup comes from a newer version of the app. Update the app first.');
  const data: BackupFile['data'] = {};
  for (const k of BACKUP_KEYS) {
    const v = (b.data as Record<string, unknown>)[k];
    if (v === undefined) continue;
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new Error(`The backup is damaged (${k}).`);
    data[k] = v;
  }
  if (!Object.keys(data).length) throw new Error('The backup is empty.');
  return { app: 'chess-coach', version: 1, exportedAt: String(b.exportedAt ?? ''), data };
}

/** Is a backup reminder due? Weekly after the last backup; with no backup yet, once there is progress worth keeping. */
export function backupDue(meta: BackupMeta, xp: number, now = Date.now()): boolean {
  if (meta.snoozed && Date.parse(meta.snoozed) > now) return false;
  if (!meta.last) return xp >= 50;
  return now - Date.parse(meta.last) >= WEEK;
}

export const backupFileName = (d = new Date()) => `chess-coach-backup-${d.toISOString().slice(0, 10)}.json`;

/** Backup status for the UI (Home reminder, Settings). */
export const useBackup = create<BackupMeta & { loaded: boolean }>(() => ({ loaded: false, last: null, snoozed: null, persisted: null }));

async function saveMeta(p: Partial<BackupMeta>) {
  useBackup.setState(p);
  const { loaded: _l, ...meta } = useBackup.getState();
  await set(META, meta);
}

/** Build the backup and hand it to the user: the share sheet on iPhone ("Save to Files"), a download elsewhere. */
export async function exportProgress(): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = makeBackup(await getMany([...BACKUP_KEYS]));
  const text = JSON.stringify(file);
  const name = backupFileName();
  const blob = new Blob([text], { type: 'application/json' });
  let how: 'shared' | 'downloaded' = 'downloaded';
  const f = typeof File !== 'undefined' ? new File([blob], name, { type: 'application/json' }) : null;
  if (f && navigator.canShare?.({ files: [f] })) {
    try {
      await navigator.share({ files: [f], title: 'Chess Coach backup' });
      how = 'shared';
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') return 'cancelled';
      download(blob, name);
    }
  } else download(blob, name);
  await saveMeta({ last: new Date().toISOString(), snoozed: null });
  return how;
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Replace all saved progress with the backup's, then reload so every store loads it. */
export async function importProgress(text: string): Promise<void> {
  const b = parseBackup(text);
  await setMany(Object.entries(b.data));
  await saveMeta({ last: new Date().toISOString(), snoozed: null });
  location.reload();
}

export const snoozeBackup = () => saveMeta({ snoozed: new Date(Date.now() + 24 * 3600 * 1000).toISOString() });

/** Load the backup status and ask the browser to keep our storage (Safari may otherwise evict it after 7 idle days). */
export async function initBackup() {
  const meta = ((await get(META).catch(() => undefined)) ?? {}) as Partial<BackupMeta>;
  useBackup.setState({ last: meta.last ?? null, snoozed: meta.snoozed ?? null, persisted: meta.persisted ?? null, loaded: true });
  try {
    if (navigator.storage?.persist) {
      const persisted = (await navigator.storage.persisted?.()) || (await navigator.storage.persist());
      if (persisted !== meta.persisted) await saveMeta({ persisted });
    }
  } catch {
    /* not supported */
  }
}
