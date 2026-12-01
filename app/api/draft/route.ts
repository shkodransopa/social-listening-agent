import { z } from "zod";
import { LIFE_EVENT_IDS } from "@/lib/ai/classify";
import { draftMessage } from "@/lib/ai/draft";
import { isAiBusy } from "@/lib/ai/groq";

// Writing one message is quick, but the AI can be slow when it is busy
export const maxDuration = 30;

// What the page must send, for example:
// { "lifeEvent": "new_baby", "sensitive": false, "name": "Jordan Lee", "postText": "...",
//   "signature": "Alex at Moments" }
const DraftRequest = z.object({
  lifeEvent: z.enum(LIFE_EVENT_IDS),
  // A page opened before this field existed does not send it, so it is optional
  sensitive: z.boolean().default(false),
  name: z.string().trim().min(1).max(100),
  postText: z.string().trim().min(1).max(3000),
  signature: z.string().trim().min(1).max(80),
});

export async function POST(request: Request) {
  // 1. Read the body and check it against DraftRequest
  const body = await request.json().catch(() => null);
  const parsed = DraftRequest.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Missing details to write a message." },
      { status: 400 },
    );
  }

  // 2. Ask the AI to write the message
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
