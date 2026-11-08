import type { Links, Profile } from '../../shared/types';
import { FormGrid, Note, SectionHeader, TextField } from '../components';

interface Props {
  profile: Profile;
  update: (updater: (profile: Profile) => Profile) => void;
}

export function LinksSection({ profile, update }: Props) {
  function patchLink(key: keyof Links, value: string) {
    update((current) => ({
      ...current,
      links: { ...current.links, [key]: value },
    }));
  }

  return (
    <>
      <SectionHeader
        title="Links"
        description="One clickable trail of your work. Fieldnote fills these only into fields that name the network or link type."
      />

      <div className="section-stack">
        <section className="form-section">
          <div className="form-section__head">
            <h2>Professional profiles</h2>
            <p>Use the public URL, including the domain.</p>
          </div>
          <FormGrid>
            <TextField
              id="linkedin"
              label="LinkedIn"
              type="url"
              value={profile.links.linkedin}
              onChange={(value) => patchLink('linkedin', value)}
              placeholder="https://linkedin.com/in/…"
              autoComplete="url"
            />
            <TextField
              id="github"
              label="GitHub"
              type="url"
              value={profile.links.github}
              onChange={(value) => patchLink('github', value)}
              placeholder="https://github.com/…"
              autoComplete="url"
              optional
            />
            <TextField
              id="portfolio"
              label="Portfolio"
              type="url"
              value={profile.links.portfolio}
              onChange={(value) => patchLink('portfolio', value)}
              placeholder="https://your-work.com"
              autoComplete="url"
              optional
            />
            <TextField
              id="website"
              label="Personal website"
              type="url"
              value={profile.links.website}
              onChange={(value) => patchLink('website', value)}
              placeholder="https://your-name.com"
              autoComplete="url"
              optional
            />
            <TextField
              id="twitter"
              label="X / Twitter"
              type="url"
              value={profile.links.twitter}
              onChange={(value) => patchLink('twitter', value)}
              placeholder="https://x.com/…"
              optional
            />
            <TextField
              id="otherLink"
              label="Other link"
              type="url"
              value={profile.links.other}
              onChange={(value) => patchLink('other', value)}
              placeholder="Behance, Dribbble, Google Scholar…"
              optional
            />
          </FormGrid>
        </section>

        <Note title="Links are personal.">
          Fieldnote will not put these into a generic “Website” field unless the form clearly asks
          for a personal or professional URL. It never posts, follows, or contacts anyone.
        </Note>
      </div>
    </>
  );
}
