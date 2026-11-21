import { useEffect, useState } from 'react';
import { draftAnswerWithAi } from '../../shared/ai/draftAnswer';
import { activeProvider, defaultAiSettings } from '../../shared/ai/defaults';
import type { AiSettings } from '../../shared/ai/types';
import { newAnswer } from '../../shared/defaults';
import { loadAiSettings } from '../../shared/storage';
import type { ApplicationAnswer, Profile } from '../../shared/types';
import {
  AddButton,
  EmptyRecord,
  FormGrid,
  Note,
  RecordHeading,
  SectionHeader,
  SelectField,
  TextAreaField,
  TextField,
} from '../components';

interface Props {
  profile: Profile;
  update: (updater: (profile: Profile) => Profile) => void;
}

const ANSWER_PRESETS: Array<{
  label: string;
  keywords: string;
  category: ApplicationAnswer['category'];
}> = [
  { label: 'Why this company?', keywords: 'why this company, why us, interest in', category: 'Application answer' },
  { label: 'Why this role?', keywords: 'why this role, why this position, why are you applying', category: 'Application answer' },
  { label: 'Why relocate?', keywords: 'why relocate, relocation reason, move to', category: 'Application answer' },
  { label: 'Why freelance?', keywords: 'why freelance, why contract, independent work', category: 'Proposal' },
  { label: 'Relevant project', keywords: 'relevant project, describe a project, case study', category: 'Application answer' },
  { label: 'How did you hear about us?', keywords: 'hear about, how did you find, referral source', category: 'Application answer' },
  { label: 'Availability and rate', keywords: 'availability and rate, rate and availability, my rate', category: 'Proposal' },
  { label: 'Client kickoff message', keywords: 'kickoff, getting started, project start', category: 'Message' },
  { label: 'Follow-up message', keywords: 'follow up, following up, checking in', category: 'Message' },
];

function openAiProviders(): void {
  window.location.hash = 'ai';
}

export function AnswersSection({ profile, update }: Props) {
  const [aiSettings, setAiSettings] = useState<AiSettings>(defaultAiSettings);
  const [draftingId, setDraftingId] = useState('');
  const [draftError, setDraftError] = useState('');
  const [draftNotice, setDraftNotice] = useState('');

  useEffect(() => {
    let cancelled = false;
    loadAiSettings()
      .then((stored) => {
        if (!cancelled) setAiSettings(stored);
      })
      .catch(() => {
        if (!cancelled) setAiSettings(defaultAiSettings());
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const provider = activeProvider(aiSettings);

  function addAnswer(preset?: (typeof ANSWER_PRESETS)[number]) {
    update((current) => {
      const answer = newAnswer();
      if (preset) {
        answer.keywords = preset.keywords;
        answer.category = preset.category;
      }
      return { ...current, answers: [...current.answers, answer] };
    });
  }

  function patchAnswer(id: string, patch: Partial<ApplicationAnswer>) {
    update((current) => ({
      ...current,
      answers: current.answers.map((entry) =>
        entry.id === id ? { ...entry, ...patch } : entry,
      ),
    }));
  }

  function removeAnswer(index: number) {
    const entry = profile.answers[index];
    if (entry && (entry.keywords || entry.answer || entry.shortAnswer || entry.detailedAnswer)) {
      const confirmed = window.confirm('Remove this saved answer?');
      if (!confirmed) return;
    }
    update((current) => ({
      ...current,
      answers: current.answers.filter((_, currentIndex) => currentIndex !== index),
    }));
  }

  function moveAnswer(index: number, direction: -1 | 1) {
    update((current) => {
      const next = [...current.answers];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...current, answers: next };
    });
  }

  async function draftWithAi(entry: ApplicationAnswer) {
    if (!provider) {
      setDraftError('Add and enable an AI provider first, then come back to draft answers.');
      return;
    }
    if (!entry.keywords.trim()) {
      setDraftError('Add a “Question contains” phrase so the model knows which prompt to write for.');
      return;
    }

    setDraftingId(entry.id);
    setDraftError('');
    setDraftNotice('');
    try {
      const drafted = await draftAnswerWithAi({
        provider,
        profile,
        keywords: entry.keywords,
        category: entry.category,
        existing: {
          shortAnswer: entry.shortAnswer,
          answer: entry.answer,
          detailedAnswer: entry.detailedAnswer,
        },
      });
      patchAnswer(entry.id, drafted);
      setDraftNotice(`Drafted with ${provider.name}. Review before you rely on it in applications.`);
    } catch (error) {
      setDraftError(error instanceof Error ? error.message : 'AI draft failed.');
    } finally {
      setDraftingId('');
    }
  }

  return (
    <>
      <SectionHeader
        title="Answers"
        description="Reusable answers in short, standard, and detailed lengths. Fieldnote uses one when any phrase you set appears in the question. Draft with AI from your career record when a provider is ready."
        action={<AddButton onClick={() => addAnswer()}>Add answer</AddButton>}
      />

      <div className="answer-presets" aria-label="Common answer templates">
        {ANSWER_PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            className="answer-presets__chip"
            onClick={() => addAnswer(preset)}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {!provider && (
        <div className="section-tail">
          <Note title="AI drafting needs a provider.">
            Configure one under{' '}
            <button type="button" className="text-link" onClick={openAiProviders}>
              AI providers
            </button>
            , then use <strong>Draft with AI</strong> on any answer.
          </Note>
        </div>
      )}

      {(draftError || draftNotice) && (
        <div
          className={draftError ? 'banner banner--error' : 'banner banner--notice'}
          role={draftError ? 'alert' : 'status'}
        >
          <span>{draftError || draftNotice}</span>
          <button
            type="button"
            onClick={() => {
              setDraftError('');
              setDraftNotice('');
            }}
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="record-list">
        {profile.answers.length === 0 ? (
          <EmptyRecord
            title="No saved answers yet"
            body="Start from a common template above, or add a blank answer for how you heard about the role, why this company, or a client kickoff message."
            action={<AddButton onClick={() => addAnswer()}>Add your first answer</AddButton>}
          />
        ) : (
          profile.answers.map((entry, index) => (
            <section className="record-block" key={entry.id}>
              <RecordHeading
                index={index}
                title="Answer"
                subtitle={[entry.category, entry.keywords].filter(Boolean).join(' · ')}
                onMoveUp={() => moveAnswer(index, -1)}
                onMoveDown={() => moveAnswer(index, 1)}
                onRemove={() => removeAnswer(index)}
                canMoveUp={index > 0}
                canMoveDown={index < profile.answers.length - 1}
              />
              <div className="answer-ai-bar">
                <button
                  type="button"
                  className="fn-button fn-button--secondary"
                  disabled={draftingId === entry.id || Boolean(draftingId)}
                  onClick={() => void draftWithAi(entry)}
                >
                  {draftingId === entry.id ? 'Drafting…' : 'Draft with AI'}
                </button>
                <p className="fn-hint">
                  Writes short, standard, and detailed versions from your career record
                  {provider ? ` via ${provider.name}` : ''}.
                </p>
              </div>
              <FormGrid>
                <SelectField
                  id={`category-${entry.id}`}
                  label="Type"
                  value={entry.category}
                  onChange={(value) =>
                    patchAnswer(entry.id, {
                      category: value as ApplicationAnswer['category'],
                    })
                  }
                  options={[
                    { value: 'Application answer', label: 'Application answer' },
                    { value: 'Proposal', label: 'Proposal / pitch' },
                    { value: 'Message', label: 'Client message' },
                  ]}
                  placeholder="Application answer"
                />
                <TextField
                  id={`keywords-${entry.id}`}
                  label="Question contains"
                  value={entry.keywords}
                  onChange={(value) => patchAnswer(entry.id, { keywords: value })}
                  placeholder="hear about, referral"
                  hint="Separate alternatives with commas."
                />
                <TextAreaField
                  id={`short-${entry.id}`}
                  label="Short answer"
                  value={entry.shortAnswer}
                  onChange={(value) => patchAnswer(entry.id, { shortAnswer: value })}
                  placeholder="A one-line version for single-line input fields."
                  rows={2}
                  className="form-grid__full"
                  optional
                  hint="Used for single-line inputs when available."
                />
                <TextAreaField
                  id={`answer-${entry.id}`}
                  label="Standard answer"
                  value={entry.answer}
                  onChange={(value) => patchAnswer(entry.id, { answer: value })}
                  placeholder="Write the answer exactly as you would want it submitted."
                  rows={4}
                  className="form-grid__full"
                  hint="The default for most text fields."
                />
                <TextAreaField
                  id={`detailed-${entry.id}`}
                  label="Detailed answer"
                  value={entry.detailedAnswer}
                  onChange={(value) => patchAnswer(entry.id, { detailedAnswer: value })}
                  placeholder="A longer version for open-ended textareas."
                  rows={6}
                  className="form-grid__full"
                  optional
                  hint="Used for large textareas when available."
                />
              </FormGrid>
            </section>
          ))
        )}
      </div>

      {profile.answers.length > 0 && (
        <div className="section-tail">
          <AddButton onClick={() => addAnswer()}>Add another answer</AddButton>
        </div>
      )}

      <div className="section-tail">
        <Note title="Keep answers specific.">
          A phrase like “why this company” will match any question that contains it. Avoid single
          common words such as “you” — they can match almost anything. When several phrases are
          listed, any one of them can trigger the answer. Fieldnote uses the short version for
          single-line inputs, the detailed version for large textareas, and the standard version
          otherwise. It never fills voluntary diversity, disability, veteran, or demographic
          questions, even if an answer exists here.
        </Note>
      </div>
    </>
  );
}
