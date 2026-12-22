import { describe, expect, it } from "vitest";
import seed from "@/data/properties.json";
import { DEFAULT_ASSUMPTIONS as A } from "@/lib/assumptions";
import { evaluateListing } from "@/lib/calc";
import { buildFacts, type Fact } from "@/lib/facts";
import { ruleBasedClaims } from "@/lib/fallback";
import { toListing, type SeedRow } from "@/lib/seed";
import { verifyClaim } from "@/lib/verify";

const facts: Fact[] = [
  { key: "net_profit", label: "", value: 76_860, unit: "dollars" },
  { key: "arv_cushion", label: "", value: 5.57, unit: "percent" },
  { key: "days_listed", label: "", value: 60, unit: "count" },
];
const check = (text: string, ...keys: string[]) => verifyClaim({ text, facts: keys }, facts);

describe("checking the AI's numbers", () => {
  it("accepts exact and honestly rounded numbers", () => {
    expect(check("Profit is $76,860.", "net_profit")).toBeNull();
    expect(check("Profit is about $77k after 60 days.", "net_profit", "days_listed")).toBeNull();
    expect(check("A 5.6% drop, or roughly 6 percent, ends it.", "arv_cushion")).toBeNull();
  });

  it("blocks invented, over-rounded and wrong-unit numbers", () => {
    expect(check("Profit is $97,000.", "net_profit")).toContain("$97,000");
    expect(check("A 5% drop ends it.", "arv_cushion")).toContain("5%");
    expect(check("It sat for 60% of the year.", "days_listed")).toContain("60%");
    expect(check("You could lose $-76,860 or -$76,860.", "net_profit")).not.toBeNull();
  });

  it("blocks a real number that is attached to the wrong fact", () => {
    expect(check("It has sat for 60 days.", "net_profit")).not.toBeNull();
  });

  it("blocks claims that cannot be checked", () => {
    expect(check("The area is risky.", "net_profit")).toContain("no number");
    expect(check("Profit is $76,860.")).toContain("cites no figure");
    expect(check("Profit is $76,860.", "crime_rate")).toContain("does not have");
    expect(check("Profit is $76,860 but repairs could double.", "net_profit")).toContain("double");
  });
});

describe("checking the AI's wording", () => {
  const margins: Fact[] = [
    { key: "arv_cushion", label: "", value: 5.57, unit: "percent" },
    { key: "repair_room", label: "", value: 33.1, unit: "percent" },
    { key: "spend_share", label: "", value: 66.1, unit: "percent" },
    { key: "spend_limit", label: "", value: 70, unit: "percent" },
  ];
  const wording = (text: string, ...keys: string[]) => verifyClaim({ text, facts: keys }, margins);

  it("blocks the exaggerations the live AI produced", () => {
    expect(wording("Price plus repairs sits at 66.1%; any increase could exceed the 70% limit.", "spend_share", "spend_limit")).toContain("any increase");
    expect(wording("Repairs can run 33.1% over, leaving little margin.", "repair_room")).toContain("little");
  });

  it("allows the same words when the margin really is small", () => {
    expect(wording("The margin is thin: a 5.6% drop breaks the deal.", "arv_cushion")).toBeNull();
    expect(wording("Repairs can run 33.1% over before the deal fails.", "repair_room")).toBeNull();
  });
});

describe("rule-based arguments", () => {
  it("always pass the same check, for every listing and strategy", () => {
    for (const listing of (seed as SeedRow[]).map(toListing)) {
      for (const strategy of ["flip", "rent"] as const) {
        const outcome = evaluateListing(listing, A, strategy);
        if (!outcome.known) throw new Error("seed listing should be complete");
        const known = buildFacts(listing, outcome.evaluation, A);
        const claims = ruleBasedClaims(listing, known);
        expect(claims.length).toBeGreaterThan(0);
        for (const claim of claims) expect(verifyClaim(claim, known), `${listing.id}: ${claim.text}`).toBeNull();
      }
    }
  });
});
