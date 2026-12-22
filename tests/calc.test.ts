import { describe, expect, it } from "vitest";
import seed from "@/data/properties.json";
import { DEFAULT_ASSUMPTIONS as A } from "@/lib/assumptions";
import { applyStress, evaluate, evaluateListing, monthlyPaymentFactor, readNumbers, type Numbers } from "@/lib/calc";
import { toListing, type SeedRow } from "@/lib/seed";
import type { Strategy } from "@/lib/types";

const listings = (seed as SeedRow[]).map(toListing);
const P021: Numbers = { price: 189_000, arv: 360_000, repairs: 27_000, rent: 3_840 };

describe("flip math, worked by hand for P021", () => {
  const e = evaluate(P021, A, "flip");

  it("subtracts every cost from the resale price", () => {
    expect(e.flip.spread).toBe(144_000); // 360,000 - 189,000 - 27,000
    expect(e.flip.sellingCosts).toBeCloseTo(28_800); // 8% of 360,000
    expect(e.flip.closingCosts).toBeCloseTo(3_780); // 2% of 189,000
    expect(e.flip.holdingCosts).toBeCloseTo(11_340); // 1% x 6 months x 189,000
    expect(e.flip.netProfit).toBeCloseTo(100_080);
  });

  it("finds each breaking point", () => {
    expect(e.breaks.key).toBeCloseTo(308_571.43, 1); // 216,000 / 0.70
    expect(e.breaks.repairs).toBeCloseTo(63_000); // 252,000 - 189,000
    expect(e.breaks.price).toBeCloseTo(225_000); // 252,000 - 27,000
    expect(e.cushion).toBeCloseTo(0.1429, 4);
  });
});

describe("rental math, worked by hand for P021", () => {
  const e = evaluate(P021, A, "rent");

  it("computes income, cap rate, cash flow and cash-on-cash return", () => {
    expect(e.rent.netIncome).toBeCloseTo(25_344); // 46,080 x 55%
    expect(e.rent.allInCost).toBeCloseTo(219_780); // 189,000 x 1.02 + 27,000
    expect(e.rent.capRate).toBeCloseTo(0.1153, 4);
    expect(e.rent.monthlyMortgage).toBeCloseTo(991.14, 1); // 141,750 at 7.5% for 30 years
    expect(e.rent.monthlyCash).toBeCloseTo(1_120.86, 1);
    expect(e.rent.cashInvested).toBeCloseTo(78_030); // 47,250 + 3,780 + 27,000
    expect(e.rent.cashOnCash).toBeCloseTo(0.1724, 3);
  });

  it("handles a zero-interest loan and an investment with no cash in", () => {
    expect(monthlyPaymentFactor(0, 30)).toBeCloseTo(1 / 360);
    const free = { ...A, loanToValue: 1, buyClosing: 0 };
    expect(evaluate({ ...P021, repairs: 0 }, free, "rent").rent.cashOnCash).toBeNull();
  });
});

describe("breaking points are exact for every seed listing", () => {
  const strategies: Strategy[] = ["flip", "rent"];
  for (const strategy of strategies) {
    it(`${strategy}: passes at the breaking point and fails just past it`, () => {
      for (const listing of listings) {
        const n = readNumbers(listing) as Numbers;
        const { breaks } = evaluate(n, A, strategy);
        const key = strategy === "flip" ? "arv" : "rent";
        expect(evaluate({ ...n, [key]: breaks.key }, A, strategy).holds, listing.id).toBe(true);
        expect(evaluate({ ...n, [key]: breaks.key * 0.999 }, A, strategy).holds, listing.id).toBe(false);
        if (breaks.price > 0) {
          expect(evaluate({ ...n, price: breaks.price }, A, strategy).holds, listing.id).toBe(true);
          expect(evaluate({ ...n, price: breaks.price * 1.001 }, A, strategy).holds, listing.id).toBe(false);
        }
        if (breaks.repairs > 0) {
          expect(evaluate({ ...n, repairs: breaks.repairs }, A, strategy).holds, listing.id).toBe(true);
          expect(evaluate({ ...n, repairs: breaks.repairs + 100 }, A, strategy).holds, listing.id).toBe(false);
        }
      }
    });

    it(`${strategy}: the cushion is positive only when the deal passes`, () => {
      for (const listing of listings) {
        const e = evaluate(readNumbers(listing) as Numbers, A, strategy);
        expect(e.cushion >= 0, listing.id).toBe(e.holds);
      }
    });
  }
});

describe("stress and bad data", () => {
  it("applies changes on top of the estimates", () => {
    expect(applyStress(P021, { arv: -0.1, repairs: 0.2 })).toEqual({ price: 189_000, arv: 324_000, repairs: 32_400, rent: 3_840 });
  });

  it("refuses to judge a deal with missing or impossible numbers", () => {
    const base = listings[0];
    expect(evaluateListing({ ...base, repairs: null }, A, "flip")).toEqual({ known: false, missing: ["repair cost"] });
    expect(evaluateListing({ ...base, listPrice: 0, arv: null }, A, "flip")).toEqual({ known: false, missing: ["price", "repaired value"] });
  });

  it("accepts a house that needs no repairs", () => {
    expect(evaluateListing({ ...listings[0], repairs: 0 }, A, "flip").known).toBe(true);
  });
});
