// The 4 statuses a saved person can have (the same list as the CHECK rule in db/schema.sql).
// This file has no "server-only", so the server code and the Leads page can both use it.
export const LEAD_STATUSES = ["new", "approved", "contacted", "skipped"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

// How each status is written on the page
export const STATUS_LABELS: Record<LeadStatus, string> = {
  new: "New",
  approved: "Approved",
  contacted: "Contacted",
  skipped: "Skipped",
};
