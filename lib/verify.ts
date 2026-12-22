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
 * itself cites, in the same unit, within rounding. This catches invented or
 * mislabeled numbers. It cannot catch bad reasoning about correct numbers.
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
  return null;
}

export const checkClaims = (claims: Claim[], facts: Fact[]): CheckedClaim[] =>
  claims.map((claim) => ({ ...claim, problem: verifyClaim(claim, facts) }));
