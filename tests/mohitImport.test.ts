import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { normalizeProfile } from '../src/shared/defaults';
import { profileStats, teamProjects } from '../src/shared/profile';

describe('Mohit import fixture', () => {
  it('loads resume-derived career record with enriched projects', () => {
    const raw = JSON.parse(
      readFileSync(join(__dirname, '../fixtures/mohit-koley-fieldnote-import.json'), 'utf8'),
    );
    const profile = normalizeProfile(raw);
    expect(profile.basics.email).toBe('mohitkoley5@gmail.com');
    expect(profile.experience.length).toBeGreaterThanOrEqual(4);
    expect(profile.projects).toHaveLength(7);
    expect(profile.projects[0].url).toContain('play.google.com');
    expect(teamProjects(profile).length).toBe(6);
    expect(profileStats(profile).projects).toBe(7);
    expect(profile.projects.some((p) => p.title.includes('Shanty'))).toBe(true);
    expect(profile.projects.some((p) => p.url.includes('neemans.com'))).toBe(true);
    expect(profile.professionalProfiles).toHaveLength(1);
    expect(profile.activeProfileId).toBe('variant-mobile-flutter');
    expect(profile.professionalProfiles[0].pitchShort.length).toBeGreaterThan(40);
    expect(profile.links.github).toContain('github.com/Mohitkoley');
    expect(profile.services).toHaveLength(3);
    expect(profile.services.every((s) => s.ownership === 'team')).toBe(true);
  });
});