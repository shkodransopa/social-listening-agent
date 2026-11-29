"use client";

import { useState } from "react";
import { Search, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LIFE_EVENTS } from "@/lib/life-events";

// Where we can search. Only Bluesky is available for now.
const SOURCES = [
  { value: "bluesky", label: "Bluesky" },
  { value: "x", label: "X (needs API access)", disabled: true },
  { value: "reddit", label: "Reddit (needs approval)", disabled: true },
];

// How far back we search. The value is the number of days.
const TIME_RANGES = [
  { value: "7", label: "Last 7 days" },
  { value: "1", label: "Last 24 hours" },
  { value: "30", label: "Last 30 days" },
];

type SearchCardProps = {
  // Called when the user clicks Search
  onSearch: (keywords: string[], days: number) => void;
  // True while a search is running
  loading: boolean;
};

export function SearchCard({ onSearch, loading }: SearchCardProps) {
  // Keywords the user has added (shown as chips)
  const [keywords, setKeywords] = useState<string[]>([]);
  // The text currently typed in the field
  const [draft, setDraft] = useState("");
  // Where to search and how far back
  const [source, setSource] = useState("bluesky");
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
    <Card>
      <CardHeader>
        <CardTitle className="text-xl font-semibold">
          <h1>Find people at a life moment</h1>
        </CardTitle>
        <CardDescription>Public posts only, through official APIs.</CardDescription>
      </CardHeader>

      <CardContent>
        <label htmlFor="keywords" className="text-sm font-medium">
          Keywords or hashtags
        </label>
        <Input
          id="keywords"
          placeholder="Type a keyword or #hashtag and press Enter"
          className="mt-1.5 h-11"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") addKeyword();
          }}
        />
        {keywords.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {keywords.map((keyword) => (
              <Badge key={keyword} variant="secondary">
                {keyword}
                <button
                  type="button"
                  className="cursor-pointer"
                  onClick={() => removeKeyword(keyword)}
                  aria-label={`Remove ${keyword}`}
                >
                  <X className="size-3" />
                </button>
              </Badge>
            ))}
          </div>
        )}

        {/* Source, Posted and Search: one row on wide screens, stacked on phones */}
        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div>
            <label htmlFor="source" className="text-sm font-medium">
              Source
            </label>
            <Select
              items={SOURCES}
              value={source}
              onValueChange={(value) => {
                if (value) setSource(value);
              }}
            >
              <SelectTrigger
                id="source"
                className="mt-1.5 w-full data-[size=default]:h-11"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SOURCES.map((item) => (
                  <SelectItem
                    key={item.value}
                    value={item.value}
                    disabled={item.disabled}
                  >
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label htmlFor="days" className="text-sm font-medium">
              Posted
            </label>
            <Select
              items={TIME_RANGES}
              value={days}
              onValueChange={(value) => {
                if (value) setDays(value);
              }}
            >
              <SelectTrigger
                id="days"
                className="mt-1.5 w-full data-[size=default]:h-11"
              >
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
          </div>

          <Button
            className="h-11 px-5 text-[15px]"
            disabled={!canSearch}
            onClick={search}
          >
            <Search />
            {loading ? "Searching…" : "Search"}
          </Button>
        </div>

        {/* Quick start: one click fills in the keywords of a life event */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-sm text-muted-foreground">Quick start</span>
          {LIFE_EVENTS.map((event) => {
            // Pressed when the chips are exactly this event's keywords
            const pressed =
              event.keywords.length === keywords.length &&
              event.keywords.every((k) => keywords.includes(k));
            return (
              <Button
                key={event.id}
                variant={pressed ? "default" : "outline"}
                className="h-11 rounded-full px-4"
                aria-pressed={pressed}
                onClick={() => chooseEvent(event.keywords)}
              >
                {event.label}
              </Button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
