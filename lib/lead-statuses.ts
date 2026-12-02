// the table also allows "new" (its default), but the app never uses it
export const LEAD_STATUSES = ["approved", "contacted", "skipped"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const STATUS_LABELS: Record<LeadStatus, string> = {
  approved: "Approved",
  contacted: "Contacted",
  skipped: "Skipped",
};
