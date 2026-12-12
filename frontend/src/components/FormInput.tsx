import type { InputHTMLAttributes, ReactNode } from 'react';

interface FormInputProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  error?: string;
  helperText?: string;
  labelRight?: ReactNode;
  endAdornment?: ReactNode;
}

export function FormInput({
  id,
  label,
  error,
  helperText,
  labelRight,
  endAdornment,
  className = '',
  ...inputProps
}: FormInputProps) {
  const hasError = Boolean(error);
  const errorId = `${id}-error`;
  const helperId = `${id}-helper`;

  return (
    <div className="flex flex-col gap-1.5 w-full">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="font-label text-label-md text-light-on-surface">
          {label}
        </label>
        {labelRight}
      </div>

      <div className="relative flex items-center">
        <input
          id={id}
          aria-invalid={hasError}
          aria-describedby={hasError ? errorId : helperText ? helperId : undefined}
          className={`w-full py-2.5 rounded bg-light-surface-container-lowest border text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-2 focus:ring-light-primary-tint focus:outline-none transition-colors duration-state-change ${
            endAdornment ? 'pl-3.5 pr-10' : 'px-3.5'
          } ${hasError ? 'border-light-error' : 'border-light-outline-variant'} ${className}`}
          {...inputProps}
        />
        {endAdornment}
      </div>

      {hasError ? (
        <span id={errorId} role="alert" className="font-body text-body-sm text-light-error">
          {error}
        </span>
      ) : helperText ? (
        <span id={helperId} className="font-body text-body-sm text-light-on-surface-variant">
          {helperText}
        </span>
      ) : null}
    </div>
  );
}
