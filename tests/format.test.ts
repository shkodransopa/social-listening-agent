import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { eventLabel, initials, timeAgo } from "@/lib/format";

describe("timeAgo", () => {
  // A fixed "now", so the results never depend on when the test runs
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-30T12:00:00Z"));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows minutes within the last hour", () => {
    expect(timeAgo("2026-11-30T11:45:00Z")).toBe("15 min ago");
  });

  it("never shows 0 minutes", () => {
    expect(timeAgo("2026-11-30T12:00:00Z")).toBe("1 min ago");
  });

  it("shows hours within the last day", () => {
    expect(timeAgo("2026-11-30T09:00:00Z")).toBe("3 h ago");
  });

  it("shows days after that", () => {
    expect(timeAgo("2026-11-27T12:00:00Z")).toBe("3 d ago");
  });
});

describe("initials", () => {
  it("takes the first letter of the first two words", () => {
    expect(initials("Jordan Lee")).toBe("JL");
  });

  it("uses one letter for a handle", () => {
    expect(initials("megsmith.bsky.social")).toBe("M");
  });

  it("skips symbols and emoji", () => {
    expect(initials("Star ☆")).toBe("S");
  });

  it("shows ? when there is no letter at all", () => {
    expect(initials("☆ ☆")).toBe("?");
  });
});

describe("eventLabel", () => {
  it("turns an id into the label shown on the page", () => {
    expect(eventLabel("new_baby")).toBe("New baby");
    expect(eventLabel("loss_of_parent")).toBe("Losing a parent");
    expect(eventLabel("other")).toBe("Other life moment");
  });
});
