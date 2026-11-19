import { useRef, useState } from 'react';
import type { DragEvent } from 'react';
import { Check, FileText, Lock, Refresh, Upload } from '../../shared/icons';
import type { Profile } from '../../shared/types';
import { extractResumeText } from '../resume/extractText';
import { parseResumeText, type ResumeParseResult } from '../resume/parseResume';
import { Note, SectionHeader } from '../components';

interface Props {
  onApply: (parsed: Profile, replace: boolean) => void;
}

type State =
  | { status: 'idle' }
  | { status: 'reading'; fileName: string }
  | { status: 'preview'; result: ResumeParseResult; fileName: string }
  | { status: 'error'; message: string; fileName?: string };

function fullName(profile: Profile): string {
  return [profile.basics.firstName, profile.basics.middleName, profile.basics.lastName]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(' ');
}

function hasUsefulData(profile: Profile): boolean {
  return Boolean(
    profile.basics.firstName ||
      profile.basics.email ||
      profile.basics.phone ||
      profile.experience.length ||
      profile.education.length ||
      profile.projects.length ||
      profile.skills.length ||
      profile.keywords.length,
  );
}

function badgeCount(count: number, singular: string, plural = `${singular}s`): string | null {
  return count > 0 ? `${count} ${count === 1 ? singular : plural}` : null;
}

export function ResumeSection({ onApply }: Props) {
  const [state, setState] = useState<State>({ status: 'idle' });
  const [dragging, setDragging] = useState(false);
  const [replace, setReplace] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const requestRef = useRef(0);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    const request = ++requestRef.current;
    setState({ status: 'reading', fileName: file.name });
    try {
      const text = await extractResumeText(file);
      const result = parseResumeText(text);
      if (requestRef.current !== request) return;
      setState({ status: 'preview', result, fileName: file.name });
    } catch (error) {
      if (requestRef.current !== request) return;
      setState({
        status: 'error',
        fileName: file.name,
        message:
          error instanceof Error
            ? error.message
            : 'We could not read that résumé. Try a PDF, DOCX, or TXT file.',
      });
    }
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    void handleFile(file);
  }

  function reset() {
    requestRef.current += 1;
    setState({ status: 'idle' });
    setReplace(false);
    if (inputRef.current) inputRef.current.value = '';
  }

  function applyParsed() {
    if (state.status !== 'preview') return;
    if (!hasUsefulData(state.result.profile)) return;
    if (
      replace &&
      !window.confirm(
        'Replace matching sections in your career record with the résumé data? Fields the parser did not find will stay as they are.',
      )
    ) {
      return;
    }
    onApply(state.result.profile, replace);
  }

  const result = state.status === 'preview' ? state.result : null;
  const profile = result?.profile;
  const full = profile ? fullName(profile) : '';
  const badges = profile
    ? [
        badgeCount(profile.experience.length, 'role'),
        badgeCount(profile.education.length, 'education entry', 'education entries'),
        badgeCount(profile.projects.length, 'project'),
        badgeCount(profile.skills.length, 'skill'),
        badgeCount(profile.keywords.length, 'keyword'),
        badgeCount(profile.languages.length, 'language'),
        badgeCount(profile.certifications.length, 'certification'),
      ].filter((badge): badge is string => Boolean(badge))
    : [];

  return (
    <>
      <SectionHeader
        title="Import résumé"
        description="Bring an existing résumé into your career record. Fieldnote reads the file locally, extracts what it can, and shows a preview before changing anything."
      />

      <div className="resume-import">
        <div
          className={`resume-drop ${dragging ? 'resume-drop--dragging' : ''}`}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <div className="resume-drop__mark" aria-hidden="true">
            <FileText size={23} />
          </div>
          <div className="resume-drop__copy">
            <h2>Drop a résumé here</h2>
            <p>PDF, DOCX, or TXT · up to 20 MB · processed in this tab</p>
            <p className="resume-drop__privacy">
              <Lock size={12} />
              Nothing is uploaded to a server.
            </p>
          </div>
          <div className="resume-drop__actions">
            <button
              type="button"
              className="fn-button fn-button--primary"
              onClick={() => inputRef.current?.click()}
            >
              <Upload size={15} />
              Choose file
            </button>
            {state.status !== 'idle' && (
              <button type="button" className="fn-button fn-button--quiet" onClick={reset}>
                <Refresh size={14} />
                Start over
              </button>
            )}
          </div>
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.docx,.doc,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword,text/plain"
            className="fn-visually-hidden"
            tabIndex={-1}
            aria-label="Choose a résumé file"
            onChange={(event) => {
              const file = event.target.files?.[0];
              void handleFile(file);
              event.target.value = '';
            }}
          />
        </div>

        {state.status === 'reading' && (
          <div className="resume-reading" role="status" aria-live="polite">
            <span className="resume-reading__dot" aria-hidden="true" />
            <div>
              <strong>Reading {state.fileName}</strong>
              <p>Extracting text and looking for contact details, roles, education, projects, and skills.</p>
            </div>
          </div>
        )}

        {state.status === 'error' && (
          <div className="resume-error" role="alert">
            <div>
              <strong>{state.fileName ? `Could not read ${state.fileName}` : 'Could not read that file'}</strong>
              <p>{state.message}</p>
            </div>
            <button type="button" className="fn-button fn-button--quiet" onClick={() => inputRef.current?.click()}>
              Try another file
            </button>
          </div>
        )}

        {result && profile && (
          <section className="resume-preview" aria-label="Résumé preview">
            <div className="resume-preview__head">
              <div>
                <p className="resume-preview__file">{state.status === 'preview' ? state.fileName : ''}</p>
                <h2>{full || 'Résumé details found'}</h2>
                <p>
                  {hasUsefulData(profile)
                    ? 'Check the details below before adding them to your record.'
                    : 'We could not identify usable career details in this file.'}
                </p>
              </div>
              {badges.length > 0 && (
                <div className="resume-badges" aria-label="Detected sections">
                  {badges.map((badge) => (
                    <span key={badge} className="fn-tag">
                      {badge}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {hasUsefulData(profile) && (
              <>
                <dl className="resume-facts">
                  <div>
                    <dt>Name</dt>
                    <dd>{full || 'Not found'}</dd>
                  </div>
                  <div>
                    <dt>Email</dt>
                    <dd>{profile.basics.email || 'Not found'}</dd>
                  </div>
                  <div>
                    <dt>Phone</dt>
                    <dd>{profile.basics.phone || 'Not found'}</dd>
                  </div>
                  <div>
                    <dt>Headline</dt>
                    <dd>{profile.basics.headline || 'Not found'}</dd>
                  </div>
                </dl>

                {profile.experience.length > 0 && (
                  <div className="resume-preview__section">
                    <h3>Experience</h3>
                    <ul className="resume-list">
                      {profile.experience.slice(0, 4).map((role) => (
                        <li key={role.id}>
                          <span>{role.title || 'Role'}</span>
                          <span>{[role.company, role.startDate].filter(Boolean).join(' · ')}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {profile.education.length > 0 && (
                  <div className="resume-preview__section">
                    <h3>Education</h3>
                    <ul className="resume-list">
                      {profile.education.slice(0, 3).map((entry) => (
                        <li key={entry.id}>
                          <span>{entry.degree || entry.school || 'Education'}</span>
                          <span>{[entry.school, entry.endDate].filter(Boolean).join(' · ')}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {profile.projects.length > 0 && (
                  <div className="resume-preview__section">
                    <h3>Projects</h3>
                    <ul className="resume-list">
                      {profile.projects.slice(0, 3).map((project) => (
                        <li key={project.id}>
                          <span>{project.title}</span>
                          <span>{[project.roles, project.year].filter(Boolean).join(' · ')}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {profile.certifications.length > 0 && (
                  <div className="resume-preview__section">
                    <h3>Certifications</h3>
                    <ul className="resume-list">
                      {profile.certifications.slice(0, 3).map((entry) => (
                        <li key={entry.id}>
                          <span>{entry.name}</span>
                          <span>{entry.issuer}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {profile.skills.length > 0 && (
                  <div className="resume-preview__section">
                    <h3>Skills</h3>
                    <div className="resume-chips">
                      {profile.skills.slice(0, 12).map((skill) => (
                        <span key={skill} className="fn-tag">
                          {skill}
                        </span>
                      ))}
                      {profile.skills.length > 12 && <span className="resume-chips__more">+{profile.skills.length - 12} more</span>}
                    </div>
                  </div>
                )}

                {profile.keywords.length > 0 && (
                  <div className="resume-preview__section">
                    <h3>Keywords</h3>
                    <div className="resume-chips">
                      {profile.keywords.slice(0, 10).map((keyword) => (
                        <span key={keyword} className="fn-tag">
                          {keyword}
                        </span>
                      ))}
                      {profile.keywords.length > 10 && <span className="resume-chips__more">+{profile.keywords.length - 10} more</span>}
                    </div>
                  </div>
                )}
              </>
            )}

            {result.warnings.length > 0 && (
              <div className="resume-warnings">
                <strong>Needs a quick look</strong>
                <ul>
                  {result.warnings.map((warning) => (
                    <li key={warning}>{warning}</li>
                  ))}
                </ul>
              </div>
            )}

            <label className="resume-mode">
              <input
                type="checkbox"
                checked={replace}
                onChange={(event) => setReplace(event.target.checked)}
              />
              <span>
                <strong>Replace sections already in my record</strong>
                <small>Off by default. Empty fields are filled and missing records are added without touching what you already have.</small>
              </span>
            </label>

            <div className="resume-actions">
              <button
                type="button"
                className="fn-button fn-button--primary"
                onClick={applyParsed}
                disabled={!hasUsefulData(profile)}
              >
                <Check size={15} />
                Apply to career record
              </button>
              <button type="button" className="fn-button fn-button--quiet" onClick={() => inputRef.current?.click()}>
                Choose a different file
              </button>
            </div>
          </section>
        )}

        <Note title="What the import can and cannot do.">
          Fieldnote reads text-based PDF, DOCX, and TXT files. Scanned PDFs and legacy .doc files
          need to be saved as PDF or DOCX first. Parsing is heuristic: review names, dates, and
          descriptions after applying, then save. Files never leave this tab.
        </Note>
      </div>
    </>
  );
}
