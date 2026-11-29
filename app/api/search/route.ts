import { z } from "zod";
import { classifyPosts, MAX_POSTS_FOR_AI, type Person } from "@/lib/ai/classify";
import { isAiBusy } from "@/lib/ai/groq";
import { searchBluesky, type Post } from "@/lib/sources/bluesky";

// Searching Bluesky and asking the AI can take a while, so we allow up to 60 seconds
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

  // 2. Search Bluesky. Each keyword gets an equal share of the posts the AI can check,
  //    so one busy keyword cannot push out the others.
  const { keywords, days } = parsed.data;
  const perKeyword = Math.ceil(MAX_POSTS_FOR_AI / keywords.length);
  let posts: Post[];
  try {
    posts = await searchBluesky(keywords, days, perKeyword);
  } catch (error) {
    console.error("Bluesky search failed:", error);
    return Response.json(
      { error: "Could not reach Bluesky. Please try again in a minute." },
      { status: 502 },
    );
  }

  // 3. Ask the AI which of the newest posts are real life events
  const newest = posts.slice(0, MAX_POSTS_FOR_AI);
  try {
    const checked = await classifyPosts(newest);
    const people = checked.filter((person) => person.ai?.lifeEvent !== "none");
    return Response.json({ people, filteredOut: checked.length - people.length });
  } catch (error) {
    // The AI failed: still show the posts, not filtered, and say why
    console.error("AI classification failed:", error);
    const people: Person[] = newest.map((post) => ({ ...post, ai: null }));
    const aiError = isAiBusy(error)
      ? "The AI is busy (free plan limit), so these posts are not filtered. Try again in a minute."
      : "The AI is not available right now, so these posts are not filtered.";
    return Response.json({ people, filteredOut: 0, aiError });
  }
}
