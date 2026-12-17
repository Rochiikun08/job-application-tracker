import { safeHttpUrl } from "./format";
import type { Application, ApplicationInput, Status } from "./types";
// Listed in the order they appear on the page, so "first error" means "topmost"
export const FIELD_NAMES = [
  "company",
  "role",
  "status",
  "jobUrl",
  "location",
  "source",
  "dateApplied",
  "followUpOn",
  "notes",
] as const;

export type FieldName = (typeof FIELD_NAMES)[number];
export type TextFieldName = Exclude<FieldName, "status">;
export type FieldErrors = Partial<Record<FieldName, string>>;

// Inputs always hold strings, so the form keeps strings
export interface FormValues {
  company: string;
  role: string;
  status: Status;
  jobUrl: string;
  location: string;
  source: string;
  dateApplied: string;
  followUpOn: string;
  notes: string;
}

export const EMPTY_FORM: FormValues = {
  company: "",
  role: "",
  status: "wishlist",
  jobUrl: "",
  location: "",
  source: "",
  dateApplied: "",
  followUpOn: "",
  notes: "",
};

export function isFieldName(value: string): value is FieldName {
  return (FIELD_NAMES as readonly string[]).includes(value);
}

// The same limits as the API. The server is the authority, and these exist
// so users get instant feedback.
export const LIMITS = {
  company: 200,
  role: 200,
  jobUrl: 2000,
  location: 200,
  source: 100,
  notes: 5000,
} as const;

function tooLong(
  value: string,
  field: keyof typeof LIMITS,
  label: string,
): string | undefined {
  return value.trim().length > LIMITS[field]
    ? `${label} must be at most ${LIMITS[field]} characters`
    : undefined;
}

export function validateForm(v: FormValues): FieldErrors {
  const errors: FieldErrors = {};

  if (v.company.trim() === "") errors.company = "Company is required";
  else errors.company = tooLong(v.company, "company", "Company");

  if (v.role.trim() === "") errors.role = "Role is required";
  else errors.role = tooLong(v.role, "role", "Role");

  const url = v.jobUrl.trim();
  if (url !== "") {
    errors.jobUrl =
      tooLong(v.jobUrl, "jobUrl", "Job URL") ??
      (safeHttpUrl(url) === null ? "Enter a valid http or https URL" : undefined);
  }

  errors.location = tooLong(v.location, "location", "Location");
  errors.source = tooLong(v.source, "source", "Source");
  errors.notes = tooLong(v.notes, "notes", "Notes");

  // Remove the entries that are undefined, so "no keys" means "no problems"
  for (const name of FIELD_NAMES) {
    if (errors[name] === undefined) delete errors[name];
  }
  return errors;
}

// Turns the form's strings into the object the API expects:
// trimmed text, and empty optional fields as null
export function toInput(v: FormValues): ApplicationInput {
  const optional = (s: string): string | null => (s.trim() === "" ? null : s.trim());
  return {
    company: v.company.trim(),
    role: v.role.trim(),
    status: v.status,
    jobUrl: optional(v.jobUrl),
    location: optional(v.location),
    source: optional(v.source),
    dateApplied: optional(v.dateApplied),
    followUpOn: optional(v.followUpOn),
    notes: optional(v.notes),
  };
}

// The opposite of toInput: turns an Application from the API into form strings
// (null becomes an empty string, because inputs can't hold null)
export function toFormValues(a: Application): FormValues {
  return {
    company: a.company,
    role: a.role,
    status: a.status,
    jobUrl: a.jobUrl ?? "",
    location: a.location ?? "",
    source: a.source ?? "",
    dateApplied: a.dateApplied ?? "",
    followUpOn: a.followUpOn ?? "",
    notes: a.notes ?? "",
  };
}

// Returns only the fields whose values differ. An empty result means
// "nothing to save".
export function diffInput(
  original: ApplicationInput,
  next: ApplicationInput,
): Partial<ApplicationInput> {
  const changes: Partial<ApplicationInput> = {};
  for (const key of FIELD_NAMES) {
    if (original[key] !== next[key]) {
      Object.assign(changes, { [key]: next[key] });
    }
  }
  return changes;
}