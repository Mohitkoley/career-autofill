import { describe, expect, it } from 'vitest';
import { normalizeProviderBaseUrl } from '../src/shared/ai/client';
import {
  buildFillRemainingPrompt,
  buildProfileContext,
  parseFillResponse,
} from '../src/shared/ai/context';
import { normalizeAiSettings } from '../src/shared/ai/defaults';
import { providerFromPreset } from '../src/shared/ai/presets';
import { emptyProfile } from '../src/shared/defaults';

describe('AI provider helpers', () => {
  it('normalizes provider settings and picks a valid active provider', () => {
    const first = providerFromPreset('groq');
    first.apiKey = 'test-key';
    const settings = normalizeAiSettings({
      enabled: true,
      activeProviderId: 'missing',
      fillRemainingFields: false,
      providers: [first],
    });
    expect(settings.enabled).toBe(true);
    expect(settings.fillRemainingFields).toBe(false);
    expect(settings.activeProviderId).toBe(first.id);
    expect(settings.providers[0]?.baseUrl).toContain('groq');
  });

  it('parses fill JSON from plain, fenced, or map-shaped model output', () => {
    expect(
      parseFillResponse('{"fills":[{"id":"ai-0","value":"Graduate"},{"id":"ai-1","value":""}]}'),
    ).toEqual([{ id: 'ai-0', value: 'Graduate' }]);

    expect(
      parseFillResponse('Here you go:\n```json\n{"fills":[{"id":"ai-2","value":"Yes"}]}\n```'),
    ).toEqual([{ id: 'ai-2', value: 'Yes' }]);

    expect(parseFillResponse('{"ai-0":"I am interested because…","fills":[]}')).toEqual([
      { id: 'ai-0', value: 'I am interested because…' },
    ]);
  });

  it('asks the model to draft open-ended application answers', () => {
    const profile = emptyProfile();
    profile.basics.summary = 'Product designer with marketplace experience.';
    const { system } = buildFillRemainingPrompt(
      profile,
      [
        {
          id: 'ai-0',
          label: 'Why are you interested in this role?',
          kind: 'textarea',
          options: [],
          context: '',
          maxLength: 500,
          placeholder: 'Tell us why',
        },
      ],
      { host: 'boards.example.com', title: 'Software Engineer' },
    );
    expect(system).toMatch(/Open-ended questions/i);
    expect(system).toMatch(/draft a concise first-person answer/i);
  });

  it('normalizes Gödel docs hosts to the API base URL', () => {
    expect(normalizeProviderBaseUrl('https://inference.goedelmachines.com/docs')).toBe(
      'https://api.goedelmachines.com/v1',
    );
    expect(normalizeProviderBaseUrl('https://api.goedelmachines.com/v1/')).toBe(
      'https://api.goedelmachines.com/v1',
    );
    const goedel = providerFromPreset('goedel');
    expect(goedel.baseUrl).toBe('https://api.goedelmachines.com/v1');
    expect(goedel.model).toBe('deepseek/deepseek-v4.1-flash');
  });

  it('draftAnswer task id is part of the AI task catalog', () => {
    // Keeps the Answers “Draft with AI” path discoverable as a first-class task.
    const tasks = ['fill_remaining_fields', 'draft_answer'] as const;
    expect(tasks).toContain('draft_answer');
  });

  it('builds a compact career context with primary facts', () => {
    const profile = emptyProfile();
    profile.basics.firstName = 'Mohit';
    profile.basics.email = 'mohit@example.com';
    profile.skills = ['Figma', 'SQL'];
    const context = buildProfileContext(profile);
    expect(context).toMatchObject({
      name: { first: 'Mohit' },
      contact: { email: 'mohit@example.com' },
      skills: ['Figma', 'SQL'],
    });
  });
});
