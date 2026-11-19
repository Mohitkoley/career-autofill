import { describe, expect, it } from 'vitest';
import { mergeResumeProfile, parseResumeText } from '../src/options/resume/parseResume';
import { emptyProfile, newProject } from '../src/shared/defaults';

const RESUME = `MOHIT KOLEY
Senior Android Engineer | ML
mohit@example.com | +91 98765 43210 | Mumbai, India
linkedin.com/in/mohit | github.com/mohit

SUMMARY
Android engineer with eight years of experience building Kotlin apps and production machine-learning features for large consumer platforms.

EXPERIENCE
Senior Android Engineer | Northwind Labs | Jan 2021 - Present
• Built Kotlin and Jetpack Compose features for the flagship Android app.
• Led an on-device machine-learning project that reduced latency by 40%.
Product Engineer | Acme Financial | Mar 2018 - Dec 2020
• Built the Acme payout app and its internal operations dashboard.

EDUCATION
B.Tech in Computer Science
IIT Bombay | 2012 - 2016
GPA: 8.5/10

PROJECTS
Northwind ML Assistant | ML Engineer | 2024
• Built an on-device assistant with Kotlin and PyTorch Mobile.
Acme Payout App - 2019
• Designed and shipped the Android payout app for operations teams.

SKILLS
Kotlin, Android, Jetpack Compose, Python, PyTorch, SQL, Machine Learning

KEYWORDS
Application Developer, Mobile Engineer

LANGUAGES
English (fluent), Hindi (native)

CERTIFICATIONS
AWS Certified Machine Learning - Specialty | Amazon Web Services | 2023
`;

describe('resume parser', () => {
  it('extracts the core sections of a resume', () => {
    const result = parseResumeText(RESUME);
    const { profile } = result;

    expect(profile.basics.firstName).toBe('Mohit');
    expect(profile.basics.lastName).toBe('Koley');
    expect(profile.basics.email).toBe('mohit@example.com');
    expect(profile.basics.phone).toContain('98765');
    expect(profile.basics.headline).toContain('Android Engineer');
    expect(profile.basics.summary).toContain('eight years');
    expect(profile.basics.address.city).toBe('Mumbai');
    expect(profile.basics.address.country).toBe('India');
    expect(profile.links.linkedin).toContain('linkedin.com/in/mohit');
    expect(profile.links.github).toContain('github.com/mohit');
    expect(profile.experience).toHaveLength(2);
    expect(profile.experience[0].title).toBe('Senior Android Engineer');
    expect(profile.experience[0].company).toBe('Northwind Labs');
    expect(profile.experience[0].startDate).toBe('2021-01');
    expect(profile.experience[0].current).toBe(true);
    expect(profile.experience[1].title).toBe('Product Engineer');
    expect(profile.experience[1].company).toBe('Acme Financial');
    expect(profile.education).toHaveLength(1);
    expect(profile.education[0].degree).toBe('B.Tech');
    expect(profile.education[0].fieldOfStudy).toBe('Computer Science');
    expect(profile.education[0].school).toBe('IIT Bombay');
    expect(profile.education[0].gpa).toBe('8.5/10');
    expect(profile.projects).toHaveLength(2);
    expect(profile.projects[0].title).toBe('Northwind ML Assistant');
    expect(profile.projects[0].roles).toBe('ML Engineer');
    expect(profile.projects[0].description).not.toContain('ML Engineer');
    expect(profile.projects[1].title).toBe('Acme Payout App');
    expect(profile.projects[1].client).toBe('');
    expect(profile.skills).toContain('Kotlin');
    expect(profile.skills).toContain('Machine Learning');
    expect(profile.keywords).toContain('Application Developer');
    expect(profile.languages.some((entry) => entry.language === 'English')).toBe(true);
    expect(profile.languages.find((entry) => entry.language === 'English')?.cefr).toBe('Fluent');
    expect(profile.certifications[0].name).toContain('AWS Certified');
    expect(profile.certifications[0].issuer).toContain('Amazon Web Services');
    expect(result.warnings).toHaveLength(0);
  });

  it('warns rather than inventing data when the text is unusable', () => {
    const result = parseResumeText('Hello');
    expect(result.profile.basics.firstName).toBe('');
    expect(result.warnings.length).toBeGreaterThan(0);
  });
});


describe('resume merge', () => {
  it('fills empties and appends missing records without duplicating them', () => {
    const parsed = parseResumeText(RESUME).profile;
    const base = emptyProfile();
    base.basics.firstName = 'Existing';
    base.basics.lastName = 'Person';
    base.basics.email = 'existing@example.com';
    base.projects = [
      {
        ...newProject(),
        title: 'Northwind ML Assistant',
        client: '',
      },
    ];

    const merged = mergeResumeProfile(base, parsed, false);
    expect(merged.basics.firstName).toBe('Existing');
    expect(merged.basics.lastName).toBe('Person');
    expect(merged.basics.email).toBe('existing@example.com');
    expect(merged.basics.headline).toContain('Android Engineer');
    expect(merged.experience).toHaveLength(2);
    expect(merged.projects).toHaveLength(2);
    expect(merged.skills).toContain('Kotlin');
  });

  it('replaces scalar fields and sections when asked', () => {
    const parsed = parseResumeText(RESUME).profile;
    const base = emptyProfile();
    base.basics.firstName = 'Existing';
    base.basics.lastName = 'Person';
    base.projects = [{ ...newProject(), title: 'Old project' }];

    const merged = mergeResumeProfile(base, parsed, true);
    expect(merged.basics.firstName).toBe('Mohit');
    expect(merged.basics.lastName).toBe('Koley');
    expect(merged.projects.some((project) => project.title === 'Old project')).toBe(false);
    expect(merged.projects).toHaveLength(2);
  });

  it('does not wipe existing data when the resume lacks a section', () => {
    const parsed = emptyProfile();
    const base = emptyProfile();
    base.basics.firstName = 'Existing';
    base.skills = ['Kotlin'];
    const merged = mergeResumeProfile(base, parsed, true);
    expect(merged.basics.firstName).toBe('Existing');
    expect(merged.skills).toEqual(['Kotlin']);
  });
});
