import { describe, expect, it } from "vitest";
import seed from "@/data/properties.json";
import { DEFAULT_ASSUMPTIONS as A } from "@/lib/assumptions";
import { rankDeals, topPicks } from "@/lib/rank";
import { toListing, type SeedRow } from "@/lib/seed";

const listings = (seed as SeedRow[]).map(toListing);
const ids = (by: "safest" | "reward") => topPicks(rankDeals(listings, A, "flip", by)).map((d) => d.listing.id);

describe("ranking", () => {
  it("ranks by cushion or by profit, and they disagree", () => {
    expect(ids("safest")).toEqual(["P023", "P021", "P004"]);
    expect(ids("reward")).toEqual(["P021", "P029", "P023"]);
  });

  it("never puts a failing or pending deal in the top picks", () => {
    for (const deal of topPicks(rankDeals(listings, A, "rent", "reward"), 30)) {
      expect(deal.outcome.known && deal.outcome.evaluation.holds).toBe(true);
      expect(deal.listing.status).not.toBe("Pending");
    }
  });

  it("puts deals it cannot judge last and returns fewer than three when few pass", () => {
    const broken = { ...listings[0], arv: null };
    expect(rankDeals([broken, ...listings.slice(1)], A, "flip", "safest").at(-1)?.listing.id).toBe(broken.id);
    expect(topPicks(rankDeals([broken], A, "flip", "safest"))).toEqual([]);
  });
});
