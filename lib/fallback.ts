import type { Fact } from "./facts";
import { percent, usd } from "./format";
import type { Listing } from "./types";
import type { Claim } from "./verify";

/** Used when no AI key is set or the AI service fails. The app labels these as rule-based. */
export function ruleBasedClaims(listing: Listing, facts: Fact[]): Claim[] {
  const value = (key: string) => facts.find((fact) => fact.key === key)?.value;
  const claims: Claim[] = [];
  const add = (keys: string[], write: (...values: number[]) => string) => {
    const values = keys.map(value);
    if (values.every((v) => v !== undefined)) claims.push({ text: write(...(values as number[])), facts: keys });
  };
  const pct = (v: number) => percent(v / 100);

  if ((value("arv_above_price") ?? 0) >= 50) {
    add(["arv", "arv_above_price"], (arv, above) =>
      `The whole case rests on a repaired value of ${usd(arv)}, which is ${pct(above)} above the asking price. Ask why no one has bought it at that discount, and check recent sales.`);
  }
  add(["arv_cushion", "min_arv"], (cushion, min) =>
    `An appraisal only ${pct(cushion)} below the estimate breaks this deal. Get your own value opinion and compare it with ${usd(min)}.`);
  add(["rent_cushion", "min_rent"], (cushion, min) =>
    `Rent only ${pct(cushion)} below the estimate breaks this deal. Confirm that similar homes rent for at least ${usd(min)}.`);
  if (value("arv_cushion") === undefined && value("rent_cushion") === undefined && (value("max_price") ?? 0) > 0) {
    add(["price", "max_price"], (price, max) =>
      `At ${usd(price)} it already fails. Do not pay more than ${usd(max)} unless you can prove a better estimate.`);
  }
  if ((listing.daysListed ?? 0) >= 45) {
    add(["days_listed"], (days) =>
      `It has sat for ${days} days, so other buyers have looked and passed. Ask the agent what they found.`);
  }
  add(["repairs"], (repairs) =>
    `The ${usd(repairs)} repair figure is an estimate, not a quote. Have a contractor walk the house before you offer.`);
  return claims.slice(0, 3);
}
