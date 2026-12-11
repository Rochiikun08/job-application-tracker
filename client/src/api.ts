import type { Application, StatusHistoryEntry } from "./types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

// An error that remembers the HTTP status the server answered with
export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, { signal });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      // Your API always returns { "message": "..." } for errors
      const body = await response.json();
      if (typeof body?.message === "string") message = body.message;
    } catch {
      // The body wasn't JSON, so keep the default message
    }
    throw new ApiError(response.status, message);
  }

  return (await response.json()) as T;
}

export function getApplications(signal?: AbortSignal): Promise<Application[]> {
  return request<Application[]>("/applications", signal);
}

export function getApplication(id: number, signal?: AbortSignal): Promise<Application> {
  return request<Application>(`/applications/${id}`, signal);
}

export function getHistory(
  id: number,
  signal?: AbortSignal,
): Promise<StatusHistoryEntry[]> {
  return request<StatusHistoryEntry[]>(`/applications/${id}/history`, signal);
}

// One place to turn any caught error into a message for the screen
export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  return "Could not reach the server. Is the API running?";
}