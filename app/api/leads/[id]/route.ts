import { z } from "zod";
import { LEAD_STATUSES } from "@/lib/lead-statuses";
import { deleteLead, updateLeadStatus } from "@/lib/leads";

const DB_ERROR = "The database is not available right now. Please try again.";

const LeadId = z.uuid();
const UpdateRequest = z.object({ status: z.enum(LEAD_STATUSES) });

// Next.js 16: params is a Promise
type Context = { params: Promise<{ id: string }> };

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
