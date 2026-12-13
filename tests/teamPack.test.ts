import { describe, expect, it } from 'vitest';
import {
  brainovatechTeamSeed,
  emptyProfile,
  newApplication,
  newProject,
  newService,
  normalizeProfile,
  normalizeSettings,
} from '../src/shared/defaults';
import { profileForFill, profileStats, teamIsReady } from '../src/shared/profile';
import {
  buildTeamPack,
  mergeTeamPack,
  parseTeamPack,
  TEAM_PACK_KIND,
} from '../src/shared/teamPack';

describe('team studio identity', () => {
  it('normalizes missing team blocks on legacy profiles', () => {
    const legacy = {
      basics: { firstName: 'Mohit', lastName: 'Koley', email: 'a@b.com' },
    };
    const normalized = normalizeProfile(legacy);
    expect(normalized.team.enabled).toBe(false);
    expect(normalized.team.members).toEqual([]);
    expect(normalized.projects[0]?.ownership ?? 'personal').toBe('personal');
    expect(profileStats(normalized).teamProjects).toBe(0);
  });

  it('seeds Brainovatech with a two-person roster', () => {
    const seed = brainovatechTeamSeed({ name: 'Mohit', email: 'm@example.com' });
    expect(seed.enabled).toBe(true);
    expect(seed.name).toBe('Brainovatech');
    expect(seed.website).toBe('https://brainovatech.in');
    expect(seed.email).toBe('support@brainovatech.in');
    expect(seed.phone).toBe('+91 93819 72361');
    expect(seed.location).toBe('Hyderabad, India');
    expect(seed.foundedYear).toBe('2018');
    expect(seed.members).toHaveLength(2);
    expect(seed.members[0].isYou).toBe(true);
    expect(seed.members[0].name).toBe('Mohit');
    expect(seed.members[1].name).toBe('Saraswati Pandey');
    expect(seed.members[1].role).toBe('Admin');
    expect(seed.members[1].email).toBe('saraswatipdpandey@gmail.com');
    expect(teamIsReady(seed)).toBe(true);
  });

  it('overlays company fill mode onto company and pitch fields', () => {
    const profile = emptyProfile();
    profile.basics.firstName = 'Mohit';
    profile.basics.lastName = 'Koley';
    profile.basics.email = 'personal@example.com';
    profile.basics.headline = 'Personal headline';
    profile.team = brainovatechTeamSeed({ name: 'Mohit' });
    profile.team.email = 'support@brainovatech.in';
    profile.team.website = 'https://brainovatech.in';
    profile.projects = [
      {
        ...newProject(),
        id: 'team-1',
        title: 'Shared app',
        ownership: 'team',
        addedBy: 'Mohit',
      },
      {
        ...newProject(),
        id: 'solo-1',
        title: 'Side experiment',
        ownership: 'personal',
      },
    ];

    const filled = profileForFill(profile, 'company');
    expect(filled.basics.firstName).toBe('Mohit');
    expect(filled.work.currentCompany).toBe('Brainovatech');
    expect(filled.basics.email).toBe('support@brainovatech.in');
    expect(filled.links.website).toBe('https://brainovatech.in');
    expect(filled.basics.headline.toLowerCase()).toContain('automation');
    expect(filled.projects[0].title).toBe('Shared app');
    expect(profileForFill(profile, 'personal').work.currentCompany).toBe('');
  });
});

describe('team pack share', () => {
  it('exports only team-scoped library pieces', () => {
    const profile = emptyProfile();
    profile.team = brainovatechTeamSeed({ name: 'Mohit' });
    profile.projects = [
      { ...newProject(), id: 't1', title: 'Client app', ownership: 'team' },
      { ...newProject(), id: 'p1', title: 'Personal toy', ownership: 'personal' },
    ];
    profile.services = [
      { ...newService(), id: 's1', name: 'Android sprint', ownership: 'team' },
      { ...newService(), id: 's2', name: 'Personal coaching', ownership: 'personal' },
    ];
    profile.applications = [
      { ...newApplication(), id: 'a1', company: 'Acme', role: 'Build', scope: 'team' },
      { ...newApplication(), id: 'a2', company: 'SoloCo', role: 'Job', scope: 'personal' },
    ];
    profile.answers = [
      {
        id: 'ans1',
        keywords: 'kickoff',
        category: 'Proposal',
        shortAnswer: 'Hi',
        answer: 'Hello',
        detailedAnswer: '',
      },
      {
        id: 'ans2',
        keywords: 'why us',
        category: 'Application answer',
        shortAnswer: '',
        answer: 'Because',
        detailedAnswer: '',
      },
    ];

    const pack = buildTeamPack(profile);
    expect(pack.kind).toBe(TEAM_PACK_KIND);
    expect(pack.team.name).toBe('Brainovatech');
    expect(pack.projects).toHaveLength(1);
    expect(pack.projects[0].title).toBe('Client app');
    expect(pack.services).toHaveLength(1);
    expect(pack.applications).toHaveLength(1);
    expect(pack.answers).toHaveLength(1);
    expect(pack.answers[0].category).toBe('Proposal');
  });

  it('merges a teammate pack without wiping personal data', () => {
    const local = emptyProfile();
    local.basics.firstName = 'Mohit';
    local.basics.email = 'mohit@example.com';
    local.team = brainovatechTeamSeed({ name: 'Mohit' });
    local.projects = [
      {
        ...newProject(),
        id: 'shared',
        title: 'Shared app',
        client: 'Acme',
        ownership: 'team',
        addedBy: 'Mohit',
        description: 'v1',
      },
    ];

    const remote = emptyProfile();
    remote.team = {
      ...brainovatechTeamSeed({ name: 'Friend' }),
      website: 'https://brainovatech.in',
      members: [
        {
          id: 'friend',
          name: 'Friend',
          role: 'App developer',
          specialty: 'iOS',
          email: 'friend@example.com',
          isYou: true,
        },
      ],
    };
    remote.projects = [
      {
        ...newProject(),
        id: 'shared',
        title: 'Shared app',
        client: 'Acme',
        ownership: 'team',
        addedBy: 'Friend',
        description: 'v2 from friend',
      },
      {
        ...newProject(),
        id: 'new-one',
        title: 'New case study',
        ownership: 'team',
        addedBy: 'Friend',
      },
    ];

    const pack = parseTeamPack(buildTeamPack(remote));
    const result = mergeTeamPack(local, pack);

    expect(result.profile.basics.firstName).toBe('Mohit');
    expect(result.profile.team.website).toBe('https://brainovatech.in');
    expect(result.profile.team.members.some((member) => member.name === 'Friend')).toBe(true);
    expect(result.profile.projects).toHaveLength(2);
    expect(result.profile.projects.find((project) => project.id === 'shared')?.description).toBe(
      'v2 from friend',
    );
    expect(result.added.projects).toBe(1);
    expect(result.added.members).toBe(1);
  });

  it('merges imported services as team-owned', () => {
    const local = emptyProfile();
    local.services = [{ ...newService(), id: 'solo', name: 'Personal offer', ownership: 'personal' }];

    const remote = emptyProfile();
    remote.team = brainovatechTeamSeed({ name: 'Friend' });
    remote.services = [
      { ...newService(), id: 'pack-svc', name: 'Studio retainer', ownership: 'team', addedBy: 'Friend' },
    ];

    const result = mergeTeamPack(local, parseTeamPack(buildTeamPack(remote)));
    expect(result.profile.services).toHaveLength(2);
    expect(result.profile.services.find((s) => s.id === 'pack-svc')?.ownership).toBe('team');
    expect(result.profile.services.find((s) => s.id === 'solo')?.ownership).toBe('personal');
    expect(result.added.services).toBe(1);
  });

  it('defaults fillAs to personal in settings', () => {
    expect(normalizeSettings({}).fillAs).toBe('personal');
    expect(normalizeSettings({ fillAs: 'company' }).fillAs).toBe('company');
  });
});
