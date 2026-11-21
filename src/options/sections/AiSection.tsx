import { useEffect, useState } from 'react';
import { normalizeProviderBaseUrl, requestHostAccess, testProvider } from '../../shared/ai/client';
import { activeProvider, defaultAiSettings } from '../../shared/ai/defaults';
import { AI_PROVIDER_PRESETS, providerFromPreset } from '../../shared/ai/presets';
import type { AiProvider, AiSettings } from '../../shared/ai/types';
import { loadAiSettings, saveAiSettings } from '../../shared/storage';
import {
  AddButton,
  CheckboxField,
  EmptyRecord,
  FormGrid,
  Note,
  SectionHeader,
  SelectField,
  TextField,
} from '../components';

export function AiSection() {
  const [settings, setSettings] = useState<AiSettings>(defaultAiSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [testingId, setTestingId] = useState('');
  const [selectedId, setSelectedId] = useState('');

  useEffect(() => {
    let cancelled = false;
    loadAiSettings()
      .then((stored) => {
        if (cancelled) return;
        setSettings(stored);
        setSelectedId(stored.activeProviderId || stored.providers[0]?.id || '');
        setLoading(false);
      })
      .catch((loadError: unknown) => {
        if (cancelled) return;
        setError(loadError instanceof Error ? loadError.message : 'AI settings could not be loaded.');
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const selected =
    settings.providers.find((provider) => provider.id === selectedId) ?? settings.providers[0] ?? null;

  async function persist(next: AiSettings, message = 'AI providers saved on this device.') {
    setSaving(true);
    setError('');
    try {
      await saveAiSettings(next);
      setSettings(next);
      if (message) setNotice(message);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'AI settings could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  function patchSettings(patch: Partial<AiSettings>) {
    void persist({ ...settings, ...patch });
  }

  function patchProvider(id: string, patch: Partial<AiProvider>) {
    const nextPatch = { ...patch };
    if (typeof nextPatch.baseUrl === 'string') {
      nextPatch.baseUrl = normalizeProviderBaseUrl(nextPatch.baseUrl) || nextPatch.baseUrl;
    }
    const providers = settings.providers.map((provider) =>
      provider.id === id ? { ...provider, ...nextPatch } : provider,
    );
    void persist({ ...settings, providers });
  }

  function addFromPreset(presetId: string) {
    const provider = providerFromPreset(presetId);
    const providers = [...settings.providers, provider];
    void persist(
      {
        ...settings,
        enabled: true,
        providers,
        activeProviderId: settings.activeProviderId || provider.id,
      },
      `${provider.name} added. Paste an API key, then test the connection.`,
    );
    setSelectedId(provider.id);
  }

  function removeProvider(id: string) {
    const providers = settings.providers.filter((provider) => provider.id !== id);
    const activeProviderId =
      settings.activeProviderId === id ? providers[0]?.id ?? '' : settings.activeProviderId;
    void persist({
      ...settings,
      providers,
      activeProviderId,
      enabled: providers.length > 0 ? settings.enabled : false,
    });
    setSelectedId(activeProviderId);
  }

  async function handleTest(provider: AiProvider) {
    setTestingId(provider.id);
    setError('');
    setNotice('');
    try {
      const normalizedUrl = normalizeProviderBaseUrl(provider.baseUrl) || provider.baseUrl;
      const candidate =
        normalizedUrl === provider.baseUrl ? provider : { ...provider, baseUrl: normalizedUrl };
      if (candidate.baseUrl !== provider.baseUrl) {
        patchProvider(provider.id, { baseUrl: candidate.baseUrl });
      }
      const allowed = await requestHostAccess(candidate.baseUrl);
      if (!allowed) {
        throw new Error('Host access was not granted for this provider URL.');
      }
      const reply = await testProvider(candidate);
      setNotice(`Connected to ${provider.name}. Reply: ${reply}`);
      if (!settings.activeProviderId) {
        await persist({ ...settings, enabled: true, activeProviderId: provider.id }, '');
      }
    } catch (testError) {
      setError(testError instanceof Error ? testError.message : 'Connection test failed.');
    } finally {
      setTestingId('');
    }
  }

  if (loading) {
    return (
      <>
        <SectionHeader
          title="AI providers"
          description="OpenAI-compatible endpoints that can map leftover application fields from your career record."
        />
        <p className="fn-hint">Loading providers…</p>
      </>
    );
  }

  const ready = activeProvider(settings);

  return (
    <>
      <SectionHeader
        title="AI providers"
        description="Add one or more OpenAI-compatible APIs. Fieldnote keeps rule-based fill first, then optionally asks the active provider to map remaining empty fields using your career record — never inventing facts."
        action={<AddButton onClick={() => addFromPreset('custom')}>Add custom provider</AddButton>}
      />

      <div className="section-stack">
        <section className="form-section">
          <div className="form-section__head">
            <h2>Assist settings</h2>
            <p>API keys stay in Chrome local storage on this device. They are not synced.</p>
          </div>
          <FormGrid>
            <CheckboxField
              id="ai-enabled"
              label="Enable AI assist"
              checked={settings.enabled}
              onChange={(checked) => patchSettings({ enabled: checked })}
              hint="When enabled and a provider is ready, the popup can fill leftover fields after the normal match."
            />
            <CheckboxField
              id="ai-fill-remaining"
              label="Use AI for remaining empty fields"
              checked={settings.fillRemainingFields}
              onChange={(checked) => patchSettings({ fillRemainingFields: checked })}
              hint="Same task for every provider: map empty form fields from your saved history."
            />
            <SelectField
              id="ai-active"
              label="Active provider"
              value={settings.activeProviderId}
              onChange={(value) => patchSettings({ activeProviderId: value })}
              options={settings.providers.map((provider) => ({
                value: provider.id,
                label: provider.name,
              }))}
              placeholder={settings.providers.length ? 'Select a provider' : 'Add a provider first'}
              optional
            />
            <div />
          </FormGrid>
          {ready ? (
            <Note>
              Ready: {ready.name} · {ready.model}. Turn on “Use AI assist” in the popup when filling a
              page.
            </Note>
          ) : (
            <Note>
              Add a provider, paste an API key, and test the connection before using AI assist.
            </Note>
          )}
          <Note title="Privacy">
            AI assist sends a compact career summary and empty field labels to the active provider.
            Gödel free keys (`sk-gm-free-…`) retain prompts for training — use a paid key
            (`sk-gm-paid-…`) if you do not want that. Base URL must be{' '}
            <code>https://api.goedelmachines.com/v1</code>, not the docs site.
          </Note>
        </section>

        <section className="form-section">
          <div className="form-section__head">
            <h2>Quick add</h2>
            <p>Presets for common free OpenAI-compatible hosts. You can change the model later.</p>
          </div>
          <div className="ai-preset-row">
            {AI_PROVIDER_PRESETS.filter((preset) => preset.id !== 'custom').map((preset) => (
              <button
                type="button"
                key={preset.id}
                className="fn-button fn-button--secondary"
                onClick={() => addFromPreset(preset.id)}
              >
                {preset.name}
              </button>
            ))}
          </div>
        </section>

        {settings.providers.length === 0 ? (
          <EmptyRecord
            title="No providers yet"
            body="Add Groq, OpenRouter, Together, Fireworks, or any custom /v1 chat-completions host."
            action={
              <AddButton onClick={() => addFromPreset('custom')}>Add your first provider</AddButton>
            }
          />
        ) : (
          <div className="record-list">
            {settings.providers.map((provider) => {
              const preset = AI_PROVIDER_PRESETS.find((item) => item.id === provider.presetId);
              const isSelected = selected?.id === provider.id;
              return (
                <section className="record-block" key={provider.id}>
                  <div className="record-heading">
                    <div className="record-heading__copy">
                      <p className="record-heading__index">
                        {provider.name}
                        {settings.activeProviderId === provider.id ? ' · Active' : ''}
                        {provider.enabled ? '' : ' · Paused'}
                      </p>
                      <p className="record-heading__subtitle">{provider.model || 'No model set'}</p>
                    </div>
                    <div className="record-heading__actions">
                      <button
                        type="button"
                        className="fn-button fn-button--secondary"
                        onClick={() => setSelectedId(provider.id)}
                      >
                        {isSelected ? 'Editing' : 'Edit'}
                      </button>
                      <button
                        type="button"
                        className="fn-button fn-button--secondary"
                        onClick={() => void handleTest(provider)}
                        disabled={testingId === provider.id || saving}
                      >
                        {testingId === provider.id ? 'Testing…' : 'Test'}
                      </button>
                      <button
                        type="button"
                        className="fn-button fn-button--secondary"
                        onClick={() => removeProvider(provider.id)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>

                  {isSelected && (
                    <FormGrid>
                      <TextField
                        id={`ai-name-${provider.id}`}
                        label="Display name"
                        value={provider.name}
                        onChange={(value) => patchProvider(provider.id, { name: value })}
                        placeholder="Groq"
                      />
                      <TextField
                        id={`ai-model-${provider.id}`}
                        label="Model"
                        value={provider.model}
                        onChange={(value) => patchProvider(provider.id, { model: value })}
                        placeholder="llama-3.3-70b-versatile"
                      />
                      <TextField
                        id={`ai-url-${provider.id}`}
                        label="Base URL"
                        value={provider.baseUrl}
                        onChange={(value) => patchProvider(provider.id, { baseUrl: value })}
                        placeholder="https://api.groq.com/openai/v1"
                        hint="OpenAI-compatible root. Fieldnote calls /chat/completions on this base."
                        className="form-grid__full"
                      />
                      <TextField
                        id={`ai-key-${provider.id}`}
                        label="API key"
                        type="password"
                        value={provider.apiKey}
                        onChange={(value) => patchProvider(provider.id, { apiKey: value })}
                        placeholder="Paste key"
                        hint={
                          preset?.docsUrl
                            ? `Stored only on this device. Keys: ${preset.docsUrl}`
                            : 'Stored only on this device.'
                        }
                        className="form-grid__full"
                      />
                      <CheckboxField
                        id={`ai-on-${provider.id}`}
                        label="Provider enabled"
                        checked={provider.enabled}
                        onChange={(checked) => patchProvider(provider.id, { enabled: checked })}
                      />
                      <div />
                    </FormGrid>
                  )}
                </section>
              );
            })}
          </div>
        )}

        {error ? (
          <div className="banner banner--error" role="alert">
            {error}
          </div>
        ) : null}
        {notice ? (
          <div className="banner banner--notice" role="status">
            {notice}
          </div>
        ) : null}
        {saving ? <p className="fn-hint">Saving…</p> : null}
      </div>
    </>
  );
}
