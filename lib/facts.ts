import type { Assumptions } from "./assumptions";
import type { Evaluation } from "./calc";
import type { Listing } from "./types";

export interface Fact {
  key: string;
  label: string;
  value: number;
  unit: "dollars" | "percent" | "count";
}

/** Every number the skeptic may use. Percent values are whole: 16.3 means 16.3%. */
export function buildFacts(listing: Listing, e: Evaluation, a: Assumptions): Fact[] {
  const facts: Fact[] = [];
  const add = (key: string, label: string, value: number | null, unit: Fact["unit"]) => {
    if (value !== null && Number.isFinite(value)) facts.push({ key, label, value, unit });
  };
  add("price", "Asking price", e.numbers.price, "dollars");
  add("repairs", "Estimated repair cost", e.numbers.repairs, "dollars");
  add("days_listed", "Days on the market", listing.daysListed, "count");
  add("year_built", "Year built", listing.yearBuilt, "count");
  add("max_price", "Highest price that still passes", e.breaks.price, "dollars");
  if (e.breaks.repairs > 0) add("max_repairs", "Highest repair cost that still passes", e.breaks.repairs, "dollars");
  if (e.holds && e.numbers.repairs > 0) {
    add("repair_room", "How far repairs can run over the estimate before the deal fails", (e.breaks.repairs / e.numbers.repairs - 1) * 100, "percent");
  }

  if (e.strategy === "flip") {
    add("arv", "Estimated value after repairs", e.numbers.arv, "dollars");
    add("arv_above_price", "How far the repaired value is above the asking price", (e.numbers.arv / e.numbers.price - 1) * 100, "percent");
    add("min_arv", "Lowest repaired value that still passes", e.breaks.key, "dollars");
    if (e.holds) add("arv_cushion", "How far the repaired value can fall before the deal fails", e.cushion * 100, "percent");
    add("net_profit", "Profit after all costs (selling, closing and holding costs are already subtracted)", e.flip.netProfit, "dollars");
    add("holding_costs", "Total holding costs", e.flip.holdingCosts, "dollars");
    add("selling_costs", "Total selling costs", e.flip.sellingCosts, "dollars");
    add("hold_months", "Assumed months until resale", a.holdMonths, "count");
    add("spend_share", "Price plus repairs, as a share of repaired value", e.flip.spendShare * 100, "percent");
    add("spend_limit", "Most that share may be", a.arvRule * 100, "percent");
  } else {
    add("rent", "Estimated monthly rent", e.numbers.rent, "dollars");
    add("min_rent", "Lowest monthly rent that still passes", e.breaks.key, "dollars");
    if (e.holds) add("rent_cushion", "How far rent can fall before the deal fails", e.cushion * 100, "percent");
    add("cap_rate", "Cap rate on total cost", e.rent.capRate * 100, "percent");
    add("monthly_cash", "Monthly cash flow after costs and mortgage", e.rent.monthlyCash, "dollars");
    add("mortgage", "Monthly mortgage payment", e.rent.monthlyMortgage, "dollars");
    add("cash_invested", "Cash needed up front", e.rent.cashInvested, "dollars");
    add("vacancy", "Assumed rent lost to empty months", a.vacancy * 100, "percent");
    add("operating", "Assumed operating costs as a share of rent", a.operating * 100, "percent");
    add("mortgage_rate", "Assumed mortgage rate", a.interestRate * 100, "percent");
  }
  return facts;
}
