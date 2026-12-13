import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyProfile } from '../src/shared/defaults';
import {
  clearProfile,
  loadProfile,
  loadSettings,
  saveProfile,
  saveSettings,
} from '../src/shared/storage';
import type { Profile } from '../src/shared/types';

let store: Map<string, unknown>;

function installChromeMock(): void {
  const sync = {
    get: async (keys: string | string[] | null) => {
      if (keys === null) return Object.fromEntries(store);
      if (typeof keys === 'string') return { [keys]: store.get(keys) };
      return Object.fromEntries(keys.map((key) => [key, store.get(key)]));
    },
    set: async (values: Record<string, unknown>) => {
      for (const [key, value] of Object.entries(values)) store.set(key, value);
    },
    remove: async (keys: string | string[]) => {
      for (const key of Array.isArray(keys) ? keys : [keys]) store.delete(key);
    },
  };
  vi.stubGlobal('chrome', { storage: { sync } } as unknown as typeof chrome);
}

function profileWithLongSummary(profile: Profile, length = 9000): Profile {
  return {
    ...profile,
    basics: { ...profile.basics, firstName: 'Mohit', lastName: 'Koley', summary: 'x'.repeat(length) },
  };
}

describe('sync storage', () => {
  beforeEach(() => {
    store = new Map();
    installChromeMock();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('round-trips a profile that needs multiple chunks', async () => {
    const profile = profileWithLongSummary(emptyProfile());
    await saveProfile(profile);

    const chunks = [...store.entries()].filter(([key]) => key.startsWith('fn:profile:chunk:'));
    expect(chunks.length).toBeGreaterThan(1);
    for (const [, value] of chunks) {
      expect(typeof value).toBe('string');
      expect(new TextEncoder().encode(value as string).length).toBeLessThanOrEqual(6500);
    }

    const loaded = await loadProfile();
    expect(loaded.profile.basics.firstName).toBe('Mohit');
    expect(loaded.profile.basics.summary).toHaveLength(9000);
    expect(loaded.updatedAt).toEqual(expect.any(Number));
  });

  it('replaces the previous generation without leaving duplicate chunks', async () => {
    await saveProfile(profileWithLongSummary(emptyProfile(), 8000));
    await saveProfile(profileWithLongSummary(emptyProfile(), 400));

    const chunks = [...store.entries()].filter(([key]) => key.startsWith('fn:profile:chunk:'));
    expect(chunks).toHaveLength(1);
    const loaded = await loadProfile();
    expect(loaded.profile.basics.summary).toHaveLength(400);
  });

  it('clears the record but keeps settings', async () => {
    await saveProfile(profileWithLongSummary(emptyProfile(), 100));
    await saveSettings({ overwriteExisting: true, useAiAssist: false, fillAs: 'personal' });
    await clearProfile();

    expect([...store.keys()].filter((key) => key.startsWith('fn:profile:'))).toHaveLength(0);
    expect((await loadSettings()).overwriteExisting).toBe(true);
    expect((await loadProfile()).updatedAt).toBeNull();
  });
});
