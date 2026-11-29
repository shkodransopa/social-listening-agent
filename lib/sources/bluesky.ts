import "server-only";
import { Agent, CredentialSession, type AppBskyFeedDefs } from "@atproto/api";

// One post, in the shape our app uses.
// The field names match the Lead table we will add later.
export type Post = {
  id: string; // Bluesky's unique id for the post (at://...)
  postUrl: string; // link that opens the post on bsky.app
  postText: string;
  postedAt: string; // date and time as text, e.g. "2026-11-28T23:23:44.551Z"
  authorHandle: string; // e.g. "jordanlee.bsky.social"
  authorName: string | null; // display name, can be missing
  keyword: string; // the keyword that found this post
};

// Logs in with the handle and App Password from .env.local
// and returns an agent that can call the Bluesky API.
async function loginToBluesky(): Promise<Agent> {
  const identifier = process.env.BLUESKY_HANDLE;
  const password = process.env.BLUESKY_APP_PASSWORD;
  if (!identifier || !password) {
    throw new Error("BLUESKY_HANDLE or BLUESKY_APP_PASSWORD is missing");
  }

  const session = new CredentialSession(new URL("https://bsky.social"));
  await session.login({ identifier, password });
  return new Agent(session);
}

// Turns one post from Bluesky's format into our Post format.
function toPost(view: AppBskyFeedDefs.PostView, keyword: string): Post {
  // view.uri looks like "at://did:plc:abc123/app.bsky.feed.post/3kxyz".
  // The last part ("3kxyz") is the post's short id, used in the bsky.app link.
  const shortId = view.uri.split("/").pop();
  const text = view.record.text; // Bluesky types this as "unknown"

  return {
    id: view.uri,
    postUrl: `https://bsky.app/profile/${view.author.handle}/post/${shortId}`,
    postText: typeof text === "string" ? text : "",
    postedAt: view.indexedAt,
    authorHandle: view.author.handle,
    authorName: view.author.displayName || null,
    keyword,
  };
}

// Searches Bluesky for each keyword (English posts from the last `days` days),
// joins the results, removes posts found twice and puts the newest first.
// `perKeyword` is how many posts we take for each keyword (Bluesky allows up to 100).
export async function searchBluesky(
  keywords: string[],
  days = 7,
  perKeyword = 25,
): Promise<Post[]> {
  const agent = await loginToBluesky();
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  // One search per keyword, all running at the same time
  const lists = await Promise.all(
    keywords.map(async (keyword) => {
      // Quotes make Bluesky look for the words together: "new baby"
      const q = keyword.includes(" ") ? `"${keyword}"` : keyword;
      const response = await agent.app.bsky.feed.searchPosts({
        q,
        sort: "latest",
        since,
        lang: "en",
        limit: perKeyword,
      });
      return response.data.posts.map((view) => toPost(view, keyword));
    }),
  );

  // Join the lists and keep each post once (a post can match two keywords)
  const unique = new Map<string, Post>();
  for (const post of lists.flat()) {
    if (!unique.has(post.id)) unique.set(post.id, post);
  }

  // Newest first
  return [...unique.values()].sort((a, b) =>
    b.postedAt.localeCompare(a.postedAt),
  );
}
