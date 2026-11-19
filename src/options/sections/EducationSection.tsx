import { newEducation } from '../../shared/defaults';
import { formatDateRange } from '../../shared/profile';
import type { Education, Profile } from '../../shared/types';
import {
  AddButton,
  EmptyRecord,
  FormGrid,
  RecordHeading,
  SectionHeader,
  SelectField,
  TextAreaField,
  TextField,
} from '../components';

interface Props {
  profile: Profile;
  update: (updater: (profile: Profile) => Profile) => void;
}

/** Categories used on career sites (Naukri, LinkedIn, Indeed, etc.). */
const EDUCATION_LEVELS = [
  { value: 'High School', label: 'High School / Secondary' },
  { value: 'Higher Secondary', label: 'Higher Secondary / 12th / Intermediate' },
  { value: 'Diploma', label: 'Diploma / Vocational' },
  { value: 'Associate', label: "Associate's Degree" },
  { value: 'Graduate', label: "Graduate / Bachelor's" },
  { value: 'Postgraduate', label: "Postgraduate / Master's" },
  { value: 'Doctorate', label: 'Doctorate / PhD' },
  { value: 'Professional Certificate', label: 'Professional Certificate' },
  { value: 'Other', label: 'Other' },
];

export function EducationSection({ profile, update }: Props) {
  function addEducation() {
    update((current) => ({ ...current, education: [newEducation(), ...current.education] }));
  }

  function patchEducation(id: string, patch: Partial<Education>) {
    update((current) => ({
      ...current,
      education: current.education.map((entry) =>
        entry.id === id ? { ...entry, ...patch } : entry,
      ),
    }));
  }

  function removeEducation(index: number) {
    const entry = profile.education[index];
    if (entry && (entry.school || entry.degree || entry.level)) {
      const confirmed = window.confirm(
        `Remove ${entry.degree || entry.level || 'this education entry'}${entry.school ? ` from ${entry.school}` : ''}?`,
      );
      if (!confirmed) return;
    }
    update((current) => ({
      ...current,
      education: current.education.filter((_, currentIndex) => currentIndex !== index),
    }));
  }

  function moveEducation(index: number, direction: -1 | 1) {
    update((current) => {
      const next = [...current.education];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...current, education: next };
    });
  }

  return (
    <>
      <SectionHeader
        title="Education"
        description="Your highest or most relevant qualification first. The first entry fills the education fields Fieldnote finds."
        action={<AddButton onClick={addEducation}>Add education</AddButton>}
      />

      <div className="record-list">
        {profile.education.length === 0 ? (
          <EmptyRecord
            title="No education yet"
            body="Add a degree, diploma, or certification programme. If school fields are rare in your field, this can wait."
            action={<AddButton onClick={addEducation}>Add your first qualification</AddButton>}
          />
        ) : (
          profile.education.map((entry, index) => (
            <section className="record-block" key={entry.id}>
              <RecordHeading
                index={index}
                title="Education"
                subtitle={
                  [entry.degree || entry.level, entry.school].filter(Boolean).join(' at ') ||
                  formatDateRange(entry.startDate, entry.endDate)
                }
                onMoveUp={() => moveEducation(index, -1)}
                onMoveDown={() => moveEducation(index, 1)}
                onRemove={() => removeEducation(index)}
                canMoveUp={index > 0}
                canMoveDown={index < profile.education.length - 1}
              />
              <FormGrid>
                <SelectField
                  id={`level-${entry.id}`}
                  label="Education category"
                  value={entry.level}
                  onChange={(value) => patchEducation(entry.id, { level: value })}
                  options={EDUCATION_LEVELS}
                  placeholder="Select graduate, postgraduate…"
                  hint="Used for career-site dropdowns that ask Graduate / Postgraduate / Diploma."
                />
                <TextField
                  id={`school-${entry.id}`}
                  label="School or university"
                  value={entry.school}
                  onChange={(value) => patchEducation(entry.id, { school: value })}
                  placeholder="Indian Institute of Technology Bombay"
                />
                <TextField
                  id={`degree-${entry.id}`}
                  label="Degree or qualification"
                  value={entry.degree}
                  onChange={(value) => patchEducation(entry.id, { degree: value })}
                  placeholder="B.Tech, Computer Science"
                />
                <TextField
                  id={`field-${entry.id}`}
                  label="Field of study"
                  value={entry.fieldOfStudy}
                  onChange={(value) => patchEducation(entry.id, { fieldOfStudy: value })}
                  placeholder="Computer Science"
                  optional
                />
                <TextField
                  id={`edu-location-${entry.id}`}
                  label="Location"
                  value={entry.location}
                  onChange={(value) => patchEducation(entry.id, { location: value })}
                  placeholder="Mumbai, India"
                  optional
                />
                <TextField
                  id={`edu-start-${entry.id}`}
                  label="Start month"
                  type="month"
                  value={entry.startDate}
                  onChange={(value) => patchEducation(entry.id, { startDate: value })}
                  optional
                />
                <TextField
                  id={`edu-end-${entry.id}`}
                  label="End month"
                  type="month"
                  value={entry.endDate}
                  onChange={(value) => patchEducation(entry.id, { endDate: value })}
                  optional
                />
                <TextField
                  id={`gpa-${entry.id}`}
                  label="GPA or grade"
                  value={entry.gpa}
                  onChange={(value) => patchEducation(entry.id, { gpa: value })}
                  placeholder="8.5 / 10"
                  optional
                />
                <div />
                <TextAreaField
                  id={`edu-description-${entry.id}`}
                  label="Details"
                  value={entry.description}
                  onChange={(value) => patchEducation(entry.id, { description: value })}
                  placeholder="Relevant coursework, honours, thesis, or activities."
                  rows={4}
                  className="form-grid__full"
                  optional
                />
              </FormGrid>
            </section>
          ))
        )}
      </div>

      {profile.education.length > 0 && (
        <div className="section-tail">
          <AddButton onClick={addEducation}>Add another qualification</AddButton>
        </div>
      )}
    </>
  );
}
