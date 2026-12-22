import { z } from "zod";
import { ensureWorkspaceId } from "@/lib/session";
import { clearDecision, getListing, saveDecision } from "@/lib/store";

const body = z.object({
  listingId: z.string().min(1).max(40),
  verdict: z.enum(["keep", "pass"]).nullable(),
  strategy: z.enum(["flip", "rent"]),
});

export async function PUT(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "That decision could not be read." }, { status: 400 });
  const { listingId, verdict, strategy } = parsed.data;
  if (!(await getListing(listingId))) return Response.json({ error: "That listing no longer exists." }, { status: 404 });

  const workspaceId = await ensureWorkspaceId();
  if (verdict === null) {
    await clearDecision(workspaceId, listingId);
    return Response.json({ ok: true });
  }
  const result = await saveDecision(workspaceId, { listingId, verdict, strategy });
  if (result === "full") {
    return Response.json({ error: "Your shortlist already has 3 deals. Remove one first." }, { status: 409 });
  }
  return Response.json({ ok: true });
}
