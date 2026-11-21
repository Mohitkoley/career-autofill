import { applyAiFills, listAiTargets, runAutofill, undoLastFill } from './engine';
import type { AiFieldFill, AiFieldTarget } from '../shared/ai/types';
import type { FillOptions, FillOutcome, Profile } from '../shared/types';

interface FieldnotePageApi {
  fill: (profile: Profile, options: FillOptions) => FillOutcome;
  listAiTargets: (overwriteExisting: boolean) => AiFieldTarget[];
  applyAiFills: (
    fills: AiFieldFill[],
    overwriteExisting: boolean,
    showToast?: boolean,
  ) => FillOutcome;
  undo: () => boolean;
}

declare global {
  interface Window {
    __fieldnote?: FieldnotePageApi;
  }
}

const api: FieldnotePageApi = {
  fill: (profile, options) => runAutofill(profile, options),
  listAiTargets: (overwriteExisting) => listAiTargets(overwriteExisting),
  applyAiFills: (fills, overwriteExisting, showToast) =>
    applyAiFills(fills, overwriteExisting, showToast),
  undo: () => undoLastFill(),
};

window.__fieldnote = api;
