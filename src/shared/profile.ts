import type { Education, Experience, Profile, ProfileStats } from './types';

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
      usableEducation(profile).length,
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
    { done: profile.skills.length > 0, missing: 'skills' },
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
    skills: profile.skills.length,
    certifications: usableCertifications(profile).length,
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
