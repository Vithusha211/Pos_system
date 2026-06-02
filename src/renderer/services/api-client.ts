import { API_BASE_URL } from "../../shared/config.js";
import { getToken } from "./session.js";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number
  ) {
    super(message);
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new ApiError("API server did not respond (is it running on port 3001?)", 0);
    }
    throw new ApiError(
      err instanceof Error ? err.message : "Cannot reach API server",
      0
    );
  } finally {
    clearTimeout(timeout);
  }
  const text = await res.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }

  if (!res.ok) {
    const msg =
      typeof body === "object" && body && "error" in body
        ? String((body as { error: string }).error)
        : text || res.statusText;
    throw new ApiError(msg, res.status);
  }
  return body as T;
}

export async function apiLogin(
  username: string,
  password: string
): Promise<{ ok: true; user: import("../../shared/types").SessionUser; token: string }> {
  const result = await apiFetch<{
    ok: boolean;
    user?: import("../../shared/types").SessionUser;
    token?: string;
    error?: string;
  }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
  if (!result.ok || !result.user || !result.token) {
    throw new ApiError(result.error ?? "Login failed", 401);
  }
  return { ok: true, user: result.user, token: result.token };
}

export function useApiBackend(): boolean {
  return Boolean(getToken());
}
