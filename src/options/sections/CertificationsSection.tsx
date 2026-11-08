import { newCertification } from '../../shared/defaults';
import type { Certification, Profile } from '../../shared/types';
import {
  AddButton,
  EmptyRecord,
  FormGrid,
  RecordHeading,
  SectionHeader,
  TextField,
} from '../components';

interface Props {
  profile: Profile;
  update: (updater: (profile: Profile) => Profile) => void;
}

export function CertificationsSection({ profile, update }: Props) {
  function addCertification() {
    update((current) => ({
      ...current,
      certifications: [...current.certifications, newCertification()],
    }));
  }

  function patchCertification(id: string, patch: Partial<Certification>) {
    update((current) => ({
      ...current,
      certifications: current.certifications.map((entry) =>
        entry.id === id ? { ...entry, ...patch } : entry,
      ),
    }));
  }

  function removeCertification(index: number) {
    const entry = profile.certifications[index];
    if (entry && (entry.name || entry.issuer)) {
      const confirmed = window.confirm(`Remove ${entry.name || 'this certification'}?`);
      if (!confirmed) return;
    }
    update((current) => ({
      ...current,
      certifications: current.certifications.filter((_, currentIndex) => currentIndex !== index),
    }));
  }

  function moveCertification(index: number, direction: -1 | 1) {
    update((current) => {
      const next = [...current.certifications];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...current, certifications: next };
    });
  }

  return (
    <>
      <SectionHeader
        title="Certifications"
        description="Licences, credentials, and courses with a verifiable name. Add the issuer when the form asks for one."
        action={<AddButton onClick={addCertification}>Add certification</AddButton>}
      />

      <div className="record-list">
        {profile.certifications.length === 0 ? (
          <EmptyRecord
            title="No certifications yet"
            body="Degrees belong under Education. Use this for professional certifications, licences, and short credentials."
            action={<AddButton onClick={addCertification}>Add a certification</AddButton>}
          />
        ) : (
          profile.certifications.map((entry, index) => (
            <section className="record-block" key={entry.id}>
              <RecordHeading
                index={index}
                title="Certification"
                subtitle={[entry.name, entry.issuer].filter(Boolean).join(' · ')}
                onMoveUp={() => moveCertification(index, -1)}
                onMoveDown={() => moveCertification(index, 1)}
                onRemove={() => removeCertification(index)}
                canMoveUp={index > 0}
                canMoveDown={index < profile.certifications.length - 1}
              />
              <FormGrid>
                <TextField
                  id={`cert-name-${entry.id}`}
                  label="Certification name"
                  value={entry.name}
                  onChange={(value) => patchCertification(entry.id, { name: value })}
                  placeholder="AWS Certified Solutions Architect"
                />
                <TextField
                  id={`cert-issuer-${entry.id}`}
                  label="Issuer"
                  value={entry.issuer}
                  onChange={(value) => patchCertification(entry.id, { issuer: value })}
                  placeholder="Amazon Web Services"
                />
                <TextField
                  id={`cert-issued-${entry.id}`}
                  label="Issue date"
                  type="month"
                  value={entry.issueDate}
                  onChange={(value) => patchCertification(entry.id, { issueDate: value })}
                  optional
                />
                <TextField
                  id={`cert-expiry-${entry.id}`}
                  label="Expiry date"
                  type="month"
                  value={entry.expiryDate}
                  onChange={(value) => patchCertification(entry.id, { expiryDate: value })}
                  optional
                />
                <TextField
                  id={`cert-id-${entry.id}`}
                  label="Credential ID"
                  value={entry.credentialId}
                  onChange={(value) => patchCertification(entry.id, { credentialId: value })}
                  optional
                />
                <TextField
                  id={`cert-url-${entry.id}`}
                  label="Verification URL"
                  type="url"
                  value={entry.url}
                  onChange={(value) => patchCertification(entry.id, { url: value })}
                  placeholder="https://…"
                  optional
                />
              </FormGrid>
            </section>
          ))
        )}
      </div>

      {profile.certifications.length > 0 && (
        <div className="section-tail">
          <AddButton onClick={addCertification}>Add another certification</AddButton>
        </div>
      )}
    </>
  );
}
