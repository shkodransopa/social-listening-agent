import { z } from "zod";
import { LIFE_EVENT_IDS } from "@/lib/ai/classify";
import { draftMessage } from "@/lib/ai/draft";
import { isAiBusy } from "@/lib/ai/groq";

export const maxDuration = 30;

const DraftRequest = z.object({
  lifeEvent: z.enum(LIFE_EVENT_IDS),
  // optional: a page opened before a deploy does not send it
  sensitive: z.boolean().default(false),
  name: z.string().trim().min(1).max(100),
  postText: z.string().trim().min(1).max(3000),
  signature: z.string().trim().min(1).max(80),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = DraftRequest.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Missing details to write a message." },
      { status: 400 },
    );
  }

  try {
    const message = await draftMessage(parsed.data);
    return Response.json({ message });
  } catch (error) {
    console.error("Draft failed:", error);
    if (isAiBusy(error)) {
      return Response.json(
        { error: "The AI is busy (free plan limit). Try again in a minute." },
        { status: 429 },
      );
    }
    return Response.json(
      { error: "The AI could not write a message right now. Please try again." },
      { status: 502 },
    );
  }
}
