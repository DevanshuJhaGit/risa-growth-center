# CampusFest Growth Center (Part B)

Live analytics dashboard + campaign/task manager + embedded AI analyst for CampusFest 2025 (synthetic data, 15 Jan to 20 Apr 2025, event 12 to 13 Apr). Companion to the Part A strategy (base 2,380 / stretch 2,906 verified attendees).

## What it does
- **Measure:** funnel (identified, registered, confirmed, verified attendees), show-up, spend, cost per verified attendee, target vs actual (targets version in force on the selected date), budget use.
- **As-of slider:** every number recomputes as of end of the chosen day (IST), no future leakage.
- **Diagnose:** per-campaign table with scale / change / stop verdicts from the Part A thresholds (hover shows the rule), bottleneck callout, five leak pools.
- **Decide:** Plan tab with Part A scenarios and a budget-shift what-if (low/base/high range from the Part A power-law model).
- **Execute:** create/edit/delete tasks (owner, deadline, status, campaign), add spend entries, change a registration's status, record a check-in. All persist and flow into the analytics. Change log + Reset to original dataset.
- **AI analyst (Gemini):** function-calling over deterministic tools. Never invents numbers, says when data cannot answer, answers follow-ups, drafts tasks that are created only after the user presses Confirm.

## The one complete workflow
Ask "Why is show-up low, and what should we do?" → analyst calls `get_channels` / `get_overview` (Paid Social 58.6% and Creator Partners 60.3% show-up vs 81 to 92% elsewhere; 575 no-shows) → proposes a reconfirmation task card → you press **Confirm & create** → task appears in **Execution** (source: AI, confirmed) and in the change log → follow up: "what about Creators?" or "if I move ₹10,000 from Paid to Referrals?".

## Setup
Local:
```
npm install
cp .env.example .env.local   # add GEMINI_API_KEY (and DATABASE_URL for persistence)
npm run dev                  # http://localhost:3000
npm test                     # golden tests against Part A numbers
```
Without `DATABASE_URL` the app runs in demo mode (changes held in server memory, shown in a banner). Without `GEMINI_API_KEY` the chat falls back to a rule-based summary.

Deploy: push to GitHub → import in Vercel → add Neon (Vercel Storage, sets `DATABASE_URL`) → set `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`) → redeploy.

## Tools used
Next.js 15 (App Router, TypeScript), Neon Postgres (`@neondatabase/serverless`), Gemini API via REST function calling, Vercel. No UI library; charts are CSS bars.

## Architecture
- `lib/engine.ts`: pure metrics engine `compute(seed, edits, asOf)`; same code feeds the dashboard, API and chatbot tools. `data/seed.json` is the cleaned original dataset (built by `scripts/build_seed.py`); it is never edited. User changes are overlay rows in Postgres.
- `lib/tools.ts`: read-only tools: `get_overview`, `get_channels`, `get_leaks`, `get_anonymous_marketing`, `get_definitions`, `list_tasks`, `run_projection`, `calculate`, `data_coverage`, `propose_task` (draft only).
- `lib/chat.ts`: Gemini tool-calling loop, grounding check (flags figures not traceable to tool output), rule-based fallback.

## Data rules (tested in `tests/golden.ts`)
Exact duplicate IDs removed (history 5,911→5,907; check-ins 3,390→3,370; daily 483→481). Registration status = latest version by effective time. Verified attendee = admitted AND verified, once per person, external only (internal/staff/test excluded). Spend = net ledger incl. credit rows. Single-touch attribution by first campaign; walk-ins (125) have no campaign. Anonymous daily marketing is never mixed with identified people. Golden: 3,625 identified, 2,800 registered, 2,500 confirmed, 2,050 verified, 77.0% show-up, ₹274,000 spend, ₹133.66 per verified attendee.

## Limitations
- Synthetic, single-event data; no revenue, college, demographics, feedback or contact details, so the analyst will say it cannot answer those.
- Thresholds and projections are Part A proposals: association, not proven causal effects; projections are directional ranges.
- One shared workspace: anyone with the link can edit; use Reset to restore. No login.
- Free tiers: Gemini rate limits can trigger the rule-based fallback; Neon wakes from idle in a moment on first request.
- Edits are limited to date range 15 Jan to 20 Apr 2025; check-in edits to the two event days.
