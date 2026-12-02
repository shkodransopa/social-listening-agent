import "server-only";
import Groq from "groq-sdk";

export const MODEL = "openai/gpt-oss-120b";

export function isAiBusy(error: unknown): boolean {
  return error instanceof Groq.RateLimitError;
}

// Groq now and then fails to return valid JSON (400 "json_validate_failed")
function isJsonFailure(error: unknown): boolean {
  if (!(error instanceof Groq.BadRequestError)) return false;
  const body = error.error as { error?: { code?: string } } | undefined;
  return body?.error?.code === "json_validate_failed";
}

// one more try usually works; any other error is passed on
export async function retryOnJsonFailure<T>(call: () => Promise<T>): Promise<T> {
  try {
    return await call();
  } catch (error) {
    if (!isJsonFailure(error)) throw error;
    console.warn("Groq could not make valid JSON, trying once more");
    return call();
  }
}
