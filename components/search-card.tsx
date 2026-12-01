"use client";

import { useState } from "react";
import { Check, Search, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LIFE_EVENTS } from "@/lib/life-events";

// How far back we search. The value is the number of days.
const TIME_RANGES = [
  { value: "7", label: "Last 7 days" },
  { value: "1", label: "Last 24 hours" },
  { value: "30", label: "Last 30 days" },
];

type SearchCardProps = {
  // Called when the user clicks Find conversations
  onSearch: (keywords: string[], days: number) => void;
  // True while a search is running
  loading: boolean;
};

export function SearchCard({ onSearch, loading }: SearchCardProps) {
  // Keywords the user has added (shown as chips)
  const [keywords, setKeywords] = useState<string[]>([]);
  // The text currently typed in the field
  const [draft, setDraft] = useState("");
  // How far back to search
  const [days, setDays] = useState("7");

  function addKeyword() {
    const value = draft.trim().toLowerCase();
    if (value !== "" && !keywords.includes(value)) {
      setKeywords([...keywords, value]);
    }
    setDraft("");
  }

  function removeKeyword(keyword: string) {
    setKeywords(keywords.filter((k) => k !== keyword));
  }

  // Quick start: fill in the ready-made keywords of a life event
  function chooseEvent(eventKeywords: string[]) {
    setKeywords([...eventKeywords]);
    setDraft("");
  }

  function search() {
    // A word typed but not yet added with Enter counts too
    const typed = draft.trim().toLowerCase();
    const all =
      typed !== "" && !keywords.includes(typed) ? [...keywords, typed] : keywords;
    if (all.length === 0) return;

    setKeywords(all);
    setDraft("");
    onSearch(all, Number(days));
  }

  const canSearch = (keywords.length > 0 || draft.trim() !== "") && !loading;

  return (
    <section aria-label="Search" className="rounded-xl bg-card p-4 ring-1 ring-foreground/10 sm:p-5">
      <label htmlFor="keywords" className="text-sm font-medium">
        What conversations are you looking for?
      </label>

      {/* The keyword box (chips + the field for a new one) and the search button */}
      <div className="mt-2 flex flex-col gap-3 sm:flex-row">
        <div className="flex min-h-11 flex-1 flex-wrap items-center gap-1.5 rounded-lg border border-input bg-card px-3 py-1.5 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/20">
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          {keywords.map((keyword) => (
            <span
              key={keyword}
              className="inline-flex h-7 items-center gap-1 rounded-md bg-muted pr-1 pl-2 text-[13px]"
            >
              {keyword}
              <button
                type="button"
                className="flex size-5 cursor-pointer items-center justify-center rounded text-muted-foreground hover:bg-foreground/10 hover:text-foreground"
                onClick={() => removeKeyword(keyword)}
                aria-label={`Remove ${keyword}`}
              >
                <X className="size-3" />
              </button>
            </span>
          ))}
          <input
            id="keywords"
            className="h-8 min-w-40 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            placeholder="Add a keyword or #hashtag, then press Enter"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") addKeyword();
            }}
          />
        </div>
        <Button className="h-11 px-5 text-[15px]" disabled={!canSearch} onClick={search}>
          <Search />
          {loading ? "Searching…" : "Find conversations"}
        </Button>
      </div>

      {/* Where we search, the time range and how keywords are matched */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <div className="flex items-center gap-1.5">
          <span className="mr-1 text-muted-foreground">Source</span>
          <span className="inline-flex h-8 items-center gap-1 rounded-md bg-muted px-2.5 font-medium">
            <Check className="size-3.5" aria-hidden="true" />
            Bluesky
          </span>
        </div>

        <Select
          items={TIME_RANGES}
          value={days}
          onValueChange={(value) => {
            if (value) setDays(value);
          }}
        >
          <SelectTrigger aria-label="Posted" className="data-[size=default]:h-8">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TIME_RANGES.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <span className="text-muted-foreground">Match any keyword</span>
        <span className="flex items-center gap-1.5 text-muted-foreground sm:ml-auto">
          <ShieldCheck className="size-3.5" aria-hidden="true" />
          Public posts only
        </span>
      </div>

      {/* Quick start: one click fills in the keywords of a life event */}
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-4">
        <span className="mr-1 text-sm text-muted-foreground">Quick start</span>
        {LIFE_EVENTS.map((event) => {
          // Pressed when the chips are exactly this event's keywords
          const pressed =
            event.keywords.length === keywords.length &&
            event.keywords.every((k) => keywords.includes(k));
          return (
            <Button
              key={event.id}
              variant="outline"
              // A pressed pill turns dark: red stays for the main action only
              className="h-10 rounded-full px-4 aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background aria-pressed:hover:bg-foreground/90"
              aria-pressed={pressed}
              onClick={() => chooseEvent(event.keywords)}
            >
              {event.label}
            </Button>
          );
        })}
      </div>
    </section>
  );
}
