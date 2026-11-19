# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React + Vite, plain TypeScript for the injected content script. Chrome Manifest V3 extension with no backend.

## Users

A working professional applying to many jobs across different applicant-tracking systems. They are already on an application page, often midway through a long form, and do not want to retype the same career facts into every company's version of the same questions.

## Product Purpose

Fieldnote keeps one structured record of a person's professional life and fills the matching fields on any web page with one click. Success means the user can open an application, press **Fill now**, and spend their attention on tailoring a few answers instead of re-entering contact details, work history, education, skills, and eligibility facts.

## Positioning

A private, browser-local career record with transparent field matching. It is not a job board and does not submit applications; it only writes the user's own facts into fields they can see, then shows exactly how many fields were filled and lets them undo the change.

## Operating Context

- The user first builds a profile in the extension's options page and edits it over time.
- On an application page, the user opens the toolbar popup and presses **Fill now**.
- Forms vary widely: native inputs and selects, React-controlled inputs, multi-step applications, iframes, and custom labels.
- The profile is stored in `chrome.storage.sync`, so it follows the user's signed-in Chrome browser.
- The extension must not submit a form, click buttons, or fill passwords, payment data, government identifiers, or voluntary EEO/demographic questions.

## Capabilities and Constraints

- Capture basics, separate current and hometown addresses, professional summary, links, work authorisation and preferences, multiple roles, selected projects, education entries, skills, keywords, languages, certifications, custom application answers, and local résumé import from PDF, DOCX, or TXT with a review step.
- Fill standard native form controls using label, ARIA, placeholder, autocomplete, attribute, and surrounding-section signals.
- Fill only empty fields by default; an explicit choice can overwrite existing values.
- Match repeated education/experience fields to successive records in the profile.
- Include an in-page toast with an undo action and highlight changed fields.
- Do not auto-submit, bypass CAPTCHAs, or operate on browser-internal pages.
- Keep all data in Chrome sync storage; no analytics, network requests, or account.

## Brand Commitments

The product name is **Fieldnote**. Its voice is calm, precise, and human: a well-kept professional record rather than a growth-hack tool. No exclamation marks in interface copy.

## Evidence on Hand

No customer data, testimonials, logos, or benchmark claims exist. Do not invent them. The extension ships with an empty profile; test data is clearly marked.

## Product Principles

1. The user's facts are the product. Never invent, infer, or embellish a career detail.
2. Show the work: say what was filled, what was skipped, and make the result reversible.
3. Treat sensitive data as a hard boundary, not a matching challenge.
4. Optimise the second application, not the first: capture once, reuse everywhere.
5. Prefer predictable matches over aggressive guesses; a wrong value is worse than an empty field.

## Accessibility & Inclusion

Keyboard-operable controls, visible focus states, semantic labels, sufficient contrast, reduced-motion support, and no colour-only status meaning. The popup and options page must remain usable at 320px wide.
