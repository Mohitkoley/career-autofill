import { normalizeProfile, normalizeTeam } from './defaults';
import type {
  Application,
  ApplicationAnswer,
  Profile,
  Project,
  Service,
  Team,
} from './types';

export const TEAM_PACK_KIND = 'fieldnote-team-pack';
export const TEAM_PACK_SCHEMA_VERSION = 1;

export interface TeamPack {
  kind: typeof TEAM_PACK_KIND;
  schemaVersion: number;
  exportedAt: number;
  exportedBy: string;
  team: Team;
  projects: Project[];
  services: Service[];
  answers: ApplicationAnswer[];
  applications: Application[];
  skills: string[];
  keywords: string[];
}

export interface TeamPackMergeResult {
  profile: Profile;
  added: {
    projects: number;
    services: number;
    answers: number;
    applications: number;
    members: number;
    skills: number;
    keywords: number;
  };
  updated: {
    projects: number;
    services: number;
    answers: number;
    applications: number;
  };
}

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function projectKey(project: Project): string {
  return `${project.title.trim().toLowerCase()}::${project.client.trim().toLowerCase()}`;
}

function serviceKey(service: Service): string {
  return service.name.trim().toLowerCase();
}

function answerKey(answer: ApplicationAnswer): string {
  return `${answer.category}::${answer.keywords.trim().toLowerCase()}`;
}

function applicationKey(application: Application): string {
  return [
    application.company.trim().toLowerCase(),
    application.role.trim().toLowerCase(),
    application.url.trim().toLowerCase(),
  ].join('::');
}

function memberKey(name: string, email: string): string {
  return `${name.trim().toLowerCase()}::${email.trim().toLowerCase()}`;
}

function mergeUniqueStrings(current: string[], incoming: string[]): { next: string[]; added: number } {
  const seen = new Set(current.map((value) => value.toLowerCase()));
  const next = [...current];
  let added = 0;
  for (const value of incoming) {
    const trimmed = value.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    next.push(trimmed);
    added += 1;
  }
  return { next, added };
}

function preferNonEmpty(current: string, incoming: string): string {
  return incoming.trim() ? incoming : current;
}

function mergeTeamIdentity(current: Team, incoming: Team): { team: Team; membersAdded: number } {
  const byId = new Map(current.members.map((member) => [member.id, member]));
  const byIdentity = new Map(
    current.members.map((member) => [memberKey(member.name, member.email), member]),
  );
  let membersAdded = 0;
  const members = [...current.members];

  for (const member of incoming.members) {
    const existing =
      byId.get(member.id) ||
      (member.name.trim() ? byIdentity.get(memberKey(member.name, member.email)) : undefined);
    if (!existing) {
      members.push(member);
      membersAdded += 1;
      continue;
    }
    Object.assign(existing, {
      name: preferNonEmpty(existing.name, member.name),
      role: preferNonEmpty(existing.role, member.role),
      specialty: preferNonEmpty(existing.specialty, member.specialty),
      email: preferNonEmpty(existing.email, member.email),
      isYou: existing.isYou || member.isYou,
    });
  }

  const team: Team = {
    enabled: current.enabled || incoming.enabled,
    name: preferNonEmpty(current.name, incoming.name),
    legalName: preferNonEmpty(current.legalName, incoming.legalName),
    tagline: preferNonEmpty(current.tagline, incoming.tagline),
    about: preferNonEmpty(current.about, incoming.about),
    website: preferNonEmpty(current.website, incoming.website),
    email: preferNonEmpty(current.email, incoming.email),
    phone: preferNonEmpty(current.phone, incoming.phone),
    location: preferNonEmpty(current.location, incoming.location),
    timeZone: preferNonEmpty(current.timeZone, incoming.timeZone),
    foundedYear: preferNonEmpty(current.foundedYear, incoming.foundedYear),
    teamSize:
      preferNonEmpty(current.teamSize, incoming.teamSize) ||
      (members.length ? String(members.length) : ''),
    capabilities: preferNonEmpty(current.capabilities, incoming.capabilities),
    portfolioUrl: preferNonEmpty(current.portfolioUrl, incoming.portfolioUrl),
    githubOrg: preferNonEmpty(current.githubOrg, incoming.githubOrg),
    proposalOpener: preferNonEmpty(current.proposalOpener, incoming.proposalOpener),
    availabilityNote: preferNonEmpty(current.availabilityNote, incoming.availabilityNote),
    members,
  };

  return { team, membersAdded };
}

export function buildTeamPack(profile: Profile, exportedBy = ''): TeamPack {
  const normalized = normalizeProfile(profile);
  const you =
    normalized.team.members.find((member) => member.isYou)?.name ||
    [normalized.basics.firstName, normalized.basics.lastName].filter(Boolean).join(' ') ||
    exportedBy;

  return {
    kind: TEAM_PACK_KIND,
    schemaVersion: TEAM_PACK_SCHEMA_VERSION,
    exportedAt: Date.now(),
    exportedBy: you.trim(),
    team: normalized.team,
    projects: normalized.projects.filter((project) => project.ownership === 'team'),
    services: normalized.services.filter((service) => service.ownership === 'team'),
    answers: normalized.answers.filter(
      (answer) => answer.category === 'Proposal' || answer.category === 'Message',
    ),
    applications: normalized.applications.filter((application) => application.scope === 'team'),
    // Skills stay personal; studio capabilities live on team.capabilities.
    skills: [],
    keywords: [],
  };
}

export function parseTeamPack(value: unknown): TeamPack {
  const item = asRecord(value);
  if (item.kind !== TEAM_PACK_KIND) {
    throw new Error('This file is not a Fieldnote team pack.');
  }

  const shell = normalizeProfile({
    team: item.team,
    projects: item.projects,
    services: item.services,
    answers: item.answers,
    applications: item.applications,
    skills: item.skills,
    keywords: item.keywords,
  });

  return {
    kind: TEAM_PACK_KIND,
    schemaVersion:
      typeof item.schemaVersion === 'number' ? item.schemaVersion : TEAM_PACK_SCHEMA_VERSION,
    exportedAt: typeof item.exportedAt === 'number' ? item.exportedAt : Date.now(),
    exportedBy: typeof item.exportedBy === 'string' ? item.exportedBy : '',
    team: normalizeTeam({ ...shell.team, enabled: true }),
    projects: shell.projects.map((project) => ({ ...project, ownership: 'team' as const })),
    services: shell.services.map((service) => ({ ...service, ownership: 'team' as const })),
    answers: shell.answers,
    applications: shell.applications.map((application) => ({
      ...application,
      scope: 'team' as const,
    })),
    skills: shell.skills,
    keywords: shell.keywords,
  };
}

export function mergeTeamPack(profile: Profile, pack: TeamPack): TeamPackMergeResult {
  const current = normalizeProfile(profile);
  const { team, membersAdded } = mergeTeamIdentity(current.team, {
    ...pack.team,
    enabled: true,
  });

  const projectsById = new Map(current.projects.map((project) => [project.id, project]));
  const projectsByKey = new Map(
    current.projects.map((project) => [projectKey(project), project]),
  );
  let projectsAdded = 0;
  let projectsUpdated = 0;
  const projects = [...current.projects];

  for (const incoming of pack.projects) {
    const project = { ...incoming, ownership: 'team' as const };
    const existing =
      projectsById.get(project.id) ||
      (project.title.trim() ? projectsByKey.get(projectKey(project)) : undefined);
    if (!existing) {
      projects.unshift(project);
      projectsAdded += 1;
      continue;
    }
    Object.assign(existing, {
      ...project,
      id: existing.id,
      ownership: 'team',
      addedBy: preferNonEmpty(existing.addedBy, project.addedBy),
    });
    projectsUpdated += 1;
  }

  const servicesById = new Map(current.services.map((service) => [service.id, service]));
  const servicesByKey = new Map(
    current.services.map((service) => [serviceKey(service), service]),
  );
  let servicesAdded = 0;
  let servicesUpdated = 0;
  const services = [...current.services];

  for (const incoming of pack.services) {
    const service = { ...incoming, ownership: 'team' as const };
    const existing =
      servicesById.get(service.id) ||
      (service.name.trim() ? servicesByKey.get(serviceKey(service)) : undefined);
    if (!existing) {
      services.unshift(service);
      servicesAdded += 1;
      continue;
    }
    Object.assign(existing, { ...service, id: existing.id, ownership: 'team' });
    servicesUpdated += 1;
  }

  const answersById = new Map(current.answers.map((answer) => [answer.id, answer]));
  const answersByKey = new Map(current.answers.map((answer) => [answerKey(answer), answer]));
  let answersAdded = 0;
  let answersUpdated = 0;
  const answers = [...current.answers];

  for (const incoming of pack.answers) {
    const existing =
      answersById.get(incoming.id) ||
      (incoming.keywords.trim() ? answersByKey.get(answerKey(incoming)) : undefined);
    if (!existing) {
      answers.unshift(incoming);
      answersAdded += 1;
      continue;
    }
    Object.assign(existing, { ...incoming, id: existing.id });
    answersUpdated += 1;
  }

  const applicationsById = new Map(
    current.applications.map((application) => [application.id, application]),
  );
  const applicationsByKey = new Map(
    current.applications.map((application) => [applicationKey(application), application]),
  );
  let applicationsAdded = 0;
  let applicationsUpdated = 0;
  const applications = [...current.applications];

  for (const incoming of pack.applications) {
    const application = { ...incoming, scope: 'team' as const };
    const existing =
      applicationsById.get(application.id) ||
      applicationsByKey.get(applicationKey(application));
    if (!existing) {
      applications.unshift(application);
      applicationsAdded += 1;
      continue;
    }
    Object.assign(existing, { ...application, id: existing.id, scope: 'team' });
    applicationsUpdated += 1;
  }

  const skills = mergeUniqueStrings(current.skills, pack.skills);
  const keywords = mergeUniqueStrings(current.keywords, pack.keywords);

  return {
    profile: {
      ...current,
      team,
      projects,
      services,
      answers,
      applications,
      skills: skills.next,
      keywords: keywords.next,
    },
    added: {
      projects: projectsAdded,
      services: servicesAdded,
      answers: answersAdded,
      applications: applicationsAdded,
      members: membersAdded,
      skills: skills.added,
      keywords: keywords.added,
    },
    updated: {
      projects: projectsUpdated,
      services: servicesUpdated,
      answers: answersUpdated,
      applications: applicationsUpdated,
    },
  };
}

export function summarizeTeamPackMerge(result: TeamPackMergeResult): string {
  const parts: string[] = [];
  const { added, updated } = result;
  if (added.projects) parts.push(`${added.projects} project${added.projects === 1 ? '' : 's'}`);
  if (added.services) parts.push(`${added.services} service${added.services === 1 ? '' : 's'}`);
  if (added.answers) parts.push(`${added.answers} answer${added.answers === 1 ? '' : 's'}`);
  if (added.applications) {
    parts.push(`${added.applications} application${added.applications === 1 ? '' : 's'}`);
  }
  if (added.members) parts.push(`${added.members} member${added.members === 1 ? '' : 's'}`);
  if (added.skills) parts.push(`${added.skills} skill${added.skills === 1 ? '' : 's'}`);
  if (added.keywords) parts.push(`${added.keywords} keyword${added.keywords === 1 ? '' : 's'}`);

  const updatedCount =
    updated.projects + updated.services + updated.answers + updated.applications;
  if (parts.length === 0 && updatedCount === 0) {
    return 'Team pack merged. Nothing new to add — your shared library was already up to date.';
  }
  if (parts.length === 0) {
    return `Team pack merged. Updated ${updatedCount} existing shared record${updatedCount === 1 ? '' : 's'}.`;
  }
  const updateNote =
    updatedCount > 0
      ? ` Updated ${updatedCount} existing shared record${updatedCount === 1 ? '' : 's'}.`
      : '';
  return `Team pack merged. Added ${parts.join(', ')}.${updateNote} Save to keep it in Chrome Sync.`;
}
