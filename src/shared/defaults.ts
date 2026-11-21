import type {
  Address,
  Application,
  ApplicationAnswer,
  Basics,
  Certification,
  Education,
  Experience,
  LanguageSkill,
  Links,
  ProfessionalProfile,
  Profile,
  Project,
  SalaryExpectation,
  SalaryBasis,
  SalaryPeriod,
  Service,
  Settings,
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
  };
}

export function defaultSettings(): Settings {
  return {
    overwriteExisting: false,
    useAiAssist: false,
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
  };
}

export function normalizeSettings(value: unknown): Settings {
  const item = asRecord(value);
  return {
    overwriteExisting: item.overwriteExisting === true,
    useAiAssist: item.useAiAssist === true,
  };
}
