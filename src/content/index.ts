import { runAutofill, undoLastFill } from './engine';
import type { FillOptions, FillOutcome, Profile } from '../shared/types';

interface FieldnotePageApi {
  fill: (profile: Profile, options: FillOptions) => FillOutcome;
  undo: () => boolean;
}

declare global {
  interface Window {
    __fieldnote?: FieldnotePageApi;
  }
}

const api: FieldnotePageApi = {
  fill: (profile, options) => runAutofill(profile, options),
  undo: () => undoLastFill(),
};

window.__fieldnote = api;
