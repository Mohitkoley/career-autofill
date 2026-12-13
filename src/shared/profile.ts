import type {
  Education,
  Experience,
  FillIdentity,
  LanguageSkill,
  ProfessionalProfile,
  Profile,
  ProfileStats,
  Project,
  Team,
} from './types';

export function formatLanguageSkill(entry: LanguageSkill): string {
  const parts = [entry.language.trim()].filter(Boolean);
  if (entry.cefr.trim()) parts.push(entry.cefr.trim());
  if (entry.testType.trim() && entry.testScore.trim()) {
    parts.push(`${entry.testType.trim()} ${entry.testScore.trim()}`);
  } else if (entry.testType.trim()) {
    parts.push(entry.testType.trim());
  } else if (entry.testScore.trim()) {
    parts.push(entry.testScore.trim());
  }
  return parts.join(' — ');
}

export function formatLanguages(entries: LanguageSkill[]): string {
  return entries.map(formatLanguageSkill).filter(Boolean).join(', ');
}

export function usableLanguages(profile: Profile): LanguageSkill[] {
  return profile.languages.filter((entry) => entry.language.trim());
}

export function fullName(profile: Profile): string {
  return [profile.basics.firstName, profile.basics.middleName, profile.basics.lastName]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(' ');
}

export function displayName(profile: Profile): string {
  return (
    profile.basics.preferredName.trim() ||
    profile.basics.firstName.trim() ||
    profile.basics.email.split('@')[0] ||
    'there'
  );
}

export function usableExperience(profile: Profile): Experience[] {
  return profile.experience.filter(
    (role) =>
      role.company.trim() ||
      role.title.trim() ||
      role.description.trim() ||
      role.startDate ||
      role.endDate ||
      role.location.trim(),
  );
}

export function usableEducation(profile: Profile): Education[] {
  return profile.education.filter(
    (entry) =>
      entry.school.trim() ||
      entry.level.trim() ||
      entry.degree.trim() ||
      entry.fieldOfStudy.trim() ||
      entry.description.trim() ||
      entry.startDate ||
      entry.endDate,
  );
}

export function usableCertifications(profile: Profile): Profile['certifications'] {
  return profile.certifications.filter(
    (entry) => entry.name.trim() || entry.issuer.trim() || entry.credentialId.trim() || entry.url.trim(),
  );
}

export function activeProfessionalProfile(profile: Profile): ProfessionalProfile | undefined {
  return profile.professionalProfiles.find((variant) => variant.id === profile.activeProfileId);
}

export function usableServices(profile: Profile): Profile['services'] {
  return profile.services.filter(
    (service) => service.name.trim() || service.description.trim() || service.deliverables.trim(),
  );
}

export function usableProjects(profile: Profile): Project[] {
  return profile.projects.filter(
    (project) =>
      project.title.trim() ||
      project.roles.trim() ||
      project.client.trim() ||
      project.year.trim() ||
      project.url.trim() ||
      project.description.trim(),
  );
}

export function teamProjects(profile: Profile): Project[] {
  return usableProjects(profile).filter((project) => project.ownership === 'team');
}

export function teamIsReady(team: Team): boolean {
  return team.enabled && Boolean(team.name.trim());
}

export function teamRosterLine(team: Team): string {
  return team.members
    .map((member) => {
      const name = member.name.trim();
      if (!name) return '';
      const role = member.role.trim() || member.specialty.trim();
      return role ? `${name} (${role})` : name;
    })
    .filter(Boolean)
    .join(', ');
}

/**
 * Overlay company identity onto a copy of the profile for autofill.
 * Personal legal name stays intact; company, website, pitches, and team
 * projects lead when fillAs is company.
 */
export function profileForFill(profile: Profile, fillAs: FillIdentity = 'personal'): Profile {
  if (fillAs !== 'company' || !teamIsReady(profile.team)) {
    return profile;
  }

  const team = profile.team;
  const shared = teamProjects(profile);
  const personal = usableProjects(profile).filter((project) => project.ownership !== 'team');
  const projects = shared.length > 0 ? [...shared, ...personal] : profile.projects;
  const variant = activeProfessionalProfile(profile);
  const opener = team.proposalOpener.trim();
  const about = team.about.trim();
  const roster = teamRosterLine(team);

  return {
    ...profile,
    basics: {
      ...profile.basics,
      headline: team.tagline.trim() || profile.basics.headline,
      summary: about || profile.basics.summary,
      email: team.email.trim() || profile.basics.email,
      phone: team.phone.trim() || profile.basics.phone,
    },
    links: {
      ...profile.links,
      website: team.website.trim() || profile.links.website,
      portfolio: team.portfolioUrl.trim() || profile.links.portfolio,
      github: team.githubOrg.trim() || profile.links.github,
    },
    work: {
      ...profile.work,
      currentCompany: team.name.trim(),
      timeZone: team.timeZone.trim() || profile.work.timeZone,
    },
    projects,
    professionalProfiles: variant
      ? profile.professionalProfiles.map((entry) =>
          entry.id === variant.id
            ? {
                ...entry,
                headline: team.tagline.trim() || entry.headline,
                summary: about || entry.summary,
                pitchShort: opener || entry.pitchShort,
                pitchMedium: opener || entry.pitchMedium,
                pitchLong:
                  [opener, about, roster && `Team: ${roster}`, team.availabilityNote.trim()]
                    .filter(Boolean)
                    .join('\n\n') || entry.pitchLong,
              }
            : entry,
        )
      : profile.professionalProfiles,
  };
}

export function currentExperience(profile: Profile): Experience | undefined {
  const roles = usableExperience(profile);
  return roles.find((role) => role.current) ?? roles[0];
}

export function primaryEducation(profile: Profile): Education | undefined {
  return usableEducation(profile)[0];
}

export function currentCompany(profile: Profile): string {
  return profile.work.currentCompany.trim() || currentExperience(profile)?.company.trim() || '';
}

export function currentTitle(profile: Profile): string {
  return profile.work.currentTitle.trim() || currentExperience(profile)?.title.trim() || '';
}

export function hasCareerData(profile: Profile): boolean {
  const { basics } = profile;
  return Boolean(
    basics.firstName ||
      basics.lastName ||
      basics.email ||
      basics.phone ||
      basics.headline ||
      usableExperience(profile).length ||
      usableEducation(profile).length ||
      usableProjects(profile).length,
  );
}

export function profileStats(profile: Profile): ProfileStats {
  const checks: Array<{ done: boolean; missing: string }> = [
    { done: Boolean(profile.basics.firstName && profile.basics.lastName), missing: 'your name' },
    { done: Boolean(profile.basics.email), missing: 'an email address' },
    { done: Boolean(profile.basics.phone), missing: 'a phone number' },
    { done: Boolean(profile.basics.headline), missing: 'a professional headline' },
    { done: Boolean(profile.basics.summary), missing: 'a short summary' },
    { done: Boolean(profile.work.currentCompany || usableExperience(profile).length), missing: 'a current role' },
    { done: usableExperience(profile).length > 0, missing: 'work experience' },
    { done: usableEducation(profile).length > 0, missing: 'education' },
    { done: usableProjects(profile).length > 0, missing: 'a project' },
    { done: profile.skills.length > 0, missing: 'skills' },
    { done: profile.keywords.length > 0, missing: 'profile keywords' },
    { done: Boolean(profile.links.linkedin || profile.links.portfolio || profile.links.website), missing: 'a professional link' },
    { done: Boolean(profile.work.authorizedToWork), missing: 'work authorisation' },
    { done: Boolean(profile.basics.address.city && profile.basics.address.country), missing: 'your current location' },
    { done: Boolean(profile.basics.hometown.city && profile.basics.hometown.country), missing: 'your hometown' },
  ];

  const done = checks.filter((check) => check.done).length;
  const completeness = Math.round((done / checks.length) * 100);

  return {
    completeness,
    roles: usableExperience(profile).length,
    degrees: usableEducation(profile).length,
    projects: usableProjects(profile).length,
    skills: profile.skills.length,
    keywords: profile.keywords.length,
    certifications: usableCertifications(profile).length,
    services: usableServices(profile).length,
    applications: profile.applications.length,
    teamProjects: teamProjects(profile).length,
    teamMembers: profile.team.members.filter((member) => member.name.trim()).length,
    missing: checks.filter((check) => !check.done).map((check) => check.missing).slice(0, 3),
  };
}

export function formatMonth(value: string): string {
  if (!value) return '';
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) return value;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, 1);
  return new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric' }).format(date);
}

export function formatDateRange(start: string, end: string, current = false): string {
  const from = formatMonth(start);
  const to = current ? 'Present' : formatMonth(end);
  if (!from && !to) return '';
  if (!to) return from;
  if (!from) return to;
  return `${from} — ${to}`;
}
