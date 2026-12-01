// Small helpers for showing data on the page (used by the list and the panel).
import type { LifeEventId } from "@/lib/ai/classify";
import { LIFE_EVENTS } from "@/lib/life-events";

// Tag colors for each life event (from the design)
export const EVENT_COLORS: Record<LifeEventId, string> = {
  new_baby: "border-blue-200 bg-blue-50 text-blue-800",
  new_home: "border-green-200 bg-green-50 text-green-800",
  loss_of_parent: "border-amber-200 bg-amber-50 text-amber-800",
  new_business: "border-purple-200 bg-purple-50 text-purple-800",
  other: "border-slate-200 bg-slate-50 text-slate-700",
};

// "new_baby" -> "New baby"
export function eventLabel(id: LifeEventId): string {
  // "other" is not a Quick start, so it has no entry in LIFE_EVENTS
  if (id === "other") return "Other life moment";
  return LIFE_EVENTS.find((event) => event.id === id)?.label ?? id;
}

// Puts "— <signature>" on the last line of a message. It replaces the old signature line
// (a last line that starts with a dash), or adds one if the agent deleted it.
// An empty message stays empty.
export function withSignature(message: string, signature: string): string {
  if (message.trim() === "") return message;
  const lines = message.trimEnd().split("\n");
  const last = lines.length - 1;
  if (/^\s*[—–-]/.test(lines[last])) lines[last] = `— ${signature}`;
  else lines.push(`— ${signature}`);
  return lines.join("\n");
}

// Turns a date like "2026-11-28T23:23:44.551Z" into "3 h ago"
export function timeAgo(isoDate: string): string {
  const minutes = Math.round((Date.now() - new Date(isoDate).getTime()) / 60000);
  if (minutes < 60) return `${Math.max(minutes, 1)} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
}

// "Jordan Lee" -> "JL", "megsmith.bsky.social" -> "M", "Star ☆" -> "S"
export function initials(name: string): string {
  const letters = name
    .split(/\s+/)
    .map((word) => Array.from(word)[0] ?? "")
    .filter((char) => /[\p{L}\p{N}]/u.test(char)); // letters and digits only
  return letters.slice(0, 2).join("").toUpperCase() || "?";
}
