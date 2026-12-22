import { z } from "zod";
import { assumptionsSchema } from "@/lib/assumptions";
import { ensureWorkspaceId } from "@/lib/session";
import { saveAssumptions } from "@/lib/store";

/** Send null to go back to the standard assumptions. */
const body = z.object({
  assumptions: assumptionsSchema
    .refine((a) => a.vacancy + a.operating < 1, "Empty months and operating costs must total less than 100% of rent.")
    .nullable(),
});

export async function PUT(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Those assumptions could not be read." }, { status: 400 });
  }
  await saveAssumptions(await ensureWorkspaceId(), parsed.data.assumptions);
  return Response.json({ ok: true });
}
