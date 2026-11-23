import { describe, expect, it } from 'vitest';
import {
  buildHostedBookmarklet,
  buildInlineBookmarklet,
  formatBookmarkletSize,
} from '../src/shared/bookmarklet';
import { GITHUB_BOOKMARKLET_SCRIPT_URL } from '../src/shared/bookmarkletHost';
import { emptyProfile } from '../src/shared/defaults';

describe('bookmarklet generator', () => {
  it('builds an inline javascript: URL that embeds the profile', () => {
    const profile = emptyProfile();
    profile.basics.firstName = 'Mohit';
    profile.basics.email = 'mohit@example.com';
    const built = buildInlineBookmarklet(
      'window.__fieldnoteBookmarklet={run:function(){return{filled:1}},undo:function(){return true},version:"1"};',
      profile,
    );
    expect(built.href.startsWith('javascript:')).toBe(true);
    expect(built.paste.startsWith('javascript:')).toBe(true);
    expect(built.paste).toContain('__FIELDNOTE_PROFILE__');
    expect(built.paste).toContain('Mohit');
    expect(built.paste).toContain('__fieldnoteBookmarklet');
    expect(built.length).toBe(built.paste.length);
    expect(built.length).toBeGreaterThan(100);
  });

  it('builds a short hosted loader with the script URL', () => {
    const profile = emptyProfile();
    const built = buildHostedBookmarklet('https://example.com/fieldnote-fill.js', profile);
    expect(built.paste).toContain('https://example.com/fieldnote-fill.js');
    expect(built.tooLargeForIos).toBe(false);
  });

  it('defaults the GitHub host to jsDelivr for Safari-friendly MIME', () => {
    expect(GITHUB_BOOKMARKLET_SCRIPT_URL).toContain('cdn.jsdelivr.net');
    expect(GITHUB_BOOKMARKLET_SCRIPT_URL).toContain('fieldnote-bookmarklet');
    const built = buildHostedBookmarklet(GITHUB_BOOKMARKLET_SCRIPT_URL, emptyProfile());
    expect(built.paste).toContain('cdn.jsdelivr.net');
    expect(built.tooLargeForIos).toBe(false);
  });

  it('formats sizes for the options UI', () => {
    expect(formatBookmarkletSize(800)).toBe('800 characters');
    expect(formatBookmarkletSize(12500)).toBe('12.5k characters');
  });
});
