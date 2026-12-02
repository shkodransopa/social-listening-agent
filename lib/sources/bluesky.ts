import "server-only";
import { Agent, CredentialSession, type AppBskyFeedDefs } from "@atproto/api";

export type Post = {
  id: string;
  postUrl: string;
  postText: string;
  postedAt: string;
  authorHandle: string;
  authorName: string | null;
  keyword: string;
};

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

function toPost(view: AppBskyFeedDefs.PostView, keyword: string): Post {
  // the uri ends with the post's short id, which the bsky.app link uses
  const shortId = view.uri.split("/").pop();
  const text = view.record.text;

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

// one search per keyword, English posts from the last `days` days, newest first
export async function searchBluesky(
  keywords: string[],
  days = 7,
  perKeyword = 25,
): Promise<Post[]> {
  const agent = await loginToBluesky();
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  const lists = await Promise.all(
    keywords.map(async (keyword) => {
      // quotes keep a phrase together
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

  // a post can match two keywords
  const unique = new Map<string, Post>();
  for (const post of lists.flat()) {
    if (!unique.has(post.id)) unique.set(post.id, post);
  }

  return [...unique.values()].sort((a, b) =>
    b.postedAt.localeCompare(a.postedAt),
  );
}
