import "server-only";
import Groq from "groq-sdk";
import { z } from "zod";
import { MODEL, retryOnJsonFailure } from "@/lib/ai/groq";
import { CLASSIFY_PROMPT } from "@/lib/prompts";
import type { Post } from "@/lib/sources/bluesky";

// 40 posts use about 3,700 tokens; Groq's free tier allows 8,000 a minute
export const MAX_POSTS_FOR_AI = 40;

// the brief's 4 events, plus "other" for any other big life moment
export const LIFE_EVENT_IDS = [
  "new_baby",
  "new_home",
  "loss_of_parent",
  "new_business",
  "other",
] as const;

// one schema tells the AI what to return and checks what it returned
const ClassifyAnswer = z.object({
  results: z.array(
    z.object({
      id: z.number().int(),
      lifeEvent: z.enum([...LIFE_EVENT_IDS, "none"]),
      sensitive: z.boolean(),
      reason: z.string(),
    }),
  ),
});

const ANSWER_JSON_SCHEMA = z.toJSONSchema(ClassifyAnswer);

export type AiResult = Omit<z.infer<typeof ClassifyAnswer>["results"][number], "id">;

export type LifeEventId = (typeof LIFE_EVENT_IDS)[number];

// ai is null when the AI could not check the post
export type Person = Post & { ai: AiResult | null };

export async function classifyPosts(posts: Post[]): Promise<Person[]> {
  // short ids and texts cut to 300 characters keep the request small
  const input = JSON.stringify(
    posts.map((post, i) => ({ id: i + 1, text: post.postText.slice(0, 300) })),
  );
  // the AI needs today's date to tell recent events from old ones
  const today = new Date().toISOString().slice(0, 10);

  const groq = new Groq(); // reads GROQ_API_KEY from the environment
  const completion = await retryOnJsonFailure(() =>
    groq.chat.completions.create({
      model: MODEL,
      reasoning_effort: "low",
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
    }),
  );

  const content = completion.choices[0]?.message.content ?? "";
  const answer = ClassifyAnswer.parse(JSON.parse(content));

  return posts.map((post, i) => {
    const result = answer.results.find((r) => r.id === i + 1);
    // a skipped post counts as "none"
    const ai: AiResult = result
      ? {
          lifeEvent: result.lifeEvent,
          // a parent's death is always sensitive
          sensitive: result.sensitive || result.lifeEvent === "loss_of_parent",
          reason: result.reason,
        }
      : { lifeEvent: "none", sensitive: false, reason: "The AI gave no answer for this post." };
    return { ...post, ai };
  });
}
