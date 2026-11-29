"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { Post } from "@/lib/sources/bluesky";

// How many posts we show at first, and how many each "Show more" adds
const PAGE_SIZE = 20;

// Turns a date like "2026-11-28T23:23:44.551Z" into "3 h ago"
function timeAgo(isoDate: string): string {
  const minutes = Math.round((Date.now() - new Date(isoDate).getTime()) / 60000);
  if (minutes < 60) return `${Math.max(minutes, 1)} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
}

// "Jordan Lee" -> "JL", "megsmith.bsky.social" -> "M", "Star ☆" -> "S"
function initials(name: string): string {
  const letters = name
    .split(/\s+/)
    .map((word) => Array.from(word)[0] ?? "")
    .filter((char) => /[\p{L}\p{N}]/u.test(char)); // letters and digits only
  return letters.slice(0, 2).join("").toUpperCase() || "?";
}

// The list of posts the search found (no AI filtering yet).
export function ResultsList({ posts }: { posts: Post[] }) {
  const [visible, setVisible] = useState(PAGE_SIZE);

  if (posts.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No posts found. Try other keywords or a longer time range.
      </p>
    );
  }

  const remaining = posts.length - visible;

  return (
    <section aria-label="Search results">
      <h2 className="font-heading text-lg font-semibold">
        {posts.length} posts found
      </h2>
      <ul className="mt-3 space-y-3">
        {posts.slice(0, visible).map((post) => {
          const name = post.authorName ?? post.authorHandle;
          return (
            <li key={post.id}>
              <Card>
                <CardContent className="flex gap-3">
                  <div
                    aria-hidden="true"
                    className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground"
                  >
                    {initials(name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 text-sm">
                      <span className="font-medium">{name}</span>
                      <span className="text-muted-foreground">
                        Bluesky · {timeAgo(post.postedAt)}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-4 text-sm whitespace-pre-line">
                      {post.postText}
                    </p>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <Badge variant="outline">{post.keyword}</Badge>
                      <a
                        href={post.postUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm font-medium text-primary hover:underline"
                      >
                        Open on Bluesky
                      </a>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </li>
          );
        })}
      </ul>

      {remaining > 0 && (
        <Button
          variant="outline"
          className="mt-3 h-11 w-full"
          onClick={() => setVisible(visible + PAGE_SIZE)}
        >
          Show {Math.min(remaining, PAGE_SIZE)} more
        </Button>
      )}
    </section>
  );
}
