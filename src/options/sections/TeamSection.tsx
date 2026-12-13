import { useRef, useState } from 'react';
import {
  brainovatechTeamSeed,
  newTeamMember,
} from '../../shared/defaults';
import { teamIsReady } from '../../shared/profile';
import {
  buildTeamPack,
  mergeTeamPack,
  parseTeamPack,
  summarizeTeamPackMerge,
} from '../../shared/teamPack';
import type { Profile, Team, TeamMember } from '../../shared/types';
import {
  AddButton,
  EmptyRecord,
  FormGrid,
  Note,
  RecordHeading,
  SectionHeader,
  TextAreaField,
  TextField,
} from '../components';

interface Props {
  profile: Profile;
  update: (updater: (profile: Profile) => Profile) => void;
  onNotice: (message: string) => void;
  onError: (message: string) => void;
}

function downloadTeamPack(profile: Profile): void {
  const pack = buildTeamPack(profile);
  const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const slug = (pack.team.name || 'team').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const date = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `fieldnote-${slug || 'team'}-pack-${date}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function TeamSection({ profile, update, onNotice, onError }: Props) {
  const packInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const team = profile.team;
  const ready = teamIsReady(team);
  const sharedProjects = profile.projects.filter((project) => project.ownership === 'team').length;
  const teamApplications = profile.applications.filter((application) => application.scope === 'team')
    .length;

  function patchTeam(patch: Partial<Team>) {
    update((current) => ({
      ...current,
      team: { ...current.team, ...patch },
    }));
  }

  function patchMember(id: string, patch: Partial<TeamMember>) {
    update((current) => ({
      ...current,
      team: {
        ...current.team,
        members: current.team.members.map((member) =>
          member.id === id ? { ...member, ...patch } : member,
        ),
      },
    }));
  }

  function addMember() {
    update((current) => ({
      ...current,
      team: {
        ...current.team,
        members: [...current.team.members, newTeamMember()],
        teamSize:
          current.team.teamSize ||
          String(current.team.members.length + 1),
      },
    }));
  }

  function removeMember(index: number) {
    const member = team.members[index];
    if (member && (member.name || member.role)) {
      if (!window.confirm(`Remove ${member.name || 'this teammate'} from the studio roster?`)) {
        return;
      }
    }
    update((current) => {
      const members = current.team.members.filter((_, currentIndex) => currentIndex !== index);
      return {
        ...current,
        team: {
          ...current.team,
          members,
          teamSize: members.length ? String(members.length) : current.team.teamSize,
        },
      };
    });
  }

  function moveMember(index: number, direction: -1 | 1) {
    update((current) => {
      const next = [...current.team.members];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...current, team: { ...current.team, members: next } };
    });
  }

  function seedBrainovatech() {
    const youName = [profile.basics.firstName, profile.basics.lastName].filter(Boolean).join(' ');
    const seed = brainovatechTeamSeed({
      name: youName || undefined,
      email: profile.basics.email || undefined,
      role: profile.work.currentTitle || 'App developer',
    });
    if (team.name.trim() && team.name.trim().toLowerCase() !== 'brainovatech') {
      if (
        !window.confirm(
          `Replace the current studio identity (${team.name}) with the Brainovatech starter? Members you already added are kept only if you cancel.`,
        )
      ) {
        return;
      }
    }
    update((current) => ({
      ...current,
      team: {
        ...seed,
        website: current.team.website || seed.website,
        email: current.team.email || current.basics.email || seed.email,
        phone: current.team.phone || current.basics.phone || seed.phone,
        location:
          current.team.location ||
          [current.basics.address.city, current.basics.address.country].filter(Boolean).join(', ') ||
          seed.location,
        timeZone: current.team.timeZone || current.work.timeZone || seed.timeZone,
        portfolioUrl: current.team.portfolioUrl || current.links.portfolio || seed.portfolioUrl,
        githubOrg: current.team.githubOrg || current.links.github || seed.githubOrg,
        members:
          current.team.members.some((member) => member.name.trim()) &&
          current.team.name.trim().toLowerCase() === 'brainovatech'
            ? current.team.members
            : seed.members.map((member, index) =>
                index === 0
                  ? {
                      ...member,
                      name: youName || member.name,
                      email: current.basics.email || member.email,
                      role: current.work.currentTitle || member.role,
                    }
                  : member,
              ),
      },
      work: {
        ...current.work,
        currentCompany: current.work.currentCompany || 'Brainovatech',
      },
    }));
    onNotice(
      'Brainovatech studio starter loaded. Add your friend’s name, mark shared projects as Team, then export a team pack.',
    );
  }

  async function handlePackImport(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 1_000_000) {
      onError('That file is too large to be a Fieldnote team pack.');
      return;
    }
    setBusy(true);
    try {
      const parsed: unknown = JSON.parse(await file.text());
      const pack = parseTeamPack(parsed);
      const result = mergeTeamPack(profile, pack);
      update(() => result.profile);
      onNotice(summarizeTeamPackMerge(result));
      onError('');
    } catch (failure) {
      onError(
        failure instanceof Error ? failure.message : 'That team pack could not be read.',
      );
    } finally {
      setBusy(false);
    }
  }

  function handleExport() {
    if (!ready) {
      onError('Add a studio name before exporting a team pack.');
      return;
    }
    downloadTeamPack(profile);
    onNotice(
      `Exported ${team.name} pack with ${sharedProjects} shared project${sharedProjects === 1 ? '' : 's'}. Send the JSON to your teammate — they import it under Team.`,
    );
  }

  return (
    <>
      <SectionHeader
        title="Team studio"
        description="Hunt freelance and project work together under one company identity. Shared projects, services, and proposal answers travel in a team pack you pass back and forth — no server, no account."
      />

      <section className="form-section team-hero">
        <div className="form-section__head form-section__head--row">
          <div>
            <h2>{ready ? team.name : 'Shared studio identity'}</h2>
            <p>
              Turn this on when you and a teammate apply as one shop. Your personal name still fills
              contact fields; company name, website, pitches, and team projects lead when the popup
              is set to fill as the studio.
            </p>
          </div>
          <label className="team-toggle">
            <input
              type="checkbox"
              checked={team.enabled}
              onChange={(event) => patchTeam({ enabled: event.target.checked })}
            />
            <span>{team.enabled ? 'Studio on' : 'Studio off'}</span>
          </label>
        </div>

        <div className="team-actions">
          <button type="button" className="fn-button fn-button--secondary" onClick={seedBrainovatech}>
            Start with Brainovatech
          </button>
          <button
            type="button"
            className="fn-button fn-button--quiet"
            onClick={handleExport}
            disabled={!ready || busy}
          >
            Export team pack
          </button>
          <button
            type="button"
            className="fn-button fn-button--quiet"
            onClick={() => packInput.current?.click()}
            disabled={busy}
          >
            Import / merge pack
          </button>
          <input
            ref={packInput}
            type="file"
            accept="application/json,.json"
            className="fn-visually-hidden"
            tabIndex={-1}
            aria-label="Import team pack"
            onChange={(event) => void handlePackImport(event)}
          />
        </div>

        <div className="team-stats" aria-label="Shared library counts">
          <span>
            <strong>{sharedProjects}</strong> shared projects
          </span>
          <span>
            <strong>{profile.services.length}</strong> services
          </span>
          <span>
            <strong>{teamApplications}</strong> team applications
          </span>
          <span>
            <strong>{team.members.filter((member) => member.name.trim()).length}</strong> members
          </span>
        </div>
      </section>

      {team.enabled && (
        <>
          <section className="form-section">
            <div className="form-section__head">
              <h2>Company details</h2>
              <p>These values fill business-name, company-about, and related freelance fields.</p>
            </div>
            <FormGrid>
              <TextField
                id="team-name"
                label="Studio or company name"
                value={team.name}
                onChange={(value) => patchTeam({ name: value })}
                placeholder="Brainovatech"
              />
              <TextField
                id="team-legal"
                label="Legal / trading name"
                value={team.legalName}
                onChange={(value) => patchTeam({ legalName: value })}
                placeholder="Brainovatech"
                optional
              />
              <TextField
                id="team-tagline"
                label="Tagline"
                value={team.tagline}
                onChange={(value) => patchTeam({ tagline: value })}
                placeholder="App studio for Android, iOS, and cross-platform builds"
                className="form-grid__full"
                optional
              />
              <TextAreaField
                id="team-about"
                label="About the studio"
                value={team.about}
                onChange={(value) => patchTeam({ about: value })}
                placeholder="Who you are as a company, who you work with, and what you ship."
                rows={4}
                className="form-grid__full"
                optional
              />
              <TextAreaField
                id="team-opener"
                label="Proposal opener"
                value={team.proposalOpener}
                onChange={(value) => patchTeam({ proposalOpener: value })}
                placeholder="The first paragraph you paste into client pitches."
                rows={4}
                className="form-grid__full"
                optional
              />
              <TextField
                id="team-email"
                label="Studio email"
                type="email"
                value={team.email}
                onChange={(value) => patchTeam({ email: value })}
                placeholder="hello@brainovatech.com"
                optional
              />
              <TextField
                id="team-phone"
                label="Studio phone"
                type="tel"
                value={team.phone}
                onChange={(value) => patchTeam({ phone: value })}
                optional
              />
              <TextField
                id="team-website"
                label="Website"
                type="url"
                value={team.website}
                onChange={(value) => patchTeam({ website: value })}
                placeholder="https://brainovatech.com"
                optional
              />
              <TextField
                id="team-portfolio"
                label="Portfolio URL"
                type="url"
                value={team.portfolioUrl}
                onChange={(value) => patchTeam({ portfolioUrl: value })}
                optional
              />
              <TextField
                id="team-github"
                label="GitHub org or studio profile"
                type="url"
                value={team.githubOrg}
                onChange={(value) => patchTeam({ githubOrg: value })}
                optional
              />
              <TextField
                id="team-location"
                label="Studio location"
                value={team.location}
                onChange={(value) => patchTeam({ location: value })}
                placeholder="Remote · India"
                optional
              />
              <TextField
                id="team-timezone"
                label="Time zone"
                value={team.timeZone}
                onChange={(value) => patchTeam({ timeZone: value })}
                placeholder="Asia/Kolkata"
                optional
              />
              <TextField
                id="team-size"
                label="Team size"
                value={team.teamSize}
                onChange={(value) => patchTeam({ teamSize: value })}
                placeholder="2"
                inputMode="numeric"
                optional
              />
              <TextField
                id="team-founded"
                label="Founded"
                value={team.foundedYear}
                onChange={(value) => patchTeam({ foundedYear: value })}
                placeholder="2024"
                optional
              />
              <TextAreaField
                id="team-capabilities"
                label="Capabilities"
                value={team.capabilities}
                onChange={(value) => patchTeam({ capabilities: value })}
                placeholder="Android, Kotlin, iOS, Swift, React Native…"
                rows={3}
                className="form-grid__full"
                optional
                hint="Comma-separated is fine. Used for capability and services-offered fields."
              />
              <TextAreaField
                id="team-availability"
                label="Availability note"
                value={team.availabilityNote}
                onChange={(value) => patchTeam({ availabilityNote: value })}
                placeholder="Available for project work. Overlap hours by arrangement."
                rows={2}
                className="form-grid__full"
                optional
              />
            </FormGrid>
          </section>

          <section className="form-section">
            <div className="form-section__head form-section__head--row">
              <div>
                <h2>People on the roster</h2>
                <p>
                  Used when a form asks who is on the team. Mark yourself so exports label who last
                  updated a shared project.
                </p>
              </div>
              <AddButton onClick={addMember}>Add person</AddButton>
            </div>

            {team.members.length === 0 ? (
              <EmptyRecord
                title="No teammates listed"
                body="Add yourself and your friend so proposal forms can introduce the studio roster."
                action={<AddButton onClick={addMember}>Add first person</AddButton>}
              />
            ) : (
              <div className="record-list">
                {team.members.map((member, index) => (
                  <section className="record-block" key={member.id}>
                    <RecordHeading
                      index={index}
                      title="Member"
                      subtitle={[member.name, member.role].filter(Boolean).join(' · ')}
                      onMoveUp={() => moveMember(index, -1)}
                      onMoveDown={() => moveMember(index, 1)}
                      onRemove={() => removeMember(index)}
                      canMoveUp={index > 0}
                      canMoveDown={index < team.members.length - 1}
                    />
                    <FormGrid>
                      <TextField
                        id={`member-name-${member.id}`}
                        label="Name"
                        value={member.name}
                        onChange={(value) => patchMember(member.id, { name: value })}
                        placeholder="Mohit"
                      />
                      <TextField
                        id={`member-role-${member.id}`}
                        label="Role"
                        value={member.role}
                        onChange={(value) => patchMember(member.id, { role: value })}
                        placeholder="App developer"
                      />
                      <TextField
                        id={`member-specialty-${member.id}`}
                        label="Specialty"
                        value={member.specialty}
                        onChange={(value) => patchMember(member.id, { specialty: value })}
                        placeholder="Android / Kotlin"
                        optional
                      />
                      <TextField
                        id={`member-email-${member.id}`}
                        label="Email"
                        type="email"
                        value={member.email}
                        onChange={(value) => patchMember(member.id, { email: value })}
                        optional
                      />
                      <label className="team-member-you form-grid__full">
                        <input
                          type="checkbox"
                          checked={member.isYou}
                          onChange={(event) => {
                            const checked = event.target.checked;
                            update((current) => ({
                              ...current,
                              team: {
                                ...current.team,
                                members: current.team.members.map((entry) => ({
                                  ...entry,
                                  isYou: entry.id === member.id ? checked : checked ? false : entry.isYou,
                                })),
                              },
                            }));
                          }}
                        />
                        <span>This is me on this browser</span>
                      </label>
                    </FormGrid>
                  </section>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <div className="section-tail">
        <Note title="How you and your friend stay in sync">
          1. Both load the extension. One person sets up Brainovatech under Team.
          <br />
          2. Mark portfolio pieces as <strong>Team</strong> in Projects (and tag who added them).
          <br />
          3. Export a team pack and send the JSON. Your friend imports it here — merge keeps both
          of your additions.
          <br />
          4. In the toolbar popup, choose <strong>Fill as Brainovatech</strong> when applying to
          freelance or project briefs under the studio name.
        </Note>
      </div>
    </>
  );
}
