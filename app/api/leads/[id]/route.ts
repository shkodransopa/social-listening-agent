import { z } from "zod";
import { LEAD_STATUSES } from "@/lib/lead-statuses";
import { deleteLead, updateLeadStatus } from "@/lib/leads";

const DB_ERROR = "The database is not available right now. Please try again.";

// Every lead id is a uuid, e.g. "ab8afc23-9206-407b-9c84-b12882b70dad"
const LeadId = z.uuid();
const UpdateRequest = z.object({ status: z.enum(LEAD_STATUSES) });

// In Next.js 16, params is a Promise: we await it to read the id from the address
type Context = { params: Promise<{ id: string }> };

// PATCH /api/leads/<id> with { "status": "contacted" } -> changes the status
export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const parsed = UpdateRequest.safeParse(body);
  if (!LeadId.safeParse(id).success || !parsed.success) {
    return Response.json({ error: "Send a valid lead id and status." }, { status: 400 });
  }

  try {
    const lead = await updateLeadStatus(id, parsed.data.status);
    if (!lead) return Response.json({ error: "This lead does not exist." }, { status: 404 });
    return Response.json({ lead });
  } catch (error) {
    console.error("Updating the lead failed:", error);
    return Response.json({ error: DB_ERROR }, { status: 500 });
  }
}

// DELETE /api/leads/<id> -> deletes the lead
export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;
  if (!LeadId.safeParse(id).success) {
    return Response.json({ error: "Send a valid lead id." }, { status: 400 });
  }

  try {
    const deleted = await deleteLead(id);
    if (!deleted) return Response.json({ error: "This lead does not exist." }, { status: 404 });
    return Response.json({ deleted: true });
  } catch (error) {
    console.error("Deleting the lead failed:", error);
    return Response.json({ error: DB_ERROR }, { status: 500 });
  }
}
