import { Platform } from "react-native";

/**
 * Address of the C# backend. Set EXPO_PUBLIC_API_URL in app/.env.local to
 * override it (needed on a real phone: use your Mac's local IP address).
 * Without it: localhost, or 10.0.2.2 on the Android emulator, which is how
 * the emulator reaches the Mac.
 */
export const API_URL =
  process.env.EXPO_PUBLIC_API_URL ??
  (Platform.OS === "android" ? "http://10.0.2.2:5096" : "http://localhost:5096");

/** The server answered with an error status (4xx/5xx). */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** The server could not be reached at all (not running, wrong address). */
export class NetworkError extends Error {
  constructor() {
    super("Kan ikke få forbindelse til serveren.");
    this.name = "NetworkError";
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string;
};

/** Sends a JSON request to the backend and returns the parsed JSON answer. */
export async function apiRequest<T>(
  path: string,
  { method = "GET", body, token }: RequestOptions = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        Accept: "application/json",
        ...(body !== undefined && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new NetworkError();
  }

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new ApiError(response.status, data?.message ?? `Fejl ${response.status}`);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}
