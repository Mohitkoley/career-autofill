import { newApplication } from '../../shared/defaults';
import type { Application, ApplicationStatus, Profile } from '../../shared/types';
import {
  AddButton,
  EmptyRecord,
  FormGrid,
  Note,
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

const STATUSES: Array<{ value: ApplicationStatus; label: string }> = [
  { value: 'Saved', label: 'Saved' },
  { value: 'Applied', label: 'Applied' },
  { value: 'Interviewing', label: 'Interviewing' },
  { value: 'Offer', label: 'Offer' },
  { value: 'Rejected', label: 'Rejected' },
  { value: 'Withdrawn', label: 'Withdrawn' },
];

export function ApplicationsSection({ profile, update }: Props) {
  function addApplication() {
    update((current) => ({ ...current, applications: [newApplication(), ...current.applications] }));
  }

  function patchApplication(id: string, patch: Partial<Application>) {
    update((current) => ({
      ...current,
      applications: current.applications.map((application) =>
        application.id === id ? { ...application, ...patch } : application,
      ),
    }));
  }

  function removeApplication(index: number) {
    const application = profile.applications[index];
    if (application && (application.company || application.role)) {
      if (!window.confirm(`Remove the application for ${application.role || 'this role'}?`)) return;
    }
    update((current) => ({
      ...current,
      applications: current.applications.filter((_, currentIndex) => currentIndex !== index),
    }));
  }

  function moveApplication(index: number, direction: -1 | 1) {
    update((current) => {
      const next = [...current.applications];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...current, applications: next };
    });
  }

  return (
    <>
      <SectionHeader
        title="Applications"
        description="A private log of what you sent and what happened next. Fieldnote never submits or scrapes applications; you add and update these records."
        action={<AddButton onClick={addApplication}>Add application</AddButton>}
      />

      <div className="record-list">
        {profile.applications.length === 0 ? (
          <EmptyRecord
            title="Nothing tracked yet"
            body="Add a job, freelance pitch, or platform application you want to remember. Set a follow-up date so good opportunities do not go quiet."
            action={<AddButton onClick={addApplication}>Add your first application</AddButton>}
          />
        ) : (
          profile.applications.map((application, index) => (
            <section className="record-block" key={application.id}>
              <RecordHeading
                index={index}
                title="Application"
                subtitle={[
                  application.scope === 'team' ? 'Team' : 'Personal',
                  application.role,
                  application.company || application.platform,
                ]
                  .filter(Boolean)
                  .join(' · ')}
                onMoveUp={() => moveApplication(index, -1)}
                onMoveDown={() => moveApplication(index, 1)}
                onRemove={() => removeApplication(index)}
                canMoveUp={index > 0}
                canMoveDown={index < profile.applications.length - 1}
              />
              <FormGrid>
                <SelectField
                  id={`app-scope-${application.id}`}
                  label="Tracked as"
                  value={application.scope}
                  onChange={(value) =>
                    patchApplication(application.id, {
                      scope: value === 'team' ? 'team' : 'personal',
                    })
                  }
                  options={[
                    { value: 'personal', label: 'Personal hunt' },
                    { value: 'team', label: 'Team / studio pitch' },
                  ]}
                  hint="Team applications travel in the shared pack for your studio."
                />
                <TextField
                  id={`app-company-${application.id}`}
                  label="Company or client"
                  value={application.company}
                  onChange={(value) => patchApplication(application.id, { company: value })}
                  placeholder="Northwind Labs"
                />
                <TextField
                  id={`app-role-${application.id}`}
                  label="Role or service"
                  value={application.role}
                  onChange={(value) => patchApplication(application.id, { role: value })}
                  placeholder="Senior Android Engineer"
                />
                <TextField
                  id={`app-platform-${application.id}`}
                  label="Platform"
                  value={application.platform}
                  onChange={(value) => patchApplication(application.id, { platform: value })}
                  placeholder="Greenhouse, Upwork, Twine…"
                  optional
                />
                <SelectField
                  id={`app-status-${application.id}`}
                  label="Status"
                  value={application.status}
                  onChange={(value) =>
                    patchApplication(application.id, { status: value as ApplicationStatus })
                  }
                  options={STATUSES}
                  placeholder="Applied"
                />
                <TextField
                  id={`app-date-${application.id}`}
                  label="Applied on"
                  type="date"
                  value={application.appliedDate}
                  onChange={(value) => patchApplication(application.id, { appliedDate: value })}
                  optional
                />
                <TextField
                  id={`app-followup-${application.id}`}
                  label="Follow up on"
                  type="date"
                  value={application.followUpDate}
                  onChange={(value) => patchApplication(application.id, { followUpDate: value })}
                  optional
                />
                <TextField
                  id={`app-url-${application.id}`}
                  label="Application URL"
                  type="url"
                  value={application.url}
                  onChange={(value) => patchApplication(application.id, { url: value })}
                  placeholder="https://…"
                  className="form-grid__full"
                  optional
                />
                <TextAreaField
                  id={`app-notes-${application.id}`}
                  label="Notes"
                  value={application.notes}
                  onChange={(value) => patchApplication(application.id, { notes: value })}
                  placeholder="Contact, next step, interview notes…"
                  rows={3}
                  className="form-grid__full"
                  optional
                />
              </FormGrid>
            </section>
          ))
        )}
      </div>

      {profile.applications.length > 0 && (
        <div className="section-tail">
          <AddButton onClick={addApplication}>Add another application</AddButton>
        </div>
      )}

      <div className="section-tail">
        <Note title="A log, not an auto-submitter.">
          This section is for your own organisation. Fieldnote does not apply to jobs, send
          messages, or read application portals in the background.
        </Note>
      </div>
    </>
  );
}
