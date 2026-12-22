import { z } from "zod";
import { getCritique } from "@/lib/skeptic";
import { getListing } from "@/lib/store";

export const maxDuration = 30;

const body = z.object({ listingId: z.string().min(1).max(40), strategy: z.enum(["flip", "rent"]) });

export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "That request could not be read." }, { status: 400 });
  const listing = await getListing(parsed.data.listingId);
  if (!listing) return Response.json({ error: "That listing no longer exists." }, { status: 404 });
  const critique = await getCritique(listing, parsed.data.strategy);
  if (!critique) return Response.json({ error: "This listing is missing numbers, so there is nothing to argue with." }, { status: 422 });
  return Response.json(critique);
}
