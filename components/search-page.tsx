"use client";

import { useState } from "react";
import { ResultsList } from "@/components/results-list";
import { SearchCard } from "@/components/search-card";
import type { Post } from "@/lib/sources/bluesky";

// Holds the search results and connects the search card to /api/search.
export function SearchPage() {
  // null = no search yet, [] = searched but nothing found
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Goes up by 1 with every search, so the list starts fresh each time
  const [searchCount, setSearchCount] = useState(0);

  async function search(keywords: string[], days: number) {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keywords, days }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }
      setPosts(data.posts);
      setSearchCount(searchCount + 1);
    } catch {
      setError("No connection. Check your internet and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <SearchCard onSearch={search} loading={loading} />

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </p>
      )}

      {posts && <ResultsList key={searchCount} posts={posts} />}
    </div>
  );
}
