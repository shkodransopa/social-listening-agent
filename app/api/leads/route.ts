import type { NextRequest } from "next/server";
import { z } from "zod";
import { LIFE_EVENT_IDS } from "@/lib/ai/classify";
import { LEAD_STATUSES } from "@/lib/lead-statuses";
import { findLead, listLeads, saveLead } from "@/lib/leads";

const DB_ERROR = "The database is not available right now. Please try again.";

// What GET accepts in the address, e.g. /api/leads?status=approved
const LeadsQuery = z.object({
  status: z.enum(LEAD_STATUSES).optional(),
  platform: z.string().min(1).max(30).default("bluesky"),
  handle: z.string().min(1).max(300).optional(),
});

// GET /api/leads                                       -> all saved people
// GET /api/leads?status=approved                       -> only one status
// GET /api/leads?platform=bluesky&handle=x.bsky.social -> this person, if saved
export async function GET(request: NextRequest) {
  const parsed = LeadsQuery.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) {
    return Response.json({ error: "Unknown status or handle." }, { status: 400 });
  }
  const { status, platform, handle } = parsed.data;

  try {
    if (handle) {
      const lead = await findLead(platform, handle);
      return Response.json({ leads: lead ? [lead] : [] });
    }
    return Response.json({ leads: await listLeads(status) });
  } catch (error) {
    console.error("Reading leads failed:", error);
    return Response.json({ error: DB_ERROR }, { status: 500 });
  }
}

// What the panel sends when the agent approves or skips a person
const SaveRequest = z
  .object({
    platform: z.literal("bluesky"),
    authorHandle: z.string().min(1).max(300),
    authorName: z.string().max(300).nullable(),
    // Only links to posts on bsky.app, so the Leads page never shows a strange link
    postUrl: z.url({ protocol: /^https$/, hostname: /^bsky\.app$/ }),
    postText: z.string().min(1).max(3000),
    postedAt: z.iso.datetime({ offset: true }),
    lifeEvent: z.enum(LIFE_EVENT_IDS),
    sensitive: z.boolean(),
    message: z.string().trim().max(1000).nullable(),
    status: z.enum(["approved", "skipped"]),
  })
  // An approved person needs the message the agent approved
  .refine((lead) => lead.status === "skipped" || Boolean(lead.message), {
    message: "An approved lead needs a message.",
  });

// POST /api/leads -> saves a person (201), or says this person is already saved (409)
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = SaveRequest.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Missing or wrong details for this person." }, { status: 400 });
  }

  try {
    const { lead, created } = await saveLead(parsed.data);
    if (!created) {
      return Response.json({ error: "This person is already in your Leads.", lead }, { status: 409 });
    }
    return Response.json({ lead }, { status: 201 });
  } catch (error) {
    console.error("Saving the lead failed:", error);
    return Response.json({ error: DB_ERROR }, { status: 500 });
  }
}
