import { chatCompletion } from './client';
import { buildFillRemainingPrompt, parseFillResponse } from './context';
import type { AiFieldFill, AiFieldTarget, AiFillResult, AiProvider } from './types';
import type { Profile } from '../types';

const MAX_FIELDS = 36;

export async function fillRemainingFieldsWithAi(input: {
  provider: AiProvider;
  profile: Profile;
  fields: AiFieldTarget[];
  page: { host: string; title: string };
}): Promise<AiFillResult> {
  const fields = input.fields.slice(0, MAX_FIELDS);
  if (fields.length === 0) {
    return { fills: [], providerName: input.provider.name, model: input.provider.model };
  }

  const { system, user } = buildFillRemainingPrompt(input.profile, fields, input.page);

  let raw: string;
  try {
    raw = await chatCompletion({
      provider: input.provider,
      temperature: 0.35,
      maxTokens: 2200,
      jsonMode: true,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    });
  } catch (error) {
    // Some free endpoints reject response_format; retry without it.
    const message = error instanceof Error ? error.message : String(error);
    if (!/response_format|json_object|unsupported/i.test(message)) throw error;
    raw = await chatCompletion({
      provider: input.provider,
      temperature: 0.35,
      maxTokens: 2200,
      jsonMode: false,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    });
  }

  const allowed = new Set(fields.map((field) => field.id));
  const fills: AiFieldFill[] = parseFillResponse(raw)
    .filter((fill) => allowed.has(fill.id))
    .map((fill) => {
      const field = fields.find((item) => item.id === fill.id);
      if (field?.maxLength && field.maxLength > 0 && fill.value.length > field.maxLength) {
        return { ...fill, value: fill.value.slice(0, field.maxLength).trim() };
      }
      return fill;
    });

  return {
    fills,
    providerName: input.provider.name,
    model: input.provider.model,
    rawPreview: fills.length === 0 ? raw.slice(0, 280) : undefined,
  };
}
