# Fieldnote import fixtures

## Mohit Koley career record

`mohit-koley-fieldnote-import.json` is built from the engineering resume PDF plus public context (Play Store, [brainovatech.in](https://brainovatech.in), [logistifie.com](https://logistifie.com), [hubblehox.com/hubble-orion](https://www.hubblehox.com/hubble-orion/), [visitqatar.com mobile app](https://visitqatar.com/intl-en/plan-your-trip/mobile-app)).

### Import into the extension

1. Open Fieldnote **Career record** (options page).
2. **Import** → choose `mohit-koley-fieldnote-import.json`.
3. Review **Projects**, **Experience**, **Profile**, and **Team**.
4. **Save changes**.

Regenerate after edits:

```bash
node scripts/generate-mohit-import.mjs
```

Three flagship apps are marked **Team** so they export in a Brainovatech team pack; Twila Shop stays **Personal**.