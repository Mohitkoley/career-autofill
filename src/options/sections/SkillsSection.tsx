import { newLanguageSkill } from '../../shared/defaults';
import type { LanguageSkill, Profile } from '../../shared/types';
import { Trash } from '../../shared/icons';
import {
  AddButton,
  FormGrid,
  Note,
  SectionHeader,
  SelectField,
  TagField,
  TextField,
} from '../components';

interface Props {
  profile: Profile;
  update: (updater: (profile: Profile) => Profile) => void;
}

const CEFR_LEVELS = [
  { value: 'Native', label: 'Native' },
  { value: 'C2', label: 'C2 — Mastery' },
  { value: 'C1', label: 'C1 — Advanced' },
  { value: 'B2', label: 'B2 — Upper intermediate' },
  { value: 'B1', label: 'B1 — Intermediate' },
  { value: 'A2', label: 'A2 — Elementary' },
  { value: 'A1', label: 'A1 — Beginner' },
  { value: 'Fluent', label: 'Fluent' },
  { value: 'Conversational', label: 'Conversational' },
  { value: 'Basic', label: 'Basic' },
];

const TEST_TYPES = [
  { value: 'IELTS', label: 'IELTS' },
  { value: 'TOEFL', label: 'TOEFL' },
  { value: 'TOEIC', label: 'TOEIC' },
  { value: 'Duolingo', label: 'Duolingo' },
  { value: 'Cambridge', label: 'Cambridge' },
  { value: 'PTE', label: 'PTE' },
];

export function SkillsSection({ profile, update }: Props) {
  function addLanguage() {
    update((current) => ({
      ...current,
      languages: [...current.languages, newLanguageSkill()],
    }));
  }

  function patchLanguage(id: string, patch: Partial<LanguageSkill>) {
    update((current) => ({
      ...current,
      languages: current.languages.map((entry) =>
        entry.id === id ? { ...entry, ...patch } : entry,
      ),
    }));
  }

  function removeLanguage(index: number) {
    const entry = profile.languages[index];
    if (
      entry?.language &&
      !window.confirm(`Remove ${entry.language} from your languages?`)
    ) {
      return;
    }
    update((current) => ({
      ...current,
      languages: current.languages.filter((_, currentIndex) => currentIndex !== index),
    }));
  }

  return (
    <>
      <SectionHeader
        title="Skills, keywords & languages"
        description="Short, specific terms work better than paragraphs. Skills cover what you can do; keywords cover the roles, domains, and search terms you want to be found for."
      />

      <div className="section-stack">
        <section className="form-section">
          <div className="form-section__head">
            <h2>Skills</h2>
            <p>Tools, technologies, and capabilities you would confidently claim in an interview.</p>
          </div>
          <TagField
            id="skills"
            label="Your skills"
            values={profile.skills}
            onChange={(values) => update((current) => ({ ...current, skills: values }))}
            placeholder="Figma, Python, SQL, stakeholder management…"
            hint="Press Enter or comma after each skill. Fieldnote joins them for text fields and matches options in lists."
          />
        </section>

        <section className="form-section">
          <div className="form-section__head">
            <h2>Keywords</h2>
            <p>
              Role titles, domains, and technologies that describe your profile. These fill
              keyword, tag, specialty, and search-term fields.
            </p>
          </div>
          <TagField
            id="keywords"
            label="Your keywords"
            values={profile.keywords}
            onChange={(values) => update((current) => ({ ...current, keywords: values }))}
            placeholder="Kotlin, Android, ML, application developer…"
            hint="Press Enter or comma after each keyword. Add role titles as well as technologies and domains."
          />
        </section>

        <section className="form-section">
          <div className="form-section__head">
            <h2>Languages</h2>
            <p>
              Spoken or written languages with CEFR level or test scores. Foreign applications often
              ask for IELTS, TOEFL, or CEFR explicitly.
            </p>
          </div>

          {profile.languages.length > 0 && (
            <div className="auth-list">
              {profile.languages.map((entry, index) => (
                <div className="auth-record" key={entry.id}>
                  <div className="auth-record__head">
                    <p>{entry.language || `Language ${index + 1}`}</p>
                    <button
                      type="button"
                      className="fn-icon-button fn-icon-button--danger"
                      onClick={() => removeLanguage(index)}
                      aria-label={`Remove language ${index + 1}`}
                      title="Remove"
                    >
                      <Trash size={15} />
                    </button>
                  </div>
                  <FormGrid>
                    <TextField
                      id={`lang-name-${entry.id}`}
                      label="Language"
                      value={entry.language}
                      onChange={(value) => patchLanguage(entry.id, { language: value })}
                      placeholder="English"
                    />
                    <SelectField
                      id={`lang-cefr-${entry.id}`}
                      label="CEFR or proficiency"
                      value={entry.cefr}
                      onChange={(value) => patchLanguage(entry.id, { cefr: value })}
                      options={CEFR_LEVELS}
                      placeholder="Not set"
                      optional
                    />
                    <SelectField
                      id={`lang-test-${entry.id}`}
                      label="Test"
                      value={entry.testType}
                      onChange={(value) => patchLanguage(entry.id, { testType: value })}
                      options={TEST_TYPES}
                      placeholder="None"
                      optional
                    />
                    <TextField
                      id={`lang-score-${entry.id}`}
                      label="Test score"
                      value={entry.testScore}
                      onChange={(value) => patchLanguage(entry.id, { testScore: value })}
                      placeholder="7.5 or 110"
                      optional
                    />
                  </FormGrid>
                </div>
              ))}
            </div>
          )}

          <div className="section-tail">
            <AddButton onClick={addLanguage}>Add language</AddButton>
          </div>
        </section>

        <Note title="Use the right list.">
          Skills fill fields labelled skills. Keywords fill keyword, tag, specialty, and search-term
          fields. A field labelled “Skills and keywords” receives both lists. A single “Skill”
          dropdown is left for you. Language fields receive the language with CEFR or test score
          when you have set them.
        </Note>
      </div>
    </>
  );
}
