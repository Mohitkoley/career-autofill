import { makeId } from '../defaults';
import type { AiProvider } from './types';

export type AiProviderPreset = {
  id: string;
  name: string;
  baseUrl: string;
  /** Suggested default model; users can change it. */
  model: string;
  docsUrl: string;
  hint: string;
};

/**
 * OpenAI-compatible providers people commonly use for free or low-cost
 * inference. Any other host can be added as a custom provider.
 */
export const AI_PROVIDER_PRESETS: AiProviderPreset[] = [
  {
    id: 'goedel',
    name: 'Gödel Machines',
    baseUrl: 'https://api.goedelmachines.com/v1',
    model: 'deepseek/deepseek-v4.1-flash',
    docsUrl: 'https://inference.goedelmachines.com/docs',
    hint:
      'OpenAI-compatible. Use base URL https://api.goedelmachines.com/v1 (not the docs host). Free keys retain prompts — prefer a paid key for career data.',
  },
  {
    id: 'groq',
    name: 'Groq',
    baseUrl: 'https://api.groq.com/openai/v1',
    model: 'llama-3.3-70b-versatile',
    docsUrl: 'https://console.groq.com/keys',
    hint: 'Fast free tier. OpenAI-compatible chat completions.',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'openrouter/auto',
    docsUrl: 'https://openrouter.ai/keys',
    hint: 'Many models behind one OpenAI-compatible endpoint.',
  },
  {
    id: 'together',
    name: 'Together AI',
    baseUrl: 'https://api.together.xyz/v1',
    model: 'meta-llama/Meta-Llama-3.1-70B-Instruct-Turbo',
    docsUrl: 'https://api.together.xyz/settings/api-keys',
    hint: 'OpenAI-compatible; generous context on larger models.',
  },
  {
    id: 'fireworks',
    name: 'Fireworks',
    baseUrl: 'https://api.fireworks.ai/inference/v1',
    model: 'accounts/fireworks/models/llama-v3p1-70b-instruct',
    docsUrl: 'https://fireworks.ai/account/api-keys',
    hint: 'OpenAI-compatible inference API.',
  },
  {
    id: 'custom',
    name: 'Custom OpenAI-compatible',
    baseUrl: 'https://api.example.com/v1',
    model: 'your-model-id',
    docsUrl: '',
    hint: 'Any host that exposes POST /v1/chat/completions.',
  },
];

export function providerFromPreset(presetId: string): AiProvider {
  const preset = AI_PROVIDER_PRESETS.find((item) => item.id === presetId) ?? AI_PROVIDER_PRESETS[AI_PROVIDER_PRESETS.length - 1];
  return {
    id: makeId(),
    name: preset.name,
    baseUrl: preset.baseUrl,
    apiKey: '',
    model: preset.model,
    enabled: true,
    presetId: preset.id,
  };
}

export function emptyCustomProvider(): AiProvider {
  return providerFromPreset('custom');
}
