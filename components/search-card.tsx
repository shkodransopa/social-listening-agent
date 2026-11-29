"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export function SearchCard() {
  // Keywords the user has added (shown as chips)
  const [keywords, setKeywords] = useState<string[]>([]);
  // The text currently typed in the field
  const [draft, setDraft] = useState("");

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

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl font-semibold">
          <h1>Find people at a life moment</h1>
        </CardTitle>
        <CardDescription>
          Enter keywords or hashtags people use when they talk about a life
          event.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <label htmlFor="keywords" className="text-sm font-medium">
          Keywords or hashtags
        </label>
        <Input
          id="keywords"
          placeholder="Type a keyword or #hashtag and press Enter"
          className="mt-1.5"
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
      </CardContent>
    </Card>
  );
}