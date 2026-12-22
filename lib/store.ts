import "server-only";
import { assumptionsSchema, DEFAULT_ASSUMPTIONS, type Assumptions } from "./assumptions";
import { db } from "./db";
import { SHORTLIST_SIZE, type Decision, type Listing } from "./types";

const LISTING_COLUMNS = `id, address, city, state, zip, property_type as "propertyType", beds, baths, sqft,
  year_built as "yearBuilt", list_price as "listPrice", arv, repairs, rent, days_listed as "daysListed", status, source`;

export async function getListings(): Promise<Listing[]> {
  const { rows } = await db().query<Listing>(`select ${LISTING_COLUMNS} from listings order by id`);
  return rows;
}

export async function getListing(id: string): Promise<Listing | null> {
  const { rows } = await db().query<Listing>(`select ${LISTING_COLUMNS} from listings where id = $1`, [id]);
  return rows[0] ?? null;
}

export async function getWorkspace(id: string | null): Promise<{ assumptions: Assumptions; decisions: Decision[] }> {
  if (!id) return { assumptions: DEFAULT_ASSUMPTIONS, decisions: [] };
  const [workspace, decisions] = await Promise.all([
    db().query<{ assumptions: unknown }>("select assumptions from workspaces where id = $1", [id]),
    db().query<Decision>(
      `select listing_id as "listingId", verdict, strategy from decisions where workspace_id = $1 order by decided_at`,
      [id],
    ),
  ]);
  // Saved settings from an older version fall back to the defaults instead of breaking the page.
  const saved = assumptionsSchema.safeParse(workspace.rows[0]?.assumptions);
  return { assumptions: saved.success ? saved.data : DEFAULT_ASSUMPTIONS, decisions: decisions.rows };
}

const createWorkspace = "insert into workspaces (id) values ($1) on conflict (id) do nothing";

export async function saveAssumptions(workspaceId: string, assumptions: Assumptions | null) {
  await db().query(
    `insert into workspaces (id, assumptions) values ($1, $2)
     on conflict (id) do update set assumptions = excluded.assumptions`,
    [workspaceId, assumptions === null ? null : JSON.stringify(assumptions)],
  );
}

export async function clearDecision(workspaceId: string, listingId: string) {
  await db().query("delete from decisions where workspace_id = $1 and listing_id = $2", [workspaceId, listingId]);
}

/** Returns "full" when keeping this listing would exceed the shortlist size. */
export async function saveDecision(workspaceId: string, decision: Decision): Promise<"saved" | "full"> {
  const client = await db().connect();
  try {
    await client.query("begin");
    await client.query(createWorkspace, [workspaceId]);
    // Locking the workspace row stops two tabs from both adding a third deal.
    await client.query("select id from workspaces where id = $1 for update", [workspaceId]);
    if (decision.verdict === "keep") {
      const { rows } = await client.query<{ count: number }>(
        `select count(*)::int as count from decisions
         where workspace_id = $1 and verdict = 'keep' and listing_id <> $2`,
        [workspaceId, decision.listingId],
      );
      if (rows[0].count >= SHORTLIST_SIZE) {
        await client.query("rollback");
        return "full";
      }
    }
    await client.query(
      `insert into decisions (workspace_id, listing_id, verdict, strategy) values ($1, $2, $3, $4)
       on conflict (workspace_id, listing_id)
       do update set verdict = excluded.verdict, strategy = excluded.strategy, decided_at = now()`,
      [workspaceId, decision.listingId, decision.verdict, decision.strategy],
    );
    await client.query("commit");
    return "saved";
  } catch (error) {
    await client.query("rollback").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
