import { describe, expect, it } from 'vitest';
import { emptyProfile } from '../src/shared/defaults';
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
