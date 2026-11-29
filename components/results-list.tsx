"use client";

import { useState } from "react";
import { PersonPanel } from "@/components/person-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Person } from "@/lib/ai/classify";
import { EVENT_COLORS, eventLabel, initials, timeAgo } from "@/lib/format";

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
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:items-start">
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
                {/* The whole card is a button that opens the panel */}
                <button
                  type="button"
                  aria-pressed={person.id === selectedId}
                  onClick={() => setSelectedId(person.id)}
                  className="flex w-full cursor-pointer gap-3 rounded-xl bg-card p-4 text-left text-sm ring-1 ring-foreground/10 transition hover:ring-primary/40 aria-pressed:ring-2 aria-pressed:ring-primary"
                >
                  <span
                    aria-hidden="true"
                    className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary font-semibold text-secondary-foreground"
                  >
                    {initials(name)}
                  </span>
                  <span className="block min-w-0 flex-1">
                    <span className="flex flex-wrap items-baseline gap-x-2">
                      <span className="font-medium">{name}</span>
                      <span className="text-muted-foreground">
                        Bluesky · {timeAgo(person.postedAt)}
                      </span>
                    </span>
                    <span className="mt-1 line-clamp-4 block whitespace-pre-line">
                      {person.postText}
                    </span>

                    {/* Tags: the life event and how sure the AI is.
                        If the AI could not check the post, we show the keyword instead. */}
                    <span className="mt-3 flex flex-wrap items-center gap-2">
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
          above the list on phones */}
      <div className="order-first lg:sticky lg:top-4 lg:order-none lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto">
        {selected ? (
          <PersonPanel key={selected.id} person={selected} />
        ) : (
          people.length > 0 && (
            <p className="hidden rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground lg:block">
              Click a person to see their post and a suggested message.
            </p>
          )
        )}
      </div>
    </div>
  );
}
