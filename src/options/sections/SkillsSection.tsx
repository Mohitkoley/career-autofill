import type { Profile } from '../../shared/types';
import { Note, SectionHeader, TagField } from '../components';

interface Props {
  profile: Profile;
  update: (updater: (profile: Profile) => Profile) => void;
}

export function SkillsSection({ profile, update }: Props) {
  return (
    <>
      <SectionHeader
        title="Skills & languages"
        description="Short, specific terms work better than paragraphs. These fill skills and language fields, including multi-select lists."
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
            <h2>Languages</h2>
            <p>Spoken or written languages. Add proficiency only if you want it on the record.</p>
          </div>
          <TagField
            id="languages"
            label="Languages"
            values={profile.languages}
            onChange={(values) => update((current) => ({ ...current, languages: values }))}
            placeholder="English, Hindi, Marathi…"
            optional
            hint="Examples: English (native), Hindi (fluent), French (conversational)."
          />
        </section>

        <Note title="One good list beats a long one.">
          Add the skills you would be comfortable being interviewed on. Fieldnote only writes this
          list into a field whose label clearly asks for skills; a single “Skill” dropdown is left
          for you.
        </Note>
      </div>
    </>
  );
}
