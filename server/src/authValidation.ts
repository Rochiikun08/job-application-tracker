import type { FieldError, ValidationResult } from "./validation.js";

export interface Registration {
  email: string;
  password: string;
}

export const AUTH_LIMITS = {
  emailMax: 254,
  passwordMin: 8,
  // bcrypt only reads the first 72 BYTES of a password and silently ignores
  // the rest, so longer passwords are refused instead of being cut short.
  passwordMaxBytes: 72,
} as const;

// A simple shape check: something@something.something, with no spaces.
// The only real proof an email works is sending a message to it.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegistration(
  body: unknown,
): ValidationResult<Registration> {
  const b =
    typeof body === "object" && body !== null && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : null;
  if (!b) {
    return {
      ok: false,
      errors: [{ field: "body", message: "Request body must be a JSON object" }],
    };
  }

  const errors: FieldError[] = [];
  let email = "";
  let password = "";

  // Email: trimmed and lower-cased so "Me@X.com" and "me@x.com" are one account
  if (typeof b.email !== "string" || b.email.trim() === "") {
    errors.push({ field: "email", message: "email is required" });
  } else {
    email = b.email.trim().toLowerCase();
    if (email.length > AUTH_LIMITS.emailMax) {
      errors.push({
        field: "email",
        message: `email must be at most ${AUTH_LIMITS.emailMax} characters`,
      });
    } else if (!EMAIL_RE.test(email) || email.includes("\u0000")) {
      errors.push({ field: "email", message: "email must be a valid email address" });
    }
  }

  // Password: never trimmed (spaces may be part of it)
  if (typeof b.password !== "string" || b.password === "") {
    errors.push({ field: "password", message: "password is required" });
  } else {
    password = b.password;
    if (password.length < AUTH_LIMITS.passwordMin) {
      errors.push({
        field: "password",
        message: `password must be at least ${AUTH_LIMITS.passwordMin} characters`,
      });
    } else if (Buffer.byteLength(password, "utf8") > AUTH_LIMITS.passwordMaxBytes) {
      errors.push({
        field: "password",
        message: `password is too long (at most ${AUTH_LIMITS.passwordMaxBytes} bytes, about ${AUTH_LIMITS.passwordMaxBytes} characters)`,
      });
    } else if (password.includes("\u0000")) {
      errors.push({ field: "password", message: "password contains an invalid character" });
    }
  }

  return errors.length > 0 ? { ok: false, errors } : { ok: true, value: { email, password } };
}

export interface Login {
  email: string;
  password: string;
}

// Login only checks the SHAPE of the input. Whether the password is correct
// is decided by comparing hashes, and a failed login always gets the same
// answer, so nothing here reveals which part was wrong.
export function validateLogin(body: unknown): ValidationResult<Login> {
  const b =
    typeof body === "object" && body !== null && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : null;
  if (!b) {
    return {
      ok: false,
      errors: [{ field: "body", message: "Request body must be a JSON object" }],
    };
  }

  const errors: FieldError[] = [];
  if (typeof b.email !== "string" || b.email.trim() === "") {
    errors.push({ field: "email", message: "email is required" });
  } else if (b.email.length > AUTH_LIMITS.emailMax) {
    errors.push({ field: "email", message: "email is too long" });
  }
  if (typeof b.password !== "string" || b.password === "") {
    errors.push({ field: "password", message: "password is required" });
  } else if (b.password.length > 1024 || b.password.includes("\u0000")) {
    errors.push({ field: "password", message: "password is not valid" });
  }
  if (errors.length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      email: (b.email as string).trim().toLowerCase(),
      password: b.password as string,
    },
  };
}
