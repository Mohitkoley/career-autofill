import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, LogoMark, Lock, Settings as SettingsIcon } from '../shared/icons';
import { defaultSettings } from '../shared/defaults';
import { currentCompany, currentTitle, displayName, profileStats } from '../shared/profile';
import { loadProfile, loadSettings, saveSettings } from '../shared/storage';
import type { FillOutcome, Profile, Settings } from '../shared/types';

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
  | { status: 'done'; outcome: FillOutcome }
  | { status: 'error'; message: string }
  | { status: 'undone' };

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

function openOptions(): void {
  if (extensionAvailable() && chrome.runtime.openOptionsPage) {
    void chrome.runtime.openOptionsPage();
    return;
  }
  window.open('./options.html', '_blank', 'noopener');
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

async function runFill(
  page: PageContext,
  profile: Profile,
  settings: Settings,
): Promise<FillOutcome> {
  if (!page.id || !chrome.scripting) {
    throw new Error('Fieldnote can only fill a live browser tab.');
  }

  const injectOptions = {
    target: { tabId: page.id, allFrames: true },
    files: ['content.js'],
  };

  try {
    await chrome.scripting.executeScript(injectOptions);
  } catch {
    await chrome.scripting.executeScript({
      target: { tabId: page.id },
      files: ['content.js'],
    });
  }

  const runInFrames = (allFrames: boolean) =>
    chrome.scripting.executeScript({
      target: allFrames ? { tabId: page.id!, allFrames: true } : { tabId: page.id! },
      args: [profile, { overwriteExisting: settings.overwriteExisting, showToast: true }],
      func: (profileArg: Profile, optionsArg: Settings & { showToast: boolean }) => {
        const holder = globalThis as unknown as {
          __fieldnote?: {
            fill: (profile: Profile, options: typeof optionsArg) => FillOutcome;
          };
        };
        return holder.__fieldnote?.fill(profileArg, optionsArg) ?? null;
      },
    });

  let execution;
  try {
    execution = await runInFrames(true);
  } catch {
    execution = await runInFrames(false);
  }

  const outcomes = execution
    .map((entry) => entry.result)
    .filter((entry): entry is FillOutcome => Boolean(entry));

  if (outcomes.length === 0) {
    throw new Error('The page did not expose any fields Fieldnote could read.');
  }

  return outcomes.reduce<FillOutcome>(
    (total, outcome) => ({
      filled: total.filled + outcome.filled,
      skipped: total.skipped + outcome.skipped,
      fields: Array.from(new Set([...total.fields, ...outcome.fields])),
      categories: Array.from(new Set([...total.categories, ...outcome.categories])),
    }),
    { filled: 0, skipped: 0, fields: [], categories: [] },
  );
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
  const [page, setPage] = useState<PageContext | null>(null);
  const [fillState, setFillState] = useState<FillState>({ status: 'idle' });
  const [loadError, setLoadError] = useState('');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([loadProfile(), loadSettings(), getPageContext()])
      .then(([stored, storedSettings, pageContext]) => {
        if (cancelled) return;
        setProfile(stored.profile);
        setSettings(storedSettings);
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

  async function toggleOverwrite(next: boolean) {
    const updated = { ...settings, overwriteExisting: next };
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
      const outcome = await runFill(page, profile, settings);
      setFillState({ status: 'done', outcome });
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
          onClick={openOptions}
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
            <button type="button" className="fn-button fn-button--primary" onClick={openOptions}>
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
              <button type="button" className="fn-button fn-button--primary fn-button--large popup__wide" onClick={openOptions}>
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
                    Fill now
                    <ArrowRight size={17} />
                  </>
                )}
              </button>
              <label className="check-line">
                <input
                  type="checkbox"
                  checked={settings.overwriteExisting}
                  onChange={(event) => void toggleOverwrite(event.target.checked)}
                />
                <span>Replace values already on the page</span>
              </label>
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
                      {fillState.outcome.filled === 0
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
              <button type="button" className="record__edit" onClick={openOptions}>
                Edit career record
                <ArrowRight size={15} />
              </button>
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
