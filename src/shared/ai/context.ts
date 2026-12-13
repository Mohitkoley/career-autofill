import {
  currentCompany,
  currentTitle,
  primaryEducation,
  teamIsReady,
  teamRosterLine,
  usableCertifications,
  usableEducation,
  usableExperience,
  usableProjects,
  usableServices,
} from '../profile';
import type { Profile } from '../types';
import type { AiFieldTarget } from './types';

function clip(value: string, max = 400): string {
  const trimmed = value.trim();
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max - 1)}…`;
}

/**
 * Compact career record for prompts. Keeps facts the model may map to fields
 * without shipping the entire sync blob.
 */
export function buildProfileContext(profile: Profile): Record<string, unknown> {
  const basics = profile.basics;
  const address = basics.address;
  const hometown = basics.hometown;
  const education = usableEducation(profile).slice(0, 4).map((entry) => ({
    level: entry.level,
    school: entry.school,
    degree: entry.degree,
    fieldOfStudy: entry.fieldOfStudy,
    location: entry.location,
    startDate: entry.startDate,
    endDate: entry.endDate,
    gpa: entry.gpa,
    description: clip(entry.description, 220),
  }));
  const experience = usableExperience(profile).slice(0, 6).map((role) => ({
    company: role.company,
    title: role.title,
    employmentType: role.employmentType,
    workMode: role.workMode,
    location: role.location,
    startDate: role.startDate,
    endDate: role.endDate,
    current: role.current,
    description: clip(role.description, 280),
  }));
  const projects = usableProjects(profile).slice(0, 4).map((project) => ({
    title: project.title,
    roles: project.roles,
    client: project.client,
    year: project.year,
    url: project.url,
    description: clip(project.description, 240),
  }));

  return {
    name: {
      first: basics.firstName,
      middle: basics.middleName,
      last: basics.lastName,
      preferred: basics.preferredName,
      pronouns: basics.pronouns,
    },
    contact: {
      email: basics.email,
      phone: basics.phone,
      phoneCountry: basics.phoneCountry,
    },
    headline: basics.headline,
    summary: clip(basics.summary, 600),
    dateOfBirth: basics.dateOfBirth,
    nationality: basics.nationality,
    currentLocation: address,
    hometown,
    links: profile.links,
    currentRole: {
      company: currentCompany(profile),
      title: currentTitle(profile),
    },
    workPreferences: {
      totalYearsExperience: profile.work.totalYearsExperience,
      authorizedToWork: profile.work.authorizedToWork,
      sponsorshipRequired: profile.work.sponsorshipRequired,
      willingToRelocate: profile.work.willingToRelocate,
      remotePreference: profile.work.remotePreference,
      noticePeriod: profile.work.noticePeriod,
      availableDate: profile.work.availableDate,
      desiredSalary: profile.work.desiredSalary,
      salaryCurrency: profile.work.salaryCurrency,
      salaryPeriod: profile.work.salaryPeriod,
      salaryBasis: profile.work.salaryBasis,
      salaryExpectations: profile.work.salaryExpectations,
    },
    experience,
    education,
    primaryEducation: primaryEducation(profile)
      ? {
          level: primaryEducation(profile)!.level,
          school: primaryEducation(profile)!.school,
          degree: primaryEducation(profile)!.degree,
          fieldOfStudy: primaryEducation(profile)!.fieldOfStudy,
        }
      : null,
    projects,
    skills: profile.skills.slice(0, 40),
    keywords: profile.keywords.slice(0, 40),
    languages: profile.languages
      .filter((item) => item.language.trim())
      .slice(0, 12)
      .map((item) => ({
        language: item.language,
        cefr: item.cefr,
        testType: item.testType,
        testScore: item.testScore,
      })),
    certifications: usableCertifications(profile)
      .slice(0, 8)
      .map((item) => ({
        name: item.name,
        issuer: item.issuer,
        issueDate: item.issueDate,
        credentialId: item.credentialId,
      })),
    services: usableServices(profile)
      .slice(0, 6)
      .map((item) => ({
        name: item.name,
        description: clip(item.description, 180),
      })),
    studio: teamIsReady(profile.team)
      ? {
          name: profile.team.name,
          tagline: profile.team.tagline,
          about: clip(profile.team.about, 400),
          capabilities: clip(profile.team.capabilities, 240),
          teamSize: profile.team.teamSize,
          roster: teamRosterLine(profile.team),
          proposalOpener: clip(profile.team.proposalOpener, 320),
          website: profile.team.website,
          email: profile.team.email,
        }
      : null,
    savedAnswers: profile.answers.slice(0, 12).map((answer) => ({
      keywords: answer.keywords,
      category: answer.category,
      shortAnswer: clip(answer.shortAnswer, 200),
      answer: clip(answer.answer, 400),
      detailedAnswer: clip(answer.detailedAnswer, 500),
    })),
  };
}

export function buildFillRemainingPrompt(
  profile: Profile,
  fields: AiFieldTarget[],
  pageHint: { host: string; title: string },
): { system: string; user: string } {
  const system = [
    'You fill leftover job-application fields using the candidate career record and page context.',
    'Hard facts (name, email, phone, company, title, dates, education, salary, yes/no eligibility): copy only what the career record supports. Never invent employers, degrees, or numbers.',
    'Open-ended questions (why interested, why this company, tell us about yourself, cover letter, motivation, strengths, describe a project): draft a concise first-person answer grounded in the career record and the page title/host. Prefer savedAnswers when keywords overlap. Do not invent employers or skills that are not in the record; you may connect existing experience to the role in a natural way.',
    'Always try to fill every open-ended textarea that is listed. Only omit a field when it is demographic/EEO, password/payment/government-ID, CAPTCHA, or truly impossible from the record.',
    'For select/radio fields, prefer an exact match from the provided options.',
    'Respect maxLength when provided. Keep open-ended answers under the limit (often 300-500 characters).',
    'Return JSON only in this shape: {"fills":[{"id":"field-id","value":"text"}]}',
  ].join(' ');

  const user = JSON.stringify(
    {
      task: 'fill_remaining_fields',
      page: pageHint,
      careerRecord: buildProfileContext(profile),
      fields: fields.map((field) => ({
        id: field.id,
        label: field.label,
        kind: field.kind,
        options: field.options.slice(0, 30),
        maxLength: field.maxLength || undefined,
        placeholder: field.placeholder || undefined,
        nearbyContext: field.context.slice(0, 180),
      })),
    },
    null,
    0,
  );

  return { system, user };
}

export function parseFillResponse(raw: string): Array<{ id: string; value: string }> {
  const trimmed = raw.trim();
  let jsonText = trimmed;
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed);
  if (fenced) jsonText = fenced[1].trim();
  else {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start >= 0 && end > start) jsonText = trimmed.slice(start, end + 1);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return [];
  }

  const result: Array<{ id: string; value: string }> = [];
  const push = (id: unknown, value: unknown) => {
    const cleanId = typeof id === 'string' ? id.trim() : '';
    const cleanValue =
      typeof value === 'string'
        ? value.trim()
        : typeof value === 'number' || typeof value === 'boolean'
          ? String(value)
          : '';
    if (cleanId && cleanValue) result.push({ id: cleanId, value: cleanValue });
  };

  if (Array.isArray(parsed)) {
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const row = item as { id?: unknown; value?: unknown };
      push(row.id, row.value);
    }
    return result;
  }

  if (!parsed || typeof parsed !== 'object') return result;
  const root = parsed as Record<string, unknown>;
  const fills = root.fills;
  if (Array.isArray(fills)) {
    for (const item of fills) {
      if (!item || typeof item !== 'object') continue;
      const row = item as { id?: unknown; value?: unknown };
      push(row.id, row.value);
    }
    if (result.length > 0) return result;
  }

  // Some models return { "ai-0": "answer", "ai-1": "..." } instead of fills[].
  for (const [key, value] of Object.entries(root)) {
    if (key === 'fills') continue;
    if (/^ai-\d+$/i.test(key) || /^f\d+$/i.test(key)) push(key, value);
  }
  return result;
}
