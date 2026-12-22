import type { Fact } from "./facts";

export interface Claim {
  text: string;
  /** Keys of the facts this claim relies on. */
  facts: string[];
}

export interface CheckedClaim extends Claim {
  problem: string | null;
}

const NUMBER = /(-)?(\$)?(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?(\s?(?:%|percent\b|k\b|thousand\b|million\b))?/gi;
const SPELLED = /\b(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|half|third|quarter|double|doubles|doubled|triple|twice)\b/i;

/** Claims that no single figure can support. */
const OVERCLAIM = /\b(any (?:increase|decrease|drop|rise|overrun|change|delay|extra)|slightest|even a (?:small|slight|minor|tiny)|guarantee[ds]?|no (?:margin|room|cushion))\b/i;

/** Words that say a margin is small. Code decides whether that is true, not the AI. */
const SAYS_TIGHT = /\b(little|narrow|thin|slim|tight|limited|modest|modestly|barely|near the|close to the|approach|approaches|approaching)\b/i;
const ROOM_FACTS = ["arv_cushion", "rent_cushion", "repair_room"];
export const TIGHT_PERCENT = 10;

interface Mention {
  raw: string;
  value: number;
  unit: Fact["unit"];
  /** Largest gap that ordinary rounding could explain, given the digits written. */
  tolerance: number;
}

export function findNumbers(text: string): Mention[] {
  return [...text.matchAll(NUMBER)].map((match) => {
    const [raw, minus, dollar, whole, decimals = "", suffix = ""] = match;
    const tail = suffix.trim().toLowerCase();
    const scale = tail === "k" || tail === "thousand" ? 1_000 : tail === "million" ? 1_000_000 : 1;
    const step = decimals ? Math.pow(10, -(decimals.length - 1)) : 1;
    const value = Number(whole.replaceAll(",", "") + decimals) * scale * (minus ? -1 : 1);
    const unit = tail === "%" || tail === "percent" ? "percent" : dollar || scale > 1 ? "dollars" : "count";
    return { raw: raw.trim(), value, unit, tolerance: (step * scale) / 2 + 1e-9 };
  });
}

/**
 * A claim passes only if every number in it matches a fact that the claim
 * itself cites, in the same unit, within rounding. It must also avoid sweeping
 * wording, and may call a margin small only when the calculator agrees. Other
 * bad reasoning about correct numbers can still get through.
 */
export function verifyClaim(claim: Claim, facts: Fact[]): string | null {
  const cited = claim.facts.map((key) => facts.find((fact) => fact.key === key));
  if (cited.length === 0) return "It cites no figure from the calculator.";
  if (cited.some((fact) => !fact)) return "It cites a figure the calculator does not have.";

  const mentions = findNumbers(claim.text);
  if (mentions.length === 0) return "It gives no number to check.";
  for (const mention of mentions) {
    const matches = cited.some(
      (fact) => fact!.unit === mention.unit && Math.abs(fact!.value - mention.value) <= mention.tolerance,
    );
    if (!matches) return `${mention.raw} does not match the calculator.`;
  }
  const spelled = claim.text.replace(NUMBER, "").match(SPELLED);
  if (spelled) return `It spells out a quantity ("${spelled[0]}") that cannot be checked.`;

  const overclaim = claim.text.match(OVERCLAIM);
  if (overclaim) return `"${overclaim[0]}" goes further than the figures do.`;
  const tight = claim.text.match(SAYS_TIGHT);
  const isTight = cited.some((fact) => ROOM_FACTS.includes(fact!.key) && fact!.value <= TIGHT_PERCENT);
  if (tight && !isTight) return `It says "${tight[0]}", but cites no margin of ${TIGHT_PERCENT}% or less.`;
  return null;
}

export const checkClaims = (claims: Claim[], facts: Fact[]): CheckedClaim[] =>
  claims.map((claim) => ({ ...claim, problem: verifyClaim(claim, facts) }));
