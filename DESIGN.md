# Design

## Direction

**A career ledger on good paper.** Fieldnote should feel like a well-kept professional record: warm stock, dark green ink, a single vermilion edit mark, and typography that gives the facts room to breathe. It is an **Operate** surface, so precision, scanability, and trust outrank expression. The brand lives in the material details, not in decoration.

## World

- Warm paper (`#f5f0e5`) sits underneath every screen. The popup and options page are part of the same physical object.
- A deep evergreen rail (`#17372d`) anchors the career record and holds navigation. Selected items invert to cream paper.
- Vermilion (`#d95735`) is reserved for the live edit mark: the period after the popup heading, record labels, active selection markers, and undo moments. Progress bars use the same forest on paper or sage on the rail, never vermilion. It is not a decorative gradient or glow.
- Hairline rules (`#d6cdbb`) divide sections and records instead of stacked cards.
- No photography or illustration. The content — real career facts — is the visual material.

## Typography

- **Newsreader Variable** carries page titles, record names, counts, and the popup headline. It gives the record an editorial, document-like voice.
- **Instrument Sans Variable** carries interface labels, body copy, forms, and navigation. It stays neutral and compact.
- Letter spacing never goes below `-0.04em`; most display type sits at `-0.025em` to `-0.035em`.
- Labels are 12 px, 620 weight, sentence case. The “Optional” marker is 11 px and muted.
- Body measure stays around 62–68 characters.

## Tokens

```css
--paper: #f5f0e5;
--paper-raised: #fbf8f1;
--paper-deep: #ede6d7;
--ink: #172b25;
--ink-soft: #35473f;
--ink-muted: #5f6b63;
--line: #d6cdbb;
--line-strong: #b9ad96;
--forest: #17372d;
--forest-light: #234b3e;
--forest-pale: #dce5dc;
--accent: #d95735;
--accent-deep: #a83b21;
--accent-pale: #f4d8cb;
--cream: #f7f2e8;
--success: #2f6a51;
--danger: #9f3524;
```

- Corner language: 7 px for small controls, 9–10 px for inputs and buttons, 12–14 px for larger surfaces. Pills are limited to small tags and status chips.
- Elevation is intentionally scarce. The options page uses rules; the popup uses no shadow. Only the in-page toast carries a soft two-layer shadow.
- Spacing rhythm: 8 / 12 / 19 / 29 / 34 / 47 px. More space above a section title than below it.

## Layout

### Options page

- 252 px evergreen rail with a 30 px inverted mark, ten navigable sections, live counts, record strength, and a privacy line.
- Sticky 64 px top bar with breadcrumb context, save state, Export, Import, and the primary Save action.
- 850 px content column, 47 px top padding, two-column field grid that collapses at 660 px. The Location section splits into two ruled address groups: Current location and Hometown.
- Records are ruled blocks separated by 1 px lines, not floating cards. Repeat controls sit at the record heading.
- The mobile rail becomes a wrapped two-row navigation; the top bar collapses to status plus Save.

### Popup

- 390 px wide; 520–600 px tall in Chrome.
- Header: 27 px mark and wordmark at 21 px Newsreader, settings icon on the right.
- Main headline: 42 px Newsreader with the vermilion period.
- The page context line uses a 30 px monogram tile, hostname, and job title.
- Primary Fill button is 50 px high and spans the full width. The arrow shifts 2 px on hover.
- The record summary is a ruled foot section with name, role, counts, optional strength line, and an underlined Edit action.
- First-run state replaces the fill panel with “Your career, on file.” and a single Build action.

## Components

- **Buttons:** forest primary, paper secondary with hairline border, quiet text actions. No zero-offset halos.
- **Fields:** raised paper, 1 px border, 9 px radius, 42 px height, 3 px forest focus ring. Disabled fields use the deeper paper and keep readable text.
- **Record headings:** a vermilion uppercase label (“Role 1”), a Newsreader subtitle, and three icon actions. Movement is disabled at the list edges.
- **Tags:** small paper chips with drawn close icons; the input grows inline and ends with an inline “Add another” prompt.
- **Notes:** flat paper-deep panels, no accent border.
- **Save state:** a 5 px status dot and one sentence. Dirty is vermilion; saved is green; failure is red.
- **In-page toast:** a 360 px evergreen card with cream wordmark, serif count, plain warning, and Undo/close actions. It never covers the submit button intentionally; it sits bottom-right with a 9-second dismissal.
- **Field highlight:** 2 px forest outline for 2.2 seconds. Green, not red, so it reads as confirmation rather than a validation error.

## Motion

- One authored entry: the options section fades and lifts 7 px over 240 ms with an exponential ease-out.
- Record strength bars (sage on the rail, forest on paper) and popup completion bars animate width over 260–300 ms.
- Fill result appears with the native React state change; the in-page toast rises 10 px and fades over 220 ms.
- All motion collapses under `prefers-reduced-motion`.

## States and copy

- Empty states are honest and actionable: “No roles yet,” one sentence of context, one Add action.
- Errors name the problem and the recovery. Example: “Chrome does not allow extensions to fill this page. Open a job application in a normal tab and try again.”
- Save states are explicit: “Unsaved changes,” “Saving…,” “Saved at 2:14 PM,” “Save failed.”
- No exclamation marks. No growth language. No fake testimonials or usage numbers.

## Accessibility

- WCAG AA contrast verified with axe-core on the options page and popup; both currently report zero violations.
- Every field has a persistent visible label. Optional fields say “Optional” in text.
- Status is never colour-only; dot, text, and button labels all carry meaning.
- Keyboard focus is visible on paper and on the evergreen rail.
- The popup and options page work at 320–390 px. The mobile navigation wraps rather than hiding sections.
- Native checkboxes and radios are preserved; no custom switch needs hidden-input workarounds.

## Evidence

Screenshots live under `.impeccable/review/`:

- `options-desktop.png` — full profile editor
- `options-experience.png` — repeatable roles
- `options-projects.png` — repeatable project/case-study records
- `options-skills.png` — tag editing
- `options-keywords.png` — skills, keywords, and languages editor
- `options-resume.png` — résumé upload and extraction preview
- `options-answers.png` — saved answers and privacy note
- `options-mobile.png` / `options-mobile-2.png` — responsive editor
- `popup-final.png` — filled-record popup
- `popup-empty.png` — first-run popup
- `autofill-toast.png` — in-page result and highlights

## Guardrails

- Do not add a dashboard-metric hero, progress rings, gradient text, glass panels, or a grid of icon cards.
- Do not turn every record into a rounded card; the ruled ledger is the system.
- Do not use red to indicate a successful fill.
- Do not use the accent as a large background. It is ink for a mark, not a theme colour.
- Do not invent career facts, sample testimonials, or company claims in shipping UI.
