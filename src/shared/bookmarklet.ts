import type { Profile } from './types';

/** Soft limit — longer bookmarklets often fail to save on iOS Safari. */
export const BOOKMARKLET_SOFT_LIMIT = 80_000;

export type BookmarkletBuild = {
  /** Encoded javascript: URL safe for an <a href>. */
  href: string;
  /** Unencoded javascript: URL — prefer this when pasting into iOS Safari bookmarks. */
  paste: string;
  /** Character length of the paste form (what iOS stores). */
  length: number;
  /** True when likely too large for iOS Safari bookmarks. */
  tooLargeForIos: boolean;
};

function wrapBookmarklet(body: string): BookmarkletBuild {
  const script = `void(function(){${body}}());`;
  const paste = `javascript:${script}`;
  const href = `javascript:${encodeURIComponent(script)}`;
  return {
    href,
    paste,
    length: paste.length,
    tooLargeForIos: paste.length > BOOKMARKLET_SOFT_LIMIT,
  };
}

/**
 * Build a self-contained iOS/desktop Safari bookmarklet.
 * The fill engine runs inside the javascript: URL (avoids many CSP script-src blocks).
 */
export function buildInlineBookmarklet(engineCode: string, profile: Profile): BookmarkletBuild {
  const profileJson = JSON.stringify(profile);
  // Engine is an IIFE that assigns window.__fieldnoteBookmarklet and may auto-run
  // when __FIELDNOTE_PROFILE__ is set. Set profile first, then eval engine.
  const body = [
    'try{',
    `window.__FIELDNOTE_PROFILE__=${profileJson};`,
    engineCode,
    '}catch(e){alert("Fieldnote bookmarklet failed: "+(e&&e.message?e.message:e));}',
  ].join('');

  return wrapBookmarklet(body);
}

/**
 * Short loader that fetches a hosted fill script, then runs with an embedded profile.
 * Works when the page CSP allows the script host (or when tested on looser sites).
 */
export function buildHostedBookmarklet(scriptUrl: string, profile: Profile): BookmarkletBuild {
  const profileJson = JSON.stringify(profile);
  const safeUrl = JSON.stringify(scriptUrl.trim());
  const body = `
var p=${profileJson};
var u=${safeUrl};
var s=document.createElement("script");
s.src=u;
s.onload=function(){
  if(window.__fieldnoteBookmarklet)window.__fieldnoteBookmarklet.run(p,{overwriteExisting:false,showToast:true});
  else alert("Fieldnote script loaded but API was missing.");
};
s.onerror=function(){alert("Fieldnote could not load "+u+". Host fieldnote-fill.js over HTTPS and allow this site to fetch it.");};
document.documentElement.appendChild(s);
`.replace(/\n/g, '');

  return wrapBookmarklet(body);
}

export function formatBookmarkletSize(length: number): string {
  if (length < 1000) return `${length} characters`;
  return `${(length / 1000).toFixed(1)}k characters`;
}
