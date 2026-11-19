import { describe, expect, it } from 'vitest';
import { emptyProfile, newProject } from '../src/shared/defaults';
import { normalizeProfile, emptyBasics } from '../src/shared/defaults';
import { profileStats } from '../src/shared/profile';

describe('profile addressing', () => {
  it('keeps old profiles compatible by adding an empty hometown', () => {
    const profile = emptyProfile();
    const legacy = {
      ...profile,
      basics: {
        ...emptyBasics(),
        address: profile.basics.address,
      },
    };
    delete (legacy.basics as { hometown?: unknown }).hometown;

    const normalized = normalizeProfile(legacy);
    expect(normalized.basics.hometown.city).toBe('');
    expect(normalized.basics.address.city).toBe('');
  });

  it('normalizes and counts a hometown separately from the current address', () => {
    const profile = emptyProfile();
    profile.basics.address.city = 'Mumbai';
    profile.basics.address.country = 'India';
    profile.basics.hometown.city = 'Kolkata';
    profile.basics.hometown.country = 'India';

    const normalized = normalizeProfile(JSON.parse(JSON.stringify(profile)) as unknown);
    expect(normalized.basics.hometown.city).toBe('Kolkata');
    expect(normalized.basics.address.city).toBe('Mumbai');
    expect(profileStats(normalized).completeness).toBeGreaterThan(0);
  });
});


describe('project records', () => {
  it('normalizes projects and counts them in the record', () => {
    const profile = emptyProfile();
    profile.projects = [
      {
        ...newProject(),
        id: 'p1',
        title: 'Case study',
        roles: 'Designer',
        client: 'Client',
        year: '2025',
        url: 'https://example.com',
        description: 'Work',
      },
    ];
    const normalized = normalizeProfile(JSON.parse(JSON.stringify(profile)) as unknown);
    expect(normalized.projects).toHaveLength(1);
    expect(normalized.projects[0].title).toBe('Case study');
    expect(profileStats(normalized).projects).toBe(1);
  });
});


describe('keyword records', () => {
  it('normalizes keywords and counts them separately from skills', () => {
    const profile = emptyProfile();
    profile.skills = ['Kotlin'];
    profile.keywords = ['Kotlin', 'Android', 'ML', 'application developer'];
    const normalized = normalizeProfile(JSON.parse(JSON.stringify(profile)) as unknown);
    expect(normalized.keywords).toEqual(['Kotlin', 'Android', 'ML', 'application developer']);
    expect(profileStats(normalized).keywords).toBe(4);
  });
});

describe('international and freelance profile fields', () => {
  it('migrates legacy language tags into structured language skills', () => {
    const normalized = normalizeProfile({
      languages: ['English (C1 / IELTS 7.5)', 'Hindi (fluent)'],
    });
    expect(normalized.languages).toHaveLength(2);
    expect(normalized.languages[0]).toMatchObject({
      language: 'English',
      cefr: 'C1',
      testType: 'IELTS',
      testScore: '7.5',
    });
    expect(normalized.languages[1]).toMatchObject({
      language: 'Hindi',
      cefr: 'Fluent',
    });
  });

  it('normalizes country authorisations, salary expectations, and project case-study fields', () => {
    const normalized = normalizeProfile({
      work: {
        currentRate: '2100000 INR',
        willingToNegotiate: 'yes',
        currencyPreference: 'Prefer local currency',
        relocationTimeline: 'Within 3 months',
        equipmentNotes: '200 Mbps fibre',
        workAuthorizations: [
          {
            country: 'Germany',
            status: 'requires_sponsorship',
            roleType: 'Full-time',
            visaType: 'EU Blue Card',
            visaStatus: 'Not yet applied',
            expiry: '2027-06',
          },
        ],
        salaryExpectations: [
          {
            country: 'United Kingdom',
            amount: '65000',
            currency: 'GBP',
            period: 'Annual',
            basis: 'Gross',
          },
        ],
      },
      projects: [
        {
          title: 'Launch film',
          testimonial: 'A calm, precise collaborator.',
          sharePermission: 'Ask client first',
        },
      ],
    });

    expect(normalized.work.currentRate).toBe('2100000 INR');
    expect(normalized.work.willingToNegotiate).toBe('yes');
    expect(normalized.work.currencyPreference).toBe('Prefer local currency');
    expect(normalized.work.relocationTimeline).toBe('Within 3 months');
    expect(normalized.work.equipmentNotes).toBe('200 Mbps fibre');
    expect(normalized.work.workAuthorizations[0]).toMatchObject({
      country: 'Germany',
      status: 'requires_sponsorship',
      roleType: 'Full-time',
      visaType: 'EU Blue Card',
      visaStatus: 'Not yet applied',
    });
    expect(normalized.work.salaryExpectations[0]).toMatchObject({
      country: 'United Kingdom',
      amount: '65000',
      currency: 'GBP',
      period: 'Annual',
      basis: 'Gross',
    });
    expect(normalized.projects[0].testimonial).toBe('A calm, precise collaborator.');
    expect(normalized.projects[0].sharePermission).toBe('Ask client first');
  });
});
