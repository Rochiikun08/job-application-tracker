import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { ApiError, errorMessage } from "./api";
import {
  EMPTY_FORM,
  FIELD_NAMES,
  isFieldName,
  toInput,
  validateForm,
  type FieldErrors,
  type FieldName,
  type FormValues,
  type TextFieldName,
} from "./formValues";
import { STATUSES, STATUS_LABELS, isStatus, type ApplicationInput } from "./types";

interface FieldProps {
  name: TextFieldName;
  label: string;
  value: string;
  error?: string;
  required?: boolean;
  type?: "text" | "url" | "date";
  multiline?: boolean;
  onChange: (value: string) => void;
}

// Defined OUTSIDE ApplicationForm on purpose. A component defined inside
// another is recreated on every keystroke, and the input loses focus.
function Field({
  name,
  label,
  value,
  error,
  required,
  type = "text",
  multiline,
  onChange,
}: FieldProps) {
  const id = `field-${name}`;
  const errorId = `${id}-error`;

  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {required && <span className="required"> (required)</span>}
      </label>
      {multiline ? (
        <textarea
          id={id}
          name={name}
          rows={5}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
        />
      ) : (
        <input
          id={id}
          name={name}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
        />
      )}
      {error && (
        <p id={errorId} className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}

interface Props {
  initialValues?: FormValues;
  submitLabel: string;
  cancelTo: string;
  onSubmit: (input: ApplicationInput) => Promise<void>;
}

export default function ApplicationForm({
  initialValues = EMPTY_FORM,
  submitLabel,
  cancelTo,
  onSubmit,
}: Props) {
  const [values, setValues] = useState<FormValues>(initialValues);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // True once the user has changed anything from what the form started with
  const dirty = JSON.stringify(values) !== JSON.stringify(initialValues);

  // Ask the browser to confirm before the tab is closed or reloaded with
  // unsaved edits. (Moving between pages inside the app isn't covered.)
  useEffect(() => {
    if (!dirty || submitting) return undefined;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, submitting]);

  function setField(name: TextFieldName, value: string) {
    setValues((v) => ({ ...v, [name]: value }));
    // Editing a field clears that field's error
    setErrors((e) => ({ ...e, [name]: undefined }));
  }

  // Everything a text field needs, in one object
  function bind(name: TextFieldName) {
    return {
      name,
      value: values[name],
      error: errors[name],
      onChange: (v: string) => setField(name, v),
    };
  }

  function focusField(form: HTMLFormElement, name: FieldName) {
    const element = form.elements.namedItem(name);
    if (element instanceof HTMLElement) element.focus();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    // Grab the form NOW. event.currentTarget is cleared after the first await.
    const form = event.currentTarget;

    setFormError(null);

    // 1. Check in the browser first. No request is sent if this fails.
    const problems = validateForm(values);
    const firstProblem = FIELD_NAMES.find((n) => problems[n]);
    if (firstProblem) {
      setErrors(problems);
      focusField(form, firstProblem);
      return;
    }
    setErrors({});

    // 2. Send it, and handle every way it can go wrong
    setSubmitting(true);
    try {
      await onSubmit(toInput(values));
    } catch (err) {
      if (err instanceof ApiError && err.status === 400 && err.fieldErrors.length > 0) {
        // The server found problems the browser didn't: show each by its field
        const next: FieldErrors = {};
        const other: string[] = [];
        for (const fe of err.fieldErrors) {
          if (isFieldName(fe.field)) next[fe.field] ??= fe.message;
          else other.push(fe.message);
        }
        setErrors(next);
        setFormError(other.length > 0 ? other.join(" ") : null);
        const first = FIELD_NAMES.find((n) => next[n]);
        if (first) focusField(form, first);
      } else if (err instanceof ApiError && err.status === 409) {
        setFormError("You already have an application for this company and role.");
      } else {
        setFormError(errorMessage(err));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      {formError && (
        <div role="alert" className="form-error">
          <p>{formError}</p>
        </div>
      )}

      <Field label="Company" required {...bind("company")} />
      <Field label="Role" required {...bind("role")} />

      <div className="field">
        <label htmlFor="field-status">Status</label>
        <select
          id="field-status"
          name="status"
          value={values.status}
          onChange={(e) => {
            const next = e.target.value;
            if (isStatus(next)) setValues((v) => ({ ...v, status: next }));
          }}
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </div>

      <Field label="Job posting URL" type="url" {...bind("jobUrl")} />
      <Field label="Location" {...bind("location")} />
      <Field label="Source (for example SEEK or LinkedIn)" {...bind("source")} />
      <Field label="Date applied" type="date" {...bind("dateApplied")} />
      <Field label="Follow up on" type="date" {...bind("followUpOn")} />
      <Field label="Notes" multiline {...bind("notes")} />

      <div className="form-actions">
        <button type="submit" className="primary" disabled={submitting}>
          {submitting ? "Saving…" : submitLabel}
        </button>
        <Link to={cancelTo}>Cancel</Link>
      </div>
    </form>
  );
}