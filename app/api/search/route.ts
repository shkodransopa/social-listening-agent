import { z } from "zod";
import { searchBluesky } from "@/lib/sources/bluesky";

// Searching several keywords can take a while, so we allow up to 60 seconds
export const maxDuration = 60;

// What the page must send, for example:
// { "keywords": ["new baby", "#newborn"], "days": 7 }
const SearchRequest = z.object({
  keywords: z.array(z.string().trim().min(2).max(50)).min(1).max(10),
  days: z.number().int().min(1).max(30).default(7),
});

export async function POST(request: Request) {
  // 1. Read the body and check it against SearchRequest
  const body = await request.json().catch(() => null);
  const parsed = SearchRequest.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Send 1 to 10 keywords, each 2 to 50 characters long." },
      { status: 400 },
    );
  }

  // 2. Search Bluesky and send back the posts
  try {
    const posts = await searchBluesky(parsed.data.keywords, parsed.data.days);
    return Response.json({ posts });
  } catch (error) {
    console.error("Bluesky search failed:", error);
    return Response.json(
      { error: "Could not reach Bluesky. Please try again in a minute." },
      { status: 502 },
    );
  }
}
