import Link from "next/link";
import type { Assumptions } from "@/lib/assumptions";
import type { Evaluation } from "@/lib/calc";
import { percent, usd } from "@/lib/format";

type Row = [name: string, how: string, result: string, strong?: boolean];

const p = (value: number) => percent(value, 1).replace(".0%", "%");

function flipRows({ numbers: n, flip: f }: Evaluation, a: Assumptions): Row[] {
  return [
    ["Spread", `${usd(n.arv)} repaired value − ${usd(n.price)} price − ${usd(n.repairs)} repairs`, usd(f.spread)],
    ["Selling costs", `${p(a.sellingCost)} of ${usd(n.arv)}`, usd(f.sellingCosts)],
    ["Closing costs", `${p(a.buyClosing)} of ${usd(n.price)}`, usd(f.closingCosts)],
    ["Holding costs", `${p(a.holdMonthly)} of ${usd(n.price)} × ${a.holdMonths} months`, usd(f.holdingCosts)],
    ["Profit after costs", `Spread − selling − closing − holding. Your limit: at least ${usd(a.minFlipProfit)}`, usd(f.netProfit), true],
    ["Share of value spent", `(Price + repairs) ÷ repaired value. Your limit: at most ${p(a.arvRule)}`, percent(f.spendShare), true],
  ];
}

function rentRows({ numbers: n, rent: r }: Evaluation, a: Assumptions): Row[] {
  return [
    ["Gross yield", `${usd(n.rent)} × 12 ÷ (price + repairs)`, percent(r.grossYield)],
    ["Income after costs", `Yearly rent less ${p(a.vacancy)} empty months and ${p(a.operating)} operating costs`, usd(r.netIncome)],
    ["Total cost", `Price + ${p(a.buyClosing)} closing + ${usd(n.repairs)} repairs`, usd(r.allInCost)],
    ["Cap rate", `Income after costs ÷ total cost. Your limit: at least ${p(a.minCapRate)}`, percent(r.capRate), true],
    ["Mortgage", `${usd(r.loan)} at ${p(a.interestRate)} for ${a.loanYears} years, per month`, usd(r.monthlyMortgage)],
    ["Cash flow", `Monthly income after costs − mortgage. Your limit: at least ${usd(a.minMonthlyCash)}`, usd(r.monthlyCash), true],
    ["Cash-on-cash return", `Yearly cash flow ÷ ${usd(r.cashInvested)} paid up front`, r.cashOnCash === null ? "No cash in" : percent(r.cashOnCash)],
  ];
}

export function MathTable({ evaluation, assumptions, isStressed }: { evaluation: Evaluation; assumptions: Assumptions; isStressed: boolean }) {
  const rows = evaluation.strategy === "flip" ? flipRows(evaluation, assumptions) : rentRows(evaluation, assumptions);
  return (
    <section aria-labelledby="math">
      <h2 id="math">How we got there</h2>
      <p>
        {isStressed ? "These figures use the numbers you are testing above." : "Repaired value, repairs and rent are estimates, not facts."}{" "}
        <Link href="/assumptions">Change the assumptions</Link>
      </p>
      <table className="math">
        <tbody>
          {rows.map(([name, how, result, strong]) => (
            <tr key={name} className={strong ? "strong" : undefined}>
              <th scope="row">{name}<span>{how}</span></th>
              <td>{result}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
