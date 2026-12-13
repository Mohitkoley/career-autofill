import { newService } from '../../shared/defaults';
import type { Profile, Service } from '../../shared/types';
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

export function FreelanceSection({ profile, update }: Props) {
  function youLabel(): string {
    return (
      profile.team.members.find((member) => member.isYou)?.name ||
      profile.basics.firstName ||
      'Your name'
    );
  }

  function addService() {
    update((current) => {
      const service = newService();
      if (current.team.enabled) {
        service.ownership = 'team';
        service.addedBy = youLabel();
      }
      return { ...current, services: [service, ...current.services] };
    });
  }

  function patchService(id: string, patch: Partial<Service>) {
    update((current) => ({
      ...current,
      services: current.services.map((service) =>
        service.id === id ? { ...service, ...patch } : service,
      ),
    }));
  }

  function removeService(index: number) {
    const service = profile.services[index];
    if (service && (service.name || service.description)) {
      if (!window.confirm(`Remove ${service.name || 'this service package'}?`)) return;
    }
    update((current) => ({
      ...current,
      services: current.services.filter((_, currentIndex) => currentIndex !== index),
    }));
  }

  function moveService(index: number, direction: -1 | 1) {
    update((current) => {
      const next = [...current.services];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...current, services: next };
    });
  }

  return (
    <>
      <SectionHeader
        title="Freelance services"
        description="Packaged offers for freelance profiles and proposal forms. Put your lead offer first; repeated service forms map to successive packages."
        action={<AddButton onClick={addService}>Add service</AddButton>}
      />

      <div className="record-list">
        {profile.services.length === 0 ? (
          <EmptyRecord
            title="No service packages yet"
            body="A service package is a clear offer: what the client gets, how long it takes, and what it costs. Add one for each thing you sell."
            action={<AddButton onClick={addService}>Add your first service</AddButton>}
          />
        ) : (
          profile.services.map((service, index) => (
            <section className="record-block" key={service.id}>
              <RecordHeading
                index={index}
                title="Service"
                subtitle={[
                  service.ownership === 'team' ? 'Team' : 'Personal',
                  service.name,
                  service.price && `${service.currency} ${service.price}`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
                onMoveUp={() => moveService(index, -1)}
                onMoveDown={() => moveService(index, 1)}
                onRemove={() => removeService(index)}
                canMoveUp={index > 0}
                canMoveDown={index < profile.services.length - 1}
              />
              <FormGrid>
                <SelectField
                  id={`service-ownership-${service.id}`}
                  label="Library"
                  value={service.ownership}
                  onChange={(value) =>
                    patchService(service.id, {
                      ownership: value === 'team' ? 'team' : 'personal',
                    })
                  }
                  options={[
                    { value: 'personal', label: 'Personal — stays on this browser' },
                    { value: 'team', label: 'Team — included in team pack' },
                  ]}
                  hint={
                    profile.team.enabled
                      ? 'Team services sync when you export a pack for your studio.'
                      : 'Turn on Team studio to share these with a teammate.'
                  }
                />
                <TextField
                  id={`service-added-by-${service.id}`}
                  label="Added or updated by"
                  value={service.addedBy}
                  onChange={(value) => patchService(service.id, { addedBy: value })}
                  placeholder={youLabel()}
                  optional
                />
                <TextField
                  id={`service-name-${service.id}`}
                  label="Service or package name"
                  value={service.name}
                  onChange={(value) => patchService(service.id, { name: value })}
                  placeholder="Android app launch sprint"
                />
                <TextField
                  id={`service-price-${service.id}`}
                  label="Starting price"
                  value={service.price}
                  onChange={(value) => patchService(service.id, { price: value })}
                  placeholder="3000"
                  inputMode="decimal"
                />
                <TextField
                  id={`service-currency-${service.id}`}
                  label="Currency"
                  value={service.currency}
                  onChange={(value) => patchService(service.id, { currency: value })}
                  placeholder="USD"
                  optional
                />
                <TextField
                  id={`service-turnaround-${service.id}`}
                  label="Turnaround"
                  value={service.turnaround}
                  onChange={(value) => patchService(service.id, { turnaround: value })}
                  placeholder="2–3 weeks"
                  optional
                />
                <TextField
                  id={`service-revisions-${service.id}`}
                  label="Revisions"
                  value={service.revisions}
                  onChange={(value) => patchService(service.id, { revisions: value })}
                  placeholder="Two rounds"
                  optional
                />
                <TextField
                  id={`service-client-${service.id}`}
                  label="Ideal client"
                  value={service.idealClient}
                  onChange={(value) => patchService(service.id, { idealClient: value })}
                  placeholder="Seed-stage fintech teams"
                  optional
                />
                <TextAreaField
                  id={`service-description-${service.id}`}
                  label="Service description"
                  value={service.description}
                  onChange={(value) => patchService(service.id, { description: value })}
                  placeholder="What the engagement is, who it is for, and the outcome."
                  rows={4}
                  className="form-grid__full"
                />
                <TextAreaField
                  id={`service-deliverables-${service.id}`}
                  label="Deliverables"
                  value={service.deliverables}
                  onChange={(value) => patchService(service.id, { deliverables: value })}
                  placeholder="One line per deliverable: UX audit, clickable prototype, handoff files…"
                  rows={4}
                  className="form-grid__full"
                  optional
                />
                <TextAreaField
                  id={`service-addons-${service.id}`}
                  label="Add-ons"
                  value={service.addOns}
                  onChange={(value) => patchService(service.id, { addOns: value })}
                  placeholder="Extra screens, usability testing, retainer support…"
                  rows={3}
                  className="form-grid__full"
                  optional
                />
                <TextField
                  id={`service-tools-${service.id}`}
                  label="Tools used"
                  value={service.tools}
                  onChange={(value) => patchService(service.id, { tools: value })}
                  placeholder="Kotlin, Jetpack Compose, Figma"
                  optional
                />
                <TextField
                  id={`service-portfolio-${service.id}`}
                  label="Portfolio URL"
                  type="url"
                  value={service.portfolioUrl}
                  onChange={(value) => patchService(service.id, { portfolioUrl: value })}
                  placeholder="https://…"
                  optional
                />
              </FormGrid>
            </section>
          ))
        )}
      </div>

      {profile.services.length > 0 && (
        <div className="section-tail">
          <AddButton onClick={addService}>Add another service</AddButton>
        </div>
      )}

      <div className="section-tail">
        <Note title="Team library.">
          Mark studio offers as <strong>Team</strong> so they export with your team pack. Personal
          packages stay on this browser only.
        </Note>
        <Note title="Rates live in Eligibility.">
          Hourly rate, minimum project size, payment terms, time zone, and availability are stored
          once under Eligibility and reused across all service packages.
        </Note>
      </div>
    </>
  );
}
