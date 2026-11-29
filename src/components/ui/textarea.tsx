import type { TextareaHTMLAttributes } from "react";

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
  hint?: string;
}

export function Textarea({
  label,
  error,
  hint,
  id,
  name,
  ...props
}: TextareaProps) {
  const inputId = id ?? name;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div>
      <label
        htmlFor={inputId}
        className="mb-1.5 block text-sm font-medium text-navy-900"
      >
        {label}
      </label>
      <textarea
        {...props}
        id={inputId}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`min-h-24 w-full rounded-control border bg-white px-3 py-2.5 text-sm text-navy-900 outline-none transition-colors duration-150 placeholder:text-slate-400 focus-visible:border-primary-600 focus-visible:ring-2 focus-visible:ring-primary-100 ${error ? "border-rejected" : "border-line-200"}`}
      />
      {hint && !error ? (
        <p id={hintId} className="mt-1.5 text-xs text-body">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="mt-1.5 text-xs text-rejected">
          {error}
        </p>
      ) : null}
    </div>
  );
}
