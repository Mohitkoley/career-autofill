import { runAutofill, undoLastFill } from '../content/engine';
import { normalizeProfile } from '../shared/defaults';
import type { FillOptions, FillOutcome, Profile } from '../shared/types';

const PROFILE_CACHE_KEY = '__fieldnote_bookmarklet_profile__';

export type BookmarkletFillOptions = {
  overwriteExisting?: boolean;
  showToast?: boolean;
};

export type BookmarkletApi = {
  run: (profile?: unknown, options?: BookmarkletFillOptions) => FillOutcome;
  undo: () => boolean;
  version: string;
};

function readCachedProfile(): Profile | null {
  try {
    const raw = sessionStorage.getItem(PROFILE_CACHE_KEY);
    if (!raw) return null;
    return normalizeProfile(JSON.parse(raw) as unknown);
  } catch {
    return null;
  }
}

function cacheProfile(profile: Profile): void {
  try {
    sessionStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(profile));
  } catch {
    // Quota or private mode — fill still works for this tap.
  }
}

function promptForProfile(): Profile | null {
  const pasted = window.prompt(
    'Paste your Fieldnote profile JSON (Export from the extension), then OK.',
    '',
  );
  if (!pasted) return null;
  try {
    const parsed = JSON.parse(pasted) as unknown;
    const wrapped =
      parsed && typeof parsed === 'object' && 'profile' in (parsed as object)
        ? (parsed as { profile: unknown }).profile
        : parsed;
    return normalizeProfile(wrapped);
  } catch {
    window.alert('That JSON could not be read. Export again from Fieldnote, then paste the file contents.');
    return null;
  }
}

function resolveProfile(profileArg?: unknown): Profile | null {
  if (profileArg != null) {
    const profile = normalizeProfile(profileArg);
    cacheProfile(profile);
    return profile;
  }
  const cached = readCachedProfile();
  if (cached) return cached;
  return promptForProfile();
}

function run(profileArg?: unknown, options: BookmarkletFillOptions = {}): FillOutcome {
  const profile = resolveProfile(profileArg);
  if (!profile) {
    return { filled: 0, skipped: 0, fields: [], categories: [] };
  }
  cacheProfile(profile);
  const fillOptions: FillOptions = {
    overwriteExisting: options.overwriteExisting === true,
    showToast: options.showToast !== false,
  };
  return runAutofill(profile, fillOptions);
}

const api: BookmarkletApi = {
  run,
  undo: () => undoLastFill(),
  version: '1.0.0',
};

declare global {
  interface Window {
    __fieldnoteBookmarklet?: BookmarkletApi;
  }
}

window.__fieldnoteBookmarklet = api;

// Auto-run when this file is the bookmarklet body and a profile was injected ahead of time.
const preloaded = (window as unknown as { __FIELDNOTE_PROFILE__?: unknown }).__FIELDNOTE_PROFILE__;
if (preloaded != null) {
  try {
    api.run(preloaded, { overwriteExisting: false, showToast: true });
  } catch (error) {
    console.error('[Fieldnote bookmarklet]', error);
  }
}
