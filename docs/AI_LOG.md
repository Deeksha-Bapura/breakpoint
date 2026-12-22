# AI Log

> DRAFT. The build facts are accurate. The TODOs are about you and only you can answer them. Delete this note.

## Tools I used

- Claude, in the Claude app: read the brief, analyzed the seed data, proposed the concept, and wrote the application code, tests and first drafts of these logs.
- TODO: any other tool you use from here.

Planning with Claude began on Dec 21, 2026 at 4:47 PM ET. Code was written from about 5:00 PM ET that day.

## Three prompts that mattered

1. "what would be out of the box or exciting to build that would impress the team?" Claude proposed ranking by how wrong an estimate can be. TODO: what you made of it.
2. TODO
3. TODO

## Where the AI was wrong

- **Wrong offer price.** For P027 the app first said the deal works at $217,199. The right answer is $217,200. Rounding down a decimal that the computer stored as slightly under 217,200 lost a dollar. It showed up when reading the output for all 30 listings, and was fixed in `highestOffer`.
- **Broken build.** The first version did not fit the starter template's prerendering setting, so the production build failed.
- **Styling leak.** A style meant for the three deal cards also drew lines inside the warnings. A screenshot showed it.
- TODO: anything you catch yourself. This is worth more than the three above.

## How I verified the work

- Automated tests: hand-worked figures for P021, and pass/fail on each side of every breaking point for all 30 listings.
- Claude ran the app in a phone-sized browser: triage, undo, a fourth shortlist entry being refused, and a shortlist surviving a server restart.
- TODO: the numbers you checked by hand, and what you tried on your own phone.

## What I did without AI

TODO: be honest and specific. Who chose the track, the ranking rule and the final wording? What would you not trust AI to do on a team?

## Full history

TODO: link or file path.
