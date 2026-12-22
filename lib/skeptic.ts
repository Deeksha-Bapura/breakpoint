import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";
import { DEFAULT_ASSUMPTIONS } from "./assumptions";
import { evaluateListing } from "./calc";
import { db } from "./db";
import { buildFacts, type Fact } from "./facts";
import { ruleBasedClaims } from "./fallback";
import type { Listing, Strategy } from "./types";
import { checkClaims, type CheckedClaim } from "./verify";

export interface Critique {
  source: "ai" | "rules";
  claims: CheckedClaim[];
}

const MODEL = process.env.ANTHROPIC_MODEL || "claude-haiku-5-5";
/** Change this when the prompt changes, so old saved answers are not reused. */
const PROMPT_VERSION = 1;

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
- Do not soften the argument or give a recommendation.`;

async function askModel(listing: Listing, strategy: Strategy, facts: Fact[], apiKey: string) {
  const plan = strategy === "flip" ? "renovate and resell" : "renovate and rent out";
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": apiKey, "anthropic-version": "2026-10-21" },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 2000,
      system: SYSTEM,
      messages: [{
        role: "user",
        content: JSON.stringify({
          plan,
          house: { type: listing.propertyType, status: listing.status },
          facts: facts.map((fact) => ({ ...fact, value: Math.round(fact.value * 10) / 10 })),
        }),
      }],
      output_config: { format: { type: "json_schema", schema: SCHEMA } },
    }),
    signal: AbortSignal.timeout(25_000),
  });
  if (!response.ok) throw new Error(`Model request failed with status ${response.status}`);
  const data = await response.json();
  if (data.stop_reason !== "end_turn") throw new Error(`Model stopped early: ${data.stop_reason}`);
  const text = data.content.find((block: { type: string }) => block.type === "text")?.text ?? "";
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

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return fallback();

  const factsKey = createHash("sha256").update(JSON.stringify([PROMPT_VERSION, MODEL, listing.status, facts])).digest("hex");
  const saved = await db().query<{ result: Critique }>(
    "select result from critiques where listing_id = $1 and strategy = $2 and facts_key = $3",
    [listing.id, strategy, factsKey],
  );
  if (saved.rows[0]) return saved.rows[0].result;

  try {
    const claims = checkClaims(await askModel(listing, strategy, facts, apiKey), facts);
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
