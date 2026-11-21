import { chatCompletion } from './client';
import { buildProfileContext } from './context';
import type { AiProvider } from './types';
import type { ApplicationAnswer, Profile } from '../types';

export type DraftedAnswer = Pick<
  ApplicationAnswer,
  'shortAnswer' | 'answer' | 'detailedAnswer'
>;

function parseDraftedAnswer(raw: string): DraftedAnswer | null {
  const trimmed = raw.trim();
  let jsonText = trimmed;
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed);
  if (fenced) jsonText = fenced[1].trim();
  else {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start >= 0 && end > start) jsonText = trimmed.slice(start, end + 1);
  }

  try {
    const parsed = JSON.parse(jsonText) as Record<string, unknown>;
    const shortAnswer =
      typeof parsed.shortAnswer === 'string'
        ? parsed.shortAnswer.trim()
        : typeof parsed.short === 'string'
          ? parsed.short.trim()
          : '';
    const answer =
      typeof parsed.answer === 'string'
        ? parsed.answer.trim()
        : typeof parsed.standardAnswer === 'string'
          ? parsed.standardAnswer.trim()
          : '';
    const detailedAnswer =
      typeof parsed.detailedAnswer === 'string'
        ? parsed.detailedAnswer.trim()
        : typeof parsed.detailed === 'string'
          ? parsed.detailed.trim()
          : '';
    if (!shortAnswer && !answer && !detailedAnswer) return null;
    return {
      shortAnswer: shortAnswer || answer.slice(0, 160),
      answer: answer || detailedAnswer || shortAnswer,
      detailedAnswer: detailedAnswer || answer || shortAnswer,
    };
  } catch {
    return null;
  }
}

export async function draftAnswerWithAi(input: {
  provider: AiProvider;
  profile: Profile;
  keywords: string;
  category: ApplicationAnswer['category'];
  existing?: Partial<DraftedAnswer>;
}): Promise<DraftedAnswer> {
  const keywords = input.keywords.trim() || 'general application question';
  const system = [
    'You write reusable job-application answers for a candidate.',
    'Use only facts from the career record. Never invent employers, degrees, metrics, or skills.',
    'Write in first person, calm and specific. No exclamation marks.',
    'Produce three lengths for the same intent:',
    'shortAnswer: one sentence, under 160 characters;',
    'answer: 2–4 sentences for a normal text field;',
    'detailedAnswer: a fuller paragraph for open textareas (about 80–160 words).',
    'If saved draft fragments are provided, improve them rather than ignoring them.',
    'Return JSON only: {"shortAnswer":"...","answer":"...","detailedAnswer":"..."}',
  ].join(' ');

  const user = JSON.stringify(
    {
      task: 'draft_answer',
      category: input.category,
      questionHints: keywords,
      existingDraft: {
        shortAnswer: input.existing?.shortAnswer?.trim() || undefined,
        answer: input.existing?.answer?.trim() || undefined,
        detailedAnswer: input.existing?.detailedAnswer?.trim() || undefined,
      },
      careerRecord: buildProfileContext(input.profile),
    },
    null,
    0,
  );

  let raw: string;
  try {
    raw = await chatCompletion({
      provider: input.provider,
      temperature: 0.4,
      maxTokens: 1200,
      jsonMode: true,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (!/response_format|json_object|unsupported/i.test(message)) throw error;
    raw = await chatCompletion({
      provider: input.provider,
      temperature: 0.4,
      maxTokens: 1200,
      jsonMode: false,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    });
  }

  const drafted = parseDraftedAnswer(raw);
  if (!drafted) {
    throw new Error('The provider returned an answer that Fieldnote could not read. Try again.');
  }
  return drafted;
}
