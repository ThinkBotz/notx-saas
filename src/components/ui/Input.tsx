import React, { useId } from 'react';

interface BaseFieldProps {
  label?: string;
  description?: string;
  error?: string;
  containerClassName?: string;
}

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement>,
    BaseFieldProps {
  leftIcon?: React.ReactNode;
  rightElement?: React.ReactNode;
}

const CONTROL_BASE =
  'w-full min-h-11 rounded-xl border bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] transition-all duration-150 outline-none text-base md:text-sm disabled:opacity-50 disabled:cursor-not-allowed';

function getBorderClass(error?: string): string {
  return error
    ? 'border-[var(--status-danger)] focus:border-[var(--status-danger)] focus:ring-3 focus:ring-[var(--status-danger-bg)]'
    : 'border-[var(--border-default)] focus:border-[var(--tenant-accent)] focus:ring-3 focus:ring-[var(--tenant-accent-soft)]';
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      description,
      error,
      leftIcon,
      rightElement,
      containerClassName = '',
      className = '',
      id,
      ...props
    },
    ref
  ) => {
    const autoId = useId();
    const fieldId = id || autoId;
    const descId = description ? `${fieldId}-desc` : undefined;
    const errId = error ? `${fieldId}-err` : undefined;
    const describedBy = [descId, errId].filter(Boolean).join(' ') || undefined;

    return (
      <div className={`space-y-1.5 ${containerClassName}`}>
        {label && (
          <label
            htmlFor={fieldId}
            className="block text-xs font-semibold text-[var(--text-primary)]"
          >
            {label}
            {props.required && (
              <span className="text-[var(--status-danger)] ml-0.5" aria-hidden="true">
                *
              </span>
            )}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <span
              className="absolute left-3.5 text-[var(--text-tertiary)] pointer-events-none inline-flex items-center"
              aria-hidden="true"
            >
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            id={fieldId}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={describedBy}
            className={[
              CONTROL_BASE,
              getBorderClass(error),
              leftIcon ? 'pl-10' : 'px-3.5',
              rightElement ? 'pr-11' : 'pr-3.5',
              'py-2.5',
              className,
            ]
              .filter(Boolean)
              .join(' ')}
            {...props}
          />
          {rightElement && (
            <div className="absolute right-2 flex items-center">{rightElement}</div>
          )}
        </div>
        {description && !error && (
          <p id={descId} className="text-xs text-[var(--text-secondary)]">
            {description}
          </p>
        )}
        {error && (
          <p id={errId} role="alert" className="text-xs font-medium text-[var(--status-danger)]">
            {error}
          </p>
        )}
      </div>
    );
  }
);
Input.displayName = 'Input';

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement>,
    BaseFieldProps {}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, description, error, containerClassName = '', className = '', id, ...props }, ref) => {
    const autoId = useId();
    const fieldId = id || autoId;
    const descId = description ? `${fieldId}-desc` : undefined;
    const errId = error ? `${fieldId}-err` : undefined;

    return (
      <div className={`space-y-1.5 ${containerClassName}`}>
        {label && (
          <label htmlFor={fieldId} className="block text-xs font-semibold text-[var(--text-primary)]">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={fieldId}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={[descId, errId].filter(Boolean).join(' ') || undefined}
          className={[
            CONTROL_BASE,
            getBorderClass(error),
            'px-3.5 py-2.5 min-h-[96px] resize-y',
            className,
          ]
            .filter(Boolean)
            .join(' ')}
          {...props}
        />
        {description && !error && (
          <p id={descId} className="text-xs text-[var(--text-secondary)]">
            {description}
          </p>
        )}
        {error && (
          <p id={errId} role="alert" className="text-xs font-medium text-[var(--status-danger)]">
            {error}
          </p>
        )}
      </div>
    );
  }
);
Textarea.displayName = 'Textarea';

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement>,
    BaseFieldProps {}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, description, error, containerClassName = '', className = '', id, children, ...props }, ref) => {
    const autoId = useId();
    const fieldId = id || autoId;
    const descId = description ? `${fieldId}-desc` : undefined;
    const errId = error ? `${fieldId}-err` : undefined;

    return (
      <div className={`space-y-1.5 ${containerClassName}`}>
        {label && (
          <label htmlFor={fieldId} className="block text-xs font-semibold text-[var(--text-primary)]">
            {label}
          </label>
        )}
        <select
          ref={ref}
          id={fieldId}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={[descId, errId].filter(Boolean).join(' ') || undefined}
          className={[
            CONTROL_BASE,
            getBorderClass(error),
            'px-3.5 py-2.5 cursor-pointer',
            className,
          ]
            .filter(Boolean)
            .join(' ')}
          {...props}
        >
          {children}
        </select>
        {description && !error && (
          <p id={descId} className="text-xs text-[var(--text-secondary)]">
            {description}
          </p>
        )}
        {error && (
          <p id={errId} role="alert" className="text-xs font-medium text-[var(--status-danger)]">
            {error}
          </p>
        )}
      </div>
    );
  }
);
Select.displayName = 'Select';

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}

export const Switch: React.FC<SwitchProps> = ({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  className = '',
}) => {
  const id = useId();
  return (
    <div className={`flex items-center justify-between gap-3 ${className}`}>
      {(label || description) && (
        <label htmlFor={id} className="flex-1 min-w-0 cursor-pointer">
          {label && (
            <span className="block text-sm font-medium text-[var(--text-primary)]">{label}</span>
          )}
          {description && (
            <span className="block text-xs text-[var(--text-secondary)] mt-0.5">
              {description}
            </span>
          )}
        </label>
      )}
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={[
          'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-150 cursor-pointer',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tenant-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)]',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          checked
            ? 'bg-[var(--tenant-accent)] border-transparent'
            : 'bg-[var(--bg-surface-subtle)] border-[var(--border-strong)]',
        ].join(' ')}
      >
        <span
          className={[
            'inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-150',
            checked ? 'translate-x-6' : 'translate-x-1',
          ].join(' ')}
        />
      </button>
    </div>
  );
};
