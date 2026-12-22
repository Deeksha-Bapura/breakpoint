# AI Log

## Tools I used

- **Claude (Claude app):** read the brief, analyzed the seed data, proposed the breaking-point idea, wrote the application code and tests, guided the deployment, and drafted this log and the decision log from our chat. I reviewed the drafts.
- **Groq, `openai/gpt-oss-120b`:** runs inside the product. It writes the "Reasons to walk away" on each listing.

Planning started on Dec 21, 2026 at 4:47 PM ET, and coding at about 5:00 PM.

## Three prompts that mattered

1. **"what would be out of the box or exciting to build that would impress the team?"** I wanted more than a table of listings with a score. Claude proposed showing how wrong an estimate can be before a deal fails. That became the whole product.
2. **"can we try groq?"** I did not have credits for the Anthropic API. Claude had added Gemini, and I asked for Groq instead. It is what the live site uses.
3. **"how can we adjust the AI so that it can be close to precise?"** After the prompt fix, the AI still exaggerated. This question moved part of the checking out of the prompt and into code.

## Where the AI was wrong

**The product's AI counted costs twice.** For 923 Birch Ave it wrote that the $76,920 net profit "may be eroded by" holding and selling costs. Those costs were already subtracted. Every number was correct, so the number check let it through. Claude noticed it while testing the live site, and the app's own math confirms it: 121,000 − 28,560 − 3,880 − 11,640 = 76,920.

![Before: the AI counts costs twice](skeptic-before.png)

![The profit already has those costs subtracted](profit-math.png)

It took two rounds to improve:

1. **Clearer label and prompt.** The double counting stopped, but it now said "any increase could exceed the limit" when there was still room, and called a 33% repair margin "little".
2. **Rules in code.** `lib/verify.ts` now blocks sweeping phrases, and allows words like "little" or "thin" only when the margin is 10% or less. The next answer was accurate: "The repaired value can fall only 5.6% before the deal fails."

I tested this on one listing in detail, so I would call it improved, not solved.

**Claude's code had mistakes too:**

- The first production build failed, because the starter template's prerendering setting did not suit pages that read saved data.
- One offer price was a dollar too low because of how computers store decimals.
- The first version does not warn about 923 Birch Ave's size: 4 bedrooms and 3 baths in 872 square feet. Claude noticed this on the live site. It is still open, and listed under known limitations.

## How I verified the work

- **By hand:** I worked out 1238 Ash Dr with a calculator: profit ($74,800), lowest repaired value ($214,286), highest offer ($163,200) and highest repair bill ($45,200). They matched the app.
- **On my phone:** I used the live site and it worked.
- **Automated tests:** 21 tests, which I ran on my own computer before pushing. They check hand-worked figures, both sides of every breaking point on all 30 listings, the ranking, and the AI checks. Two use sentences based on what the live AI actually wrote.
- **On the live site:** Claude confirmed in a browser that a saved shortlist survived a redeploy.

## What I did without AI

Claude wrote most of the code. My part was direction, setup and checking:

- I was already leaning toward the Investor Marketplace track.
- I created the GitHub repo, the Vercel project, the Neon database and the Groq account, with Claude explaining the steps.
- I chose Groq, asked for the AI to be made more precise, applied each update, and checked the math by hand.

On a team, I would not trust AI to judge its own reasoning. Here it used the right numbers and still reached a wrong conclusion. I would want a person or a separate check before anyone acts on it.

## Full history

- Claude chat: TODO_LINK
- Groq: there is no chat. The prompt is in `lib/skeptic.ts`, and the answers appear on the live site.
