import type { Basics, Profile } from '../../shared/types';
import { profileStats } from '../../shared/profile';
import { ProfileVariants } from './ProfileVariants';
import {
  FormGrid,
  SectionHeader,
  TextAreaField,
  TextField,
} from '../components';

interface Props {
  profile: Profile;
  update: (updater: (profile: Profile) => Profile) => void;
  onDelete: () => void;
}

export function ProfileSection({ profile, update, onDelete }: Props) {
  const stats = profileStats(profile);
  const basics = profile.basics;
  const address = basics.address;
  const hometown = basics.hometown;

  function patchBasics<K extends keyof Basics>(key: K, value: Basics[K]) {
    update((current) => ({
      ...current,
      basics: { ...current.basics, [key]: value },
    }));
  }

  function patchAddress(key: keyof Basics['address'], value: string) {
    update((current) => ({
      ...current,
      basics: {
        ...current.basics,
        address: { ...current.basics.address, [key]: value },
      },
    }));
  }

  function patchHometown(key: keyof Basics['hometown'], value: string) {
    update((current) => ({
      ...current,
      basics: {
        ...current.basics,
        hometown: { ...current.basics.hometown, [key]: value },
      },
    }));
  }

  return (
    <>
      <SectionHeader
        title="Profile"
        description="The facts that open most doors: who you are, how to reach you, and the short version of your professional story."
        action={
          <div className="strength">
            <div className="strength__top">
              <span className="strength__value">{stats.completeness}%</span>
              <span className="strength__label">complete</span>
            </div>
            <div
              className="strength__bar"
              role="progressbar"
              aria-label="Profile completeness"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={stats.completeness}
            >
              <span style={{ width: `${stats.completeness}%` }} />
            </div>
          </div>
        }
      />

      <div className="section-stack">
        <section className="form-section">
          <div className="form-section__head">
            <h2>Name</h2>
            <p>Use the name on your legal documents. Preferred names help where a form asks for one.</p>
          </div>
          <FormGrid>
            <TextField
              id="firstName"
              label="First name"
              value={basics.firstName}
              onChange={(value) => patchBasics('firstName', value)}
              autoComplete="given-name"
              placeholder="Mohit"
            />
            <TextField
              id="lastName"
              label="Last name"
              value={basics.lastName}
              onChange={(value) => patchBasics('lastName', value)}
              autoComplete="family-name"
              placeholder="Koley"
            />
            <TextField
              id="middleName"
              label="Middle name"
              value={basics.middleName}
              onChange={(value) => patchBasics('middleName', value)}
              autoComplete="additional-name"
              optional
            />
            <TextField
              id="preferredName"
              label="Preferred name"
              value={basics.preferredName}
              onChange={(value) => patchBasics('preferredName', value)}
              autoComplete="nickname"
              placeholder="What people call you"
              optional
            />
            <TextField
              id="pronouns"
              label="Pronouns"
              value={basics.pronouns}
              onChange={(value) => patchBasics('pronouns', value)}
              placeholder="she/her, he/him, they/them"
              optional
            />
          </FormGrid>
        </section>

        <section className="form-section">
          <div className="form-section__head">
            <h2>Contact</h2>
            <p>The details that need to be right on every application.</p>
          </div>
          <FormGrid>
            <TextField
              id="email"
              label="Email address"
              type="email"
              value={basics.email}
              onChange={(value) => patchBasics('email', value)}
              autoComplete="email"
              placeholder="you@example.com"
            />
            <TextField
              id="phoneCountry"
              label="Phone country code"
              value={basics.phoneCountry}
              onChange={(value) => patchBasics('phoneCountry', value)}
              placeholder="+91"
              inputMode="tel"
              optional
            />
            <TextField
              id="phone"
              label="Phone number"
              type="tel"
              value={basics.phone}
              onChange={(value) => patchBasics('phone', value)}
              autoComplete="tel"
              placeholder="98765 43210"
              inputMode="tel"
            />
          </FormGrid>
        </section>

        <section className="form-section">
          <div className="form-section__head">
            <h2>Location</h2>
            <p>
              Keep both places on file. Current location fills ordinary address fields.
              Hometown only fills fields that explicitly ask for a hometown, permanent
              address, or native place.
            </p>
          </div>

          <div className="address-group">
            <div className="address-group__head">
              <div>
                <h3>Current location</h3>
                <p>Where you live now. This is the default for address and city fields.</p>
              </div>
            </div>
            <FormGrid>
              <TextField
                id="currentAddress1"
                label="Street address"
                value={address.line1}
                onChange={(value) => patchAddress('line1', value)}
                autoComplete="address-line1"
                placeholder="Flat / house, street"
                className="form-grid__full"
                optional
              />
              <TextField
                id="currentAddress2"
                label="Address line 2"
                value={address.line2}
                onChange={(value) => patchAddress('line2', value)}
                autoComplete="address-line2"
                placeholder="Apartment, suite, unit"
                className="form-grid__full"
                optional
              />
              <TextField
                id="currentCity"
                label="City"
                value={address.city}
                onChange={(value) => patchAddress('city', value)}
                autoComplete="address-level2"
                placeholder="Mumbai"
              />
              <TextField
                id="currentState"
                label="State or province"
                value={address.state}
                onChange={(value) => patchAddress('state', value)}
                autoComplete="address-level1"
                placeholder="Maharashtra"
              />
              <TextField
                id="currentPostalCode"
                label="Postal code"
                value={address.postalCode}
                onChange={(value) => patchAddress('postalCode', value)}
                autoComplete="postal-code"
                placeholder="400001"
                optional
              />
              <TextField
                id="currentCountry"
                label="Country"
                value={address.country}
                onChange={(value) => patchAddress('country', value)}
                autoComplete="country-name"
                placeholder="India"
              />
            </FormGrid>
          </div>

          <div className="address-group">
            <div className="address-group__head">
              <div>
                <h3>Hometown</h3>
                <p>
                  Your home town or permanent address. Leave it blank if you would rather
                  not store it.
                </p>
              </div>
              <span className="address-group__tag">Optional</span>
            </div>
            <FormGrid>
              <TextField
                id="hometownAddress1"
                label="Street address"
                value={hometown.line1}
                onChange={(value) => patchHometown('line1', value)}
                placeholder="Flat / house, street"
                className="form-grid__full"
                autoComplete="off"
              />
              <TextField
                id="hometownAddress2"
                label="Address line 2"
                value={hometown.line2}
                onChange={(value) => patchHometown('line2', value)}
                placeholder="Apartment, suite, unit"
                className="form-grid__full"
                autoComplete="off"
              />
              <TextField
                id="hometownCity"
                label="City or town"
                value={hometown.city}
                onChange={(value) => patchHometown('city', value)}
                placeholder="Kolkata"
                autoComplete="off"
              />
              <TextField
                id="hometownState"
                label="State or province"
                value={hometown.state}
                onChange={(value) => patchHometown('state', value)}
                placeholder="West Bengal"
                autoComplete="off"
              />
              <TextField
                id="hometownPostalCode"
                label="Postal code"
                value={hometown.postalCode}
                onChange={(value) => patchHometown('postalCode', value)}
                placeholder="700001"
                autoComplete="off"
              />
              <TextField
                id="hometownCountry"
                label="Country"
                value={hometown.country}
                onChange={(value) => patchHometown('country', value)}
                placeholder="India"
                autoComplete="off"
              />
            </FormGrid>
          </div>
        </section>

        <section className="form-section">
          <div className="form-section__head">
            <h2>Professional story</h2>
            <p>One clear line and a few honest sentences. These fill headline and summary fields.</p>
          </div>
          <FormGrid>
            <TextField
              id="headline"
              label="Professional headline"
              value={basics.headline}
              onChange={(value) => patchBasics('headline', value)}
              placeholder="Product designer building calm, useful software"
              className="form-grid__full"
            />
            <TextAreaField
              id="summary"
              label="Professional summary"
              value={basics.summary}
              onChange={(value) => patchBasics('summary', value)}
              placeholder="A short introduction to your experience, strengths, and what you want to do next."
              rows={6}
              className="form-grid__full"
              hint="Aim for 3–5 sentences. Long cover-letter answers are better saved under Answers."
            />
          </FormGrid>
        </section>

        <ProfileVariants profile={profile} update={update} />

        <section className="form-section">
          <div className="form-section__head">
            <h2>Optional details</h2>
            <p>Only add these if you are comfortable having them filled into application forms.</p>
          </div>
          <FormGrid>
            <TextField
              id="dateOfBirth"
              label="Date of birth"
              type="date"
              value={basics.dateOfBirth}
              onChange={(value) => patchBasics('dateOfBirth', value)}
              optional
            />
            <TextField
              id="nationality"
              label="Nationality"
              value={basics.nationality}
              onChange={(value) => patchBasics('nationality', value)}
              placeholder="Indian"
              optional
            />
          </FormGrid>
        </section>

        <section className="form-section data-section">
          <div className="form-section__head">
            <h2>Your data</h2>
            <p>
              Your record is stored in Chrome Sync. Fieldnote does not send it anywhere. Export a
              backup before clearing this browser.
            </p>
          </div>
          <button type="button" className="fn-button fn-button--danger" onClick={onDelete}>
            Delete career record
          </button>
        </section>
      </div>
    </>
  );
}
