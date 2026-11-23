import Constants from "expo-constants";
import * as Device from "expo-device";
import { Platform } from "react-native";

/** The port the backend runs on (see backend/HittegodsApi/Properties/launchSettings.json). */
const API_PORT = 5096;

/**
 * The Mac that runs "expo start", e.g. "192.168.1.99". During development the
 * phone got the app from it, so it can also reach the backend there. Expo gives
 * it as hostUri, e.g. "192.168.1.99:8081" (8081 is Metro's port, not ours).
 * Missing in a finished app.
 */
const devMachine = Constants.expoConfig?.hostUri?.split(":")[0];

/**
 * Address of the C# backend, in this order:
 * 1. EXPO_PUBLIC_API_URL in app/.env.local, if set (e.g. a server on the internet).
 * 2. On a real phone: the Mac running "expo start". The backend must then listen
 *    on the network: dotnet watch --urls http://0.0.0.0:5096
 * 3. In a simulator/emulator: localhost (iOS) or 10.0.2.2 (the Android
 *    emulator's name for the Mac). Works with the normal "dotnet watch".
 */
export const API_URL =
  process.env.EXPO_PUBLIC_API_URL ??
  (Device.isDevice && devMachine
    ? `http://${devMachine}:${API_PORT}`
    : Platform.OS === "android"
      ? `http://10.0.2.2:${API_PORT}`
      : `http://localhost:${API_PORT}`);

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
  /** What fetch itself said, e.g. "Network request failed". For debugging. */
  reason: string;

  constructor(reason: unknown) {
    super("Kan ikke få forbindelse til serveren.");
    this.name = "NetworkError";
    this.reason = reason instanceof Error ? reason.message : String(reason);
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string;
};

/**
 * The best explanation in an error answer from the backend:
 * - our own errors:            { "message": "..." }
 * - ASP.NET validation errors: { "title": "...", "errors": { "City": ["..."] } }
 * - crashes (500):             plain text with the exception's message
 */
function errorMessage(text: string, status: number) {
  try {
    const data = JSON.parse(text);
    if (data?.message) return String(data.message);
    if (data?.errors) {
      const details = Object.entries(data.errors as Record<string, string[]>)
        .map(([field, problems]) => `${field}: ${problems.join(", ")}`)
        .join("\n");
      return `${data.title ?? "Ugyldige data"}\n${details}`;
    }
    if (data?.title) return String(data.title);
  } catch {
    // Not JSON: fall through to the plain text.
  }
  // Only the first line of a crash: the exception's message, not the stack trace.
  return text.split("\n")[0].slice(0, 300) || `Fejl ${status}`;
}

/**
 * Sends a request to the backend and returns the parsed JSON answer.
 * `body` is sent as JSON, or as a form when it is a FormData (for files).
 */
export async function apiRequest<T>(
  path: string,
  { method = "GET", body, token }: RequestOptions = {},
): Promise<T> {
  // A form sets its own Content-Type (with the boundary between its parts).
  const isForm = body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        Accept: "application/json",
        ...(body !== undefined && !isForm && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: isForm ? body : body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    // Shows up in the terminal running "expo start", with the address used.
    if (__DEV__) console.warn(`${method} ${API_URL}${path} failed:`, error);
    throw new NetworkError(error);
  }

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new ApiError(response.status, errorMessage(text, response.status));
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}
