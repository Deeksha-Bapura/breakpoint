# Breakpoint

Helps a real estate investor pick the 3 listings worth a closer look, by showing how wrong the estimates can be before each deal stops working.

**Live URL:** https://breakpoint-rose.vercel.app
**Track:** 1, Investor Marketplace
**Video walkthrough:** TODO_VIDEO

## The problem

Maya gets about 40 listings a week and has 10 minutes to choose 3. Repaired value, repair cost and rent are all estimates, so ranking by profit rewards the most optimistic guess. Breakpoint asks a different question: how much can an estimate miss by before the deal fails?

## What I built

1. **Deals** shows the three safest deals first, each with one sentence saying why. Switch between Flip and Rent, or rank by money instead.
2. **Triage** shows one house at a time against a 10-minute clock. Keep or pass until you have three.
3. **A listing page** lets you drag the estimates and your offer until the deal breaks. It shows the highest offer and repair bill that still work, and every formula.
4. **Reasons to walk away** has AI argue against the deal. Code checks every number it uses, and some of its wording, and blocks any claim that fails.
5. **Shortlist** compares up to three houses side by side, as a flip and as a rental.

How to read the tape: if the marker sits on the yellow, the deal works. The yellow starts at the breaking point.

## The math

A flip works when both are true:

- Price + repairs ≤ 70% of repaired value (the "70% rule")
- Profit after costs ≥ $30,000, where profit = repaired value − price − repairs − selling costs (8% of repaired value) − closing (2% of price) − holding (1% of price a month for 6 months)

A rental works when both are true:

- Cap rate ≥ 8%, where cap rate = yearly rent × (1 − 5% vacancy − 40% operating costs) ÷ (price + closing + repairs). This divides by total cost, not price alone, so it is stricter than the usual definition.
- Monthly cash flow ≥ $200 after a mortgage on 75% of the price at 7.5% for 30 years

Cash-on-cash return = yearly cash flow ÷ (down payment + closing + repairs).

**Room for error** is how far the repaired value (flip) or rent (rental) can fall before the deal fails either check, with the other estimates unchanged. "Safest" sorts passing deals by it. All of these are rules of thumb, and Maya can change them on the Assumptions page.

## Key decisions

See [docs/DECISION_LOG.md](docs/DECISION_LOG.md). The top three: rank by room for error instead of profit, never let AI produce a number, and use an anonymous workspace instead of a login.

## Architecture

- **Next.js 16** (App Router, TypeScript) on Vercel
- **Postgres** through `pg`, with plain SQL and no ORM
- **Groq** (`openai/gpt-oss-120b`) for the skeptic. Claude also works if you have a key.

```
lib/calc.ts      Return math and breaking points. No UI or database code.
lib/rank.ts      Ranking and top three
lib/warnings.ts  Data that looks wrong
lib/verify.ts    Checks the AI's numbers and wording against the calculator
lib/skeptic.ts   AI prompt, saved answers, fallback
lib/model.ts     Calls to Groq or Claude
lib/store.ts     Every database read and write for saved work
components/      Screens
scripts/         Creates tables and loads the seed listings
```

Monthly cost: $0 at this scale, on the free plans of Vercel, Neon and Groq.

## Running locally

You need Node 22 or newer and a Postgres database.

```bash
npm install
cp .env.example .env.local        # then fill in DATABASE_URL
npx tsx --env-file=.env.local scripts/setup-db.ts
npm run dev
```

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes | Postgres connection string |
| `GROQ_API_KEY` | No | Turns on the AI skeptic. With no AI key, fixed rules write the arguments. |
| `ANTHROPIC_API_KEY` | No | Used instead if there is no Groq key |
| `GROQ_MODEL`, `ANTHROPIC_MODEL` | No | Default to `openai/gpt-oss-120b` and `claude-haiku-5-5` |

On Vercel, the `vercel-build` script creates the tables and loads the listings on every deploy. It never overwrites saved work.

## Tests

`npm test` covers:

- Flip and rental math against figures worked out by hand
- Every breaking point on all 30 listings: the deal passes at the limit and fails just past it
- Ranking, including that pending, failing and incomplete listings never reach the top three
- The AI checks: rounding, invented numbers, wrong units, numbers tied to the wrong fact, exaggerated wording

## AI usage

See [docs/AI_LOG.md](docs/AI_LOG.md). The full history is linked there.

## Known limitations

- Room for error changes one estimate at a time. The sliders cover several at once, but the ranking does not.
- The AI checks catch wrong numbers and certain phrases. A weak argument in other words can still get through.
- Nothing warns when a house looks too small for its bedrooms. 923 Birch Ave lists 4 bedrooms in 872 square feet.
- The skeptic argues from the standard assumptions, not Maya's edits. That caps paid AI requests at one saved answer per listing and plan.
- The shortlist belongs to one browser. Clearing cookies loses it, and it does not follow you to another device.
- The 30 listings are loaded from the seed file. There is no import screen.
- The top flips all have repaired values far above the asking price. The app warns about this but has no sales data to check them.
