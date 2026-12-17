import Constants from "expo-constants";
import * as Device from "expo-device";
import { Platform } from "react-native";

const API_PORT = 5096;

const devMachine = Constants.expoConfig?.hostUri?.split(":")[0];

const API_URL =
  process.env.EXPO_PUBLIC_API_URL ??
  (Device.isDevice && devMachine
    ? `http://${devMachine}:${API_PORT}`
    : Platform.OS === "android"
      ? `http://10.0.2.2:${API_PORT}`
      : `http://localhost:${API_PORT}`);

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export class NetworkError extends Error {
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

function errorMessage(text: string, status: number) {
  try {
    const data = JSON.parse(text);
    if (data?.message) return String(data.message);
    if (data?.errors) {
      const errors = Object.entries(
        data.errors as Record<string, string | string[]>,
      );
      // Our own form errors: { field: "Danish message" }, ready to show as is.
      if (errors.every(([, problem]) => typeof problem === "string")) {
        return errors.map(([, problem]) => problem).join("\n");
      }
      const details = errors
        .map(([field, problems]) => `${field}: ${[problems].flat().join(", ")}`)
        .join("\n");
      return `${data.title ?? "Ugyldige data"}\n${details}`;
    }
    if (data?.title) return String(data.title);
  } catch {}
  return text.split("\n")[0].slice(0, 300) || `Fejl ${status}`;
}

export async function apiRequest<T>(
  path: string,
  { method = "GET", body, token }: RequestOptions = {},
): Promise<T> {
  const isForm = body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        Accept: "application/json",
        ...(body !== undefined &&
          !isForm && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: isForm
        ? body
        : body !== undefined
          ? JSON.stringify(body)
          : undefined,
    });
  } catch (error) {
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
