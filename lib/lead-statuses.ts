// The 3 statuses a saved person can have. The CHECK rule in db/schema.sql also allows
// "new" (the column's default), but the app always saves "approved" or "skipped".
// This file has no "server-only", so the server code and the Leads page can both use it.
export const LEAD_STATUSES = ["approved", "contacted", "skipped"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

// How each status is written on the page
export const STATUS_LABELS: Record<LeadStatus, string> = {
  approved: "Approved",
  contacted: "Contacted",
  skipped: "Skipped",
};
