"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Copy, ExternalLink, RefreshCw, ShieldCheck, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Person } from "@/lib/ai/classify";
import { eventLabel, timeAgo, withSignature } from "@/lib/format";
import type { Lead } from "@/lib/leads";

const TEAM = "Moments";
const DEFAULT_NAME = "Alex";
const NAME_KEY = "moments-agent-name";

// Bluesky allows 300 characters in a post
const MAX_LENGTH = 300;

function savedName(): string {
  try {
    return localStorage.getItem(NAME_KEY) || DEFAULT_NAME;
  } catch {
    return DEFAULT_NAME;
  }
}

function signatureFor(name: string): string {
  return `${name.trim() || DEFAULT_NAME} at ${TEAM}`;
}

type DraftResult = { message: string } | { error: string };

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
        signature: signatureFor(agentName),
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

// if this check fails, saving still refuses the same person twice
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

async function requestSave(person: Person, message: string): Promise<SaveResult> {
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
      }),
    });
    const data = await response.json();
    // 409: already saved
    if (response.status === 409) return { lead: data.lead, alreadySaved: true };
    if (!response.ok) return { error: data.error ?? "Could not save. Please try again." };
    return { lead: data.lead, alreadySaved: false };
  } catch {
    return { error: "No connection. Check your internet and try again." };
  }
}

type Outcome =
  | { kind: "already"; lead: Lead }
  | { kind: "approved"; lead: Lead };

function LeadsLink() {
  return (
    <Link href="/leads" className="font-medium underline underline-offset-2">
      Open Leads
    </Link>
  );
}

function OutcomeNote({ outcome }: { outcome: Outcome }) {
  if (outcome.kind === "approved") {
    return (
      <p
        role="status"
        className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-900"
      >
        Saved to Leads and copied. Open the post with ↗ above when you are ready to send
        it. <LeadsLink />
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

export function PersonPanel({ person }: { person: Person }) {
  const name = person.authorName ?? person.authorHandle;
  const ai = person.ai;
  const canDraft = ai !== null && ai.lifeEvent !== "none";

  const [agentName, setAgentName] = useState(savedName);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(canDraft);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const panelRef = useRef<HTMLElement>(null);

  // runs once per person: the list gives each person a new panel (key)
  useEffect(() => {
    panelRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    if (!person.ai || person.ai.lifeEvent === "none") return;

    let cancelled = false;
    (async () => {
      // already saved: no new draft, no AI tokens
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
    setMessage((current) => withSignature(current, signatureFor(value)));
    try {
      localStorage.setItem(NAME_KEY, value);
    } catch {
      // storage blocked: the name is not remembered
    }
  }

  async function approve() {
    const text = message.trim();
    // copy inside the click: browsers block it after an await
    navigator.clipboard
      .writeText(text)
      .catch(() => setError("Could not copy the message. Select it and copy it yourself."));
    setSaving(true);
    setError(null);
    const result = await requestSave(person, text);
    if ("error" in result) setError(result.error);
    else setOutcome({ kind: result.alreadySaved ? "already" : "approved", lead: result.lead });
    setSaving(false);
  }

  const length = Array.from(message).length;
  const canApprove = !loading && !saving && message.trim() !== "" && length <= MAX_LENGTH;

  return (
    <section
      ref={panelRef}
      aria-label={`Details for ${name}`}
      className="scroll-mt-4 space-y-4 rounded-xl bg-card p-4 text-sm ring-1 ring-foreground/10 sm:p-5"
    >
      <h2 className="font-heading text-base font-semibold">Conversation details</h2>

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
          <p className="rounded-lg bg-muted px-3 py-2">
            <span className="mr-2 text-xs font-semibold text-muted-foreground">Context</span>
            {eventLabel(ai.lifeEvent)} · {ai.reason}
          </p>

          {(!outcome || outcome.lead.message) && (
            <div>
              <label htmlFor="message" className="flex items-center gap-1.5 font-semibold">
                <Sparkles className="size-4 text-primary" aria-hidden="true" />
                {outcome ? "Saved reply" : "Suggested reply"}
              </label>
              <Textarea
                id="message"
                className="mt-2 min-h-32"
                value={message}
                placeholder={loading ? "Writing a reply…" : ""}
                disabled={loading || outcome !== null}
                onChange={(e) => setMessage(e.target.value)}
              />
              <div className="mt-1 flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span className="font-medium text-amber-800">
                  {ai.sensitive && "Sensitive · sympathy only"}
                </span>
                <span className={length > MAX_LENGTH ? "font-medium text-destructive" : ""}>
                  {length} / {MAX_LENGTH}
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
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="agent-name" className="text-muted-foreground">
                  Signing as
                </label>
                {/* locked while the AI writes, so the draft uses this name */}
                <Input
                  id="agent-name"
                  className="h-8 w-32"
                  value={agentName}
                  disabled={loading}
                  onChange={(e) => changeName(e.target.value)}
                />
                <span className="text-muted-foreground">at {TEAM}</span>
              </div>

              <div className="flex flex-wrap gap-2 border-t pt-4">
                <Button
                  variant="outline"
                  className="h-10"
                  onClick={regenerate}
                  disabled={loading || saving}
                >
                  <RefreshCw />
                  {loading ? "Writing…" : "Regenerate"}
                </Button>
                <Button
                  className="h-10 max-sm:w-full sm:ml-auto"
                  onClick={() => void approve()}
                  disabled={!canApprove}
                >
                  <Copy />
                  {saving ? "Saving…" : "Approve & copy"}
                </Button>
              </div>
              <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                <ShieldCheck className="mt-px size-3.5 shrink-0" aria-hidden="true" />
                Approve & copy saves the reply to Leads and copies it. You send it yourself on
                Bluesky.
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
