# Fieldnote

A private Chrome extension that keeps one structured record of your professional life and fills job-application fields with one click.

Fieldnote lives in the toolbar. You build your career record once, open an application, press **Fill now**, and review the page before submitting. It never clicks submit and never sends your record anywhere.

## What it fills

- **Contact** — name, preferred name, pronouns, email, phone, current address/location, and a separate hometown address
- **Professional** — headline, summary, LinkedIn, GitHub, portfolio, website, X/Twitter
- **Experience** — company, title, employment type, location, work mode, start/end dates, current role, descriptions
- **Projects** — title, roles, client, year, project URL, and description
- **Education** — school, degree, field of study, location, dates, GPA, details
- **Skills, keywords and languages** — technical skills, role/domain keywords, and spoken languages; text fields and multi-select lists
- **Certifications** — name, issuer, issue/expiry dates, credential ID, verification URL
- **Eligibility** — work authorisation, sponsorship, relocation, remote preference, notice period, availability, desired salary
- **Saved answers** — answers you attach to predictable phrases such as “hear about” or “why this company”
- **Résumé import** — extract contact details, roles, education, projects, skills, keywords, links, certifications, and languages from PDF, DOCX, or TXT files

The matcher looks at a field's label, ARIA attributes, placeholder, name, ID, autocomplete token, and surrounding section heading. It fills native inputs, textareas, selects, radios, checkboxes, React-controlled fields, and same-page iframes where Chrome allows access.

Repeated education or experience groups are matched to successive entries in your record. For a page with only one set of fields, the first entry is used.

Project media uploads stay manual: browsers do not let extensions set a file picker. Fieldnote fills the project text fields and leaves the media dropzone to you.

You can also import an existing résumé from the **Import résumé** section. Fieldnote reads the file locally and shows a preview before applying it. By default it fills empty fields and adds missing records; the optional replace mode overwrites matching sections. PDF and DOCX text layers are supported, not scanned images or legacy .doc files.

Keywords are separate from skills: Skills answer “what can you do?”, while Keywords cover role titles, domains, and search terms such as Kotlin, Android, ML, or application developer. Fields labelled Keywords, Tags, Specialties, or Areas of expertise receive the keyword list; a combined “Skills and keywords” field receives both.

The record has two addresses. **Current location** fills ordinary address, city, state, postal-code, and location fields. **Hometown** fills only fields that explicitly ask for a hometown, home town, permanent address, native place, or native town — a plain “Address” or “City” field receives your current location.

## Install

### Requirements

- Google Chrome 109 or newer
- Node.js 20.19+ (or 22.12+) to build from source

### Build and load

```bash
cd career-autofill
npm install
npm run build
```

Then:

1. Open `chrome://extensions`.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked**.
4. Select the `career-autofill/dist` folder — not the project root.
5. Pin **Fieldnote** from Chrome's extensions menu.

The built extension is also available as `career-autofill/fieldnote-extension.zip` with `manifest.json` at the archive root.

### First use

1. Click the Fieldnote icon, then **Build your career record**.
2. Fill in as much as you want. At minimum, add your name, email, and one role.
3. Press **Save changes**. The record is stored in `chrome.storage.sync`.
4. Open a job application in a normal tab.
5. Click Fieldnote → **Fill now**.
6. Review the page. Use the in-page **Undo** or the popup's **Undo** if anything looks wrong.

By default, existing values are left alone. Tick **Replace values already on the page** if you want Fieldnote to overwrite them.

## Privacy

- The profile is stored in Chrome Sync under your Google account. It is not sent to a Fieldnote server; there is no backend, analytics, or account system.
- The extension requests `storage`, `scripting`, and `activeTab`. It has no always-on host permissions. It can read or fill the current page only after you click the toolbar action.
- Fieldnote deliberately skips passwords, payment data, government identifiers, CAPTCHAs, one-time codes, and voluntary EEO/demographic questions.
- Export a JSON backup from the top bar or footer. **Delete career record** under Profile removes the stored record.
- Chrome Sync has a 100 KB total quota. Fieldnote splits large records across multiple keys and caps a record at 85 KB.

See [PRIVACY.md](PRIVACY.md) for the full statement.

## Development

```bash
npm run dev        # Vite UI preview at http://localhost:5173
npm run build      # type-check, build pages, then bundle the content script
npm test           # Vitest + jsdom
```

`npm run dev` is useful for UI work only. The content script and Chrome APIs require the built extension loaded in Chrome.

### Project shape

```text
src/
  content/       injected field-matching engine and rules
  options/       full-page career record editor
  popup/         toolbar popup and Chrome injection flow
  shared/        profile model, sync storage, icons, helpers
  styles/        design tokens, popup styles, options styles
tests/           engine and storage tests
public/          manifest and extension icons
```

### Storage model

`chrome.storage.sync` has an 8 KB per-item limit. The profile is serialized to UTF-8, split into chunks of no more than 6,500 bytes, written under a generation prefix, and then committed by updating a small metadata key. Old generations are cleaned up after a successful save.

### Matching notes

The engine is intentionally conservative:

- A field with an existing value is skipped unless you explicitly choose overwrite.
- Text fields require a label, placeholder, attribute, or autocomplete signal that maps to a known field. It does not guess from proximity alone.
- Selects only fill when a plausible option exists. Degree-level matching understands bachelor's/master's/doctorate families.
- Yes/no questions understand option labels such as “I am authorized” and “I am not authorized.”
- Generic “Skill” dropdowns are left alone; plural skills fields and multi-selects can be filled.
- Custom answers match any one of their phrases. Keep phrases specific.

Known limits: closed shadow DOMs, canvas-based forms, cross-origin iframes that Chrome blocks, custom comboboxes without a native input, file uploads, and pages that disable extension injection cannot be filled.

## Permissions explained

| Permission | Why |
| --- | --- |
| `storage` | Save the career record in Chrome Sync. |
| `scripting` | Inject the fill engine into the active tab on demand. |
| `activeTab` | Temporary access to the page whose toolbar action you clicked. No persistent site access. |

## Troubleshooting

**“Chrome does not allow extensions to fill this page.”**  
Open the job application in a normal `http(s)` tab. Browser settings pages, the Chrome Web Store, and PDF viewers are blocked by Chrome.

**A form uses an embedded application widget.**  
Fieldnote injects into all frames Chrome permits. If the widget is cross-origin and blocks scripting, fill its parent form manually or open the application in a new tab.

**A custom dropdown did not fill.**  
Custom comboboxes often need a real keystroke to create their options. Fieldnote fills native controls; it does not fake keyboard navigation in proprietary widgets.

**Chrome Sync is full.**  
Export a backup, shorten long role descriptions, or remove older entries, then save again.

## License

This is a personal project. Add a license before distributing it publicly.
