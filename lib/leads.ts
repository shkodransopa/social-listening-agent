import "server-only";
import type { LifeEventId } from "@/lib/ai/classify";
import { db } from "@/lib/db";
import type { LeadStatus } from "@/lib/lead-statuses";

// One saved person, the way the app uses it: camelCase names, dates as ISO text
export type Lead = {
  id: string;
  platform: string;
  authorHandle: string;
  authorName: string | null;
  postUrl: string;
  postText: string;
  postedAt: string;
  lifeEvent: LifeEventId;
  sensitive: boolean;
  message: string | null;
  status: LeadStatus;
  contactedAt: string | null;
  createdAt: string;
};

// What the panel sends when the agent approves or skips a person
export type NewLead = {
  platform: string;
  authorHandle: string;
  authorName: string | null;
  postUrl: string;
  postText: string;
  postedAt: string;
  lifeEvent: LifeEventId;
  sensitive: boolean;
  message: string | null;
  status: "approved" | "skipped";
};

// One row as it comes from the database: snake_case names, dates as Date objects.
// The CHECK rules in db/schema.sql guarantee the life_event and status values.
type LeadRow = {
  id: string;
  platform: string;
  author_handle: string;
  author_name: string | null;
  post_url: string;
  post_text: string;
  posted_at: Date;
  life_event: LifeEventId;
  sensitive: boolean;
  message: string | null;
  status: LeadStatus;
  contacted_at: Date | null;
  created_at: Date;
  updated_at: Date;
};

// Turns one database row into a Lead
function toLead(row: LeadRow): Lead {
  return {
    id: row.id,
    platform: row.platform,
    authorHandle: row.author_handle,
    authorName: row.author_name,
    postUrl: row.post_url,
    postText: row.post_text,
    postedAt: row.posted_at.toISOString(),
    lifeEvent: row.life_event,
    sensitive: row.sensitive,
    message: row.message,
    status: row.status,
    contactedAt: row.contacted_at ? row.contacted_at.toISOString() : null,
    createdAt: row.created_at.toISOString(),
  };
}

// The saved row for one person, or null if this person is not saved
export async function findLead(platform: string, authorHandle: string): Promise<Lead | null> {
  const sql = db();
  const rows = (await sql`
    SELECT * FROM leads
    WHERE platform = ${platform} AND author_handle = ${authorHandle}`) as LeadRow[];
  return rows.length > 0 ? toLead(rows[0]) : null;
}

// Saves a person. If the same person is already saved (same platform and handle),
// nothing changes, and we get back the saved row with created: false.
export async function saveLead(lead: NewLead): Promise<{ lead: Lead; created: boolean }> {
  const sql = db();
  // A death, a serious illness or grief is sensitive: the agent may only send kind words.
  // A parent's death always is.
  const sensitive = lead.sensitive || lead.lifeEvent === "loss_of_parent";
  const inserted = (await sql`
    INSERT INTO leads (platform, author_handle, author_name, post_url, post_text,
                       posted_at, life_event, sensitive, message, status)
    VALUES (${lead.platform}, ${lead.authorHandle}, ${lead.authorName}, ${lead.postUrl},
            ${lead.postText}, ${lead.postedAt}, ${lead.lifeEvent}, ${sensitive},
            ${lead.message}, ${lead.status})
    ON CONFLICT (platform, author_handle) DO NOTHING
    RETURNING *`) as LeadRow[];
  if (inserted.length > 0) return { lead: toLead(inserted[0]), created: true };

  // Nothing was inserted, so this person is already saved: return that row
  const existing = await findLead(lead.platform, lead.authorHandle);
  if (!existing) throw new Error("The lead already exists, but it could not be read");
  return { lead: existing, created: false };
}

// All saved people, newest first. With a status, only the people with that status.
export async function listLeads(status?: LeadStatus): Promise<Lead[]> {
  const sql = db();
  const rows = (
    status
      ? await sql`SELECT * FROM leads WHERE status = ${status} ORDER BY created_at DESC`
      : await sql`SELECT * FROM leads ORDER BY created_at DESC`
  ) as LeadRow[];
  return rows.map(toLead);
}

// Changes the status of one saved person. Returns null if there is no lead with this id.
// contacted_at keeps the time the agent marked the person as contacted.
export async function updateLeadStatus(id: string, status: LeadStatus): Promise<Lead | null> {
  const sql = db();
  const rows = (await sql`
    UPDATE leads
    SET status = ${status},
        contacted_at = CASE WHEN ${status} = 'contacted' THEN now() ELSE NULL END,
        updated_at = now()
    WHERE id = ${id}
    RETURNING *`) as LeadRow[];
  return rows.length > 0 ? toLead(rows[0]) : null;
}

// Deletes one saved person. Returns false if there is no lead with this id.
export async function deleteLead(id: string): Promise<boolean> {
  const sql = db();
  const rows = await sql`DELETE FROM leads WHERE id = ${id} RETURNING id`;
  return rows.length > 0;
}
