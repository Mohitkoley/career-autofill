import { useEffect, useMemo, useState } from 'react';
import { activeProvider, defaultAiSettings } from '../shared/ai/defaults';
import { fillRemainingFieldsWithAi } from '../shared/ai/fillRemaining';
import type { AiFieldFill, AiFieldTarget, AiSettings } from '../shared/ai/types';
import { defaultSettings } from '../shared/defaults';
import { ArrowRight, Check, LogoMark, Lock, Settings as SettingsIcon } from '../shared/icons';
import {
  currentCompany,
  currentTitle,
  displayName,
  profileForFill,
  profileStats,
  teamIsReady,
} from '../shared/profile';
import { loadAiSettings, loadProfile, loadSettings, saveSettings } from '../shared/storage';
import type { FillIdentity, FillOutcome, Profile, Settings } from '../shared/types';

type PageContext = {
  id: number | null;
  title: string;
  url: string;
  host: string;
  supported: boolean;
};

type FillState =
  | { status: 'idle' }
  | { status: 'filling' }
  | { status: 'done'; outcome: FillOutcome; aiNote?: string }
  | { status: 'error'; message: string }
  | { status: 'undone' };

type FieldnoteApi = {
  fill: (profile: Profile, options: Settings & { showToast: boolean }) => FillOutcome;
  listAiTargets: (overwriteExisting: boolean) => AiFieldTarget[];
  applyAiFills: (
    fills: AiFieldFill[],
    overwriteExisting: boolean,
    showToast?: boolean,
  ) => FillOutcome;
  undo: () => boolean;
};

const PREVIEW_PAGE: PageContext = {
  id: null,
  title: 'Senior Product Designer — Northwind',
  url: 'https://boards.greenhouse.io/northwind/jobs/12345',
  host: 'boards.greenhouse.io',
  supported: true,
};

function extensionAvailable(): boolean {
  return typeof chrome !== 'undefined' && Boolean(chrome.runtime?.id);
}

function openOptions(hash = ''): void {
  const suffix = hash ? `#${hash}` : '';
  if (extensionAvailable() && chrome.runtime?.getURL) {
    if (hash && chrome.tabs?.create) {
      void chrome.tabs.create({ url: chrome.runtime.getURL(`options.html${suffix}`) });
      return;
    }
    if (chrome.runtime.openOptionsPage) {
      void chrome.runtime.openOptionsPage();
      return;
    }
  }
  window.open(`./options.html${suffix}`, '_blank', 'noopener');
}

function mergeOutcomes(left: FillOutcome, right: FillOutcome): FillOutcome {
  return {
    filled: left.filled + right.filled,
    skipped: left.skipped + right.skipped,
    fields: Array.from(new Set([...left.fields, ...right.fields])),
    categories: Array.from(new Set([...left.categories, ...right.categories])),
  };
}

function isSupportedUrl(url: string): boolean {
  return /^https?:|^file:/i.test(url);
}

async function getPageContext(): Promise<PageContext> {
  if (!extensionAvailable() || !chrome.tabs) return PREVIEW_PAGE;
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) return { ...PREVIEW_PAGE, id: null, supported: false };
    const url = tab.url ?? '';
    let host = '';
    try {
      host = url ? new URL(url).host : '';
    } catch {
      host = '';
    }
    return {
      id: typeof tab.id === 'number' ? tab.id : null,
      title: tab.title ?? 'Current page',
      url,
      host,
      supported: Boolean(url) && isSupportedUrl(url),
    };
  } catch {
    return { ...PREVIEW_PAGE, id: null, supported: false };
  }
}

async function injectContent(tabId: number): Promise<void> {
  try {
    await chrome.scripting.executeScript({
      target: { tabId, allFrames: true },
      files: ['content.js'],
    });
  } catch {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['content.js'],
    });
  }
}

async function withFrames<T>(
  tabId: number,
  args: unknown[],
  func: (...fnArgs: never[]) => T,
): Promise<T[]> {
  const run = (allFrames: boolean) =>
    chrome.scripting.executeScript({
      target: allFrames ? { tabId, allFrames: true } : { tabId },
      args: args as never[],
      func: func as (...fnArgs: never[]) => T,
    });

  let execution;
  try {
    execution = await run(true);
  } catch {
    execution = await run(false);
  }
  return execution.map((entry) => entry.result as T).filter((entry) => entry != null);
}

async function runFill(
  page: PageContext,
  profile: Profile,
  settings: Settings,
): Promise<FillOutcome> {
  if (!page.id || !chrome.scripting) {
    throw new Error('Fieldnote can only fill a live browser tab.');
  }

  await injectContent(page.id);

  const outcomes = await withFrames<FillOutcome | null>(
    page.id,
    [profile, { overwriteExisting: settings.overwriteExisting, showToast: true }],
    (profileArg: Profile, optionsArg: Settings & { showToast: boolean }) => {
      const holder = globalThis as unknown as { __fieldnote?: FieldnoteApi };
      return holder.__fieldnote?.fill(profileArg, optionsArg) ?? null;
    },
  );

  const usable = outcomes.filter((entry): entry is FillOutcome => Boolean(entry));
  if (usable.length === 0) {
    throw new Error('The page did not expose any fields Fieldnote could read.');
  }

  return usable.reduce<FillOutcome>(
    (total, outcome) => mergeOutcomes(total, outcome),
    { filled: 0, skipped: 0, fields: [], categories: [] },
  );
}

async function runAiAssist(
  page: PageContext,
  profile: Profile,
  settings: Settings,
  aiSettings: AiSettings,
): Promise<{ outcome: FillOutcome; note: string } | null> {
  if (!page.id || !chrome.scripting) return null;
  const provider = activeProvider(aiSettings);
  if (!provider || !aiSettings.fillRemainingFields) return null;

  await injectContent(page.id);

  const targetLists = await withFrames<AiFieldTarget[]>(
    page.id,
    [settings.overwriteExisting],
    (overwriteExisting: boolean) => {
      const holder = globalThis as unknown as { __fieldnote?: FieldnoteApi };
      return holder.__fieldnote?.listAiTargets(overwriteExisting) ?? [];
    },
  );

  // Prefer the frame with the most remaining fields (usually the main application form).
  const fields = targetLists.reduce<AiFieldTarget[]>(
    (best, list) => (list.length > best.length ? list : best),
    [],
  );
  if (fields.length === 0) {
    return {
      outcome: { filled: 0, skipped: 0, fields: [], categories: [] },
      note: 'AI assist found no empty fields left.',
    };
  }

  const result = await fillRemainingFieldsWithAi({
    provider,
    profile,
    fields,
    page: { host: page.host, title: page.title },
  });

  if (result.fills.length === 0) {
    const preview = result.rawPreview?.replace(/\s+/g, ' ').trim();
    return {
      outcome: { filled: 0, skipped: 0, fields: [], categories: ['AI assist'] },
      note: preview
        ? `${provider.name} responded, but Fieldnote could not use it for the remaining fields.`
        : `${provider.name} returned no values for the remaining fields. Try Fill now again, or save an Answers entry for this question.`,
    };
  }

  const applyOutcomes = await withFrames<FillOutcome | null>(
    page.id,
    [result.fills, settings.overwriteExisting, true],
    (fills: AiFieldFill[], overwriteExisting: boolean, showToast: boolean) => {
      const holder = globalThis as unknown as { __fieldnote?: FieldnoteApi };
      return holder.__fieldnote?.applyAiFills(fills, overwriteExisting, showToast) ?? null;
    },
  );

  const outcome = applyOutcomes
    .filter((entry): entry is FillOutcome => Boolean(entry))
    .reduce<FillOutcome>(
      (total, item) => mergeOutcomes(total, item),
      { filled: 0, skipped: 0, fields: [], categories: [] },
    );

  return {
    outcome,
    note: `AI assist via ${result.providerName} mapped ${outcome.filled} more field${outcome.filled === 1 ? '' : 's'}.`,
  };
}

async function runUndo(page: PageContext): Promise<void> {
  if (!page.id || !chrome.scripting) return;
  try {
    await chrome.scripting.executeScript({
      target: { tabId: page.id, allFrames: true },
      func: () => {
        const holder = globalThis as unknown as {
          __fieldnote?: { undo: () => boolean };
        };
        return holder.__fieldnote?.undo() ?? false;
      },
    });
  } catch {
    // The tab may have navigated since the fill; there is nothing left to undo.
  }
}

function errorForFill(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  if (/cannot access|chrome:\/\/|extensions gallery|missing host permission/i.test(message)) {
    return 'Chrome does not allow extensions to fill this page. Open a job application in a normal tab and try again.';
  }
  if (/receiving end|frame/i.test(message)) {
    return 'The form could not be reached. Refresh the page and try again.';
  }
  return 'Fieldnote could not read this page. Refresh it, then try once more.';
}

export function Popup() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [aiSettings, setAiSettings] = useState<AiSettings>(defaultAiSettings);
  const [page, setPage] = useState<PageContext | null>(null);
  const [fillState, setFillState] = useState<FillState>({ status: 'idle' });
  const [loadError, setLoadError] = useState('');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([loadProfile(), loadSettings(), loadAiSettings(), getPageContext()])
      .then(([stored, storedSettings, storedAi, pageContext]) => {
        if (cancelled) return;
        setProfile(stored.profile);
        setSettings(storedSettings);
        setAiSettings(storedAi);
        setPage(pageContext);
        setReady(true);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setLoadError(error instanceof Error ? error.message : 'Your profile could not be loaded.');
        setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const stats = useMemo(() => (profile ? profileStats(profile) : null), [profile]);
  const hasProfile = Boolean(profile && (profile.basics.firstName || profile.basics.email));
  const activeProfile = profile && hasProfile ? profile : null;
  const aiReady = Boolean(activeProvider(aiSettings));
  const studioReady = Boolean(profile && teamIsReady(profile.team));
  const studioName = profile?.team.name.trim() || 'Studio';

  async function patchSettings(patch: Partial<Settings>) {
    const updated = { ...settings, ...patch };
    setSettings(updated);
    try {
      await saveSettings(updated);
    } catch {
      // The fill still works; the preference simply will not persist.
    }
  }

  async function handleFill() {
    if (!profile || !page) return;
    if (!hasProfile) {
      openOptions();
      return;
    }
    if (!page.supported) {
      setFillState({
        status: 'error',
        message:
          'This is a browser page, not a job application. Open the application tab you want to fill.',
      });
      return;
    }
    setFillState({ status: 'filling' });
    try {
      const fillProfile = profileForFill(profile, settings.fillAs);
      let outcome = await runFill(page, fillProfile, settings);
      let aiNote: string | undefined;
      if (settings.useAiAssist && aiReady) {
        try {
          const aiResult = await runAiAssist(page, fillProfile, settings, aiSettings);
          if (aiResult) {
            outcome = mergeOutcomes(outcome, aiResult.outcome);
            aiNote = aiResult.note;
          }
        } catch (aiError) {
          aiNote =
            aiError instanceof Error
              ? `Rule fill finished. AI assist failed: ${aiError.message}`
              : 'Rule fill finished. AI assist failed.';
        }
      } else if (settings.useAiAssist && !aiReady) {
        aiNote = 'AI assist is on, but no ready provider was found. Add one under AI providers.';
      }
      setFillState({ status: 'done', outcome, aiNote });
    } catch (error) {
      setFillState({ status: 'error', message: errorForFill(error) });
    }
  }

  async function handleUndo() {
    if (!page) return;
    await runUndo(page);
    setFillState({ status: 'undone' });
  }

  if (!ready) {
    return (
      <div className="popup popup--loading" aria-busy="true">
        <header className="popup__header">
          <div className="brand">
            <LogoMark size={27} />
            <span>Fieldnote</span>
          </div>
        </header>
        <div className="popup__loading">
          <span className="popup__loading-line" />
          <span className="popup__loading-line popup__loading-line--short" />
        </div>
      </div>
    );
  }

  return (
    <div className="popup">
      <header className="popup__header">
        <div className="brand">
          <LogoMark size={27} />
          <span>Fieldnote</span>
        </div>
        <button
          type="button"
          className="fn-icon-button"
          onClick={() => openOptions()}
          aria-label="Open career record settings"
          title="Career record"
        >
          <SettingsIcon size={18} />
        </button>
      </header>

      <main className="popup__body">
        {loadError ? (
          <section className="popup__empty" aria-live="polite">
            <h1>We could not open your record.</h1>
            <p>{loadError}</p>
            <button type="button" className="fn-button fn-button--primary" onClick={() => openOptions()}>
              Open settings
            </button>
          </section>
        ) : !activeProfile ? (
          <>
            <section className="popup__intro">
              <h1>
                Your career,
                <br />
                <em>on file.</em>
              </h1>
              <p className="popup__lede">
                Add your details once. Fieldnote fills the same fields when you apply anywhere else.
              </p>
            </section>
            <section className="popup__empty">
              <button type="button" className="fn-button fn-button--primary fn-button--large popup__wide" onClick={() => openOptions()}>
                Build your career record
                <ArrowRight size={17} />
              </button>
              <p className="popup__fineprint">
                Contact details, roles, education, skills, eligibility, and answers you choose to save.
              </p>
            </section>
            <div className="popup__footer">
              <Lock size={14} />
              <span>Private to your Chrome profile. No account, no tracking.</span>
            </div>
          </>
        ) : (
          <>
            <section className="popup__intro">
              <h1>
                Fill this page
                <span className="popup__period">.</span>
              </h1>
              <div className="site-line" title={page?.url}>
                <span className="site-line__mark" aria-hidden="true">
                  {page?.host?.charAt(0).toUpperCase() || 'W'}
                </span>
                <span className="site-line__copy">
                  <strong>{page?.host || 'Current page'}</strong>
                  <span>{page?.title || 'Application'}</span>
                </span>
              </div>
            </section>

            <section className="fill-block">
              {studioReady && (
                <div
                  className="identity-switch"
                  role="group"
                  aria-label="Fill identity"
                >
                  {(
                    [
                      { value: 'personal' as FillIdentity, label: 'You' },
                      { value: 'company' as FillIdentity, label: studioName },
                    ] as const
                  ).map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      className={`identity-switch__btn ${
                        settings.fillAs === option.value ? 'identity-switch__btn--active' : ''
                      }`}
                      aria-pressed={settings.fillAs === option.value}
                      onClick={() => void patchSettings({ fillAs: option.value })}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                className="fn-button fn-button--primary fn-button--large popup__wide fill-button"
                onClick={handleFill}
                disabled={fillState.status === 'filling'}
              >
                {fillState.status === 'filling' ? (
                  <>
                    <span className="fill-button__pulse" aria-hidden="true" />
                    Filling this page…
                  </>
                ) : (
                  <>
                    {studioReady && settings.fillAs === 'company'
                      ? `Fill as ${studioName}`
                      : 'Fill now'}
                    <ArrowRight size={17} />
                  </>
                )}
              </button>
              {studioReady && settings.fillAs === 'company' && (
                <p className="identity-switch__hint">
                  Company name, studio links, pitches, and team projects lead. Your legal name still
                  fills personal contact fields.
                </p>
              )}
              <label className="check-line">
                <input
                  type="checkbox"
                  checked={settings.overwriteExisting}
                  onChange={(event) => void patchSettings({ overwriteExisting: event.target.checked })}
                />
                <span>Replace values already on the page</span>
              </label>
              <label className="check-line">
                <input
                  type="checkbox"
                  checked={settings.useAiAssist}
                  onChange={(event) => void patchSettings({ useAiAssist: event.target.checked })}
                />
                <span>
                  Use AI assist for remaining fields
                  {aiReady ? '' : ' (add a provider first)'}
                </span>
              </label>
              {!aiReady && (
                <button
                  type="button"
                  className="record__edit"
                  onClick={() => openOptions('ai')}
                  style={{ marginTop: 4 }}
                >
                  Configure AI providers
                  <ArrowRight size={15} />
                </button>
              )}
            </section>

            {fillState.status === 'error' && (
              <div className="fill-result fill-result--error" role="alert">
                <p>{fillState.message}</p>
              </div>
            )}

            {fillState.status === 'done' && (
              <div className="fill-result" role="status">
                <div className="fill-result__head">
                  <span className="fill-result__number">{fillState.outcome.filled}</span>
                  <div>
                    <p className="fill-result__title">
                      {fillState.outcome.filled === 1 ? 'field filled' : 'fields filled'}
                    </p>
                    <p className="fill-result__note">
                      {fillState.aiNote
                        ? fillState.aiNote
                        : fillState.outcome.filled === 0
                          ? fillState.outcome.skipped > 0
                            ? 'Nothing empty to fill. Existing answers were left alone.'
                            : 'No matching fields found on this page.'
                          : 'Review everything before you submit.'}
                    </p>
                  </div>
                  {fillState.outcome.filled > 0 && (
                    <button type="button" className="fill-result__undo" onClick={handleUndo}>
                      Undo
                    </button>
                  )}
                </div>
                {fillState.outcome.filled > 0 && (
                  <div className="fill-result__meta">
                    {fillState.outcome.skipped > 0 && (
                      <span>
                        {fillState.outcome.skipped} left as {fillState.outcome.skipped === 1 ? 'it was' : 'they were'}
                      </span>
                    )}
                    {fillState.outcome.categories.map((category) => (
                      <span key={category} className="fill-result__chip">
                        {category}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {fillState.status === 'undone' && (
              <div className="fill-result fill-result--quiet" role="status">
                <Check size={16} />
                <p>Changes undone. The page is back to how it was.</p>
              </div>
            )}

            <section className="record" aria-label="Career record summary">
              <div className="record__top">
                <div>
                  <p className="record__name">
                    {activeProfile.basics.firstName} {activeProfile.basics.lastName}
                  </p>
                  <p className="record__role">
                    {currentTitle(activeProfile) || activeProfile.basics.headline || 'Professional record'}
                    {currentCompany(activeProfile) ? ` · ${currentCompany(activeProfile)}` : ''}
                  </p>
                </div>
                <span className="record__initial" aria-hidden="true">
                  {displayName(activeProfile).charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="record__counts">
                <span>
                  {stats?.roles ?? 0} {(stats?.roles ?? 0) === 1 ? 'role' : 'roles'}
                </span>
                <span>
                  {stats?.degrees ?? 0} {(stats?.degrees ?? 0) === 1 ? 'degree' : 'degrees'}
                </span>
                <span>
                  {stats?.projects ?? 0} {(stats?.projects ?? 0) === 1 ? 'project' : 'projects'}
                </span>
                <span>
                  {stats?.skills ?? 0} {(stats?.skills ?? 0) === 1 ? 'skill' : 'skills'}
                </span>
                {(stats?.keywords ?? 0) > 0 && (
                  <span>
                    {stats?.keywords} {stats?.keywords === 1 ? 'keyword' : 'keywords'}
                  </span>
                )}
              </div>
              {stats && stats.completeness < 100 && (
                <div className="record__completion">
                  <div
                    className="record__bar"
                    role="progressbar"
                    aria-label="Profile completeness"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={stats.completeness}
                  >
                    <span style={{ width: `${stats.completeness}%` }} />
                  </div>
                  <span>{stats.completeness}% complete</span>
                </div>
              )}
              <button type="button" className="record__edit" onClick={() => openOptions()}>
                Edit career record
                <ArrowRight size={15} />
              </button>
              {!studioReady && (
                <button
                  type="button"
                  className="record__edit"
                  onClick={() => openOptions('team')}
                >
                  Set up a shared studio
                  <ArrowRight size={15} />
                </button>
              )}
            </section>
          </>
        )}
      </main>

      {hasProfile && (
        <div className="popup__footer">
          <Lock size={14} />
          <span>Fieldnote never submits a form. You stay in control.</span>
        </div>
      )}
    </div>
  );
}
