import type { Assumptions } from "./assumptions";
import type { Listing, Strategy } from "./types";

/**
 * All return math lives here, with no UI or database code.
 *
 * Every deal must pass two checks. A "breaking point" is the value of one
 * estimate at which the deal first fails a check while the others stay put.
 */

export interface Numbers {
  price: number;
  arv: number;
  repairs: number;
  rent: number;
}

export interface Stress {
  /** Fractional change: -0.1 means 10% lower than estimated. */
  arv?: number;
  repairs?: number;
  rent?: number;
  price?: number;
}

export interface Check {
  label: string;
  actual: number;
  limit: number;
  unit: "dollars" | "percent";
  /** Whether actual must stay at or below the limit, or at or above it. */
  rule: "max" | "min";
  passes: boolean;
}

export interface FlipResult {
  spread: number;
  sellingCosts: number;
  closingCosts: number;
  holdingCosts: number;
  netProfit: number;
  totalSpend: number;
  spendShare: number;
}

export interface RentResult {
  grossYield: number;
  netIncome: number;
  allInCost: number;
  capRate: number;
  loan: number;
  monthlyMortgage: number;
  monthlyCash: number;
  cashInvested: number;
  /** Null when no cash is invested, because the ratio is undefined. */
  cashOnCash: number | null;
}

export interface BreakingPoints {
  /** Lowest repaired value (flip) or monthly rent (rent) that still passes. */
  key: number;
  /** Highest repair bill that still passes. Negative: no repair bill works. */
  repairs: number;
  /** Highest purchase price that still passes. */
  price: number;
}

export interface Evaluation {
  strategy: Strategy;
  numbers: Numbers;
  holds: boolean;
  checks: Check[];
  breaks: BreakingPoints;
  /** How far the key estimate can fall before the deal fails. Negative if it already fails. */
  cushion: number;
  /** Net profit for a flip, yearly cash flow for a rental. */
  reward: number;
  flip: FlipResult;
  rent: RentResult;
}

export type Outcome =
  | { known: true; evaluation: Evaluation }
  | { known: false; missing: string[] };

const EPSILON = 1e-6;

/** Loans of zero percent are repaid in equal parts. */
export function monthlyPaymentFactor(yearlyRate: number, years: number): number {
  const months = years * 12;
  const rate = yearlyRate / 12;
  if (rate === 0) return 1 / months;
  return rate / (1 - Math.pow(1 + rate, -months));
}

export function readNumbers(listing: Listing): Numbers | { missing: string[] } {
  const missing: string[] = [];
  const positive = (value: number | null, name: string) => {
    if (value === null || !Number.isFinite(value) || value <= 0) missing.push(name);
    return value ?? 0;
  };
  const price = positive(listing.listPrice, "price");
  const arv = positive(listing.arv, "repaired value");
  const rent = positive(listing.rent, "rent");
  // Zero repairs is a real answer. Missing or negative repairs is not.
  if (listing.repairs === null || !Number.isFinite(listing.repairs) || listing.repairs < 0) {
    missing.push("repair cost");
  }
  if (missing.length > 0) return { missing };
  return { price, arv, rent, repairs: listing.repairs ?? 0 };
}

export function applyStress(n: Numbers, stress: Stress): Numbers {
  return {
    price: n.price * (1 + (stress.price ?? 0)),
    arv: n.arv * (1 + (stress.arv ?? 0)),
    repairs: n.repairs * (1 + (stress.repairs ?? 0)),
    rent: n.rent * (1 + (stress.rent ?? 0)),
  };
}

export function flipReturns(n: Numbers, a: Assumptions): FlipResult {
  const totalSpend = n.price + n.repairs;
  const sellingCosts = n.arv * a.sellingCost;
  const closingCosts = n.price * a.buyClosing;
  const holdingCosts = n.price * a.holdMonthly * a.holdMonths;
  return {
    spread: n.arv - totalSpend,
    sellingCosts,
    closingCosts,
    holdingCosts,
    netProfit: n.arv - totalSpend - sellingCosts - closingCosts - holdingCosts,
    totalSpend,
    spendShare: totalSpend / n.arv,
  };
}

export function rentReturns(n: Numbers, a: Assumptions): RentResult {
  const yearlyRent = n.rent * 12;
  const netIncome = yearlyRent * (1 - a.vacancy - a.operating);
  const allInCost = n.price * (1 + a.buyClosing) + n.repairs;
  const loan = n.price * a.loanToValue;
  const monthlyMortgage = loan * monthlyPaymentFactor(a.interestRate, a.loanYears);
  const monthlyCash = netIncome / 12 - monthlyMortgage;
  const cashInvested = n.price - loan + n.price * a.buyClosing + n.repairs;
  return {
    grossYield: yearlyRent / (n.price + n.repairs),
    netIncome,
    allInCost,
    capRate: netIncome / allInCost,
    loan,
    monthlyMortgage,
    monthlyCash,
    cashInvested,
    cashOnCash: cashInvested > 0 ? (monthlyCash * 12) / cashInvested : null,
  };
}

function flipBreaks(n: Numbers, a: Assumptions): BreakingPoints {
  const priceLoad = 1 + a.buyClosing + a.holdMonthly * a.holdMonths;
  const keepShare = 1 - a.sellingCost;
  return {
    key: Math.max(
      (n.price + n.repairs) / a.arvRule,
      (n.price * priceLoad + n.repairs + a.minFlipProfit) / keepShare,
    ),
    repairs: Math.min(
      a.arvRule * n.arv - n.price,
      keepShare * n.arv - n.price * priceLoad - a.minFlipProfit,
    ),
    price: Math.min(
      a.arvRule * n.arv - n.repairs,
      (keepShare * n.arv - n.repairs - a.minFlipProfit) / priceLoad,
    ),
  };
}

function rentBreaks(n: Numbers, a: Assumptions): BreakingPoints {
  const keepShare = 1 - a.vacancy - a.operating;
  const netIncome = n.rent * 12 * keepShare;
  const mortgagePerDollar = a.loanToValue * monthlyPaymentFactor(a.interestRate, a.loanYears);
  const cashCheckPasses = netIncome / 12 - n.price * mortgagePerDollar >= a.minMonthlyCash - EPSILON;

  const rentForCap = (a.minCapRate * (n.price * (1 + a.buyClosing) + n.repairs)) / (12 * keepShare);
  const rentForCash = (n.price * mortgagePerDollar + a.minMonthlyCash) / keepShare;
  const capPrice = a.minCapRate > 0
    ? (netIncome / a.minCapRate - n.repairs) / (1 + a.buyClosing)
    : Infinity;
  const cashPrice = mortgagePerDollar > 0
    ? (netIncome / 12 - a.minMonthlyCash) / mortgagePerDollar
    : cashCheckPasses ? Infinity : -Infinity;

  return {
    key: Math.max(rentForCap, rentForCash),
    // Repairs are paid in cash, so they move the cap rate but not monthly cash flow.
    repairs: !cashCheckPasses
      ? -Infinity
      : a.minCapRate > 0
        ? netIncome / a.minCapRate - n.price * (1 + a.buyClosing)
        : Infinity,
    price: Math.min(capPrice, cashPrice),
  };
}

const atMost = (actual: number, limit: number) => actual <= limit + EPSILON;
const atLeast = (actual: number, limit: number) => actual >= limit - EPSILON;

export function evaluate(n: Numbers, a: Assumptions, strategy: Strategy): Evaluation {
  const flip = flipReturns(n, a);
  const rent = rentReturns(n, a);

  const checks: Check[] = strategy === "flip"
    ? [
        { label: "Price plus repairs", actual: flip.totalSpend, limit: a.arvRule * n.arv, unit: "dollars", rule: "max", passes: atMost(flip.totalSpend, a.arvRule * n.arv) },
        { label: "Profit after all costs", actual: flip.netProfit, limit: a.minFlipProfit, unit: "dollars", rule: "min", passes: atLeast(flip.netProfit, a.minFlipProfit) },
      ]
    : [
        { label: "Cap rate", actual: rent.capRate, limit: a.minCapRate, unit: "percent", rule: "min", passes: atLeast(rent.capRate, a.minCapRate) },
        { label: "Cash flow per month", actual: rent.monthlyCash, limit: a.minMonthlyCash, unit: "dollars", rule: "min", passes: atLeast(rent.monthlyCash, a.minMonthlyCash) },
      ];

  const breaks = strategy === "flip" ? flipBreaks(n, a) : rentBreaks(n, a);
  const keyEstimate = strategy === "flip" ? n.arv : n.rent;

  return {
    strategy,
    numbers: n,
    holds: checks.every((check) => check.passes),
    checks,
    breaks,
    cushion: 1 - breaks.key / keyEstimate,
    reward: strategy === "flip" ? flip.netProfit : rent.monthlyCash * 12,
    flip,
    rent,
  };
}

export function evaluateListing(listing: Listing, a: Assumptions, strategy: Strategy): Outcome {
  const numbers = readNumbers(listing);
  if ("missing" in numbers) return { known: false, missing: numbers.missing };
  return { known: true, evaluation: evaluate(numbers, a, strategy) };
}
