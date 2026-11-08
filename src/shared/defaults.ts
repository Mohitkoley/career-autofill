import type {
  Address,
  ApplicationAnswer,
  Basics,
  Certification,
  Education,
  Experience,
  Links,
  Profile,
  Settings,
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
    degree: '',
    fieldOfStudy: '',
    location: '',
    startDate: '',
    endDate: '',
    gpa: '',
    description: '',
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
    answer: '',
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
    skills: [],
    languages: [],
    certifications: [],
    answers: [],
  };
}

export function defaultSettings(): Settings {
  return {
    overwriteExisting: false,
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
    degree: text(item.degree),
    fieldOfStudy: text(item.fieldOfStudy),
    location: text(item.location),
    startDate: text(item.startDate),
    endDate: text(item.endDate),
    gpa: text(item.gpa),
    description: text(item.description),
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
  return {
    id: text(item.id) || makeId(),
    keywords: text(item.keywords),
    answer: text(item.answer),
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
    },
    experience: list(item.experience).map(normalizeExperience),
    education: list(item.education).map(normalizeEducation),
    skills: normalizeSkills(item.skills),
    languages: normalizeSkills(item.languages),
    certifications: list(item.certifications).map(normalizeCertification),
    answers: list(item.answers).map(normalizeAnswer),
  };
}

export function normalizeSettings(value: unknown): Settings {
  const item = asRecord(value);
  return {
    overwriteExisting: item.overwriteExisting === true,
  };
}
