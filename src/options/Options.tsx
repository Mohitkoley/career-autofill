import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  Briefcase,
  Clipboard,
  Check,
  ChevronRight,
  Download,
  FileText,
  Folder,
  GraduationCap,
  Layers,
  LinkIcon,
  Lock,
  LogoMark,
  Message,
  ShieldCheck,
  Sparkle,
  Upload,
  User,
  Users,
} from '../shared/icons';
import { emptyProfile, normalizeProfile } from '../shared/defaults';
import { profileStats } from '../shared/profile';
import { clearProfile, loadProfile, saveProfile } from '../shared/storage';
import type { Profile } from '../shared/types';
import { ProfileSection } from './sections/ProfileSection';
import { ExperienceSection } from './sections/ExperienceSection';
import { ProjectsSection } from './sections/ProjectsSection';
import { EducationSection } from './sections/EducationSection';
import { SkillsSection } from './sections/SkillsSection';
import { CertificationsSection } from './sections/CertificationsSection';
import { LinksSection } from './sections/LinksSection';
import { EligibilitySection } from './sections/EligibilitySection';
import { AnswersSection } from './sections/AnswersSection';
import { FreelanceSection } from './sections/FreelanceSection';
import { ApplicationsSection } from './sections/ApplicationsSection';
import { TeamSection } from './sections/TeamSection';
import { ResumeSection } from './sections/ResumeSection';
import { AiSection } from './sections/AiSection';
import { BookmarkletSection } from './sections/BookmarkletSection';
import {
  mergeTeamPack,
  parseTeamPack,
  summarizeTeamPackMerge,
  TEAM_PACK_KIND,
} from '../shared/teamPack';
import { mergeResumeProfile } from './resume/parseResume';

type SectionId =
  | 'profile'
  | 'experience'
  | 'projects'
  | 'education'
  | 'skills'
  | 'certifications'
  | 'links'
  | 'eligibility'
  | 'team'
  | 'freelance'
  | 'answers'
  | 'applications'
  | 'ai'
  | 'ios'
  | 'resume';

type NavItem = {
  id: SectionId;
  label: string;
  icon: typeof User;
};

const NAV: NavItem[] = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'experience', label: 'Experience', icon: Briefcase },
  { id: 'projects', label: 'Projects', icon: Folder },
  { id: 'education', label: 'Education', icon: GraduationCap },
  { id: 'skills', label: 'Skills', icon: Layers },
  { id: 'certifications', label: 'Certifications', icon: Award },
  { id: 'links', label: 'Links', icon: LinkIcon },
  { id: 'eligibility', label: 'Eligibility', icon: ShieldCheck },
  { id: 'team', label: 'Team', icon: Users },
  { id: 'freelance', label: 'Freelance', icon: Sparkle },
  { id: 'answers', label: 'Answers', icon: Message },
  { id: 'applications', label: 'Applications', icon: Clipboard },
  { id: 'ai', label: 'AI providers', icon: Sparkle },
  { id: 'ios', label: 'iOS Safari', icon: ArrowRight },
  { id: 'resume', label: 'Import résumé', icon: FileText },
];

function initialSection(): SectionId {
  const hash = window.location.hash.replace('#', '') as SectionId;
  return NAV.some((item) => item.id === hash) ? hash : 'profile';
}

function formatSavedTime(timestamp: number | null): string {
  if (!timestamp) return 'Not saved yet';
  return new Intl.DateTimeFormat('en', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(timestamp));
}

function downloadProfile(profile: Profile): void {
  const payload = JSON.stringify(profile, null, 2);
  const blob = new Blob([payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const date = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `fieldnote-career-record-${date}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function Options() {
  const [profile, setProfile] = useState<Profile>(emptyProfile);
  const [savedSnapshot, setSavedSnapshot] = useState<string>('');
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [section, setSection] = useState<SectionId>(initialSection);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    loadProfile()
      .then((stored) => {
        if (cancelled) return;
        setProfile(stored.profile);
        setSavedSnapshot(JSON.stringify(stored.profile));
        setSavedAt(stored.updatedAt);
        setLoading(false);
      })
      .catch((loadFailure: unknown) => {
        if (cancelled) return;
        setError(
          loadFailure instanceof Error
            ? loadFailure.message
            : 'Your record could not be loaded. Import a backup to continue.',
        );
        setSavedSnapshot(JSON.stringify(emptyProfile()));
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const stats = useMemo(() => profileStats(profile), [profile]);
  const dirty = !loading && JSON.stringify(profile) !== savedSnapshot;
  const activeNav = NAV.find((item) => item.id === section) ?? NAV[0];

  useEffect(() => {
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = '';
    }
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [dirty]);

  useEffect(() => {
    function handleHashChange() {
      setSection(initialSection());
    }
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    if (loading) return;
    pageRef.current?.scrollTo({ top: 0, behavior: 'auto' });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [section, loading]);

  const update = useCallback((updater: (current: Profile) => Profile) => {
    setNotice('');
    setProfile((current) => updater(current));
  }, []);

  const handleSave = useCallback(async () => {
    if (saving || !dirty) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const normalized = normalizeProfile(profile);
      const timestamp = await saveProfile(normalized);
      setProfile(normalized);
      setSavedSnapshot(JSON.stringify(normalized));
      setSavedAt(timestamp);
      setNotice('Saved to Chrome Sync on this profile.');
    } catch (saveFailure) {
      setError(
        saveFailure instanceof Error
          ? saveFailure.message
          : 'Your record could not be saved. Try again.',
      );
    } finally {
      setSaving(false);
    }
  }, [dirty, profile, saving]);

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        void handleSave();
      }
    }
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [handleSave]);

  function goToSection(next: SectionId) {
    setSection(next);
    window.location.hash = next;
  }

  function handleResumeApply(parsed: Profile, replace: boolean) {
    setProfile((current) => mergeResumeProfile(current, parsed, replace));
    setNotice(
      replace
        ? 'Résumé imported. Matching sections were replaced; review the record and save.'
        : 'Résumé imported. Empty fields and missing records were filled; review the record and save.',
    );
    goToSection('profile');
  }

  function handleDelete() {
    const confirmed = window.confirm(
      'Delete your entire career record? This removes it from Chrome Sync and cannot be undone unless you have exported a backup.',
    );
    if (!confirmed) return;
    clearProfile()
      .then(() => {
        const empty = emptyProfile();
        setProfile(empty);
        setSavedSnapshot(JSON.stringify(empty));
        setSavedAt(null);
        setError('');
        setNotice('Career record deleted.');
        goToSection('profile');
      })
      .catch(() => setError('The record could not be deleted. Try again.'));
  }

  async function handleImport(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (dirty && !window.confirm('Replace the unsaved changes in this editor with this backup?')) {
      return;
    }

    if (file.size > 1_000_000) {
      setError('That file is too large to be a Fieldnote backup.');
      return;
    }

    try {
      const parsed: unknown = JSON.parse(await file.text());
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('This file does not contain a career record.');
      }
      const wrapped = parsed as {
        kind?: unknown;
        profile?: unknown;
        basics?: unknown;
        experience?: unknown;
      };
      if (wrapped.kind === TEAM_PACK_KIND) {
        const pack = parseTeamPack(parsed);
        const result = mergeTeamPack(profile, pack);
        setProfile(result.profile);
        setNotice(summarizeTeamPackMerge(result));
        setError('');
        goToSection('team');
        return;
      }
      const candidate = wrapped.profile ?? parsed;
      const candidateRecord =
        candidate && typeof candidate === 'object'
          ? (candidate as { basics?: unknown; experience?: unknown; education?: unknown })
          : {};
      if (
        !wrapped.profile &&
        !candidateRecord.basics &&
        !candidateRecord.experience &&
        !candidateRecord.education
      ) {
        throw new Error('This file does not look like a Fieldnote backup.');
      }
      const next = normalizeProfile(candidate);
      setProfile(next);
      setNotice('Backup loaded. Save changes to keep it in Chrome Sync.');
      setError('');
    } catch (importFailure) {
      setError(
        importFailure instanceof Error
          ? importFailure.message
          : 'That backup could not be read.',
      );
    }
  }

  function navMeta(id: SectionId): string | undefined {
    switch (id) {
      case 'profile':
        return `${stats.completeness}%`;
      case 'experience':
        return String(stats.roles);
      case 'projects':
        return String(stats.projects);
      case 'education':
        return String(stats.degrees);
      case 'skills':
        return String(profile.skills.length + profile.keywords.length);
      case 'certifications':
        return String(profile.certifications.length);
      case 'links':
        return String(
          Object.values(profile.links).filter((value) => value.trim()).length,
        );
      case 'answers':
        return profile.answers.length ? String(profile.answers.length) : undefined;
      case 'team':
        return profile.team.enabled ? String(stats.teamMembers) : undefined;
      case 'freelance':
        return String(stats.services);
      case 'applications':
        return String(stats.applications);
      default:
        return undefined;
    }
  }

  function renderSection() {
    switch (section) {
      case 'experience':
        return <ExperienceSection profile={profile} update={update} />;
      case 'projects':
        return <ProjectsSection profile={profile} update={update} />;
      case 'education':
        return <EducationSection profile={profile} update={update} />;
      case 'skills':
        return <SkillsSection profile={profile} update={update} />;
      case 'certifications':
        return <CertificationsSection profile={profile} update={update} />;
      case 'links':
        return <LinksSection profile={profile} update={update} />;
      case 'eligibility':
        return <EligibilitySection profile={profile} update={update} />;
      case 'team':
        return (
          <TeamSection
            profile={profile}
            update={update}
            onNotice={setNotice}
            onError={setError}
          />
        );
      case 'answers':
        return <AnswersSection profile={profile} update={update} />;
      case 'freelance':
        return <FreelanceSection profile={profile} update={update} />;
      case 'applications':
        return <ApplicationsSection profile={profile} update={update} />;
      case 'ai':
        return <AiSection />;
      case 'ios':
        return <BookmarkletSection profile={profile} />;
      case 'resume':
        return <ResumeSection onApply={handleResumeApply} />;
      case 'profile':
      default:
        return <ProfileSection profile={profile} update={update} onDelete={handleDelete} />;
    }
  }

  if (loading) {
    return (
      <div className="options-loading" aria-busy="true">
        <div className="options-loading__brand">
          <LogoMark size={34} />
          <span>Fieldnote</span>
        </div>
        <p>Opening your career record…</p>
      </div>
    );
  }

  return (
    <div className="app">
      <a className="skip-link" href="#record-content">
        Skip to career record
      </a>

      <aside className="rail">
        <div className="rail__brand">
          <LogoMark size={30} inverted />
          <div>
            <span className="rail__name">Fieldnote</span>
            <span className="rail__descriptor">Career record</span>
          </div>
        </div>

        <nav className="rail__nav" aria-label="Career record sections">
          {NAV.map((item) => {
            const Icon = item.icon;
            const meta = navMeta(item.id);
            return (
              <button
                type="button"
                key={item.id}
                className={`rail__link ${section === item.id ? 'rail__link--active' : ''}`}
                onClick={() => goToSection(item.id)}
                aria-current={section === item.id ? 'page' : undefined}
              >
                <Icon size={17} />
                <span>{item.label}</span>
                {meta && <span className="rail__meta">{meta}</span>}
              </button>
            );
          })}
        </nav>

        <div className="rail__bottom">
          <div className="rail__strength">
            <div className="rail__strength-top">
              <span>Record strength</span>
              <strong>{stats.completeness}%</strong>
            </div>
            <div className="rail__strength-bar">
              <span style={{ width: `${stats.completeness}%` }} />
            </div>
            {stats.missing.length > 0 && (
              <p>Next: add {stats.missing[0]}.</p>
            )}
          </div>
          <p className="rail__privacy">
            <Lock size={13} />
            Stored in Chrome Sync. Never sent to a server.
          </p>
          <span className="rail__version">Fieldnote 1.0</span>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div className="topbar__where">
            <span>Career record</span>
            <ChevronRight size={13} />
            <strong>{activeNav.label}</strong>
          </div>

          <div className="topbar__actions">
            <div
              className={`save-state ${dirty ? 'save-state--dirty' : ''} ${error ? 'save-state--error' : ''}`}
              aria-live="polite"
            >
              <span className="save-state__dot" />
              <span>
                {saving
                  ? 'Saving…'
                  : error
                    ? 'Save failed'
                    : dirty
                      ? 'Unsaved changes'
                      : savedAt
                        ? `Saved at ${formatSavedTime(savedAt)}`
                        : 'Stored in Chrome Sync'}
              </span>
            </div>

            <div className="topbar__buttons">
              <button
                type="button"
                className="fn-button fn-button--quiet topbar__hide-small"
                onClick={() => downloadProfile(profile)}
              >
                <Download size={15} />
                Export
              </button>
              <button
                type="button"
                className="fn-button fn-button--quiet topbar__hide-small"
                onClick={() => fileInput.current?.click()}
              >
                <Upload size={15} />
                Import
              </button>
              <button
                type="button"
                className="fn-button fn-button--primary"
                onClick={() => void handleSave()}
                disabled={!dirty || saving || loading}
              >
                {saving ? 'Saving…' : dirty ? 'Save changes' : <><Check size={15} /> Saved</>}
              </button>
              <input
                ref={fileInput}
                type="file"
                accept="application/json,.json"
                onChange={(event) => void handleImport(event)}
                className="fn-visually-hidden"
                tabIndex={-1}
                aria-label="Import career record"
              />
            </div>
          </div>
        </header>

        {error && (
          <div className="banner banner--error" role="alert">
            <p>{error}</p>
            <button type="button" onClick={() => setError('')} aria-label="Dismiss error">
              Dismiss
            </button>
          </div>
        )}
        {notice && (
          <div className="banner banner--notice" role="status">
            <p>{notice}</p>
            <button type="button" onClick={() => setNotice('')} aria-label="Dismiss message">
              Dismiss
            </button>
          </div>
        )}

        <main className="page" id="record-content" ref={pageRef}>
          <div className="page__inner" key={section}>
            {renderSection()}
          </div>

          <footer className="page__footer">
            <p>
              Fieldnote fills only the fields it can see. It never clicks submit, and it never sends
              your record anywhere.
            </p>
            <p>
              <button type="button" className="text-button" onClick={() => downloadProfile(profile)}>
                Export a backup
              </button>
              <span aria-hidden="true"> · </span>
              <button type="button" className="text-button" onClick={() => fileInput.current?.click()}>
                Import
              </button>
            </p>
          </footer>
        </main>
      </div>
    </div>
  );
}
