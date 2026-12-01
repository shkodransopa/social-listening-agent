import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { classifyPosts } from "@/lib/ai/classify";
import type { Post } from "@/lib/sources/bluesky";

// A fake Groq: each test decides what the "AI" answers, so no real AI is called.
// vi.hoisted lets the fake below use `create` (vi.mock runs before the imports).
const create = vi.hoisted(() => vi.fn());
vi.mock("groq-sdk", () => ({
  default: class FakeGroq {
    chat = { completions: { create } };
    static BadRequestError = class extends Error {};
    static RateLimitError = class extends Error {};
  },
}));

// A made-up Bluesky post
function post(id: string, text: string): Post {
  return {
    id,
    postUrl: `https://bsky.app/profile/sample.test/post/${id}`,
    postText: text,
    postedAt: "2026-11-30T10:00:00.000Z",
    authorHandle: "sample.test",
    authorName: null,
    keyword: "test",
  };
}

// What Groq sends back: the AI's JSON answer as text
function answer(results: object[]) {
  return { choices: [{ message: { content: JSON.stringify({ results }) } }] };
}

describe("classifyPosts", () => {
  beforeEach(() => {
    create.mockReset();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("puts the AI's answer on each post, in the order of the posts", async () => {
    create.mockResolvedValue(
      answer([
        { id: 2, lifeEvent: "none", sensitive: false, match: "good", reason: "An ad for cribs" },
        { id: 1, lifeEvent: "new_baby", sensitive: false, match: "strong", reason: "Their daughter was born" },
      ]),
    );
    const people = await classifyPosts([post("a", "Our daughter was born!"), post("b", "Buy our cribs")]);
    expect(people.map((person) => person.id)).toEqual(["a", "b"]);
    expect(people[0].ai).toEqual({
      lifeEvent: "new_baby",
      sensitive: false,
      match: "strong",
      reason: "Their daughter was born",
    });
    expect(people[1].ai?.lifeEvent).toBe("none");
  });

  it("keeps other life moments, and a parent's death is always sensitive", async () => {
    create.mockResolvedValue(
      answer([
        { id: 1, lifeEvent: "other", sensitive: false, match: "strong", reason: "They got married" },
        // The AI forgot "sensitive" here: the code still marks it
        { id: 2, lifeEvent: "loss_of_parent", sensitive: false, match: "strong", reason: "Their mom died" },
      ]),
    );
    const people = await classifyPosts([post("a", "We got married!"), post("b", "My mom passed away")]);
    expect(people[0].ai?.lifeEvent).toBe("other");
    expect(people[0].ai?.sensitive).toBe(false);
    expect(people[1].ai?.sensitive).toBe(true);
  });

  it("treats a post the AI skipped as none", async () => {
    create.mockResolvedValue(
      answer([{ id: 1, lifeEvent: "new_home", sensitive: false, match: "good", reason: "Bought a house" }]),
    );
    const people = await classifyPosts([post("a", "We bought a house"), post("b", "Hello")]);
    expect(people[1].ai?.lifeEvent).toBe("none");
  });

  it("sends today's date, short ids and posts cut to 300 characters", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-30T12:00:00Z"));
    create.mockResolvedValue(answer([]));

    await classifyPosts([post("a", "x".repeat(500))]);

    const request = create.mock.calls[0][0];
    const userMessage: string = request.messages[1].content;
    expect(userMessage).toContain("Today is 2026-11-30.");
    expect(userMessage).toContain(`{"id":1,"text":"${"x".repeat(300)}"}`);
    expect(userMessage).not.toContain("x".repeat(301));
    expect(request.response_format.json_schema.strict).toBe(true);
  });

  it("fails when the AI's answer does not match the schema", async () => {
    create.mockResolvedValue(answer([{ id: 1, lifeEvent: "new_car", match: "strong", reason: "?" }]));
    await expect(classifyPosts([post("a", "Look at my new car")])).rejects.toThrow();
  });
});
