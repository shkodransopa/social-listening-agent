import Groq from "groq-sdk";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { isAiBusy, retryOnJsonFailure } from "@/lib/ai/groq";

// The errors the Groq library throws, built by hand (no real call to Groq)
const headers = new Headers();
const jsonFailure = () =>
  new Groq.BadRequestError(
    400,
    { error: { message: "Failed to generate JSON.", code: "json_validate_failed" } },
    undefined,
    headers,
  );
const otherBadRequest = () =>
  new Groq.BadRequestError(400, { error: { message: "Model not found", code: "model_not_found" } }, undefined, headers);
const aiBusy = () => new Groq.RateLimitError(429, { error: { message: "Rate limit reached" } }, undefined, headers);

describe("retryOnJsonFailure", () => {
  // The retry writes a warning to the log; keep the test output clean
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  it("returns the answer when the first try works", async () => {
    const call = vi.fn().mockResolvedValue("answer");
    await expect(retryOnJsonFailure(call)).resolves.toBe("answer");
    expect(call).toHaveBeenCalledTimes(1);
  });

  it("tries once more when Groq could not make valid JSON", async () => {
    const call = vi.fn().mockRejectedValueOnce(jsonFailure()).mockResolvedValueOnce("second answer");
    await expect(retryOnJsonFailure(call)).resolves.toBe("second answer");
    expect(call).toHaveBeenCalledTimes(2);
  });

  it("gives up after the second failure", async () => {
    const call = vi.fn().mockRejectedValue(jsonFailure());
    await expect(retryOnJsonFailure(call)).rejects.toBeInstanceOf(Groq.BadRequestError);
    expect(call).toHaveBeenCalledTimes(2);
  });

  it("does not try again for other errors", async () => {
    for (const error of [otherBadRequest(), aiBusy()]) {
      const call = vi.fn().mockRejectedValue(error);
      await expect(retryOnJsonFailure(call)).rejects.toBe(error);
      expect(call).toHaveBeenCalledTimes(1);
    }
  });
});

describe("isAiBusy", () => {
  it("is true only for Groq's rate limit error (HTTP 429)", () => {
    expect(isAiBusy(aiBusy())).toBe(true);
    expect(isAiBusy(jsonFailure())).toBe(false);
    expect(isAiBusy(new Error("No connection"))).toBe(false);
  });
});
