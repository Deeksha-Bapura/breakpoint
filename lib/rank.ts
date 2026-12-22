import type { Assumptions } from "./assumptions";
import { evaluateListing, type Outcome } from "./calc";
import type { Listing, Strategy } from "./types";
import { SHORTLIST_SIZE } from "./types";

export type RankBy = "safest" | "reward";

export interface RankedDeal {
  listing: Listing;
  outcome: Outcome;
}

/** 0: passes both checks. 1: fails a check. 2: too little data to judge. */
function tier(deal: RankedDeal): number {
  if (!deal.outcome.known) return 2;
  return deal.outcome.evaluation.holds ? 0 : 1;
}

/**
 * Deals that pass always come first. Within them, "safest" puts the biggest
 * cushion first and "reward" puts the most money first. Failing deals are
 * always ordered by how close they are to passing.
 */
export function rankDeals(listings: Listing[], a: Assumptions, strategy: Strategy, by: RankBy): RankedDeal[] {
  return listings
    .map((listing) => ({ listing, outcome: evaluateListing(listing, a, strategy) }))
    .sort((x, y) => {
      const byTier = tier(x) - tier(y);
      if (byTier !== 0) return byTier;
      if (x.outcome.known && y.outcome.known) {
        const [ex, ey] = [x.outcome.evaluation, y.outcome.evaluation];
        const useReward = by === "reward" && ex.holds;
        const difference = useReward ? ey.reward - ex.reward : ey.cushion - ex.cushion;
        if (difference !== 0) return difference;
      }
      return x.listing.id.localeCompare(y.listing.id);
    });
}

export const isAvailable = (listing: Listing) => listing.status !== "Pending";

/** Only deals that pass and can still be bought. May return fewer than three. */
export function topPicks(ranked: RankedDeal[], count = SHORTLIST_SIZE): RankedDeal[] {
  return ranked.filter((deal) => tier(deal) === 0 && isAvailable(deal.listing)).slice(0, count);
}
