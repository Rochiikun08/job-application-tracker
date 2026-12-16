import type { Application, ApplicationInput, StatusHistoryEntry } from "./types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

// One problem with one field, as returned by the API in `errors`
export interface FieldError {
  field: string;
  message: string;
}

function isFieldError(value: unknown): value is FieldError {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as FieldError).field === "string" &&
    typeof (value as FieldError).message === "string"
  );
}

// An error that remembers the HTTP status and any field-level problems
export class ApiError extends Error {
  status: number;
  fieldErrors: FieldError[];

  constructor(status: number, message: string, fieldErrors: FieldError[] = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, signal } = options;

  const response = await fetch(`${API_URL}${path}`, {
    method,
    signal,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    let fieldErrors: FieldError[] = [];
    try {
      // Your API always returns { "message": "...", "errors": [...] }
      const data = await response.json();
      if (typeof data?.message === "string") message = data.message;
      if (Array.isArray(data?.errors)) fieldErrors = data.errors.filter(isFieldError);
    } catch {
      // The body wasn't JSON, so keep the default message
    }
    throw new ApiError(response.status, message, fieldErrors);
  }

  // 204 No Content (a successful DELETE) has no body to read
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export function getApplications(signal?: AbortSignal): Promise<Application[]> {
  return request<Application[]>("/applications", { signal });
}

export function getApplication(id: number, signal?: AbortSignal): Promise<Application> {
  return request<Application>(`/applications/${id}`, { signal });
}

export function getHistory(
  id: number,
  signal?: AbortSignal,
): Promise<StatusHistoryEntry[]> {
  return request<StatusHistoryEntry[]>(`/applications/${id}/history`, { signal });
}

export function createApplication(input: ApplicationInput): Promise<Application> {
  return request<Application>("/applications", { method: "POST", body: input });
}

export function updateApplication(
  id: number,
  changes: Partial<ApplicationInput>,
): Promise<Application> {
  return request<Application>(`/applications/${id}`, { method: "PATCH", body: changes });
}

export function deleteApplication(id: number): Promise<void> {
  return request<void>(`/applications/${id}`, { method: "DELETE" });
}

// One place to turn any caught error into a message for the screen
export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  return "Could not reach the server. Is the API running?";
}