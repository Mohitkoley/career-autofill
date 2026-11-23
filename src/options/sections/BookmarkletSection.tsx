import { useEffect, useMemo, useState } from 'react';
import {
  BOOKMARKLET_SOFT_LIMIT,
  buildHostedBookmarklet,
  buildInlineBookmarklet,
  formatBookmarkletSize,
} from '../../shared/bookmarklet';
import {
  GITHUB_BOOKMARKLET_REPO,
  GITHUB_BOOKMARKLET_SCRIPT_URL,
} from '../../shared/bookmarkletHost';
import type { Profile } from '../../shared/types';
import { Note, SectionHeader, TextField } from '../components';

interface Props {
  profile: Profile;
}

async function loadEngineCode(): Promise<string> {
  if (typeof chrome !== 'undefined' && chrome.runtime?.getURL) {
    const url = chrome.runtime.getURL('bookmarklet/fieldnote-fill.js');
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error('Bookmarklet engine missing. Rebuild the extension (npm run build).');
    }
    return response.text();
  }
  const response = await fetch('./bookmarklet/fieldnote-fill.js');
  if (!response.ok) {
    throw new Error('Bookmarklet engine missing next to options.html. Run npm run build.');
  }
  return response.text();
}

export function BookmarkletSection({ profile }: Props) {
  const [engineCode, setEngineCode] = useState('');
  const [scriptUrl, setScriptUrl] = useState(GITHUB_BOOKMARKLET_SCRIPT_URL);
  const [mode, setMode] = useState<'hosted' | 'inline'>('hosted');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    loadEngineCode()
      .then((code) => {
        if (cancelled) return;
        setEngineCode(code);
        setLoading(false);
      })
      .catch((loadError: unknown) => {
        if (cancelled) return;
        setError(loadError instanceof Error ? loadError.message : 'Could not load bookmarklet engine.');
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const built = useMemo(() => {
    if (mode === 'hosted') {
      if (!scriptUrl.trim()) return null;
      return buildHostedBookmarklet(scriptUrl.trim(), profile);
    }
    if (!engineCode) return null;
    return buildInlineBookmarklet(engineCode, profile);
  }, [engineCode, mode, profile, scriptUrl]);

  async function copyHref() {
    if (!built) return;
    try {
      await navigator.clipboard.writeText(built.paste);
      setNotice('Bookmarklet copied. On iPhone: Edit a bookmark and paste into the URL field.');
      setError('');
    } catch {
      setError('Clipboard copy failed. Select the link below and copy manually.');
    }
  }

  function useGithubHost() {
    setScriptUrl(GITHUB_BOOKMARKLET_SCRIPT_URL);
    setMode('hosted');
    setNotice('Using the public GitHub-hosted fill engine (jsDelivr). Your profile stays in the bookmarklet.');
    setError('');
  }

  return (
    <>
      <SectionHeader
        title="iOS Safari bookmarklet"
        description="Run Fieldnote fill on iPhone Safari without a Chrome extension. The bookmarklet carries your current career record and fills the page you are viewing."
      />

      <div className="section-stack">
        <section className="form-section">
          <div className="form-section__head">
            <h2>How to install on iPhone</h2>
            <p>Safari on iOS cannot load chrome-extension:// pages. Use a bookmarklet instead.</p>
          </div>
          <ol className="bookmarklet-steps">
            <li>Save your career record here first (so the bookmarklet includes the latest data).</li>
            <li>Copy the GitHub-hosted bookmarklet below (default).</li>
            <li>On iPhone Safari, bookmark any page, then Edit the bookmark and paste the copied javascript: URL.</li>
            <li>Open a job application in Safari and tap that bookmark to fill.</li>
          </ol>
          <Note title="GitHub host">
            The fill engine is published from{' '}
            <a href={`https://github.com/${GITHUB_BOOKMARKLET_REPO}`} target="_blank" rel="noreferrer">
              {GITHUB_BOOKMARKLET_REPO}
            </a>{' '}
            (public, no profile data). After engine changes, run{' '}
            <code>npm run publish:bookmarklet</code> from this repo. Strict ATS sites may still block remote
            scripts — switch to Inline if a page refuses to load the host.
          </Note>
        </section>

        <section className="form-section">
          <div className="form-section__head">
            <h2>Bookmarklet mode</h2>
            <p>GitHub-hosted is small and easy to save on iOS. Inline embeds the engine for locked-down pages.</p>
          </div>
          <div className="answer-presets" role="tablist" aria-label="Bookmarklet mode">
            <button
              type="button"
              className={`answer-presets__chip ${mode === 'hosted' ? 'answer-presets__chip--active' : ''}`}
              onClick={() => setMode('hosted')}
            >
              GitHub hosted
            </button>
            <button
              type="button"
              className={`answer-presets__chip ${mode === 'inline' ? 'answer-presets__chip--active' : ''}`}
              onClick={() => setMode('inline')}
            >
              Inline (offline)
            </button>
          </div>

          {mode === 'hosted' && (
            <>
              <TextField
                id="bookmarklet-script-url"
                label="HTTPS URL to fieldnote-fill.js"
                value={scriptUrl}
                onChange={setScriptUrl}
                placeholder={GITHUB_BOOKMARKLET_SCRIPT_URL}
                hint="Defaults to jsDelivr serving the public GitHub host repo."
              />
              {scriptUrl.trim() !== GITHUB_BOOKMARKLET_SCRIPT_URL ? (
                <button type="button" className="text-link" onClick={useGithubHost}>
                  Reset to GitHub host
                </button>
              ) : null}
            </>
          )}

          {loading && mode === 'inline' ? <p className="fn-hint">Preparing bookmarklet engine…</p> : null}

          {built && (
            <div className="bookmarklet-card">
              <p className="fn-hint">
                Size: {formatBookmarkletSize(built.length)}
                {built.tooLargeForIos
                  ? ` — over ~${Math.round(BOOKMARKLET_SOFT_LIMIT / 1000)}k; iOS may refuse to save. Use GitHub hosted or trim long descriptions.`
                  : ' — should save on most iOS Safari versions.'}
              </p>
              <div className="bookmarklet-actions">
                <a className="fn-button fn-button--primary" href={built.href} onClick={(event) => event.preventDefault()}>
                  Fieldnote Fill
                </a>
                <button type="button" className="fn-button fn-button--secondary" onClick={() => void copyHref()}>
                  Copy bookmarklet
                </button>
              </div>
              <p className="fn-hint">
                On desktop you can drag “Fieldnote Fill” to the bookmarks bar. On iPhone, use Copy, then paste into
                a bookmark’s URL field.
              </p>
              <textarea
                className="fn-textarea bookmarklet-href"
                readOnly
                rows={4}
                value={built.paste}
                aria-label="Bookmarklet javascript URL"
                onFocus={(event) => event.currentTarget.select()}
              />
            </div>
          )}

          {mode === 'hosted' && !scriptUrl.trim() ? (
            <p className="fn-hint">Add the hosted script URL to generate a short bookmarklet.</p>
          ) : null}
        </section>

        {error ? (
          <div className="banner banner--error" role="alert">
            {error}
          </div>
        ) : null}
        {notice ? (
          <div className="banner banner--notice" role="status">
            {notice}
          </div>
        ) : null}
      </div>
    </>
  );
}
