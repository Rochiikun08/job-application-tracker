import { STATUSES, type Status } from "./types.js";

// Returns a positive integer, or null if the value isn't one.
export function parseId(value: unknown): number | null {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export interface FieldError {
  field: string;
  message: string;
}

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; errors: FieldError[] };

export interface NewApplication {
  company: string;
  role: string;
  status: Status;
  jobUrl: string | null;
  location: string | null;
  source: string | null;
  dateApplied: string | null;
  followUpOn: string | null;
  notes: string | null;
}

export interface ApplicationPatch {
  company?: string;
  role?: string;
  status?: Status;
  jobUrl?: string | null;
  location?: string | null;
  source?: string | null;
  dateApplied?: string | null;
  followUpOn?: string | null;
  notes?: string | null;
}

// Maximum length of each text field, in characters
export const LIMITS = {
  company: 200,
  role: 200,
  jobUrl: 2000,
  location: 200,
  source: 100,
  notes: 5000,
} as const;

type TextField = keyof typeof LIMITS;
type DateField = "dateApplied" | "followUpOn";
type Body = Record<string, unknown>;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// "2026-02-30" matches the pattern but isn't a real date, so round-trip it.
export function isValidDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

// Only http and https links are allowed. Other schemes, such as javascript:,
// are unsafe to render as links in a web page.
export function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function asObject(body: unknown): Body | null {
  return typeof body === "object" && body !== null && !Array.isArray(body)
    ? (body as Body)
    : null;
}

// Checks a trimmed, non-empty string. Returns a message if it's unacceptable.
function textProblem(field: TextField, text: string): string | null {
  if (text.length > LIMITS[field]) {
    return `${field} must be at most ${LIMITS[field]} characters`;
  }
  // PostgreSQL can't store NUL characters, so they would become a 500 error
  if (text.includes("\u0000")) return `${field} contains an invalid character`;
  if (field === "jobUrl" && !isValidHttpUrl(text)) {
    return "jobUrl must be a valid http or https URL";
  }
  return null;
}

// Required text. Absent: error if required, skipped otherwise.
function readText(
  b: Body,
  field: TextField,
  required: boolean,
  errors: FieldError[],
): string | undefined {
  const v = b[field];
  if (v === undefined) {
    if (required) errors.push({ field, message: `${field} is required` });
    return undefined;
  }
  if (typeof v !== "string" || v.trim() === "") {
    errors.push({ field, message: `${field} must be a non-empty string` });
    return undefined;
  }
  const text = v.trim();
  const problem = textProblem(field, text);
  if (problem) {
    errors.push({ field, message: problem });
    return undefined;
  }
  return text;
}

// Optional text. Absent: undefined. null or blank: null (clears the value).
function readOptionalText(
  b: Body,
  field: TextField,
  errors: FieldError[],
): string | null | undefined {
  const v = b[field];
  if (v === undefined) return undefined;
  if (v === null) return null;
  if (typeof v !== "string") {
    errors.push({ field, message: `${field} must be a string or null` });
    return undefined;
  }
  const text = v.trim();
  if (text === "") return null;
  const problem = textProblem(field, text);
  if (problem) {
    errors.push({ field, message: problem });
    return undefined;
  }
  return text;
}

function readOptionalDate(
  b: Body,
  field: DateField,
  errors: FieldError[],
): string | null | undefined {
  const v = b[field];
  if (v === undefined) return undefined;
  if (v === null) return null;
  if (typeof v !== "string" || !isValidDate(v)) {
    errors.push({ field, message: `${field} must be a date in YYYY-MM-DD format or null` });
    return undefined;
  }
  return v;
}

function readStatus(b: Body, errors: FieldError[]): Status | undefined {
  const v = b.status;
  if (v === undefined) return undefined;
  if (typeof v !== "string" || !STATUSES.includes(v as Status)) {
    errors.push({ field: "status", message: `status must be one of: ${STATUSES.join(", ")}` });
    return undefined;
  }
  return v as Status;
}

const NOT_AN_OBJECT: FieldError = {
  field: "body",
  message: "Request body must be a JSON object",
};

export function validateNewApplication(body: unknown): ValidationResult<NewApplication> {
  const b = asObject(body);
  if (!b) return { ok: false, errors: [NOT_AN_OBJECT] };
  const errors: FieldError[] = [];

  const company = readText(b, "company", true, errors);
  const role = readText(b, "role", true, errors);
  const status = readStatus(b, errors);
  const jobUrl = readOptionalText(b, "jobUrl", errors);
  const location = readOptionalText(b, "location", errors);
  const source = readOptionalText(b, "source", errors);
  const dateApplied = readOptionalDate(b, "dateApplied", errors);
  const followUpOn = readOptionalDate(b, "followUpOn", errors);
  const notes = readOptionalText(b, "notes", errors);

  if (errors.length > 0 || company === undefined || role === undefined) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    value: {
      company,
      role,
      status: status ?? "wishlist",
      jobUrl: jobUrl ?? null,
      location: location ?? null,
      source: source ?? null,
      dateApplied: dateApplied ?? null,
      followUpOn: followUpOn ?? null,
      notes: notes ?? null,
    },
  };
}

export function validateApplicationPatch(body: unknown): ValidationResult<ApplicationPatch> {
  const b = asObject(body);
  if (!b) return { ok: false, errors: [NOT_AN_OBJECT] };
  const errors: FieldError[] = [];
  const patch: ApplicationPatch = {};

  // company and role can't be cleared: if sent, they must be valid text
  const company = readText(b, "company", false, errors);
  if (company !== undefined) patch.company = company;
  const role = readText(b, "role", false, errors);
  if (role !== undefined) patch.role = role;

  const status = readStatus(b, errors);
  if (status !== undefined) patch.status = status;

  // undefined means "not sent", so leave the field alone. null means "clear it".
  for (const field of ["jobUrl", "location", "source", "notes"] as const) {
    const v = readOptionalText(b, field, errors);
    if (v !== undefined) patch[field] = v;
  }
  for (const field of ["dateApplied", "followUpOn"] as const) {
    const v = readOptionalDate(b, field, errors);
    if (v !== undefined) patch[field] = v;
  }

  if (errors.length > 0) return { ok: false, errors };
  if (Object.keys(patch).length === 0) {
    return {
      ok: false,
      errors: [{ field: "body", message: "Provide at least one field to update" }],
    };
  }
  return { ok: true, value: patch };
}