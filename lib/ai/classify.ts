import "server-only";
import Groq from "groq-sdk";
import { z } from "zod";
import { CLASSIFY_PROMPT } from "@/lib/prompts";
import type { Post } from "@/lib/sources/bluesky";

// The model on Groq. It can follow a strict JSON schema.
const MODEL = "openai/gpt-oss-120b";

// Groq's free tier allows about 8,000 tokens per minute. 30 posts used about
// 2,800 tokens, so 40 posts (about 3,700) still leave room for 2 searches a minute.
export const MAX_POSTS_FOR_AI = 40;

// The answer we want from the AI: one result per post.
// This one schema tells the AI what to return AND checks what it returned.
// The lifeEvent ids are the same as in lib/life-events.ts.
const ClassifyAnswer = z.object({
  results: z.array(
    z.object({
      id: z.number().int(),
      lifeEvent: z.enum([
        "new_baby",
        "new_home",
        "loss_of_parent",
        "new_business",
        "none",
      ]),
      match: z.enum(["strong", "good"]),
      reason: z.string(),
    }),
  ),
});

// The same schema in JSON Schema format, which is what Groq understands
const ANSWER_JSON_SCHEMA = z.toJSONSchema(ClassifyAnswer);

// What the AI says about one post
export type AiResult = Omit<z.infer<typeof ClassifyAnswer>["results"][number], "id">;

// One of the 4 life events (everything except "none")
export type LifeEventId = Exclude<AiResult["lifeEvent"], "none">;

// A post together with what the AI said about it (null if the AI could not check it)
export type Person = Post & { ai: AiResult | null };

// Asks the AI which posts are real life events.
// Returns every post with the AI's answer attached, in the same order.
export async function classifyPosts(posts: Post[]): Promise<Person[]> {
  // Short ids (1, 2, 3...) and texts cut to 300 characters keep the request small
  const input = JSON.stringify(
    posts.map((post, i) => ({ id: i + 1, text: post.postText.slice(0, 300) })),
  );
  // The AI does not know today's date; it needs it to tell recent events from old ones
  const today = new Date().toISOString().slice(0, 10); // e.g. "2026-11-29"

  const groq = new Groq(); // reads GROQ_API_KEY from the environment
  const completion = await groq.chat.completions.create({
    model: MODEL,
    reasoning_effort: "low", // less thinking = fewer tokens, enough for sorting
    max_completion_tokens: 3000,
    messages: [
      { role: "system", content: CLASSIFY_PROMPT },
      { role: "user", content: `Today is ${today}.\n\nPosts:\n${input}` },
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "classify_posts",
        strict: true,
        schema: ANSWER_JSON_SCHEMA,
      },
    },
  });

  // Read the AI's JSON and check it against the schema (throws if it does not match)
  const content = completion.choices[0]?.message.content ?? "";
  const answer = ClassifyAnswer.parse(JSON.parse(content));

  return posts.map((post, i) => {
    const result = answer.results.find((r) => r.id === i + 1);
    // If the AI skipped a post, we treat it as "none"
    const ai: AiResult = result
      ? { lifeEvent: result.lifeEvent, match: result.match, reason: result.reason }
      : { lifeEvent: "none", match: "good", reason: "The AI gave no answer for this post." };
    return { ...post, ai };
  });
}

// True when Groq says we sent too many requests or tokens (HTTP 429)
export function isAiBusy(error: unknown): boolean {
  return error instanceof Groq.RateLimitError;
}
