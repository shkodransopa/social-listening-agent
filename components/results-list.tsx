"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { LifeEventId, Person } from "@/lib/ai/classify";
import { LIFE_EVENTS } from "@/lib/life-events";

// How many people we show at first, and how many each "Show more" adds
const PAGE_SIZE = 20;

// Tag colors for each life event (from the design)
const EVENT_COLORS: Record<LifeEventId, string> = {
  new_baby: "border-blue-200 bg-blue-50 text-blue-800",
  new_home: "border-green-200 bg-green-50 text-green-800",
  loss_of_parent: "border-amber-200 bg-amber-50 text-amber-800",
  new_business: "border-purple-200 bg-purple-50 text-purple-800",
};

// "new_baby" -> "New baby"
function eventLabel(id: LifeEventId): string {
  return LIFE_EVENTS.find((event) => event.id === id)?.label ?? id;
}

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

type ResultsListProps = {
  people: Person[];
  filteredOut: number;
  aiError?: string;
};

// The people the search found, after the AI filtered the posts.
export function ResultsList({ people, filteredOut, aiError }: ResultsListProps) {
  const [visible, setVisible] = useState(PAGE_SIZE);
  const remaining = people.length - visible;

  return (
    <section aria-label="Search results" className="space-y-3">
      <div>
        <h2 className="font-heading text-lg font-semibold">
          {people.length} {people.length === 1 ? "person" : "people"} found
        </h2>
        {filteredOut > 0 && (
          <p className="text-sm text-muted-foreground">
            {filteredOut} posts filtered out by AI: ads, news, jokes and old memories.
          </p>
        )}
      </div>

      {aiError && (
        <p
          role="status"
          className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          {aiError}
        </p>
      )}

      {people.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No one found. Try other keywords or a longer time range.
        </p>
      )}

      <ul className="space-y-3">
        {people.slice(0, visible).map((person) => {
          const name = person.authorName ?? person.authorHandle;
          const ai = person.ai;
          return (
            <li key={person.id}>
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
                        Bluesky · {timeAgo(person.postedAt)}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-4 text-sm whitespace-pre-line">
                      {person.postText}
                    </p>

                    {/* Tags: the life event and how sure the AI is.
                        If the AI could not check the post, we show the keyword instead. */}
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {ai && ai.lifeEvent !== "none" ? (
                        <>
                          <Badge variant="outline" className={EVENT_COLORS[ai.lifeEvent]}>
                            {eventLabel(ai.lifeEvent)}
                          </Badge>
                          {ai.lifeEvent === "loss_of_parent" ? (
                            <Badge variant="outline" className="border-amber-300 text-amber-800">
                              Sensitive · condolence only
                            </Badge>
                          ) : (
                            <Badge variant="outline">
                              {ai.match === "strong" ? "Strong match" : "Good match"}
                            </Badge>
                          )}
                        </>
                      ) : (
                        <Badge variant="outline">{person.keyword}</Badge>
                      )}
                      <a
                        href={person.postUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="ml-auto text-sm font-medium text-primary hover:underline"
                      >
                        Open on Bluesky
                      </a>
                    </div>

                    {ai && (
                      <p className="mt-2 text-xs text-muted-foreground">Why: {ai.reason}</p>
                    )}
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
          className="h-11 w-full"
          onClick={() => setVisible(visible + PAGE_SIZE)}
        >
          Show {Math.min(remaining, PAGE_SIZE)} more
        </Button>
      )}
    </section>
  );
}
