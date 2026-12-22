# Decision Log

## The user and the problem, in my own words

Maya buys houses to fix and resell, or to fix and rent out. About 40 listings arrive each week and she has 10 minutes to pick 3. Success is knowing where to look first, why, and what could go wrong, before she spends time on a house.

## Five decisions I made

1. **Decision (product):** Rank by room for error, among deals that clear a minimum profit. / **Options:** highest profit, one blended score, room for error. / **Why:** Profit rewards the most optimistic guess. 923 Birch Ave makes slightly more than 1238 Ash Dr, but fails if its value is 6% too high. Ash Dr survives 16%. A blended score is hard to explain. Maya can still switch to "Most profit".
2. **Decision (product):** Warn about odd data instead of hiding it. / **Options:** hide those listings, lower their rank, warn. / **Why:** All three top flips have a repaired value at least 76% above the asking price. That could be a bargain or a bad estimate, and the app cannot tell which. Missing numbers mean "cannot judge", never zero.
3. **Decision (technical):** The AI argues, but code owns every number. / **Options:** AI scores, no AI, checked AI. / **Why:** Maya could act on an invented number. Code blocks any claim with a number that does not match, and some exaggerated wording. The blocked claims stay visible.
4. **Decision (technical):** A random ID in a cookie instead of a login. / **Options:** accounts, one shared list, a cookie. / **Why:** Reviewers can start with one click and do not overwrite each other. The cost is that a shortlist stays in one browser.
5. **Decision (hosting):** Vercel, Neon Postgres and Groq. / **Options for AI:** Anthropic, Gemini, Groq. / **Why:** Vercel runs Next.js without extra setup and connects to Neon directly. I followed Claude's suggestion there and did not compare many hosts. For AI, I had no Anthropic credits, and Groq has a free plan and can return a fixed JSON format. The provider code is in one file, so it is easy to switch.

## Assumptions

- Maya is deciding which houses deserve a closer look, not which to buy.
- The 70% rule, 8% selling costs, 2% closing, 1% a month holding, 40% operating costs and a 7.5% mortgage are rules of thumb. If they are wrong for her market, she can edit them and every result changes.
- "Pending" means unavailable, so those listings are left out of the top three and triage.

## What I cut

Logins, maps, alerts, a chatbot, live listings and an import screen. None of them helps Maya pick three houses in 10 minutes.

## What broke

- **The first deploy failed**, as expected, because no database was connected. I created one in Neon, connected it and redeployed.
- **An earlier production build failed** because the starter template prerendered pages that depend on saved data. That option is now off.
- **My first push was refused** because my computer was signed in to a different GitHub account. I pointed the repo at the right one.
- **The AI reasoned badly with correct numbers.** See the [AI log](AI_LOG.md).

## Hosting and cost

Vercel Hobby, Neon's free tier (1 GB) and Groq's free plan: $0 a month at this scale.

With 1,000 users tomorrow, database connections would probably strain first, because every page load reads from Postgres. The listings are the same for everyone, so I would cache them first. AI use stays small, because each answer is saved: at most one per listing and plan.

## If I had one more week

1. **Import a weekly file.** 40 new listings arrive every week, and today they come from a seed file.
2. **Add nearby sales.** The repaired value decides most flips, and nothing in the app can confirm it yet.
3. **Rank on combined errors**, such as the value falling while repairs rise.
