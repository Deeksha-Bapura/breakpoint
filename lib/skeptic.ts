import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";
import { DEFAULT_ASSUMPTIONS } from "./assumptions";
import { evaluateListing } from "./calc";
import { db } from "./db";
import { buildFacts, type Fact } from "./facts";
import { ruleBasedClaims } from "./fallback";
import { getProvider, type Provider } from "./model";
import type { Listing, Strategy } from "./types";
import { checkClaims, type CheckedClaim } from "./verify";

export interface Critique {
  source: "ai" | "rules";
  claims: CheckedClaim[];
}

/** Change this when the prompt changes, so old saved answers are not reused. */
const PROMPT_VERSION = 3;

const reply = z.object({ claims: z.array(z.object({ text: z.string(), facts: z.array(z.string()) })) });

const SCHEMA = {
  type: "object",
  properties: {
    claims: {
      type: "array",
      items: {
        type: "object",
        properties: { text: { type: "string" }, facts: { type: "array", items: { type: "string" } } },
        required: ["text", "facts"],
        additionalProperties: false,
      },
    },
  },
  required: ["claims"],
  additionalProperties: false,
};

const SYSTEM = `You argue against buying a house, to protect a real estate investor from a costly mistake.
Write exactly 3 separate reasons to walk away. Each is one or two plain sentences of at most 40 words, and says what the investor should check.
Rules:
- Use only the facts supplied. Do not mention the neighborhood, the market, the condition of the house or anything else you were not told.
- Every reason must contain at least one number, copied from a fact, with its $ or % sign. You may round.
- In "facts", list the key of every fact whose number you used.
- Write numbers as digits. Never calculate a new number, such as a difference or a total.
- Lead with the weakest estimate: how little it can miss by before the deal fails.
- Never say profit or cash flow could be reduced by a cost that is already subtracted from it.
- State how large a margin is with its number. Call it small, thin, tight or close only if it is a margin of 10% or less.
- Never write "any increase", "even a small drop" or similar. Say the exact amount that breaks the deal.
- Use plain words: "repaired value", not "ARV"; "price plus repairs", not "spend share".
- Do not soften the argument or give a recommendation.`;

async function askForClaims(provider: Provider, listing: Listing, strategy: Strategy, facts: Fact[]) {
  const text = await provider.ask(
    SYSTEM,
    JSON.stringify({
      plan: strategy === "flip" ? "renovate and resell" : "renovate and rent out",
      house: { type: listing.propertyType, status: listing.status },
      facts: facts.map((fact) => ({ ...fact, value: Math.round(fact.value * 10) / 10 })),
    }),
    SCHEMA,
  );
  return reply.parse(JSON.parse(text)).claims.slice(0, 5);
}

/**
 * Always argues from the standard assumptions. That limits paid model calls to
 * one per listing and strategy, however many people open the public demo.
 */
export async function getCritique(listing: Listing, strategy: Strategy): Promise<Critique | null> {
  const outcome = evaluateListing(listing, DEFAULT_ASSUMPTIONS, strategy);
  if (!outcome.known) return null;
  const facts = buildFacts(listing, outcome.evaluation, DEFAULT_ASSUMPTIONS);
  const fallback = (): Critique => ({
    source: "rules",
    claims: checkClaims(ruleBasedClaims(listing, facts), facts),
  });

  const provider = getProvider();
  if (!provider) return fallback();

  const factsKey = createHash("sha256").update(JSON.stringify([PROMPT_VERSION, provider.model, listing.status, facts])).digest("hex");
  const saved = await db().query<{ result: Critique }>(
    "select result from critiques where listing_id = $1 and strategy = $2 and facts_key = $3",
    [listing.id, strategy, factsKey],
  );
  if (saved.rows[0]) return saved.rows[0].result;

  try {
    const claims = checkClaims(await askForClaims(provider, listing, strategy, facts), facts);
    const critique: Critique = { source: "ai", claims };
    await db().query(
      `insert into critiques (listing_id, strategy, facts_key, result) values ($1, $2, $3, $4)
       on conflict (listing_id, strategy, facts_key) do nothing`,
      [listing.id, strategy, factsKey, JSON.stringify(critique)],
    );
    return critique;
  } catch (error) {
    console.error("AI skeptic unavailable, using rules instead", error);
    return fallback();
  }
}
