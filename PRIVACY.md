# Privacy statement

Last updated: 7 November 2026

Fieldnote is a career-record and form-filling extension for Google Chrome.

## What Fieldnote stores

Fieldnote stores the information you type into the career record: your name and contact details, current and hometown addresses, links, education, work history, projects, skills, keywords, languages, certifications, work preferences, and saved application answers.

That record is written to `chrome.storage.sync`, which is Chrome's built-in sync storage. It is associated with your Chrome profile and may be synced by Google across the browsers where you are signed in. Fieldnote does not operate a server and does not receive a copy.

## What Fieldnote does with page content

When you click the Fieldnote toolbar icon and press **Fill now**, the extension injects a script into the active tab. That script reads visible form labels and attributes so it can match your saved record to fields on the page. It writes matching values into the page and highlights what changed.

The script does not read cookies, passwords, payment details, or page content unrelated to form fields, and it does not submit the page.

When you import a résumé, the file is read inside the extension tab. The file contents are not uploaded to a server. Extracted data stays in your career record until you save or discard it.

Fieldnote does not collect analytics, telemetry, crash reports, or browsing history.

## Optional AI providers

If you enable AI assist and add an OpenAI-compatible provider, Fieldnote may send a compact copy of your career record plus the labels of empty form fields to that provider so it can suggest values for leftover fields. API keys are stored in Chrome local storage on your device and are not synced. Rule-based fill still runs first; AI assist is opt-in and only uses the active provider you configured.

Provider-specific retention rules still apply. For example, Gödel Machines free keys retain prompts and completions; their paid keys advertise zero data retention. Prefer a paid or zero-retention key when sending career details.

## What Fieldnote deliberately skips

Fieldnote does not fill:

- passwords or one-time codes
- credit card, bank, or payment details
- Social Security, passport, tax, or other government identifiers
- CAPTCHA challenges
- voluntary EEO/demographic questions such as gender, race, ethnicity, veteran status, or disability

## Sharing

Fieldnote does not sell, rent, or share personal data. There is no third-party SDK. The only remote API calls are those you opt into by configuring an AI provider.

Chrome itself may process synced data according to Google's terms and your Chrome Sync settings.

## Your controls

- Export the record as JSON from the options page.
- Import a JSON backup.
- Delete the record with **Delete career record** under Profile.
- Disable or uninstall the extension at any time from `chrome://extensions`.

## Permissions

- `storage` — save the career record in Chrome Sync and AI provider settings locally.
- `scripting` — run the fill engine in the current tab when you ask.
- `activeTab` — grant temporary access to the tab whose Fieldnote action you clicked.
- Optional host access — requested only when you add or test an AI provider URL.

Fieldnote does not run on pages in the background.

## Contact

This extension is a personal project. Add a contact address or repository URL before publishing it in a store.
