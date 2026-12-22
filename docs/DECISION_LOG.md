# Decision Log

> DRAFT. The facts below match the code. Rewrite the reasons in your own words, change what you disagree with, and delete this note.

## The user and the problem, in my own words

TODO: two or three sentences from you.

## Five decisions I made

1. **Decision (product):** Rank by room for error, among deals that clear a minimum profit. / **Options:** highest profit, a blended score, room for error. / **Why:** Profit rewards the most optimistic estimate. On the seed data, P029 makes slightly more than P023 but fails if its value is 6% too high; P023 survives 16%. A blended score is hard to explain. Maya can still switch to profit.
2. **Decision (product):** Warn about odd data without silently changing the rank. / **Options:** hide those listings, lower their rank, warn. / **Why:** All three top flips have a repaired value at least 76% above the asking price. That could be a bargain or a bad estimate, and the app cannot tell which. Missing numbers mean "cannot judge", never zero.
3. **Decision (technical):** AI argues, code owns every number. / **Options:** AI scores or summaries, no AI, checked AI. / **Why:** An investor could act on an invented number. Each claim must name the figures it uses, and a claim with any mismatch is blocked and shown as blocked.
4. **Decision (technical):** Anonymous workspace in a cookie instead of a login. / **Options:** accounts, one shared list, a cookie. / **Why:** Reviewers can start with one click and do not overwrite each other. The cost is that a shortlist stays in one browser.
5. **Decision (hosting):** Vercel with hosted Postgres. / **Options:** TODO: what you considered. / **Why:** TODO: your reason, after you deploy.

## Assumptions

- Maya decides whether a house deserves a closer look, not whether to buy it.
- 70% rule, 8% selling costs, 2% closing, 1% a month holding, 40% operating costs, 7.5% mortgage. All are rules of thumb. If they are wrong for her market, she can edit them and every result changes.
- "Pending" means unavailable, so those listings are left out of the top three and triage.

## What I cut

Logins, maps, alerts, a chatbot, live listings and an import screen. None of them helps Maya pick three houses in 10 minutes.

## What broke

- The first production build failed. The starter template turned on prerendering, but every page reads one person's saved work. Fixed by turning that option off and rendering pages on request.
- TODO: anything that breaks when you deploy, and how you fixed it.

## Hosting and cost

TODO after deploying: host, database, real monthly cost.
What would strain first with 1,000 users: probably database connections, because every page load reads from Postgres and each server instance opens up to 5. Listings are the same for everyone, so caching them is the first fix.

## If I had one more week

1. Import a weekly listing file, because 40 new listings arrive every week.
2. Rank on combined errors, such as value down while repairs go up.
3. Add nearby sales to test the repaired value, the estimate that decides most flips.

TODO: check that you agree with this order.
