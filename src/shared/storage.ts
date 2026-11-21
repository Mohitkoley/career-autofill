import { defaultAiSettings, normalizeAiSettings } from './ai/defaults';
import type { AiSettings } from './ai/types';
import { defaultSettings, normalizeProfile, normalizeSettings } from './defaults';
import type { Profile, Settings, StoredProfile } from './types';

const META_KEY = 'fn:profile:meta';
const CHUNK_PREFIX = 'fn:profile:chunk:';
const SETTINGS_KEY = 'fn:settings';
const AI_SETTINGS_KEY = 'fn:ai:settings';
const LOCAL_FALLBACK_KEY = 'fieldnote.preview.profile';
const LOCAL_SETTINGS_KEY = 'fieldnote.preview.settings';
const LOCAL_AI_SETTINGS_KEY = 'fieldnote.preview.ai';
const CHUNK_BYTES = 6500;
const MAX_PROFILE_BYTES = 85_000;

interface ProfileMeta {
  generation: string;
  chunks: number;
  updatedAt: number;
  schemaVersion: number;
}

function syncArea(): chrome.storage.SyncStorageArea | null {
  if (typeof chrome !== 'undefined' && chrome.storage?.sync) {
    return chrome.storage.sync;
  }
  return null;
}

function localArea(): chrome.storage.LocalStorageArea | null {
  if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    return chrome.storage.local;
  }
  return null;
}

function browserStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function newGeneration(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function byteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}

function splitUtf8(value: string, maxBytes: number): string[] {
  const chunks: string[] = [];
  let current = '';
  let currentBytes = 0;

  for (const char of value) {
    const charBytes = byteLength(char);
    if (currentBytes + charBytes > maxBytes && current) {
      chunks.push(current);
      current = '';
      currentBytes = 0;
    }
    current += char;
    currentBytes += charBytes;
  }

  if (current) chunks.push(current);
  return chunks;
}

function chunkKey(generation: string, index: number): string {
  return `${CHUNK_PREFIX}${generation}:${index}`;
}

function isProfileMeta(value: unknown): value is ProfileMeta {
  if (value === null || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.generation === 'string' &&
    typeof item.chunks === 'number' &&
    typeof item.updatedAt === 'number' &&
    typeof item.schemaVersion === 'number'
  );
}

async function removeValues(keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  const area = syncArea();
  if (area) {
    await area.remove(keys);
    return;
  }
  const storage = browserStorage();
  if (storage) {
    for (const key of keys) storage.removeItem(key);
  }
}

function storageMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  if (/QUOTA_BYTES|quota/i.test(message)) {
    return 'Chrome Sync is full. Shorten long descriptions or remove an older profile entry, then save again.';
  }
  if (/MAX_WRITE_OPERATIONS/i.test(message)) {
    return 'Chrome Sync is receiving saves too quickly. Wait a minute and save again.';
  }
  return 'Your profile could not be saved. Check that Chrome Sync is available and try again.';
}

export async function loadProfile(): Promise<StoredProfile> {
  const area = syncArea();
  if (!area) {
    const storage = browserStorage();
    if (!storage) return { profile: normalizeProfile(null), updatedAt: null };
    const raw = storage.getItem(LOCAL_FALLBACK_KEY);
    if (!raw) return { profile: normalizeProfile(null), updatedAt: null };
    try {
      const parsed = JSON.parse(raw) as { profile?: unknown; updatedAt?: number };
      return {
        profile: normalizeProfile(parsed.profile),
        updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : null,
      };
    } catch {
      throw new Error('Your saved profile could not be read. Import a backup to continue.');
    }
  }

  const metaResult = await area.get(META_KEY);
  const meta = metaResult[META_KEY];
  if (!meta) return { profile: normalizeProfile(null), updatedAt: null };
  if (!isProfileMeta(meta)) {
    throw new Error('Your saved profile metadata is damaged. Import a backup to continue.');
  }

  const keys = Array.from({ length: meta.chunks }, (_, index) => chunkKey(meta.generation, index));
  const values = await area.get(keys);
  const parts: string[] = [];
  for (const key of keys) {
    const value = values[key];
    if (typeof value !== 'string') {
      throw new Error('Part of your synced profile is missing. Import a backup to continue.');
    }
    parts.push(value);
  }

  try {
    return {
      profile: normalizeProfile(JSON.parse(parts.join('')) as unknown),
      updatedAt: meta.updatedAt,
    };
  } catch {
    throw new Error('Your synced profile is unreadable. Import a backup to continue.');
  }
}

export async function saveProfile(profile: Profile): Promise<number> {
  const json = JSON.stringify(profile);
  if (byteLength(json) > MAX_PROFILE_BYTES) {
    throw new Error(
      'This profile is larger than Chrome Sync can hold. Shorten long descriptions or remove an entry.',
    );
  }

  const chunks = splitUtf8(json, CHUNK_BYTES);
  const generation = newGeneration();
  const updatedAt = Date.now();
  const area = syncArea();

  if (!area) {
    const storage = browserStorage();
    if (!storage) throw new Error('Browser storage is unavailable in this context.');
    try {
      storage.setItem(LOCAL_FALLBACK_KEY, JSON.stringify({ profile, updatedAt }));
      return updatedAt;
    } catch {
      throw new Error('Your profile could not be saved in this browser.');
    }
  }

  const previousResult = await area.get(META_KEY);
  const previous = isProfileMeta(previousResult[META_KEY]) ? previousResult[META_KEY] : null;

  try {
    const payload: Record<string, string | ProfileMeta> = {};
    chunks.forEach((chunk, index) => {
      payload[chunkKey(generation, index)] = chunk;
    });
    payload[META_KEY] = {
      generation,
      chunks: chunks.length,
      updatedAt,
      schemaVersion: profile.schemaVersion,
    };
    await area.set(payload);
  } catch (error) {
    throw new Error(storageMessage(error));
  }

  if (previous && previous.generation !== generation) {
    const oldKeys = Array.from({ length: previous.chunks }, (_, index) =>
      chunkKey(previous.generation, index),
    );
    try {
      await area.remove(oldKeys);
    } catch {
      // A stale generation is harmless; the next save will retry cleanup.
    }
  }

  return updatedAt;
}

export async function loadSettings(): Promise<Settings> {
  const area = syncArea();
  if (area) {
    const result = await area.get(SETTINGS_KEY);
    return normalizeSettings(result[SETTINGS_KEY]);
  }
  const storage = browserStorage();
  if (!storage) return defaultSettings();
  const raw = storage.getItem(LOCAL_SETTINGS_KEY);
  if (!raw) return defaultSettings();
  try {
    return normalizeSettings(JSON.parse(raw) as unknown);
  } catch {
    return defaultSettings();
  }
}

export async function saveSettings(settings: Settings): Promise<void> {
  const area = syncArea();
  if (area) {
    await area.set({ [SETTINGS_KEY]: settings });
    return;
  }
  const storage = browserStorage();
  if (storage) storage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(settings));
}

/**
 * AI provider configs (including API keys) stay in local storage — not Chrome Sync.
 */
export async function loadAiSettings(): Promise<AiSettings> {
  const area = localArea();
  if (area) {
    const result = await area.get(AI_SETTINGS_KEY);
    return normalizeAiSettings(result[AI_SETTINGS_KEY]);
  }
  const storage = browserStorage();
  if (!storage) return defaultAiSettings();
  const raw = storage.getItem(LOCAL_AI_SETTINGS_KEY);
  if (!raw) return defaultAiSettings();
  try {
    return normalizeAiSettings(JSON.parse(raw) as unknown);
  } catch {
    return defaultAiSettings();
  }
}

export async function saveAiSettings(settings: AiSettings): Promise<void> {
  const area = localArea();
  if (area) {
    await area.set({ [AI_SETTINGS_KEY]: settings });
    return;
  }
  const storage = browserStorage();
  if (storage) storage.setItem(LOCAL_AI_SETTINGS_KEY, JSON.stringify(settings));
}

export async function clearProfile(): Promise<void> {
  const area = syncArea();
  if (!area) {
    const storage = browserStorage();
    storage?.removeItem(LOCAL_FALLBACK_KEY);
    return;
  }

  const all = await area.get(null);
  const keys = Object.keys(all).filter(
    (key) => key === META_KEY || key.startsWith(CHUNK_PREFIX),
  );
  await removeValues(keys);
}
