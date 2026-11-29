import "server-only";
import Groq from "groq-sdk";

// The model we use on Groq for all AI work. It can follow a strict JSON schema.
export const MODEL = "openai/gpt-oss-120b";

// True when Groq says we sent too many requests or tokens (HTTP 429)
export function isAiBusy(error: unknown): boolean {
  return error instanceof Groq.RateLimitError;
}
