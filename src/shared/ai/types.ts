/** Stable task ids — add new tasks here as capabilities grow. */
export type AiTaskId = 'fill_remaining_fields' | 'draft_answer';

export interface AiProvider {
  id: string;
  /** Display name in settings and the popup. */
  name: string;
  /**
   * OpenAI-compatible base URL ending before `/chat/completions`.
   * Example: `https://api.groq.com/openai/v1`
   */
  baseUrl: string;
  apiKey: string;
  model: string;
  enabled: boolean;
  /** Optional preset id when created from a known free provider. */
  presetId?: string;
}

export interface AiSettings {
  /** Master switch — when off, Fill never calls a provider. */
  enabled: boolean;
  activeProviderId: string;
  providers: AiProvider[];
  /**
   * After rule-based fill, ask the active provider to map remaining empty
   * fields using the career record as context.
   */
  fillRemainingFields: boolean;
}

export interface AiChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AiChatRequest {
  provider: AiProvider;
  messages: AiChatMessage[];
  temperature?: number;
  maxTokens?: number;
  /** Prefer JSON object responses when the provider supports it. */
  jsonMode?: boolean;
}

export interface AiFieldTarget {
  id: string;
  label: string;
  kind: string;
  options: string[];
  context: string;
  /** HTML maxlength when present; 0 means unknown. */
  maxLength: number;
  placeholder: string;
}

export interface AiFieldFill {
  id: string;
  value: string;
}

export interface AiFillResult {
  fills: AiFieldFill[];
  providerName: string;
  model: string;
  /** Raw model text when JSON parsing found no usable fills (for diagnostics). */
  rawPreview?: string;
}
