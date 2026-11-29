"use client";

import { useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Person } from "@/lib/ai/classify";
import { eventLabel, initials, timeAgo } from "@/lib/format";

// Who the message is from. The agent can change the name; the browser remembers it.
const COMPANY = "Amanet";
const DEFAULT_NAME = "Alex";
const NAME_KEY = "moments-agent-name";

// Bluesky allows 300 characters in a post
const MAX_LENGTH = 300;

// Reads the agent's name saved in this browser (or the default)
function savedName(): string {
  try {
    return localStorage.getItem(NAME_KEY) || DEFAULT_NAME;
  } catch {
    return DEFAULT_NAME; // for example a private window that blocks storage
  }
}

type DraftResult = { message: string } | { error: string };

// Asks /api/draft to write a message for one person
async function requestDraft(person: Person, agentName: string): Promise<DraftResult> {
  try {
    const response = await fetch("/api/draft", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lifeEvent: person.ai?.lifeEvent,
        name: person.authorName ?? person.authorHandle,
        postText: person.postText,
        signature: `${agentName.trim() || DEFAULT_NAME} at ${COMPANY}`,
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      return { error: data.error ?? "Something went wrong. Please try again." };
    }
    return { message: data.message };
  } catch {
    return { error: "No connection. Check your internet and try again." };
  }
}

// The panel for one person: their post, what the AI found, and a message to edit.
export function PersonPanel({ person }: { person: Person }) {
  const name = person.authorName ?? person.authorHandle;
  const ai = person.ai;
  const canDraft = ai !== null && ai.lifeEvent !== "none";

  const [agentName, setAgentName] = useState(savedName);
  const [message, setMessage] = useState("");
  // The first message is written as soon as the panel opens
  const [loading, setLoading] = useState(canDraft);
  const [error, setError] = useState<string | null>(null);
  const panelRef = useRef<HTMLElement>(null);

  // When the panel opens: bring it into view and write the first message.
  // The list gives each person a new panel (key), so this runs once per person.
  useEffect(() => {
    panelRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    if (!person.ai || person.ai.lifeEvent === "none") return;

    let cancelled = false; // ignore the answer if the panel closed meanwhile
    requestDraft(person, savedName()).then((result) => {
      if (cancelled) return;
      if ("error" in result) setError(result.error);
      else setMessage(result.message);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [person]);

  async function regenerate() {
    setLoading(true);
    setError(null);
    const result = await requestDraft(person, agentName);
    if ("error" in result) setError(result.error);
    else setMessage(result.message);
    setLoading(false);
  }

  function changeName(value: string) {
    setAgentName(value);
    try {
      localStorage.setItem(NAME_KEY, value);
    } catch {
      // storage is blocked: the name is just not remembered
    }
  }

  const length = Array.from(message).length;

  return (
    <section
      ref={panelRef}
      aria-label={`Details for ${name}`}
      className="scroll-mt-4 space-y-4 rounded-xl bg-card p-4 text-sm ring-1 ring-foreground/10"
    >
      {/* Who posted, and a link to the original post */}
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary font-semibold text-secondary-foreground"
        >
          {initials(name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-medium">{name}</p>
          <p className="truncate text-muted-foreground">
            @{person.authorHandle} · Bluesky · {timeAgo(person.postedAt)}
          </p>
        </div>
        <a
          href={person.postUrl}
          target="_blank"
          rel="noreferrer"
          className="shrink-0 font-medium text-primary hover:underline"
        >
          View original post
        </a>
      </div>

      <blockquote className="border-l-2 border-primary/40 pl-3 whitespace-pre-line">
        {person.postText}
      </blockquote>

      {ai && ai.lifeEvent !== "none" ? (
        <>
          {/* What the AI found */}
          <dl className="grid gap-2 sm:grid-cols-3">
            <div className="rounded-lg bg-muted/60 p-2.5">
              <dt className="text-xs text-muted-foreground">Life event</dt>
              <dd className="font-medium">{eventLabel(ai.lifeEvent)}</dd>
            </div>
            <div className="rounded-lg bg-muted/60 p-2.5">
              <dt className="text-xs text-muted-foreground">Who posted</dt>
              <dd className="font-medium">A person, not a brand</dd>
            </div>
            <div className="rounded-lg bg-muted/60 p-2.5">
              <dt className="text-xs text-muted-foreground">Approach</dt>
              <dd className="font-medium">
                {ai.lifeEvent === "loss_of_parent" ? "Condolences only" : "Congratulate, no offer"}
              </dd>
            </div>
          </dl>
          <p>
            <span className="font-medium">Why this person:</span> {ai.reason}
          </p>

          {/* The message the agent reviews and edits */}
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-x-2">
              <label htmlFor="message" className="font-medium">
                Suggested message
              </label>
              <span className="text-xs text-muted-foreground">Edit freely before you approve</span>
            </div>
            <Textarea
              id="message"
              className="mt-1.5 min-h-28"
              value={message}
              placeholder={loading ? "Writing a message…" : ""}
              disabled={loading}
              onChange={(e) => setMessage(e.target.value)}
            />
            <div className="mt-1 flex justify-between gap-2 text-xs text-muted-foreground">
              <span>
                {ai.lifeEvent === "loss_of_parent"
                  ? "Tone: gentle · Condolences only"
                  : "Tone: warm · No offer in the first message"}
              </span>
              <span className={length > MAX_LENGTH ? "font-medium text-destructive" : ""}>
                {length} / {MAX_LENGTH}
              </span>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-destructive"
            >
              {error}
            </p>
          )}

          <Button variant="outline" className="h-11" onClick={regenerate} disabled={loading}>
            <RefreshCw />
            {loading ? "Writing…" : "Regenerate"}
          </Button>

          {/* Who signs the message */}
          <div>
            <label htmlFor="agent-name" className="font-medium">
              Signing as
            </label>
            <div className="mt-1.5 flex items-center gap-2">
              <Input
                id="agent-name"
                className="h-9 max-w-40"
                value={agentName}
                onChange={(e) => changeName(e.target.value)}
              />
              <span className="text-muted-foreground">at {COMPANY}</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              After you change your name, click Regenerate.
            </p>
          </div>
        </>
      ) : (
        <p className="text-muted-foreground">
          The AI could not check this post, so there is no message yet. Try the search
          again in a minute.
        </p>
      )}
    </section>
  );
}
