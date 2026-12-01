"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, Copy, ExternalLink, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EVENT_COLORS, eventLabel, initials, timeAgo } from "@/lib/format";
import { LEAD_STATUSES, STATUS_LABELS, type LeadStatus } from "@/lib/lead-statuses";
import type { Lead } from "@/lib/leads";

// The choices in each row's status menu
const STATUS_ITEMS = LEAD_STATUSES.map((status) => ({
  value: status,
  label: STATUS_LABELS[status],
}));

// The filter pills: all leads, or one status
type Filter = "all" | LeadStatus;
const FILTERS: Filter[] = ["all", ...LEAD_STATUSES];

const NO_CONNECTION = "No connection. Check your internet and try again.";

type LeadsResult = { leads: Lead[] } | { error: string };
type LeadResult = { lead: Lead } | { error: string };
type DeleteResult = { ok: true } | { error: string };

// Loads all saved leads (newest first) from /api/leads
async function requestLeads(): Promise<LeadsResult> {
  try {
    const response = await fetch("/api/leads");
    const data = await response.json();
    if (!response.ok) return { error: data.error ?? "Could not load your leads." };
    return { leads: data.leads };
  } catch {
    return { error: NO_CONNECTION };
  }
}

// Changes the status of one lead through /api/leads/<id>
async function requestStatusChange(id: string, status: LeadStatus): Promise<LeadResult> {
  try {
    const response = await fetch(`/api/leads/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = await response.json();
    if (!response.ok) return { error: data.error ?? "Could not change the status." };
    return { lead: data.lead };
  } catch {
    return { error: NO_CONNECTION };
  }
}

// Deletes one lead through /api/leads/<id>. A lead that is already gone counts as deleted.
async function requestDelete(id: string): Promise<DeleteResult> {
  try {
    const response = await fetch(`/api/leads/${id}`, { method: "DELETE" });
    if (response.ok || response.status === 404) return { ok: true };
    const data = await response.json();
    return { error: data.error ?? "Could not delete the lead." };
  } catch {
    return { error: NO_CONNECTION };
  }
}

// The life event tag, plus "Sensitive" for a death, an illness or grief
function EventTags({ lead }: { lead: Lead }) {
  return (
    <>
      <Badge variant="outline" className={EVENT_COLORS[lead.lifeEvent]}>
        {eventLabel(lead.lifeEvent)}
      </Badge>
      {lead.sensitive && (
        <Badge variant="outline" className="border-amber-300 text-amber-800">
          Sensitive
        </Badge>
      )}
    </>
  );
}

// The Leads page: everyone the agent approved or skipped, and what happened next.
export function LeadsPage() {
  const [leads, setLeads] = useState<Lead[] | null>(null); // null while loading
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [attempt, setAttempt] = useState(0); // "Try again" loads the list once more
  const [busyId, setBusyId] = useState<string | null>(null); // the row being saved
  const [confirmId, setConfirmId] = useState<string | null>(null); // the row asking to delete
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Load the list when the page opens (and again after "Try again")
  useEffect(() => {
    let cancelled = false; // ignore the answer if the page closed meanwhile
    requestLeads().then((result) => {
      if (cancelled) return;
      if ("error" in result) setError(result.error);
      else setLeads(result.leads);
    });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  function tryAgain() {
    setError(null);
    setAttempt(attempt + 1);
  }

  async function changeStatus(lead: Lead, status: LeadStatus) {
    setBusyId(lead.id);
    setError(null);
    const result = await requestStatusChange(lead.id, status);
    if ("error" in result) setError(result.error);
    else setLeads((current) => current && current.map((item) => (item.id === lead.id ? result.lead : item)));
    setBusyId(null);
  }

  // The first click asks "Confirm delete", the second click deletes
  async function remove(lead: Lead) {
    if (confirmId !== lead.id) {
      setConfirmId(lead.id);
      return;
    }
    setBusyId(lead.id);
    setError(null);
    const result = await requestDelete(lead.id);
    if ("error" in result) setError(result.error);
    else setLeads((current) => current && current.filter((item) => item.id !== lead.id));
    setConfirmId(null);
    setBusyId(null);
  }

  // Copies the approved message again, for example if the agent sends it later
  function copyMessage(lead: Lead) {
    if (!lead.message) return;
    navigator.clipboard.writeText(lead.message).then(
      () => {
        setCopiedId(lead.id);
        setTimeout(() => setCopiedId((id) => (id === lead.id ? null : id)), 2000);
      },
      () => setError("Could not copy the message. Select it on the post page instead."),
    );
  }

  const countFor = (item: Filter) =>
    (leads ?? []).filter((lead) => item === "all" || lead.status === item).length;
  const shown = (leads ?? []).filter((lead) => filter === "all" || lead.status === filter);

  // Open the post, copy the saved message, delete (asks first)
  function actions(lead: Lead) {
    const name = lead.authorName ?? lead.authorHandle;
    const confirming = confirmId === lead.id;
    return (
      <div className="flex flex-wrap items-center gap-1 md:justify-end">
        <a
          href={lead.postUrl}
          target="_blank"
          rel="noreferrer"
          aria-label={`Open the post by ${name}`}
          title="Open the post"
          className={buttonVariants({ variant: "ghost", size: "icon" })}
        >
          <ExternalLink />
        </a>
        {lead.message && (
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Copy the message for ${name}`}
            title="Copy the message"
            onClick={() => copyMessage(lead)}
          >
            {copiedId === lead.id ? <Check /> : <Copy />}
          </Button>
        )}
        <Button
          variant={confirming ? "destructive" : "ghost"}
          size={confirming ? "default" : "icon"}
          aria-label={confirming ? `Confirm: delete ${name}` : `Delete ${name}`}
          title="Delete"
          disabled={busyId === lead.id}
          onClick={() => void remove(lead)}
          onBlur={() => setConfirmId((id) => (id === lead.id ? null : id))}
        >
          {confirming ? "Confirm delete" : <Trash2 />}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-heading text-2xl font-semibold sm:text-3xl">Leads</h1>
        <p className="mt-1.5 text-muted-foreground">
          Everyone you approved or skipped. Only saved leads are stored, and you can delete
          any of them.
        </p>
      </div>

      {/* Filter by status, with how many leads each one has */}
      <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <Button
            key={item}
            variant="outline"
            aria-pressed={filter === item}
            // The chosen filter turns dark: red stays for the main actions only
            className="h-9 rounded-full px-3.5 aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background aria-pressed:hover:bg-foreground/90"
            onClick={() => setFilter(item)}
          >
            {item === "all" ? "All" : STATUS_LABELS[item]}
            {leads && <span className="opacity-70">{countFor(item)}</span>}
          </Button>
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          <span>{error}</span>
          {leads === null && (
            <Button variant="outline" className="h-8" onClick={tryAgain}>
              Try again
            </Button>
          )}
        </div>
      )}

      {leads === null && !error && (
        <p className="text-sm text-muted-foreground">Loading your leads…</p>
      )}

      {leads?.length === 0 && (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          No saved leads yet. Approve or skip a person on the{" "}
          <Link href="/" className="font-medium text-primary hover:underline">
            Search
          </Link>{" "}
          page, and they show up here.
        </p>
      )}

      {leads && leads.length > 0 && shown.length === 0 && (
        <p className="text-sm text-muted-foreground">No leads with this status.</p>
      )}

      {shown.length > 0 && (
        <div className="overflow-x-auto rounded-xl bg-card ring-1 ring-foreground/10">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-3 py-2.5 font-medium sm:px-4">
                  Person
                </th>
                <th scope="col" className="hidden px-4 py-2.5 font-medium md:table-cell">
                  Life event
                </th>
                <th scope="col" className="hidden px-4 py-2.5 font-medium xl:table-cell">
                  Source
                </th>
                <th scope="col" className="hidden px-4 py-2.5 font-medium md:table-cell">
                  Saved
                </th>
                <th scope="col" className="px-3 py-2.5 font-medium sm:px-4">
                  Status
                </th>
                <th scope="col" className="hidden px-4 py-2.5 text-right font-medium md:table-cell">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {shown.map((lead) => {
                const name = lead.authorName ?? lead.authorHandle;
                return (
                  <tr key={lead.id} className="align-top">
                    <td className="px-3 py-3 sm:px-4">
                      <div className="flex items-start gap-3">
                        <span
                          aria-hidden="true"
                          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground"
                        >
                          {initials(name)}
                        </span>
                        <div className="min-w-0">
                          {/* wrap-anywhere: a long handle breaks into lines instead of
                              making the table wider than a phone screen */}
                          <p className="font-medium wrap-anywhere">{name}</p>
                          <p className="text-muted-foreground wrap-anywhere">@{lead.authorHandle}</p>
                          {/* On phones the life event and the date sit here */}
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 md:hidden">
                            <EventTags lead={lead} />
                            <span className="text-xs text-muted-foreground">
                              {timeAgo(lead.createdAt)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="hidden px-4 py-3 md:table-cell">
                      <div className="flex flex-wrap gap-1.5">
                        <EventTags lead={lead} />
                      </div>
                    </td>
                    <td className="hidden px-4 py-3 xl:table-cell">
                      {lead.platform === "bluesky" ? "Bluesky" : lead.platform}
                    </td>
                    <td className="hidden px-4 py-3 text-muted-foreground md:table-cell">
                      {timeAgo(lead.createdAt)}
                      {lead.contactedAt && (
                        <span className="block text-xs">Contacted {timeAgo(lead.contactedAt)}</span>
                      )}
                    </td>
                    <td className="px-3 py-3 sm:px-4">
                      <Select
                        items={STATUS_ITEMS}
                        value={lead.status}
                        disabled={busyId === lead.id}
                        onValueChange={(value) => {
                          if (value && value !== lead.status) void changeStatus(lead, value);
                        }}
                      >
                        <SelectTrigger aria-label={`Status of ${name}`} className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STATUS_ITEMS.map((item) => (
                            <SelectItem key={item.value} value={item.value}>
                              {item.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {/* On phones the actions sit under the status */}
                      <div className="mt-2 md:hidden">{actions(lead)}</div>
                    </td>
                    <td className="hidden px-4 py-3 md:table-cell">{actions(lead)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
