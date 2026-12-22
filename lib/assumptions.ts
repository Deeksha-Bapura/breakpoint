import { z } from "zod";

const share = (max: number) => z.number().min(0).max(max);

/** Percentages are stored as fractions: 0.7 means 70%. */
export const assumptionsSchema = z.object({
  arvRule: z.number().min(0.3).max(1),
  minFlipProfit: z.number().min(0).max(1_000_000),
  sellingCost: share(0.3),
  buyClosing: share(0.2),
  holdMonths: z.number().min(0).max(36),
  holdMonthly: share(0.05),
  vacancy: share(0.5),
  operating: share(0.8),
  loanToValue: share(0.95),
  interestRate: share(0.25),
  loanYears: z.number().int().min(5).max(40),
  minCapRate: share(0.3),
  minMonthlyCash: z.number().min(-5_000).max(20_000),
});

export type Assumptions = z.infer<typeof assumptionsSchema>;

export const DEFAULT_ASSUMPTIONS: Assumptions = {
  arvRule: 0.7,
  minFlipProfit: 30_000,
  sellingCost: 0.08,
  buyClosing: 0.02,
  holdMonths: 6,
  holdMonthly: 0.01,
  vacancy: 0.05,
  operating: 0.4,
  loanToValue: 0.75,
  interestRate: 0.075,
  loanYears: 30,
  minCapRate: 0.08,
  minMonthlyCash: 200,
};

export interface AssumptionField {
  key: keyof Assumptions;
  label: string;
  help: string;
  unit: "percent" | "dollars" | "months" | "years";
  group: "Flip" | "Rent" | "Both";
}

export const ASSUMPTION_FIELDS: AssumptionField[] = [
  { key: "buyClosing", group: "Both", unit: "percent", label: "Closing costs when buying", help: "Share of the purchase price: title, inspection, fees." },
  { key: "arvRule", group: "Flip", unit: "percent", label: "Most to spend, as a share of repaired value", help: "The 70% rule. Price plus repairs must stay under this share of the repaired value." },
  { key: "minFlipProfit", group: "Flip", unit: "dollars", label: "Smallest profit worth the work", help: "After every cost below." },
  { key: "sellingCost", group: "Flip", unit: "percent", label: "Selling costs", help: "Share of the resale price: agents, closing, concessions." },
  { key: "holdMonths", group: "Flip", unit: "months", label: "Months from purchase to resale", help: "Renovation plus time on the market." },
  { key: "holdMonthly", group: "Flip", unit: "percent", label: "Cost of holding, per month", help: "Share of the purchase price: loan interest, tax, insurance, utilities." },
  { key: "vacancy", group: "Rent", unit: "percent", label: "Rent lost to empty months", help: "Share of a full year's rent." },
  { key: "operating", group: "Rent", unit: "percent", label: "Operating costs", help: "Share of a full year's rent: tax, insurance, upkeep, management." },
  { key: "loanToValue", group: "Rent", unit: "percent", label: "Share of the price you borrow", help: "Repairs and closing are assumed to be paid in cash." },
  { key: "interestRate", group: "Rent", unit: "percent", label: "Mortgage rate", help: "Fixed, per year. Replace it with a quote from your lender." },
  { key: "loanYears", group: "Rent", unit: "years", label: "Mortgage length", help: "Repaid in equal monthly payments." },
  { key: "minCapRate", group: "Rent", unit: "percent", label: "Lowest cap rate you accept", help: "Yearly income after costs, divided by price, closing and repairs." },
  { key: "minMonthlyCash", group: "Rent", unit: "dollars", label: "Lowest monthly cash flow you accept", help: "Rent left after operating costs and the mortgage." },
];
