import { newProfessionalProfile } from '../../shared/defaults';
import type { ProfessionalProfile, Profile } from '../../shared/types';
import {
  AddButton,
  FormGrid,
  RecordHeading,
  SelectField,
  TextAreaField,
  TextField,
} from '../components';

interface Props {
  profile: Profile;
  update: (updater: (profile: Profile) => Profile) => void;
}

export function ProfileVariants({ profile, update }: Props) {
  function addVariant() {
    update((current) => {
      const variant = newProfessionalProfile();
      return {
        ...current,
        professionalProfiles: [variant, ...current.professionalProfiles],
        activeProfileId: current.activeProfileId || variant.id,
      };
    });
  }

  function patchVariant(id: string, patch: Partial<ProfessionalProfile>) {
    update((current) => ({
      ...current,
      professionalProfiles: current.professionalProfiles.map((variant) =>
        variant.id === id ? { ...variant, ...patch } : variant,
      ),
    }));
  }

  function removeVariant(index: number) {
    const variant = profile.professionalProfiles[index];
    if (variant && (variant.label || variant.headline || variant.summary)) {
      if (!window.confirm(`Remove the ${variant.label || 'professional'} profile variant?`)) return;
    }
    update((current) => {
      const next = current.professionalProfiles.filter((_, currentIndex) => currentIndex !== index);
      return {
        ...current,
        professionalProfiles: next,
        activeProfileId:
          current.activeProfileId === variant?.id ? '' : current.activeProfileId,
      };
    });
  }

  function moveVariant(index: number, direction: -1 | 1) {
    update((current) => {
      const next = [...current.professionalProfiles];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...current, professionalProfiles: next };
    });
  }

  return (
    <section className="form-section">
      <div className="form-section__head form-section__head--row">
        <div>
          <h2>Professional profiles</h2>
          <p>
            Alternate headlines and pitches for different job families. The profile selected here
            supplies headline, summary, and pitch fields during autofill.
          </p>
        </div>
        <AddButton onClick={addVariant}>Add profile</AddButton>
      </div>

      {profile.professionalProfiles.length === 0 ? (
        <p className="profile-variants__empty">
          One base headline and summary is enough to start. Add variants when you target different
          roles or freelance niches.
        </p>
      ) : (
        <>
          <SelectField
            id="activeProfileId"
            label="Profile used for autofill"
            value={profile.activeProfileId}
            onChange={(value) => update((current) => ({ ...current, activeProfileId: value }))}
            options={profile.professionalProfiles.map((variant) => ({
              value: variant.id,
              label: variant.label || variant.headline || 'Untitled profile',
            }))}
            placeholder="Use base headline and summary"
            hint="The selected variant does not change your legal name or contact details."
          />

          <div className="record-list profile-variants__list">
            {profile.professionalProfiles.map((variant, index) => (
              <section className="record-block" key={variant.id}>
                <RecordHeading
                  index={index}
                  title="Profile"
                  subtitle={[variant.label, variant.targetRoles].filter(Boolean).join(' · ')}
                  onMoveUp={() => moveVariant(index, -1)}
                  onMoveDown={() => moveVariant(index, 1)}
                  onRemove={() => removeVariant(index)}
                  canMoveUp={index > 0}
                  canMoveDown={index < profile.professionalProfiles.length - 1}
                />
                <FormGrid>
                  <TextField
                    id={`variant-label-${variant.id}`}
                    label="Profile label"
                    value={variant.label}
                    onChange={(value) => patchVariant(variant.id, { label: value })}
                    placeholder="Android engineer"
                  />
                  <TextField
                    id={`variant-roles-${variant.id}`}
                    label="Target roles"
                    value={variant.targetRoles}
                    onChange={(value) => patchVariant(variant.id, { targetRoles: value })}
                    placeholder="Android Engineer, Mobile Engineer, Kotlin Developer"
                    optional
                    hint="Separate roles with commas."
                  />
                  <TextField
                    id={`variant-headline-${variant.id}`}
                    label="Headline"
                    value={variant.headline}
                    onChange={(value) => patchVariant(variant.id, { headline: value })}
                    placeholder="Android engineer building Kotlin products and ML features"
                    className="form-grid__full"
                  />
                  <TextAreaField
                    id={`variant-summary-${variant.id}`}
                    label="Summary"
                    value={variant.summary}
                    onChange={(value) => patchVariant(variant.id, { summary: value })}
                    placeholder="A profile-specific introduction."
                    rows={4}
                    className="form-grid__full"
                    optional
                  />
                  <TextAreaField
                    id={`variant-short-${variant.id}`}
                    label="Short pitch"
                    value={variant.pitchShort}
                    onChange={(value) => patchVariant(variant.id, { pitchShort: value })}
                    placeholder="One or two sentences for an intro field."
                    rows={2}
                    className="form-grid__full"
                    optional
                  />
                  <TextAreaField
                    id={`variant-medium-${variant.id}`}
                    label="Medium pitch"
                    value={variant.pitchMedium}
                    onChange={(value) => patchVariant(variant.id, { pitchMedium: value })}
                    placeholder="A short paragraph for an application question."
                    rows={3}
                    className="form-grid__full"
                    optional
                  />
                  <TextAreaField
                    id={`variant-long-${variant.id}`}
                    label="Long pitch"
                    value={variant.pitchLong}
                    onChange={(value) => patchVariant(variant.id, { pitchLong: value })}
                    placeholder="A detailed introduction or proposal opener."
                    rows={5}
                    className="form-grid__full"
                    optional
                  />
                </FormGrid>
              </section>
            ))}
          </div>
        </>
      )}

      {profile.professionalProfiles.length === 0 && (
        <div className="section-tail">
          <AddButton onClick={addVariant}>Add your first profile variant</AddButton>
        </div>
      )}
    </section>
  );
}
