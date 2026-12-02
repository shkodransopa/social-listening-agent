"use client";

import { useEffect, useRef, useState } from "react";
import { ResultsList } from "@/components/results-list";
import { SearchCard } from "@/components/search-card";
import type { Person } from "@/lib/ai/classify";

type SearchResult = {
  people: Person[];
  filteredOut: number;
  aiError?: string;
};

export function SearchPage() {
  // null = no search yet
  const [result, setResult] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // bumps on every search: resets the list (key) and scrolls to it
  const [searchCount, setSearchCount] = useState(0);
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (searchCount > 0) {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [searchCount]);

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
      setResult(data);
    } catch {
      setError("No connection. Check your internet and try again.");
    } finally {
      setLoading(false);
      setSearchCount((count) => count + 1);
    }
  }

  return (
    <div className="space-y-6">
      <SearchCard onSearch={search} loading={loading} />

      <div ref={resultsRef} className="scroll-mt-4 space-y-6">
        {error && (
          <p
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            {error}
          </p>
        )}

        {result && (
          <ResultsList
            key={searchCount}
            people={result.people}
            filteredOut={result.filteredOut}
            aiError={result.aiError}
          />
        )}
      </div>
    </div>
  );
}
