import "server-only";
import Groq from "groq-sdk";

// The model we use on Groq for all AI work. It can follow a strict JSON schema.
export const MODEL = "openai/gpt-oss-120b";

// True when Groq says we sent too many requests or tokens (HTTP 429)
export function isAiBusy(error: unknown): boolean {
  return error instanceof Groq.RateLimitError;
}

// True when Groq could not turn the model's answer into JSON that matches our schema
// (HTTP 400 with the code "json_validate_failed"). It happens now and then, even when
// the request is fine.
function isJsonFailure(error: unknown): boolean {
  if (!(error instanceof Groq.BadRequestError)) return false;
  const body = error.error as { error?: { code?: string } } | undefined;
  return body?.error?.code === "json_validate_failed";
}

// Runs a Groq call and, if Groq could not make valid JSON, runs it one more time.
// The model writes a new answer on every try, so the second try usually works.
// Any other error (AI busy, wrong key...) is passed on right away.
export async function retryOnJsonFailure<T>(call: () => Promise<T>): Promise<T> {
  try {
    return await call();
  } catch (error) {
    if (!isJsonFailure(error)) throw error;
    console.warn("Groq could not make valid JSON, trying once more");
    return call();
  }
}
