import { useId, useState } from 'react';
import type { ChangeEvent, ReactNode } from 'react';
import { ArrowDown, ArrowUp, Close, Plus, Trash } from '../shared/icons';

interface FieldShellProps {
  id: string;
  label: string;
  optional?: boolean;
  hint?: string;
  error?: string;
  className?: string;
  children: ReactNode;
}

export function FieldShell({
  id,
  label,
  optional = false,
  hint,
  error,
  className = '',
  children,
}: FieldShellProps) {
  return (
    <div className={`fn-field ${className}`.trim()}>
      <label className="fn-label" htmlFor={id}>
        <span>{label}</span>
        {optional && <span className="fn-label__optional">Optional</span>}
      </label>
      {children}
      {error ? (
        <p className="fn-error" id={`${id}-error`}>
          {error}
        </p>
      ) : hint ? (
        <p className="fn-hint" id={`${id}-hint`}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

interface TextFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: 'text' | 'email' | 'tel' | 'url' | 'month' | 'date' | 'number' | 'password';
  placeholder?: string;
  autoComplete?: string;
  optional?: boolean;
  hint?: string;
  error?: string;
  className?: string;
  inputMode?: 'text' | 'email' | 'tel' | 'url' | 'numeric' | 'decimal';
  disabled?: boolean;
}

export function TextField({
  id,
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  autoComplete = 'off',
  optional,
  hint,
  error,
  className,
  inputMode,
  disabled,
}: TextFieldProps) {
  return (
    <FieldShell
      id={id}
      label={label}
      optional={optional}
      hint={hint}
      error={error}
      className={className}
    >
      <input
        id={id}
        className="fn-input"
        type={type}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        inputMode={inputMode}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        spellCheck={type === 'text' ? true : undefined}
      />
    </FieldShell>
  );
}

interface TextAreaFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  optional?: boolean;
  hint?: string;
  rows?: number;
  className?: string;
}

export function TextAreaField({
  id,
  label,
  value,
  onChange,
  placeholder,
  optional,
  hint,
  rows = 4,
  className,
}: TextAreaFieldProps) {
  return (
    <FieldShell
      id={id}
      label={label}
      optional={optional}
      hint={hint}
      className={className}
    >
      <textarea
        id={id}
        className="fn-textarea"
        value={value}
        rows={rows}
        placeholder={placeholder}
        autoComplete="off"
        onChange={(event) => onChange(event.target.value)}
        aria-describedby={hint ? `${id}-hint` : undefined}
      />
    </FieldShell>
  );
}

interface SelectFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  placeholder?: string;
  optional?: boolean;
  hint?: string;
  className?: string;
}

export function SelectField({
  id,
  label,
  value,
  onChange,
  options,
  placeholder = 'Select an option',
  optional,
  hint,
  className,
}: SelectFieldProps) {
  return (
    <FieldShell
      id={id}
      label={label}
      optional={optional}
      hint={hint}
      className={className}
    >
      <select
        id={id}
        className="fn-select"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-describedby={hint ? `${id}-hint` : undefined}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

interface CheckboxFieldProps {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  hint?: string;
}

export function CheckboxField({ id, label, checked, onChange, hint }: CheckboxFieldProps) {
  return (
    <div className="checkbox-field">
      <label className="fn-check" htmlFor={id}>
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span>{label}</span>
      </label>
      {hint && <p className="fn-hint checkbox-field__hint">{hint}</p>}
    </div>
  );
}

interface TagFieldProps {
  id: string;
  label: string;
  values: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  hint?: string;
  optional?: boolean;
}

export function TagField({
  id,
  label,
  values,
  onChange,
  placeholder,
  hint,
  optional,
}: TagFieldProps) {
  const [draft, setDraft] = useState('');
  const hintId = `${id}-hint`;

  function add(raw: string) {
    const next = raw
      .split(/[,;\n]/)
      .map((value) => value.trim())
      .filter(Boolean);
    if (next.length === 0) return;
    const merged = [...values];
    for (const value of next) {
      if (!merged.some((existing) => existing.toLowerCase() === value.toLowerCase())) {
        merged.push(value);
      }
    }
    onChange(merged);
    setDraft('');
  }

  function remove(index: number) {
    onChange(values.filter((_, current) => current !== index));
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      add(draft);
      return;
    }
    if (event.key === 'Backspace' && draft === '' && values.length > 0) {
      remove(values.length - 1);
    }
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const raw = event.target.value;
    if (raw.includes(',') || raw.includes('\n')) {
      add(raw);
    } else {
      setDraft(raw);
    }
  }

  return (
    <div className="fn-field">
      <div className="fn-label">
        <label htmlFor={id}>{label}</label>
        {optional && <span className="fn-label__optional">Optional</span>}
      </div>
      <div className="tag-field">
        {values.length > 0 && (
          <div className="tag-field__list">
            {values.map((value, index) => (
              <span className="tag-field__tag" key={`${value}-${index}`}>
                {value}
                <button
                  type="button"
                  onClick={() => remove(index)}
                  aria-label={`Remove ${value}`}
                  className="tag-field__remove"
                >
                  <Close size={11} />
                </button>
              </span>
            ))}
          </div>
        )}
        <input
          id={id}
          className="tag-field__input"
          value={draft}
          placeholder={values.length === 0 ? placeholder : 'Add another'}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onBlur={() => add(draft)}
          aria-describedby={hint ? hintId : undefined}
          autoComplete="off"
        />
      </div>
      {hint && (
        <p className="fn-hint" id={hintId}>
          {hint}
        </p>
      )}
    </div>
  );
}

export function SectionHeader({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <header className="section-head">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action && <div className="section-head__action">{action}</div>}
    </header>
  );
}

export function AddButton({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button type="button" className="fn-button fn-button--secondary" onClick={onClick}>
      <Plus size={16} />
      {children}
    </button>
  );
}

export function RecordHeading({
  index,
  title,
  subtitle,
  onMoveUp,
  onMoveDown,
  onRemove,
  canMoveUp,
  canMoveDown,
}: {
  index: number;
  title: string;
  subtitle: string;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
}) {
  return (
    <div className="record-heading">
      <div className="record-heading__copy">
        <p className="record-heading__index">
          {title} {index + 1}
        </p>
        <p className="record-heading__subtitle">{subtitle || 'Add the details below'}</p>
      </div>
      <div className="record-heading__actions">
        <button
          type="button"
          className="fn-icon-button"
          onClick={onMoveUp}
          disabled={!canMoveUp}
          aria-label={`Move ${title.toLowerCase()} ${index + 1} up`}
          title="Move up"
        >
          <ArrowUp size={16} />
        </button>
        <button
          type="button"
          className="fn-icon-button"
          onClick={onMoveDown}
          disabled={!canMoveDown}
          aria-label={`Move ${title.toLowerCase()} ${index + 1} down`}
          title="Move down"
        >
          <ArrowDown size={16} />
        </button>
        <button
          type="button"
          className="fn-icon-button fn-icon-button--danger"
          onClick={onRemove}
          aria-label={`Remove ${title.toLowerCase()} ${index + 1}`}
          title="Remove"
        >
          <Trash size={16} />
        </button>
      </div>
    </div>
  );
}

export function EmptyRecord({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action: ReactNode;
}) {
  return (
    <div className="empty-record">
      <h2>{title}</h2>
      <p>{body}</p>
      {action}
    </div>
  );
}

export function FormGrid({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`form-grid ${className}`.trim()}>{children}</div>;
}

export function FullWidth({ children }: { children: ReactNode }) {
  return <div className="form-grid__full">{children}</div>;
}

export function Note({ children, title }: { children: ReactNode; title?: string }) {
  return (
    <div className="note">
      {title && <strong>{title}</strong>}
      <p>{children}</p>
    </div>
  );
}

export function useFieldId(prefix: string): string {
  const generated = useId();
  return `${prefix}-${generated.replace(/:/g, '')}`;
}
