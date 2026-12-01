import "server-only";
import Groq from "groq-sdk";
import { z } from "zod";
import type { LifeEventId } from "@/lib/ai/classify";
import { MODEL, retryOnJsonFailure } from "@/lib/ai/groq";
import { DRAFT_PROMPT } from "@/lib/prompts";

// The answer we want from the AI: just the message.
// The same schema tells the AI what to return and checks what it returned.
const DraftAnswer = z.object({ message: z.string() });
const ANSWER_JSON_SCHEMA = z.toJSONSchema(DraftAnswer);

// What the AI needs to write one message
export type DraftInput = {
  lifeEvent: LifeEventId;
  sensitive: boolean; // a death, a serious illness or grief: kind words only
  name: string; // the person's display name, or their handle
  postText: string;
  signature: string; // who is writing, e.g. "Alex at Amanet"
};

// Asks the AI to write the first message to one person.
export async function draftMessage(input: DraftInput): Promise<string> {
  const groq = new Groq(); // reads GROQ_API_KEY from the environment
  // Groq now and then fails to make valid JSON; then retryOnJsonFailure asks once more
  const completion = await retryOnJsonFailure(() =>
    groq.chat.completions.create({
      model: MODEL,
      reasoning_effort: "low",
      max_completion_tokens: 1000,
      messages: [
        { role: "system", content: DRAFT_PROMPT },
        {
          role: "user",
          content: JSON.stringify({
            lifeEvent: input.lifeEvent,
            sensitive: input.sensitive,
            name: input.name,
            post: input.postText.slice(0, 600),
            signature: input.signature,
          }),
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: { name: "draft_message", strict: true, schema: ANSWER_JSON_SCHEMA },
      },
    }),
  );

  // Read the AI's JSON and check it against the schema (throws if it does not match)
  const content = completion.choices[0]?.message.content ?? "";
  return DraftAnswer.parse(JSON.parse(content)).message.trim();
}
