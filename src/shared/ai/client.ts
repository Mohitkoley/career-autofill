import type { AiChatRequest, AiProvider } from './types';

/**
 * Correct common paste mistakes (docs host, missing /v1) for known providers.
 */
export function normalizeProviderBaseUrl(baseUrl: string): string {
  let trimmed = baseUrl.trim().replace(/\/+$/, '');
  if (!trimmed) return trimmed;

  try {
    const url = new URL(trimmed);
    if (/(^|\.)goedelmachines\.com$/i.test(url.hostname)) {
      return 'https://api.goedelmachines.com/v1';
    }
  } catch {
    // Keep the raw value; chatUrl will still attempt it.
  }

  if (/\/chat\/completions$/i.test(trimmed)) {
    trimmed = trimmed.replace(/\/chat\/completions$/i, '');
  }
  return trimmed.replace(/\/+$/, '');
}

function chatUrl(baseUrl: string): string {
  const trimmed = normalizeProviderBaseUrl(baseUrl);
  if (/\/chat\/completions$/i.test(trimmed)) return trimmed;
  return `${trimmed}/chat/completions`;
}

function isGoedelProvider(provider: AiProvider): boolean {
  return (
    provider.presetId === 'goedel' ||
    /goedelmachines\.com/i.test(provider.baseUrl) ||
    /goedel/i.test(provider.name)
  );
}

export function providerOrigin(baseUrl: string): string | null {
  try {
    return new URL(chatUrl(baseUrl)).origin;
  } catch {
    return null;
  }
}

export async function requestHostAccess(baseUrl: string): Promise<boolean> {
  const origin = providerOrigin(baseUrl);
  if (!origin) return false;
  if (typeof chrome === 'undefined' || !chrome.permissions?.request) return true;
  const pattern = `${origin}/*`;
  try {
    const already = await chrome.permissions.contains({ origins: [pattern] });
    if (already) return true;
    return await chrome.permissions.request({ origins: [pattern] });
  } catch {
    return false;
  }
}

function extractContent(payload: unknown): string {
  if (!payload || typeof payload !== 'object') return '';
  const root = payload as Record<string, unknown>;
  if (typeof root.error === 'object' && root.error) {
    const err = root.error as Record<string, unknown>;
    const message = typeof err.message === 'string' ? err.message : 'Provider returned an error.';
    throw new Error(message);
  }
  const choices = Array.isArray(root.choices) ? root.choices : [];
  const first = choices[0];
  if (!first || typeof first !== 'object') return '';
  const message = (first as Record<string, unknown>).message;
  if (message && typeof message === 'object') {
    const content = (message as Record<string, unknown>).content;
    if (typeof content === 'string') return content;
  }
  const text = (first as Record<string, unknown>).text;
  return typeof text === 'string' ? text : '';
}

export async function chatCompletion(request: AiChatRequest): Promise<string> {
  const { provider } = request;
  if (!provider.baseUrl.trim()) throw new Error('Add a base URL for this AI provider.');
  if (!provider.apiKey.trim()) throw new Error('Add an API key for this AI provider.');
  if (!provider.model.trim()) throw new Error('Add a model id for this AI provider.');

  const allowed = await requestHostAccess(provider.baseUrl);
  if (!allowed) {
    throw new Error(
      'Chrome blocked network access to this provider. Allow the host when prompted, then try again.',
    );
  }

  const model = provider.model.trim() || (isGoedelProvider(provider) ? 'deepseek/deepseek-v4.1-flash' : '');
  const body: Record<string, unknown> = {
    model,
    messages: request.messages,
    temperature: request.temperature ?? 0,
  };
  if (typeof request.maxTokens === 'number') body.max_tokens = request.maxTokens;
  if (request.jsonMode) body.response_format = { type: 'json_object' };
  // Gödel DeepSeek reasoning is on by default; turn it off for structured JSON fills.
  if (isGoedelProvider(provider)) {
    body.chat_template_kwargs = { thinking: false };
  }

  const response = await fetch(chatUrl(provider.baseUrl), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${provider.apiKey.trim()}`,
    },
    body: JSON.stringify(body),
  });

  const rawText = await response.text();
  let parsed: unknown = null;
  try {
    parsed = rawText ? JSON.parse(rawText) : null;
  } catch {
    parsed = null;
  }

  if (!response.ok) {
    if (response.status === 402) {
      throw new Error('This provider key is out of credit. Add credit or use another key.');
    }
    if (response.status === 429) {
      const retry = response.headers.get('Retry-After');
      throw new Error(
        retry
          ? `Rate limited by the provider. Retry after ${retry}s.`
          : 'Rate limited by the provider. Wait a moment and try again.',
      );
    }
    const message =
      parsed && typeof parsed === 'object' && parsed !== null
        ? String(
            (parsed as { error?: { message?: string }; message?: string }).error?.message ||
              (parsed as { message?: string }).message ||
              rawText.slice(0, 240),
          )
        : rawText.slice(0, 240) || `HTTP ${response.status}`;
    throw new Error(message || `Provider returned ${response.status}.`);
  }

  const content = extractContent(parsed);
  if (!content.trim()) throw new Error('The provider returned an empty response.');
  return content;
}

export async function testProvider(provider: AiProvider): Promise<string> {
  const content = await chatCompletion({
    provider,
    temperature: 0,
    maxTokens: 32,
    messages: [
      {
        role: 'user',
        content: 'Reply with the single word ok and nothing else.',
      },
    ],
  });
  return content.trim().slice(0, 80);
}
