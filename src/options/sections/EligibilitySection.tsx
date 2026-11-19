import { newSalaryExpectation, newWorkAuthorization } from '../../shared/defaults';
import type {
  Profile,
  SalaryExpectation,
  WorkAuthorization,
  WorkPreferences,
} from '../../shared/types';
import { Trash } from '../../shared/icons';
import {
  AddButton,
  FormGrid,
  Note,
  SectionHeader,
  SelectField,
  TagField,
  TextAreaField,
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

const SALARY_PERIODS = [
  { value: 'Annual', label: 'Per year' },
  { value: 'Monthly', label: 'Per month' },
  { value: 'Daily', label: 'Per day' },
  { value: 'Hourly', label: 'Per hour' },
];

const SALARY_BASIS = [
  { value: 'Gross', label: 'Gross' },
  { value: 'Net', label: 'Net' },
];

const AUTH_STATUS = [
  { value: 'citizen', label: 'Citizen / permanent resident' },
  { value: 'authorized', label: 'Authorised to work' },
  { value: 'requires_sponsorship', label: 'Requires sponsorship' },
  { value: 'not_authorized', label: 'Not authorised' },
];

export function EligibilitySection({ profile, update }: Props) {
  function patchWork<K extends keyof WorkPreferences>(key: K, value: WorkPreferences[K]) {
    update((current) => ({
      ...current,
      work: { ...current.work, [key]: value },
    }));
  }

  function addAuthorization() {
    patchWork('workAuthorizations', [...profile.work.workAuthorizations, newWorkAuthorization()]);
  }

  function patchAuthorization(id: string, patch: Partial<WorkAuthorization>) {
    patchWork(
      'workAuthorizations',
      profile.work.workAuthorizations.map((entry) =>
        entry.id === id ? { ...entry, ...patch } : entry,
      ),
    );
  }

  function removeAuthorization(index: number) {
    const entry = profile.work.workAuthorizations[index];
    if (entry?.country && !window.confirm(`Remove the work-authorisation entry for ${entry.country}?`)) {
      return;
    }
    patchWork(
      'workAuthorizations',
      profile.work.workAuthorizations.filter((_, currentIndex) => currentIndex !== index),
    );
  }

  function addSalaryExpectation() {
    patchWork('salaryExpectations', [
      ...profile.work.salaryExpectations,
      newSalaryExpectation(),
    ]);
  }

  function patchSalaryExpectation(id: string, patch: Partial<SalaryExpectation>) {
    patchWork(
      'salaryExpectations',
      profile.work.salaryExpectations.map((entry) =>
        entry.id === id ? { ...entry, ...patch } : entry,
      ),
    );
  }

  function removeSalaryExpectation(index: number) {
    const entry = profile.work.salaryExpectations[index];
    if (
      entry?.country &&
      !window.confirm(`Remove the salary expectation for ${entry.country}?`)
    ) {
      return;
    }
    patchWork(
      'salaryExpectations',
      profile.work.salaryExpectations.filter((_, currentIndex) => currentIndex !== index),
    );
  }

  return (
    <>
      <SectionHeader
        title="Eligibility"
        description="The practical questions that stall an application: authorisation, sponsorship, relocation, availability, salary, and freelance rates."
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
            <h2>Work authorisation by country</h2>
            <p>
              Answer country-specific questions accurately. A form that asks about Germany uses the
              Germany entry; a generic question falls back to the general answers below.
            </p>
          </div>

          {profile.work.workAuthorizations.length > 0 && (
            <div className="auth-list">
              {profile.work.workAuthorizations.map((entry, index) => (
                <div className="auth-record" key={entry.id}>
                  <div className="auth-record__head">
                    <p>{entry.country || `Country authorisation ${index + 1}`}</p>
                    <button
                      type="button"
                      className="fn-icon-button fn-icon-button--danger"
                      onClick={() => removeAuthorization(index)}
                      aria-label={`Remove work authorisation ${index + 1}`}
                      title="Remove"
                    >
                      <Trash size={15} />
                    </button>
                  </div>
                  <FormGrid>
                    <TextField
                      id={`auth-country-${entry.id}`}
                      label="Country"
                      value={entry.country}
                      onChange={(value) => patchAuthorization(entry.id, { country: value })}
                      placeholder="Germany"
                    />
                    <SelectField
                      id={`auth-status-${entry.id}`}
                      label="Your status"
                      value={entry.status}
                      onChange={(value) =>
                        patchAuthorization(entry.id, {
                          status: value as WorkAuthorization['status'],
                        })
                      }
                      options={AUTH_STATUS}
                      placeholder="Not answered"
                    />
                    <TextField
                      id={`auth-role-${entry.id}`}
                      label="Role type this applies to"
                      value={entry.roleType}
                      onChange={(value) => patchAuthorization(entry.id, { roleType: value })}
                      placeholder="Full-time, contract, freelance…"
                      optional
                      hint="Useful when sponsorship depends on the engagement type."
                    />
                    <TextField
                      id={`auth-visa-${entry.id}`}
                      label="Visa or permit type"
                      value={entry.visaType}
                      onChange={(value) => patchAuthorization(entry.id, { visaType: value })}
                      placeholder="EU Blue Card, Skilled Worker visa…"
                      optional
                    />
                    <TextField
                      id={`auth-visa-status-${entry.id}`}
                      label="Visa or permit status"
                      value={entry.visaStatus}
                      onChange={(value) => patchAuthorization(entry.id, { visaStatus: value })}
                      placeholder="Active, pending renewal…"
                      optional
                    />
                    <TextField
                      id={`auth-expiry-${entry.id}`}
                      label="Expiry or renewal date"
                      type="month"
                      value={entry.expiry}
                      onChange={(value) => patchAuthorization(entry.id, { expiry: value })}
                      optional
                    />
                    <TextAreaField
                      id={`auth-notes-${entry.id}`}
                      label="Notes"
                      value={entry.notes}
                      onChange={(value) => patchAuthorization(entry.id, { notes: value })}
                      rows={2}
                      className="form-grid__full"
                      placeholder="Anything you need to remember before answering."
                      optional
                    />
                  </FormGrid>
                </div>
              ))}
            </div>
          )}

          <div className="section-tail">
            <AddButton onClick={addAuthorization}>Add country authorisation</AddButton>
          </div>

          <div className="auth-general">
            <FormGrid>
              <SelectField
                id="authorizedToWork"
                label="General work authorisation"
                value={profile.work.authorizedToWork}
                onChange={(value) =>
                  patchWork('authorizedToWork', value as WorkPreferences['authorizedToWork'])
                }
                options={YES_NO}
                placeholder="Not answered"
                optional
                hint="Used when a question does not name a country you have added."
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
                id="travelWillingness"
                label="Willing to travel for work"
                value={profile.work.travelWillingness}
                onChange={(value) =>
                  patchWork('travelWillingness', value as WorkPreferences['travelWillingness'])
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
            <div className="form-section__spacer" />
            <TagField
              id="relocationCountries"
              label="Countries or cities you would relocate to"
              values={profile.work.relocationCountries}
              onChange={(values) => patchWork('relocationCountries', values)}
              placeholder="Germany, Netherlands, Canada…"
              optional
              hint="Press Enter or comma after each place. These fill relocation-country and preferred-location fields."
            />
          </div>
        </section>

        <section className="form-section">
          <div className="form-section__head">
            <h2>Rate card</h2>
            <p>
              Country-specific salary expectations for foreign applications, plus freelance rates
              and payment terms.
            </p>
          </div>

          {profile.work.salaryExpectations.length > 0 && (
            <div className="auth-list">
              {profile.work.salaryExpectations.map((entry, index) => (
                <div className="auth-record" key={entry.id}>
                  <div className="auth-record__head">
                    <p>{entry.country || `Salary expectation ${index + 1}`}</p>
                    <button
                      type="button"
                      className="fn-icon-button fn-icon-button--danger"
                      onClick={() => removeSalaryExpectation(index)}
                      aria-label={`Remove salary expectation ${index + 1}`}
                      title="Remove"
                    >
                      <Trash size={15} />
                    </button>
                  </div>
                  <FormGrid>
                    <TextField
                      id={`salary-country-${entry.id}`}
                      label="Country"
                      value={entry.country}
                      onChange={(value) => patchSalaryExpectation(entry.id, { country: value })}
                      placeholder="United Kingdom"
                    />
                    <TextField
                      id={`salary-amount-${entry.id}`}
                      label="Desired amount"
                      value={entry.amount}
                      onChange={(value) => patchSalaryExpectation(entry.id, { amount: value })}
                      placeholder="65000"
                      inputMode="decimal"
                    />
                    <TextField
                      id={`salary-currency-${entry.id}`}
                      label="Currency"
                      value={entry.currency}
                      onChange={(value) => patchSalaryExpectation(entry.id, { currency: value })}
                      placeholder="GBP"
                      optional
                    />
                    <SelectField
                      id={`salary-period-${entry.id}`}
                      label="Rate period"
                      value={entry.period}
                      onChange={(value) =>
                        patchSalaryExpectation(entry.id, {
                          period: value as SalaryExpectation['period'],
                        })
                      }
                      options={SALARY_PERIODS}
                      optional
                    />
                    <SelectField
                      id={`salary-basis-${entry.id}`}
                      label="Gross or net"
                      value={entry.basis}
                      onChange={(value) =>
                        patchSalaryExpectation(entry.id, {
                          basis: value as SalaryExpectation['basis'],
                        })
                      }
                      options={SALARY_BASIS}
                      optional
                    />
                  </FormGrid>
                </div>
              ))}
            </div>
          )}

          <div className="section-tail">
            <AddButton onClick={addSalaryExpectation}>Add country salary</AddButton>
          </div>

          <div className="auth-general">
            <FormGrid>
              <TextField
                id="desiredSalary"
                label="Default desired salary or rate"
                value={profile.work.desiredSalary}
                onChange={(value) => patchWork('desiredSalary', value)}
                placeholder="2400000"
                inputMode="decimal"
                optional
                hint="Used when a question does not name a country you have added."
              />
              <TextField
                id="salaryCurrency"
                label="Default currency"
                value={profile.work.salaryCurrency}
                onChange={(value) => patchWork('salaryCurrency', value)}
                placeholder="INR"
                optional
              />
              <SelectField
                id="salaryPeriod"
                label="Default rate period"
                value={profile.work.salaryPeriod}
                onChange={(value) =>
                  patchWork('salaryPeriod', value as WorkPreferences['salaryPeriod'])
                }
                options={SALARY_PERIODS}
                optional
              />
              <SelectField
                id="salaryBasis"
                label="Gross or net"
                value={profile.work.salaryBasis}
                onChange={(value) =>
                  patchWork('salaryBasis', value as WorkPreferences['salaryBasis'])
                }
                options={SALARY_BASIS}
                optional
              />
              <TextField
                id="currentRate"
                label="Current salary or rate"
                value={profile.work.currentRate}
                onChange={(value) => patchWork('currentRate', value)}
                placeholder="2100000 or $65/hr"
                optional
              />
              <SelectField
                id="willingToNegotiate"
                label="Willing to negotiate"
                value={profile.work.willingToNegotiate}
                onChange={(value) =>
                  patchWork('willingToNegotiate', value as WorkPreferences['willingToNegotiate'])
                }
                options={YES_NO}
                placeholder="Not answered"
                optional
              />
              <TextField
                id="currencyPreference"
                label="Currency conversion preference"
                value={profile.work.currencyPreference}
                onChange={(value) => patchWork('currencyPreference', value)}
                placeholder="Prefer local currency; USD acceptable"
                optional
              />
              <TextField
                id="minimumProjectSize"
                label="Minimum project size"
                value={profile.work.minimumProjectSize}
                onChange={(value) => patchWork('minimumProjectSize', value)}
                placeholder="$3,000 or 2 weeks"
                optional
              />
              <TextField
                id="hourlyRate"
                label="Desired hourly rate"
                value={profile.work.hourlyRate}
                onChange={(value) => patchWork('hourlyRate', value)}
                placeholder="75"
                inputMode="decimal"
                optional
              />
              <TextField
                id="hourlyCurrency"
                label="Hourly currency"
                value={profile.work.hourlyCurrency}
                onChange={(value) => patchWork('hourlyCurrency', value)}
                placeholder="USD"
                optional
              />
              <TextField
                id="paymentTerms"
                label="Payment terms"
                value={profile.work.paymentTerms}
                onChange={(value) => patchWork('paymentTerms', value)}
                placeholder="Net 15, Net 30, 50% upfront"
                optional
              />
            </FormGrid>
          </div>
        </section>

        <section className="form-section">
          <div className="form-section__head">
            <h2>Availability and remote setup</h2>
            <p>Useful for remote roles and freelance platforms that ask about time zones and capacity.</p>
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
              label="Earliest start date"
              type="month"
              value={profile.work.availableDate}
              onChange={(value) => patchWork('availableDate', value)}
              optional
            />
            <TextField
              id="relocationTimeline"
              label="Relocation timeline"
              value={profile.work.relocationTimeline}
              onChange={(value) => patchWork('relocationTimeline', value)}
              placeholder="Within 3 months of offer"
              optional
            />
            <TextField
              id="timeZone"
              label="Time zone"
              value={profile.work.timeZone}
              onChange={(value) => patchWork('timeZone', value)}
              placeholder="Asia/Kolkata (IST, UTC+5:30)"
              optional
            />
            <TextField
              id="hoursPerWeek"
              label="Hours available per week"
              type="number"
              value={profile.work.hoursPerWeek}
              onChange={(value) => patchWork('hoursPerWeek', value)}
              placeholder="40"
              inputMode="numeric"
              optional
            />
            <TextField
              id="overlapHours"
              label="Preferred working hours / overlap"
              value={profile.work.overlapHours}
              onChange={(value) => patchWork('overlapHours', value)}
              placeholder="09:00–13:00 IST overlap with CET"
              optional
            />
            <TextField
              id="responseTime"
              label="Typical response time"
              value={profile.work.responseTime}
              onChange={(value) => patchWork('responseTime', value)}
              placeholder="Within one business day"
              optional
            />
            <TextAreaField
              id="equipmentNotes"
              label="Equipment and internet"
              value={profile.work.equipmentNotes}
              onChange={(value) => patchWork('equipmentNotes', value)}
              rows={2}
              className="form-grid__full"
              placeholder="Dedicated workstation, 200 Mbps fibre, quiet space…"
              optional
              hint="Only fill this when a platform asks. Leave blank otherwise."
            />
          </FormGrid>
        </section>

        <Note title="You decide what gets shared.">
          Fieldnote will not fill voluntary diversity questions, government identifiers, passwords,
          payment details, or visa document numbers. Country authorisation is filled only into
          explicit authorisation questions.
        </Note>
      </div>
    </>
  );
}
