import type { AiProvider, AiSettings } from './types';

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function normalizeProvider(value: unknown): AiProvider | null {
  const item = asRecord(value);
  const id = text(item.id);
  const name = text(item.name);
  const baseUrl = text(item.baseUrl);
  if (!id || !name || !baseUrl) return null;
  return {
    id,
    name,
    baseUrl,
    apiKey: text(item.apiKey),
    model: text(item.model),
    enabled: item.enabled !== false,
    presetId: text(item.presetId) || undefined,
  };
}

export function defaultAiSettings(): AiSettings {
  return {
    enabled: false,
    activeProviderId: '',
    providers: [],
    fillRemainingFields: true,
  };
}

export function normalizeAiSettings(value: unknown): AiSettings {
  const item = asRecord(value);
  const providers = (Array.isArray(item.providers) ? item.providers : [])
    .map(normalizeProvider)
    .filter((entry): entry is AiProvider => Boolean(entry));
  const activeProviderId = text(item.activeProviderId);
  return {
    enabled: item.enabled === true,
    activeProviderId:
      activeProviderId && providers.some((provider) => provider.id === activeProviderId)
        ? activeProviderId
        : providers[0]?.id ?? '',
    providers,
    fillRemainingFields: item.fillRemainingFields !== false,
  };
}

export function activeProvider(settings: AiSettings): AiProvider | null {
  if (!settings.enabled) return null;
  const provider =
    settings.providers.find((item) => item.id === settings.activeProviderId && item.enabled) ??
    settings.providers.find((item) => item.enabled) ??
    null;
  if (!provider) return null;
  if (!provider.apiKey.trim() || !provider.baseUrl.trim() || !provider.model.trim()) return null;
  return provider;
}
