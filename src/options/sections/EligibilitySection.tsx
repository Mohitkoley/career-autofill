import type { Profile, WorkPreferences } from '../../shared/types';
import {
  FormGrid,
  Note,
  SectionHeader,
  SelectField,
  TextField,
} from '../components';

interface Props {
  profile: Profile;
  update: (updater: (profile: Profile) => Profile) => void;
}

const YES_NO = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
];

const REMOTE = [
  { value: 'Remote', label: 'Remote' },
  { value: 'Hybrid', label: 'Hybrid' },
  { value: 'On-site', label: 'On-site' },
  { value: 'Flexible', label: 'Flexible' },
];

export function EligibilitySection({ profile, update }: Props) {
  function patchWork<K extends keyof WorkPreferences>(key: K, value: WorkPreferences[K]) {
    update((current) => ({
      ...current,
      work: { ...current.work, [key]: value },
    }));
  }

  return (
    <>
      <SectionHeader
        title="Eligibility"
        description="The practical questions that stall an application: authorisation, sponsorship, availability, salary, and where you will work."
      />

      <div className="section-stack">
        <section className="form-section">
          <div className="form-section__head">
            <h2>Current position</h2>
            <p>These two fields fall back to the first role under Experience when left blank.</p>
          </div>
          <FormGrid>
            <TextField
              id="currentCompany"
              label="Current company"
              value={profile.work.currentCompany}
              onChange={(value) => patchWork('currentCompany', value)}
              placeholder="Northwind Labs"
              optional
            />
            <TextField
              id="currentTitle"
              label="Current title"
              value={profile.work.currentTitle}
              onChange={(value) => patchWork('currentTitle', value)}
              placeholder="Senior Product Designer"
              optional
            />
            <TextField
              id="totalYearsExperience"
              label="Years of experience"
              type="number"
              value={profile.work.totalYearsExperience}
              onChange={(value) => patchWork('totalYearsExperience', value)}
              placeholder="6"
              inputMode="numeric"
              optional
            />
          </FormGrid>
        </section>

        <section className="form-section">
          <div className="form-section__head">
            <h2>Work authorisation</h2>
            <p>Answer exactly as you would in an interview. These fields never fill unless the form asks.</p>
          </div>
          <FormGrid>
            <SelectField
              id="authorizedToWork"
              label="Authorised to work in your target country"
              value={profile.work.authorizedToWork}
              onChange={(value) =>
                patchWork('authorizedToWork', value as WorkPreferences['authorizedToWork'])
              }
              options={YES_NO}
              placeholder="Not answered"
              optional
            />
            <SelectField
              id="sponsorshipRequired"
              label="Require visa sponsorship"
              value={profile.work.sponsorshipRequired}
              onChange={(value) =>
                patchWork('sponsorshipRequired', value as WorkPreferences['sponsorshipRequired'])
              }
              options={YES_NO}
              placeholder="Not answered"
              optional
            />
            <SelectField
              id="willingToRelocate"
              label="Willing to relocate"
              value={profile.work.willingToRelocate}
              onChange={(value) =>
                patchWork('willingToRelocate', value as WorkPreferences['willingToRelocate'])
              }
              options={YES_NO}
              placeholder="Not answered"
              optional
            />
            <SelectField
              id="remotePreference"
              label="Preferred work arrangement"
              value={profile.work.remotePreference}
              onChange={(value) => patchWork('remotePreference', value)}
              options={REMOTE}
              optional
            />
          </FormGrid>
        </section>

        <section className="form-section">
          <div className="form-section__head">
            <h2>Availability & compensation</h2>
            <p>Useful when a form asks for a start date or expected salary.</p>
          </div>
          <FormGrid>
            <TextField
              id="noticePeriod"
              label="Notice period"
              value={profile.work.noticePeriod}
              onChange={(value) => patchWork('noticePeriod', value)}
              placeholder="60 days"
              optional
            />
            <TextField
              id="availableDate"
              label="Available from"
              type="month"
              value={profile.work.availableDate}
              onChange={(value) => patchWork('availableDate', value)}
              optional
            />
            <TextField
              id="desiredSalary"
              label="Desired salary"
              value={profile.work.desiredSalary}
              onChange={(value) => patchWork('desiredSalary', value)}
              placeholder="2400000"
              inputMode="decimal"
              optional
            />
            <TextField
              id="salaryCurrency"
              label="Currency"
              value={profile.work.salaryCurrency}
              onChange={(value) => patchWork('salaryCurrency', value)}
              placeholder="INR"
              optional
            />
          </FormGrid>
        </section>

        <Note title="You decide what gets shared.">
          Fieldnote will not fill voluntary diversity questions, government identifiers, passwords,
          or payment details. Leave any of these fields blank and the matching field stays empty.
        </Note>
      </div>
    </>
  );
}
