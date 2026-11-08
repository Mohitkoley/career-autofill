import { newExperience } from '../../shared/defaults';
import { formatDateRange } from '../../shared/profile';
import type { Experience, Profile } from '../../shared/types';
import {
  AddButton,
  CheckboxField,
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

const EMPLOYMENT_TYPES = [
  { value: 'Full-time', label: 'Full-time' },
  { value: 'Part-time', label: 'Part-time' },
  { value: 'Contract', label: 'Contract' },
  { value: 'Internship', label: 'Internship' },
  { value: 'Temporary', label: 'Temporary' },
  { value: 'Freelance', label: 'Freelance' },
  { value: 'Apprenticeship', label: 'Apprenticeship' },
];

const WORK_MODES = [
  { value: 'On-site', label: 'On-site' },
  { value: 'Hybrid', label: 'Hybrid' },
  { value: 'Remote', label: 'Remote' },
];

export function ExperienceSection({ profile, update }: Props) {
  function addRole() {
    update((current) => ({ ...current, experience: [newExperience(), ...current.experience] }));
  }

  function patchRole(id: string, patch: Partial<Experience>) {
    update((current) => ({
      ...current,
      experience: current.experience.map((role) =>
        role.id === id ? { ...role, ...patch } : role,
      ),
    }));
  }

  function removeRole(index: number) {
    const role = profile.experience[index];
    if (role && (role.company || role.title || role.description)) {
      const confirmed = window.confirm(
        `Remove ${role.title || 'this role'}${role.company ? ` at ${role.company}` : ''}?`,
      );
      if (!confirmed) return;
    }
    update((current) => ({
      ...current,
      experience: current.experience.filter((_, currentIndex) => currentIndex !== index),
    }));
  }

  function moveRole(index: number, direction: -1 | 1) {
    update((current) => {
      const next = [...current.experience];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...current, experience: next };
    });
  }

  return (
    <>
      <SectionHeader
        title="Experience"
        description="Your roles in the order a recruiter expects: most recent first. The first role also supplies your current company and title."
        action={<AddButton onClick={addRole}>Add role</AddButton>}
      />

      <div className="record-list">
        {profile.experience.length === 0 ? (
          <EmptyRecord
            title="No roles yet"
            body="Add the job you have now, or the most recent one. One good entry is enough to start filling work-history fields."
            action={<AddButton onClick={addRole}>Add your first role</AddButton>}
          />
        ) : (
          profile.experience.map((role, index) => (
            <section className="record-block" key={role.id}>
              <RecordHeading
                index={index}
                title="Role"
                subtitle={
                  [role.title, role.company].filter(Boolean).join(' at ') ||
                  formatDateRange(role.startDate, role.endDate, role.current)
                }
                onMoveUp={() => moveRole(index, -1)}
                onMoveDown={() => moveRole(index, 1)}
                onRemove={() => removeRole(index)}
                canMoveUp={index > 0}
                canMoveDown={index < profile.experience.length - 1}
              />
              <FormGrid>
                <TextField
                  id={`company-${role.id}`}
                  label="Company"
                  value={role.company}
                  onChange={(value) => patchRole(role.id, { company: value })}
                  placeholder="Northwind Labs"
                />
                <TextField
                  id={`title-${role.id}`}
                  label="Job title"
                  value={role.title}
                  onChange={(value) => patchRole(role.id, { title: value })}
                  placeholder="Senior Product Designer"
                />
                <SelectField
                  id={`employment-${role.id}`}
                  label="Employment type"
                  value={role.employmentType}
                  onChange={(value) => patchRole(role.id, { employmentType: value })}
                  options={EMPLOYMENT_TYPES}
                  optional
                />
                <SelectField
                  id={`mode-${role.id}`}
                  label="Work mode"
                  value={role.workMode}
                  onChange={(value) => patchRole(role.id, { workMode: value })}
                  options={WORK_MODES}
                  optional
                />
                <TextField
                  id={`location-${role.id}`}
                  label="Location"
                  value={role.location}
                  onChange={(value) => patchRole(role.id, { location: value })}
                  placeholder="Mumbai, India"
                  optional
                />
                <div />
                <TextField
                  id={`start-${role.id}`}
                  label="Start month"
                  type="month"
                  value={role.startDate}
                  onChange={(value) => patchRole(role.id, { startDate: value })}
                />
                <TextField
                  id={`end-${role.id}`}
                  label="End month"
                  type="month"
                  value={role.endDate}
                  onChange={(value) => patchRole(role.id, { endDate: value })}
                  disabled={role.current}
                  hint={role.current ? 'Current roles have no end date.' : undefined}
                />
                <div className="form-grid__full">
                  <CheckboxField
                    id={`current-${role.id}`}
                    label="I currently work here"
                    checked={role.current}
                    onChange={(checked) =>
                      patchRole(role.id, { current: checked, endDate: checked ? '' : role.endDate })
                    }
                  />
                </div>
                <TextAreaField
                  id={`description-${role.id}`}
                  label="Description"
                  value={role.description}
                  onChange={(value) => patchRole(role.id, { description: value })}
                  placeholder="What you owned, what changed, and the results you are proud of."
                  rows={5}
                  className="form-grid__full"
                  optional
                  hint="Plain text works best. Use one achievement per line if the form accepts a paragraph."
                />
              </FormGrid>
            </section>
          ))
        )}
      </div>

      {profile.experience.length > 0 && (
        <div className="section-tail">
          <AddButton onClick={addRole}>Add another role</AddButton>
        </div>
      )}
    </>
  );
}
