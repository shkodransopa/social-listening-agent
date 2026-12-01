"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Copy, ExternalLink, RefreshCw, ShieldCheck, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Person } from "@/lib/ai/classify";
import { eventLabel, timeAgo } from "@/lib/format";
import type { Lead } from "@/lib/leads";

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
        sensitive: person.ai?.sensitive,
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

// Asks /api/leads whether this person is already saved. Returns the saved lead or null.
// If the check fails we go on: saving still refuses the same person twice.
async function findSavedLead(person: Person): Promise<Lead | null> {
  try {
    const query = new URLSearchParams({ platform: "bluesky", handle: person.authorHandle });
    const response = await fetch(`/api/leads?${query}`);
    if (!response.ok) return null;
    const data = await response.json();
    return data.leads[0] ?? null;
  } catch {
    return null;
  }
}

type SaveResult = { lead: Lead; alreadySaved: boolean } | { error: string };

// Saves the person to Leads (approved with the message, or skipped) through /api/leads
async function requestSave(
  person: Person,
  status: "approved" | "skipped",
  message: string | null,
): Promise<SaveResult> {
  try {
    const response = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        platform: "bluesky",
        authorHandle: person.authorHandle,
        authorName: person.authorName,
        postUrl: person.postUrl,
        postText: person.postText,
        postedAt: person.postedAt,
        lifeEvent: person.ai?.lifeEvent,
        sensitive: person.ai?.sensitive,
        message,
        status,
      }),
    });
    const data = await response.json();
    // 409: this person was saved before; the answer contains the saved lead
    if (response.status === 409) return { lead: data.lead, alreadySaved: true };
    if (!response.ok) return { error: data.error ?? "Could not save. Please try again." };
    return { lead: data.lead, alreadySaved: false };
  } catch {
    return { error: "No connection. Check your internet and try again." };
  }
}

// What happened with this person in Leads
type Outcome =
  | { kind: "already"; lead: Lead } // saved before: found when the panel opened, or when saving
  | { kind: "approved"; lead: Lead } // approved just now
  | { kind: "skipped"; lead: Lead }; // skipped just now

// A link to the Leads page, used at the end of each note
function LeadsLink() {
  return (
    <Link href="/leads" className="font-medium underline underline-offset-2">
      Open Leads
    </Link>
  );
}

// The note that replaces the buttons once the person is in Leads
function OutcomeNote({ outcome }: { outcome: Outcome }) {
  if (outcome.kind === "approved") {
    return (
      <p
        role="status"
        className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-900"
      >
        Saved to Leads as approved. The message is copied and the post is open in a new tab:
        paste it there and send it yourself. <LeadsLink />
      </p>
    );
  }
  if (outcome.kind === "skipped") {
    return (
      <p role="status" className="rounded-lg bg-muted px-3 py-2">
        Skipped. This person is saved in Leads as skipped, so nobody contacts them by
        mistake. <LeadsLink />
      </p>
    );
  }
  const { lead } = outcome;
  return (
    <p
      role="status"
      className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-amber-900"
    >
      Already in your Leads as {lead.status}, saved {timeAgo(lead.createdAt)}. Nobody is
      contacted twice. <LeadsLink />
    </p>
  );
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
  // Which button is saving right now, and what happened in Leads
  const [saving, setSaving] = useState<"approved" | "skipped" | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const panelRef = useRef<HTMLElement>(null);

  // When the panel opens: bring it into view, check Leads, then write the first message.
  // The list gives each person a new panel (key), so this runs once per person.
  useEffect(() => {
    panelRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    if (!person.ai || person.ai.lifeEvent === "none") return;

    let cancelled = false; // ignore the answers if the panel closed meanwhile
    (async () => {
      // A person who is already saved gets no new message (and uses no AI tokens)
      const lead = await findSavedLead(person);
      if (cancelled) return;
      if (lead) {
        setOutcome({ kind: "already", lead });
        setMessage(lead.message ?? "");
        setLoading(false);
        return;
      }
      const result = await requestDraft(person, savedName());
      if (cancelled) return;
      if ("error" in result) setError(result.error);
      else setMessage(result.message);
      setLoading(false);
    })();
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

  // Saves the decision in Leads and shows what happened
  async function save(status: "approved" | "skipped", text: string | null) {
    setSaving(status);
    setError(null);
    const result = await requestSave(person, status, text);
    if ("error" in result) setError(result.error);
    else setOutcome({ kind: result.alreadySaved ? "already" : status, lead: result.lead });
    setSaving(null);
  }

  function approve() {
    const text = message.trim();
    // Copy and open right inside the click: browsers block both when they come later,
    // for example after waiting for the server
    navigator.clipboard
      .writeText(text)
      .catch(() => setError("Could not copy the message. Select it and copy it yourself."));
    window.open(person.postUrl, "_blank", "noopener,noreferrer");
    void save("approved", text);
  }

  const length = Array.from(message).length;
  const canApprove =
    !loading && saving === null && message.trim() !== "" && length <= MAX_LENGTH;

  return (
    <section
      ref={panelRef}
      aria-label={`Details for ${name}`}
      className="scroll-mt-4 space-y-4 rounded-xl bg-card p-4 text-sm ring-1 ring-foreground/10 sm:p-5"
    >
      <h2 className="font-heading text-base font-semibold">Conversation details</h2>

      {/* The post, with a link to the original on Bluesky */}
      <div className="rounded-lg border bg-background p-3.5">
        <div className="flex items-start justify-between gap-2">
          <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            <Badge variant="outline" className="border-primary/20 bg-primary/5 text-primary">
              Bluesky
            </Badge>
            <span className="wrap-anywhere">
              @{person.authorHandle} · {timeAgo(person.postedAt)}
            </span>
          </p>
          <a
            href={person.postUrl}
            target="_blank"
            rel="noreferrer"
            aria-label="View the original post on Bluesky"
            title="View the original post"
            className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
          >
            <ExternalLink />
          </a>
        </div>
        <p className="mt-2 font-semibold wrap-anywhere">{name}</p>
        <p className="mt-1 whitespace-pre-line">{person.postText}</p>
      </div>

      {ai && ai.lifeEvent !== "none" ? (
        <>
          {/* What the AI found, in one line the agent can check */}
          <p className="rounded-lg bg-muted px-3 py-2">
            <span className="mr-2 text-xs font-semibold text-muted-foreground">Context</span>
            {eventLabel(ai.lifeEvent)} · {ai.reason}
          </p>

          {/* The message the agent reviews and edits (hidden once a skipped person is saved) */}
          {(!outcome || outcome.lead.message) && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="message" className="flex items-center gap-1.5 font-semibold">
                  <Sparkles className="size-4 text-primary" aria-hidden="true" />
                  {outcome ? "Saved reply" : "Suggested reply"}
                </label>
                {!outcome && (
                  <Badge variant="outline" className="border-amber-200 bg-amber-50 text-amber-800">
                    Needs your review
                  </Badge>
                )}
              </div>
              <Textarea
                id="message"
                className="mt-2 min-h-32"
                value={message}
                placeholder={loading ? "Writing a reply…" : ""}
                disabled={loading || outcome !== null}
                onChange={(e) => setMessage(e.target.value)}
              />
              <div className="mt-1 flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span>
                  {ai.sensitive
                    ? "Tone: gentle · Sympathy only"
                    : "Tone: warm · No offer in the first message"}
                </span>
                <span>
                  AI-generated draft ·{" "}
                  <span className={length > MAX_LENGTH ? "font-medium text-destructive" : ""}>
                    {length} / {MAX_LENGTH}
                  </span>
                </span>
              </div>
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-destructive"
            >
              {error}
            </p>
          )}

          {outcome ? (
            <OutcomeNote outcome={outcome} />
          ) : (
            <>
              {/* Who signs the reply */}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor="agent-name" className="text-muted-foreground">
                    Signing as
                  </label>
                  <Input
                    id="agent-name"
                    className="h-8 w-32"
                    value={agentName}
                    onChange={(e) => changeName(e.target.value)}
                  />
                  <span className="text-muted-foreground">at {COMPANY}</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  After you change your name, click Regenerate.
                </p>
              </div>

              {/* The agent decides: write again, skip, or approve */}
              <div className="flex flex-wrap gap-2 border-t pt-4">
                <Button
                  variant="outline"
                  className="h-10"
                  onClick={regenerate}
                  disabled={loading || saving !== null}
                >
                  <RefreshCw />
                  {loading ? "Writing…" : "Regenerate"}
                </Button>
                <Button
                  variant="outline"
                  className="h-10 sm:ml-auto"
                  onClick={() => save("skipped", null)}
                  disabled={loading || saving !== null}
                >
                  {saving === "skipped" ? "Saving…" : "Skip"}
                </Button>
                <Button className="h-10 max-sm:w-full" onClick={approve} disabled={!canApprove}>
                  <Copy />
                  {saving === "approved" ? "Saving…" : "Approve & copy"}
                </Button>
              </div>
              <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                <ShieldCheck className="mt-px size-3.5 shrink-0" aria-hidden="true" />
                Review for accuracy and empathy. Approve & copy opens the post: paste the reply
                there and send it yourself. Nothing is sent automatically.
              </p>
            </>
          )}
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
