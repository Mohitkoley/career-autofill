import { newAnswer } from '../../shared/defaults';
import type { ApplicationAnswer, Profile } from '../../shared/types';
import {
  AddButton,
  EmptyRecord,
  FormGrid,
  Note,
  RecordHeading,
  SectionHeader,
  TextAreaField,
  TextField,
} from '../components';

interface Props {
  profile: Profile;
  update: (updater: (profile: Profile) => Profile) => void;
}

export function AnswersSection({ profile, update }: Props) {
  function addAnswer() {
    update((current) => ({ ...current, answers: [...current.answers, newAnswer()] }));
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
    if (entry && (entry.keywords || entry.answer)) {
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

  return (
    <>
      <SectionHeader
        title="Answers"
        description="Reusable answers for questions that are not standard fields. Fieldnote uses one when any phrase you set appears in the question."
        action={<AddButton onClick={addAnswer}>Add answer</AddButton>}
      />

      <div className="record-list">
        {profile.answers.length === 0 ? (
          <EmptyRecord
            title="No saved answers yet"
            body="Think of questions every application asks: how you heard about the role, why this company, or a short note about your working style."
            action={<AddButton onClick={addAnswer}>Add your first answer</AddButton>}
          />
        ) : (
          profile.answers.map((entry, index) => (
            <section className="record-block" key={entry.id}>
              <RecordHeading
                index={index}
                title="Answer"
                subtitle={entry.keywords}
                onMoveUp={() => moveAnswer(index, -1)}
                onMoveDown={() => moveAnswer(index, 1)}
                onRemove={() => removeAnswer(index)}
                canMoveUp={index > 0}
                canMoveDown={index < profile.answers.length - 1}
              />
              <FormGrid>
                <TextField
                  id={`keywords-${entry.id}`}
                  label="Question contains"
                  value={entry.keywords}
                  onChange={(value) => patchAnswer(entry.id, { keywords: value })}
                  placeholder="hear about, referral"
                  className="form-grid__full"
                  hint="Separate alternatives with commas. A phrase should be specific enough that it rarely appears in a different question."
                />
                <TextAreaField
                  id={`answer-${entry.id}`}
                  label="Answer"
                  value={entry.answer}
                  onChange={(value) => patchAnswer(entry.id, { answer: value })}
                  placeholder="Write the answer exactly as you would want it submitted."
                  rows={5}
                  className="form-grid__full"
                />
              </FormGrid>
            </section>
          ))
        )}
      </div>

      {profile.answers.length > 0 && (
        <div className="section-tail">
          <AddButton onClick={addAnswer}>Add another answer</AddButton>
        </div>
      )}

      <div className="section-tail">
        <Note title="Keep answers specific.">
          A phrase like “why this company” will match any question that contains it. Avoid single
          common words such as “you” — they can match almost anything. When several phrases are
          listed, any one of them can trigger the answer. Fieldnote never fills
          voluntary diversity, disability, veteran, or demographic questions, even if an answer
          exists here.
        </Note>
      </div>
    </>
  );
}
