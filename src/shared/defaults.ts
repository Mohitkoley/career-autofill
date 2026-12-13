import type {
  Address,
  Application,
  ApplicationAnswer,
  ApplicationScope,
  Basics,
  Certification,
  Education,
  Experience,
  FillIdentity,
  LanguageSkill,
  Links,
  ProfessionalProfile,
  Profile,
  Project,
  ProjectOwnership,
  SalaryExpectation,
  SalaryBasis,
  SalaryPeriod,
  Service,
  Settings,
  Team,
  TeamMember,
  WorkAuthorization,
  WorkPreferences,
} from './types';
import { PROFILE_SCHEMA_VERSION } from './types';

export function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `fn-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function emptyAddress(): Address {
  return {
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    country: '',
  };
}

export function emptyBasics(): Basics {
  return {
    firstName: '',
    middleName: '',
    lastName: '',
    preferredName: '',
    pronouns: '',
    email: '',
    phone: '',
    phoneCountry: '',
    dateOfBirth: '',
    nationality: '',
    headline: '',
    summary: '',
    address: emptyAddress(),
    hometown: emptyAddress(),
  };
}

export function emptyLinks(): Links {
  return {
    linkedin: '',
    github: '',
    portfolio: '',
    website: '',
    twitter: '',
    other: '',
  };
}

export function emptyWork(): WorkPreferences {
  return {
    currentCompany: '',
    currentTitle: '',
    totalYearsExperience: '',
    authorizedToWork: '',
    sponsorshipRequired: '',
    willingToRelocate: '',
    remotePreference: '',
    noticePeriod: '',
    availableDate: '',
    desiredSalary: '',
    salaryCurrency: '',
    salaryPeriod: '',
    salaryBasis: '',
    currentRate: '',
    willingToNegotiate: '',
    currencyPreference: '',
    minimumProjectSize: '',
    hourlyRate: '',
    hourlyCurrency: '',
    paymentTerms: '',
    timeZone: '',
    hoursPerWeek: '',
    overlapHours: '',
    responseTime: '',
    travelWillingness: '',
    relocationTimeline: '',
    equipmentNotes: '',
    relocationCountries: [],
    workAuthorizations: [],
    salaryExpectations: [],
  };
}

export function newWorkAuthorization(): WorkAuthorization {
  return {
    id: makeId(),
    country: '',
    status: '',
    roleType: '',
    visaType: '',
    visaStatus: '',
    expiry: '',
    notes: '',
  };
}

export function newSalaryExpectation(): SalaryExpectation {
  return {
    id: makeId(),
    country: '',
    amount: '',
    currency: '',
    period: '',
    basis: '',
  };
}

export function newLanguageSkill(): LanguageSkill {
  return {
    id: makeId(),
    language: '',
    cefr: '',
    testType: '',
    testScore: '',
  };
}

export function newExperience(): Experience {
  return {
    id: makeId(),
    company: '',
    title: '',
    employmentType: '',
    location: '',
    workMode: '',
    startDate: '',
    endDate: '',
    current: false,
    description: '',
  };
}

export function newEducation(): Education {
  return {
    id: makeId(),
    school: '',
    level: '',
    degree: '',
    fieldOfStudy: '',
    location: '',
    startDate: '',
    endDate: '',
    gpa: '',
    description: '',
  };
}

export function newProject(): Project {
  return {
    id: makeId(),
    title: '',
    roles: '',
    client: '',
    industry: '',
    year: '',
    url: '',
    description: '',
    problem: '',
    outcome: '',
    deliverables: '',
    tools: '',
    testimonial: '',
    sharePermission: '',
    ownership: 'personal',
    addedBy: '',
  };
}

export function emptyTeam(): Team {
  return {
    enabled: false,
    name: '',
    legalName: '',
    tagline: '',
    about: '',
    website: '',
    email: '',
    phone: '',
    location: '',
    timeZone: '',
    foundedYear: '',
    teamSize: '',
    capabilities: '',
    portfolioUrl: '',
    githubOrg: '',
    proposalOpener: '',
    availabilityNote: '',
    members: [],
  };
}

export function newTeamMember(): TeamMember {
  return {
    id: makeId(),
    name: '',
    role: '',
    specialty: '',
    email: '',
    isYou: false,
  };
}

/** Starter studio identity from https://brainovatech.in (roster stays personal). */
export function brainovatechTeamSeed(you?: Partial<TeamMember>): Team {
  const self: TeamMember = {
    ...newTeamMember(),
    name: you?.name?.trim() || 'You',
    role: you?.role?.trim() || 'App developer',
    specialty: you?.specialty?.trim() || 'Web & mobile development',
    email: you?.email?.trim() || 'support@brainovatech.in',
    isYou: true,
  };
  const partner: TeamMember = {
    ...newTeamMember(),
    name: 'Saraswati Pandey',
    role: 'Admin',
    specialty: 'Studio operations',
    email: 'saraswatipdpandey@gmail.com',
    isYou: false,
  };
  return {
    enabled: true,
    name: 'Brainovatech',
    legalName: 'Brainovatech',
    tagline: 'Tech, growth, and AI automation partner — we build the tech and drive the growth',
    about:
      'Brainovatech is an IT services partner focused on managed support, cloud operations, cybersecurity, web and mobile development, AI automation, and data analytics. Founded in 2018 and based in Hyderabad, India, we help founders and teams modernize infrastructure, streamline operations, and launch reliable digital products — from custom apps to performance marketing and business automation.',
    website: 'https://brainovatech.in',
    email: 'support@brainovatech.in',
    phone: '+91 93819 72361',
    location: 'Hyderabad, India',
    timeZone: 'Asia/Kolkata',
    foundedYear: '2018',
    teamSize: '2',
    capabilities:
      'Managed IT services, cloud & cybersecurity, web & mobile development, AI automation, data analytics, strategic consulting, custom apps, performance marketing, SEO, Google Ads, Meta Ads, conversion optimization',
    portfolioUrl: 'https://brainovatech.in',
    githubOrg: '',
    proposalOpener:
      'Brainovatech is your execution partner for tech and growth — custom apps, AI automation, and performance marketing for founders who need results, not endless timelines. We handle web and mobile development end to end, with managed IT, cloud, and analytics when you need them.',
    availabilityNote:
      'Book a free strategy call via brainovatech.in. Project and retainer engagements available.',
    members: [self, partner],
  };
}

export function newProfessionalProfile(): ProfessionalProfile {
  return {
    id: makeId(),
    label: '',
    headline: '',
    summary: '',
    pitchShort: '',
    pitchMedium: '',
    pitchLong: '',
    targetRoles: '',
  };
}

export function newService(): Service {
  return {
    id: makeId(),
    name: '',
    description: '',
    deliverables: '',
    turnaround: '',
    revisions: '',
    price: '',
    currency: '',
    addOns: '',
    idealClient: '',
    tools: '',
    portfolioUrl: '',
    ownership: 'personal',
    addedBy: '',
  };
}

export function newApplication(): Application {
  return {
    id: makeId(),
    company: '',
    role: '',
    platform: '',
    url: '',
    appliedDate: '',
    status: 'Applied',
    followUpDate: '',
    notes: '',
    scope: 'personal',
  };
}

export function newCertification(): Certification {
  return {
    id: makeId(),
    name: '',
    issuer: '',
    issueDate: '',
    expiryDate: '',
    credentialId: '',
    url: '',
  };
}

export function newAnswer(): ApplicationAnswer {
  return {
    id: makeId(),
    keywords: '',
    category: 'Application answer',
    shortAnswer: '',
    answer: '',
    detailedAnswer: '',
  };
}

export function emptyProfile(): Profile {
  return {
    schemaVersion: PROFILE_SCHEMA_VERSION,
    basics: emptyBasics(),
    links: emptyLinks(),
    work: emptyWork(),
    experience: [],
    education: [],
    projects: [],
    skills: [],
    keywords: [],
    languages: [],
    certifications: [],
    answers: [],
    professionalProfiles: [],
    activeProfileId: '',
    services: [],
    applications: [],
    team: emptyTeam(),
  };
}

export function defaultSettings(): Settings {
  return {
    overwriteExisting: false,
    useAiAssist: false,
    fillAs: 'personal',
  };
}

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function text(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function yesNo(value: unknown): WorkPreferences['authorizedToWork'] {
  return value === 'yes' || value === 'no' ? value : '';
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function normalizeExperience(value: unknown): Experience {
  const item = asRecord(value);
  return {
    id: text(item.id) || makeId(),
    company: text(item.company),
    title: text(item.title),
    employmentType: text(item.employmentType),
    location: text(item.location),
    workMode: text(item.workMode),
    startDate: text(item.startDate),
    endDate: text(item.endDate),
    current: item.current === true,
    description: text(item.description),
  };
}

function normalizeEducation(value: unknown): Education {
  const item = asRecord(value);
  return {
    id: text(item.id) || makeId(),
    school: text(item.school),
    level: text(item.level),
    degree: text(item.degree),
    fieldOfStudy: text(item.fieldOfStudy),
    location: text(item.location),
    startDate: text(item.startDate),
    endDate: text(item.endDate),
    gpa: text(item.gpa),
    description: text(item.description),
  };
}

function projectOwnership(value: unknown): ProjectOwnership {
  return value === 'team' ? 'team' : 'personal';
}

function applicationScope(value: unknown): ApplicationScope {
  return value === 'team' ? 'team' : 'personal';
}

function fillIdentity(value: unknown): FillIdentity {
  return value === 'company' ? 'company' : 'personal';
}

function normalizeProject(value: unknown): Project {
  const item = asRecord(value);
  return {
    id: text(item.id) || makeId(),
    title: text(item.title),
    roles: text(item.roles),
    client: text(item.client),
    industry: text(item.industry),
    year: text(item.year),
    url: text(item.url),
    description: text(item.description),
    problem: text(item.problem),
    outcome: text(item.outcome),
    deliverables: text(item.deliverables),
    tools: text(item.tools),
    testimonial: text(item.testimonial),
    sharePermission: text(item.sharePermission),
    ownership: projectOwnership(item.ownership),
    addedBy: text(item.addedBy),
  };
}

function normalizeTeamMember(value: unknown): TeamMember {
  const item = asRecord(value);
  return {
    id: text(item.id) || makeId(),
    name: text(item.name),
    role: text(item.role),
    specialty: text(item.specialty),
    email: text(item.email),
    isYou: item.isYou === true,
  };
}

export function normalizeTeam(value: unknown): Team {
  const item = asRecord(value);
  const members = list(item.members).map(normalizeTeamMember);
  return {
    enabled: item.enabled === true,
    name: text(item.name),
    legalName: text(item.legalName),
    tagline: text(item.tagline),
    about: text(item.about),
    website: text(item.website),
    email: text(item.email),
    phone: text(item.phone),
    location: text(item.location),
    timeZone: text(item.timeZone),
    foundedYear: text(item.foundedYear),
    teamSize: text(item.teamSize) || (members.length ? String(members.length) : ''),
    capabilities: text(item.capabilities),
    portfolioUrl: text(item.portfolioUrl),
    githubOrg: text(item.githubOrg),
    proposalOpener: text(item.proposalOpener),
    availabilityNote: text(item.availabilityNote),
    members,
  };
}

function salaryPeriod(value: unknown): SalaryPeriod {
  return value === 'Annual' ||
    value === 'Monthly' ||
    value === 'Daily' ||
    value === 'Hourly'
    ? value
    : '';
}

function salaryBasis(value: unknown): SalaryBasis {
  return value === 'Gross' || value === 'Net' ? value : '';
}

function titleCaseWord(value: string): string {
  if (!value) return '';
  if (/^(A1|A2|B1|B2|C1|C2)$/i.test(value)) return value.toUpperCase();
  return value[0].toUpperCase() + value.slice(1).toLowerCase();
}

function parseLanguageTag(value: string): LanguageSkill {
  const trimmed = value.trim();
  const detailMatch = /^(.+?)\s*[—(]\s*(.+?)\s*\)?\s*$/.exec(trimmed);
  if (detailMatch) {
    const language = detailMatch[1].trim();
    const detail = detailMatch[2].trim();
    const cefrMatch =
      /\b(A1|A2|B1|B2|C1|C2|Native|Fluent|Conversational|Basic|Proficient)\b/i.exec(detail);
    const testMatch = /\b(IELTS|TOEFL|TOEIC|Duolingo|Cambridge|PTE)\s*([0-9.]+)?/i.exec(detail);
    return {
      id: makeId(),
      language,
      cefr: cefrMatch ? titleCaseWord(cefrMatch[1]) : '',
      testType: testMatch ? testMatch[1].toUpperCase() : '',
      testScore: testMatch?.[2] ?? '',
    };
  }
  return {
    id: makeId(),
    language: trimmed,
    cefr: '',
    testType: '',
    testScore: '',
  };
}

function normalizeLanguage(value: unknown): LanguageSkill {
  if (typeof value === 'string') {
    return parseLanguageTag(value);
  }
  const item = asRecord(value);
  return {
    id: text(item.id) || makeId(),
    language: text(item.language) || text(item.name),
    cefr: text(item.cefr) || text(item.level),
    testType: text(item.testType),
    testScore: text(item.testScore) || text(item.score),
  };
}

function normalizeSalaryExpectation(value: unknown): SalaryExpectation {
  const item = asRecord(value);
  return {
    id: text(item.id) || makeId(),
    country: text(item.country),
    amount: text(item.amount) || text(item.desiredSalary),
    currency: text(item.currency) || text(item.salaryCurrency),
    period: salaryPeriod(item.period ?? item.salaryPeriod),
    basis: salaryBasis(item.basis ?? item.salaryBasis),
  };
}

function normalizeCertification(value: unknown): Certification {
  const item = asRecord(value);
  return {
    id: text(item.id) || makeId(),
    name: text(item.name),
    issuer: text(item.issuer),
    issueDate: text(item.issueDate),
    expiryDate: text(item.expiryDate),
    credentialId: text(item.credentialId),
    url: text(item.url),
  };
}

function normalizeAnswer(value: unknown): ApplicationAnswer {
  const item = asRecord(value);
  const category =
    item.category === 'Proposal' || item.category === 'Message'
      ? item.category
      : 'Application answer';
  return {
    id: text(item.id) || makeId(),
    keywords: text(item.keywords),
    category,
    shortAnswer: text(item.shortAnswer),
    answer: text(item.answer),
    detailedAnswer: text(item.detailedAnswer),
  };
}

function normalizeWorkAuthorization(value: unknown): WorkAuthorization {
  const item = asRecord(value);
  const status =
    item.status === 'citizen' ||
    item.status === 'authorized' ||
    item.status === 'requires_sponsorship' ||
    item.status === 'not_authorized'
      ? item.status
      : '';
  return {
    id: text(item.id) || makeId(),
    country: text(item.country),
    status,
    roleType: text(item.roleType),
    visaType: text(item.visaType),
    visaStatus: text(item.visaStatus),
    expiry: text(item.expiry),
    notes: text(item.notes),
  };
}

function normalizeProfessionalProfile(value: unknown): ProfessionalProfile {
  const item = asRecord(value);
  return {
    id: text(item.id) || makeId(),
    label: text(item.label),
    headline: text(item.headline),
    summary: text(item.summary),
    pitchShort: text(item.pitchShort),
    pitchMedium: text(item.pitchMedium),
    pitchLong: text(item.pitchLong),
    targetRoles: text(item.targetRoles),
  };
}

function normalizeService(value: unknown): Service {
  const item = asRecord(value);
  return {
    id: text(item.id) || makeId(),
    name: text(item.name),
    description: text(item.description),
    deliverables: text(item.deliverables),
    turnaround: text(item.turnaround),
    revisions: text(item.revisions),
    price: text(item.price),
    currency: text(item.currency),
    addOns: text(item.addOns),
    idealClient: text(item.idealClient),
    tools: text(item.tools),
    portfolioUrl: text(item.portfolioUrl),
    ownership: projectOwnership(item.ownership),
    addedBy: text(item.addedBy),
  };
}

function normalizeApplication(value: unknown): Application {
  const item = asRecord(value);
  const validStatus = ['Saved', 'Applied', 'Interviewing', 'Offer', 'Rejected', 'Withdrawn'];
  const status = validStatus.includes(text(item.status)) ? text(item.status) : 'Applied';
  return {
    id: text(item.id) || makeId(),
    company: text(item.company),
    role: text(item.role),
    platform: text(item.platform),
    url: text(item.url),
    appliedDate: text(item.appliedDate),
    status: status as Application['status'],
    followUpDate: text(item.followUpDate),
    notes: text(item.notes),
    scope: applicationScope(item.scope),
  };
}

function normalizeSkills(value: unknown): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of list(value)) {
    if (typeof item !== 'string') continue;
    const skill = item.trim();
    const key = skill.toLowerCase();
    if (!skill || seen.has(key)) continue;
    seen.add(key);
    result.push(skill);
  }
  return result;
}

export function normalizeProfile(value: unknown): Profile {
  const base = emptyProfile();
  const item = asRecord(value);
  const basics = asRecord(item.basics);
  const address = asRecord(basics.address);
  const hometown = asRecord(basics.hometown);
  const links = asRecord(item.links);
  const work = asRecord(item.work);

  return {
    schemaVersion: PROFILE_SCHEMA_VERSION,
    basics: {
      ...base.basics,
      firstName: text(basics.firstName),
      middleName: text(basics.middleName),
      lastName: text(basics.lastName),
      preferredName: text(basics.preferredName),
      pronouns: text(basics.pronouns),
      email: text(basics.email),
      phone: text(basics.phone),
      phoneCountry: text(basics.phoneCountry),
      dateOfBirth: text(basics.dateOfBirth),
      nationality: text(basics.nationality),
      headline: text(basics.headline),
      summary: text(basics.summary),
      address: {
        line1: text(address.line1),
        line2: text(address.line2),
        city: text(address.city),
        state: text(address.state),
        postalCode: text(address.postalCode),
        country: text(address.country),
      },
      hometown: {
        line1: text(hometown.line1),
        line2: text(hometown.line2),
        city: text(hometown.city),
        state: text(hometown.state),
        postalCode: text(hometown.postalCode),
        country: text(hometown.country),
      },
    },
    links: {
      linkedin: text(links.linkedin),
      github: text(links.github),
      portfolio: text(links.portfolio),
      website: text(links.website),
      twitter: text(links.twitter),
      other: text(links.other),
    },
    work: {
      currentCompany: text(work.currentCompany),
      currentTitle: text(work.currentTitle),
      totalYearsExperience: text(work.totalYearsExperience),
      authorizedToWork: yesNo(work.authorizedToWork),
      sponsorshipRequired: yesNo(work.sponsorshipRequired),
      willingToRelocate: yesNo(work.willingToRelocate),
      remotePreference: text(work.remotePreference),
      noticePeriod: text(work.noticePeriod),
      availableDate: text(work.availableDate),
      desiredSalary: text(work.desiredSalary),
      salaryCurrency: text(work.salaryCurrency),
      salaryPeriod: salaryPeriod(work.salaryPeriod),
      salaryBasis: salaryBasis(work.salaryBasis),
      currentRate: text(work.currentRate),
      willingToNegotiate: yesNo(work.willingToNegotiate),
      currencyPreference: text(work.currencyPreference),
      minimumProjectSize: text(work.minimumProjectSize),
      hourlyRate: text(work.hourlyRate),
      hourlyCurrency: text(work.hourlyCurrency),
      paymentTerms: text(work.paymentTerms),
      timeZone: text(work.timeZone),
      hoursPerWeek: text(work.hoursPerWeek),
      overlapHours: text(work.overlapHours),
      responseTime: text(work.responseTime),
      travelWillingness: yesNo(work.travelWillingness),
      relocationTimeline: text(work.relocationTimeline),
      equipmentNotes: text(work.equipmentNotes),
      relocationCountries: normalizeSkills(work.relocationCountries),
      workAuthorizations: list(work.workAuthorizations).map(normalizeWorkAuthorization),
      salaryExpectations: list(work.salaryExpectations).map(normalizeSalaryExpectation),
    },
    experience: list(item.experience).map(normalizeExperience),
    education: list(item.education).map(normalizeEducation),
    projects: list(item.projects).map(normalizeProject),
    skills: normalizeSkills(item.skills),
    keywords: normalizeSkills(item.keywords),
    languages: list(item.languages).map(normalizeLanguage).filter((entry) => entry.language.trim()),
    certifications: list(item.certifications).map(normalizeCertification),
    answers: list(item.answers).map(normalizeAnswer),
    professionalProfiles: list(item.professionalProfiles).map(normalizeProfessionalProfile),
    activeProfileId: text(item.activeProfileId),
    services: list(item.services).map(normalizeService),
    applications: list(item.applications).map(normalizeApplication),
    team: normalizeTeam(item.team),
  };
}

export function normalizeSettings(value: unknown): Settings {
  const item = asRecord(value);
  return {
    overwriteExisting: item.overwriteExisting === true,
    useAiAssist: item.useAiAssist === true,
    fillAs: fillIdentity(item.fillAs),
  };
}
