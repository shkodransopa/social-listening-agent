"use client";

import { useState } from "react";
import { PersonPanel } from "@/components/person-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Person } from "@/lib/ai/classify";
import { EVENT_COLORS, eventLabel, timeAgo } from "@/lib/format";

// How many people we show at first, and how many each "Show more" adds
const PAGE_SIZE = 20;

type ResultsListProps = {
  people: Person[];
  filteredOut: number;
  aiError?: string;
};

// The people the search found (left) and the panel for the selected person (right).
export function ResultsList({ people, filteredOut, aiError }: ResultsListProps) {
  const [visible, setVisible] = useState(PAGE_SIZE);
  // The person whose panel is open (null = none yet)
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = people.find((person) => person.id === selectedId) ?? null;
  const remaining = people.length - visible;

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,440px)] xl:items-start">
      <section aria-label="Search results" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-x-4 border-b">
          <h2 className="-mb-px flex items-center gap-2 border-b-2 border-primary pb-2 font-heading text-base font-semibold">
            All conversations
            <span className="rounded-full bg-muted px-2 text-sm font-medium">{people.length}</span>
          </h2>
          <span className="pb-2 text-xs text-muted-foreground">Most recent first</span>
        </div>

        {filteredOut > 0 && (
          <p className="text-sm text-muted-foreground">
            {filteredOut} posts filtered out by AI: not a recent life moment of the author.
          </p>
        )}

        {aiError && (
          <p
            role="status"
            className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          >
            {aiError}
          </p>
        )}

        {/* Say what the tool looks for, so an empty list does not look like an error */}
        {people.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No life moments found. Moments looks for people sharing a recent life moment: a new
            baby, a new home, a loss, a new business, a wedding or retirement. Try other
            keywords or a longer time range.
          </p>
        )}

        <ul className="space-y-3">
          {people.slice(0, visible).map((person) => {
            const name = person.authorName ?? person.authorHandle;
            const ai = person.ai;
            return (
              <li key={person.id}>
                {/* The whole card is a button that opens the panel */}
                <button
                  type="button"
                  aria-pressed={person.id === selectedId}
                  onClick={() => setSelectedId(person.id)}
                  className="block w-full cursor-pointer rounded-xl bg-card p-4 text-left text-sm ring-1 ring-foreground/10 transition hover:ring-primary/40 aria-pressed:bg-primary/[0.03] aria-pressed:ring-2 aria-pressed:ring-primary/70"
                >
                  {/* Where and when, and what the AI found */}
                  <span className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">
                      Bluesky · {timeAgo(person.postedAt)}
                    </span>
                    {ai && ai.lifeEvent !== "none" && (
                      <span className="flex flex-wrap gap-1.5">
                        <Badge variant="outline" className={EVENT_COLORS[ai.lifeEvent]}>
                          {eventLabel(ai.lifeEvent)}
                        </Badge>
                        {ai.sensitive && (
                          <Badge variant="outline" className="border-amber-300 text-amber-800">
                            Sensitive · sympathy only
                          </Badge>
                        )}
                      </span>
                    )}
                  </span>

                  <span className="mt-2 block font-semibold wrap-anywhere">{name}</span>
                  <span className="mt-1 line-clamp-3 block whitespace-pre-line text-foreground/85">
                    {person.postText}
                  </span>

                  {/* Who wrote it, and which keyword found it */}
                  <span className="mt-3 flex items-center justify-between gap-3 text-xs">
                    <span className="min-w-0 truncate text-muted-foreground">
                      @{person.authorHandle}
                    </span>
                    <span className="shrink-0 text-muted-foreground">
                      Matched “{person.keyword}”
                    </span>
                  </span>
                </button>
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

      {/* The panel: on the right on wide screens (it stays in view while you scroll),
          above the list on smaller screens */}
      <div className="order-first xl:sticky xl:top-4 xl:order-none xl:max-h-[calc(100dvh-2rem)] xl:overflow-y-auto">
        {selected ? (
          <PersonPanel key={selected.id} person={selected} />
        ) : (
          people.length > 0 && (
            <p className="hidden rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground xl:block">
              Click a conversation to see the post and a suggested reply.
            </p>
          )
        )}
      </div>
    </div>
  );
}
