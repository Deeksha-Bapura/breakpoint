import type { Evaluation } from "./calc";
import { percent, usd, usdShort } from "./format";

export const keyName = (e: Evaluation) => (e.strategy === "flip" ? "repaired value" : "rent");
export const keyEstimate = (e: Evaluation) => (e.strategy === "flip" ? e.numbers.arv : e.numbers.rent);

/** Rounded down, so the shown price always passes. The tiny nudge absorbs floating-point error. */
export const highestOffer = (e: Evaluation) => Math.floor(e.breaks.price + 1e-6);

/** One sentence that says why a deal ranks where it does. */
export function explain(e: Evaluation): string {
  const point = e.strategy === "flip" ? usdShort(e.breaks.key) : `${usd(e.breaks.key)} a month`;
  const digits = Math.abs(e.cushion) < 0.02 ? 1 : 0;
  if (e.holds) {
    const reward = e.strategy === "flip"
      ? `about ${usdShort(e.reward)} profit after costs`
      : `about ${usd(e.reward / 12)} a month after costs and mortgage`;
    return `Works until the ${keyName(e)} drops ${percent(e.cushion, digits)}, to ${point}. Makes ${reward} if the estimates are right.`;
  }
  if (e.breaks.price <= 0) return "Fails at any price with these estimates.";
  const offer = highestOffer(e);
  return `Fails at the asking price. It would work at ${usd(offer)}, which is ${usd(e.numbers.price - offer)} less.`;
}
