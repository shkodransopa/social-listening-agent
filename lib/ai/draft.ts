import "server-only";
import Groq from "groq-sdk";
import { z } from "zod";
import type { LifeEventId } from "@/lib/ai/classify";
import { MODEL, retryOnJsonFailure } from "@/lib/ai/groq";
import { DRAFT_PROMPT } from "@/lib/prompts";

const DraftAnswer = z.object({ message: z.string() });
const ANSWER_JSON_SCHEMA = z.toJSONSchema(DraftAnswer);

export type DraftInput = {
  lifeEvent: LifeEventId;
  sensitive: boolean;
  name: string;
  postText: string;
  signature: string;
};

export async function draftMessage(input: DraftInput): Promise<string> {
  const groq = new Groq();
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
            // a parent's death is always sensitive
            sensitive: input.sensitive || input.lifeEvent === "loss_of_parent",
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

  const content = completion.choices[0]?.message.content ?? "";
  return DraftAnswer.parse(JSON.parse(content)).message.trim();
}
