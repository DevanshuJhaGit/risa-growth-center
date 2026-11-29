# CampusFest Mumbai: Attendee Growth (Challenge A)

**Devanshu Jha · IIT Bombay · RISA Labs Growth APM assignment**

- **Live product:** https://risa-growth-center-mauve.vercel.app
- **Slides:** `slides/` (PDF and editable PowerPoint)
- **Full working notes:** `docs/detailed-analysis.md` (every table and calculation in long form)
- **Analysis code:** `analysis/part_a_analysis.py`, with its full output in `analysis/analysis_output.txt`

---

## 1. Summary

**Goal:** get more people to actually attend CampusFest, within a ₹3,00,000 marketing budget. Success is measured as **verified attendees**: people scanned and verified at the gate, each counted once.

**Target:**

| Case | Verified attendees | vs 2025 (2,050) | Cost per attendee |
|---|---|---|---|
| Expected (base) | **2,380** | +16% | ₹126 |
| Stretch (if everything works) | **2,906** | +42% | ₹103 |
| Downside check | 2,157 | +5% | ₹139 |

**What the 2025 data shows:**

1. **Paid ads and creators are expensive.** They took 55% of the spend but brought only 27% of campaign attendees, at about ₹295 each. College partnerships, referrals and organic search cost ₹69–81.
2. **The real show-up rate is 77%, not 82%.** 82% wrongly counts walk-ins who never registered. Paid and creator sign-ups showed up only 59–60% of the time and caused 62% of all no-shows.
3. **Many people can still be won back.** 357 interested people never registered, and 88 sat on the waitlist.

**The plan:** five bets. Fix the leaks, spend more on channels that already work, pay referral rewards only at check-in, cut paid ads and creators to a small tracked amount, and test new audiences. Growth comes from better conversion, not more reach.

---

## 2. Data and definitions

**Source:** the supplied `Attendee_Dataset.xlsx`. It covers a fictional two-day festival on 12–13 April 2025, with records from 15 January to 20 April 2025. All data is synthetic.

**Cleaning rules** (from the dataset's own read-me):

- Removed exact duplicate rows: registration history 5,911 → 5,907, check-ins 3,390 → 3,370, daily marketing 483 → 481.
- Used the **latest** status for each registration.
- Counted **external people only**. 60 internal, staff and test records are excluded.
- **Verified attendee** = a check-in that is both *admitted* and *verified*, counted once per person.
- **Spend** = the net ledger, including 4 refund rows (−₹6,500).
- Each person belongs to the **first campaign** that reached them. No attendee came through two campaigns.
- Impressions, clicks and sessions are anonymous counts, not people. They are never added to people counts.

**Show-up rate** = registered people verified at the gate ÷ confirmed registrations = 1,925 ÷ 2,500 = **77%**. Dividing 2,050 by 2,500 gives 82%, which is wrong because the 125 walk-ins never registered.

---

## 3. Why Mumbai

- **Huge student base.** The University of Mumbai alone has roughly 0.55–0.7 million students in 700–800 colleges, across Mumbai, Thane and nearby districts.
- **Easy to reach.** Suburban rail connects the city with Thane and Navi Mumbai. Pune, a secondary audience, is about 3 hours away.
- **Audience size is not the limit.** Even the stretch target is about 0.5% of the university's students. The challenge is converting people, not finding them.

The venue should be near a rail or metro station, because getting confirmed people to actually come is the weakest step in the funnel.

---

## 4. What 2025 looked like

**Funnel**

| Stage | 2025 | Rate |
|---|---|---|
| Identified by campaigns | 3,500 | ₹78 per lead |
| Registered | 2,800 | 80% of leads |
| Confirmed | 2,500 | 89% of registered |
| Verified at the gate | 1,925 | 77% show-up |
| Walk-ins | 125 | no registration |
| **Verified attendees** | **2,050** | ₹133.66 each (₹2,74,000 spend) |

**By channel**

| Channel | Spend | Verified | Show-up | Cost per lead | Cost per attendee |
|---|---|---|---|---|---|
| Campus Ambassadors | ₹42,000 | 390 | 81% | ₹70 | ₹108 |
| Paid Social | ₹93,000 | 340 | 59% | ₹97 | ₹274 |
| Creator Partners | ₹59,000 | 175 | 60% | ₹120 | ₹337 |
| College Partnerships | ₹31,000 | 385 | 92% | ₹62 | ₹81 |
| Student Referrals | ₹19,000 | 275 | 86% | ₹46 | ₹69 |
| Organic Search | ₹14,000 | 195 | 87% | ₹48 | ₹72 |
| Community Groups | ₹16,000 | 165 | 89% | ₹64 | ₹97 |

**Where people dropped out**

- **700 leads never registered.** 357 of them showed interest (started the form, downloaded the brochure, clicked an email or asked a question) and did not opt out.
- **88 people stayed on the waitlist** and never attended. The data does not say why.
- **183 people cancelled** after registering.
- **50 confirmed people were denied at the gate;** 30 of them never got in.
- **₹21,100 was spent after 8 April** and brought only 10 new leads.

**What predicts show-up:** mainly the channel. Reminder emails made no difference (77.2% with vs 76.9% without). People who registered within two weeks of the event showed up more often (about 81%) than those who registered 6–8 weeks before (71.5%).

**Capacity:** Day 1 had 1,430 visitors and the busiest hour had 400 entries. The stretch case means about 2,030 visitors on Day 1 and about 570 in the peak hour. So the venue must take at least 2,100 people a day and the gates about 700 an hour.

---

## 5. Who we target

| Priority | Audience | 2025 evidence | Why |
|---|---|---|---|
| 1 | Students in partner colleges | 775 attended at ₹81–108; 81–92% show-up | Best quality, low cost |
| 2 | Friends of registrants (referrals) | 275 attended at ₹69; 86% show-up | Cheapest, but needs other channels first |
| 3 | Interest communities and search | 360 attended at ₹72–97; 87–89% show-up | Good quality, smaller scale |
| 4 | Warm leads and the waitlist | 357 + 88 people already reached | Almost free to win back |
| 5 | Pune students, alumni, competition supporters | No history | Promising but unproven, so a small test |
| 6 | Cold paid social and creators | 515 attended at ₹295; 59–60% show-up | Cut back to a small tracked amount |

The data has no field for the total number of reachable students, so I size each audience by what the data shows. The university numbers are only a sense check.

---

## 6. How the target is calculated

**Channel model.** Each channel's attendees grow with spend, but with diminishing returns:

`attendees in plan = attendees in 2025 × (plan spend ÷ 2025 spend) ^ β`

β measures how strongly attendees respond to more spend; 1 would mean doubling spend doubles attendees. Each channel ran at only one spend level in 2025, so β cannot be measured and is an assumption: 0.40 (downside), 0.55 (base) and 0.80 (stretch) for channels we grow, and 0.5 for channels we cut. Each channel keeps its 2025 conversion rates.

**Extra levers** are added on top and then reduced by 10–15%, because the same person can be counted twice (for example, a referred friend who was also a warm lead).

| Lever | How it is calculated | Downside / Base / Stretch |
|---|---|---|
| Better show-up | Confirmed × extra show-up | Paid/creators +3 / +5 / +10 points; others +1 / +2 / +4 |
| Win back warm leads | 357 × share won back × 89% confirm × 77% show-up | 10% / 20% / 40% |
| Promote the waitlist | 88 × share promoted × 77% | 25% / 50% / 100% |
| Gate fix | Direct estimate | 10 / 20 / 35 |
| Competitions | Direct estimate (no history) | 20 / 45 / 120 |
| New audiences | Direct estimate (no history) | 20 / 60 / 170 |
| Walk-ins | 2025 level; stretch adds an on-site sign-up desk | 125 / 125 / 175 |

**Budget**

| Line | 2025 | Plan |
|---|---|---|
| Campus Ambassadors | ₹42,000 | ₹58,000 |
| College Partnerships | ₹31,000 | ₹48,000 |
| Community Groups | ₹16,000 | ₹24,000 |
| Organic Search | ₹14,000 | ₹14,000 |
| Student Referrals | ₹19,000 | ₹28,000 |
| Paid Social | ₹93,000 | ₹38,000 |
| Creator Partners | ₹59,000 | ₹18,000 |
| New audiences | — | ₹22,000 |
| Competitions | — | ₹20,000 |
| Leak fixes (messages, gate, CRM) | — | ₹20,000 |
| Reserve | — | ₹10,000 |
| **Total** | **₹2,74,000** | **₹3,00,000** |

**Results**

| | Downside | Base | Stretch |
|---|---|---|---|
| From channels | 1,927 | 2,011 | 2,163 |
| Better show-up | 29 | 59 | 125 |
| Warm leads won back | 19 | 42 | 90 |
| Waitlist promoted | 14 | 30 | 61 |
| Gate fix | 9 | 18 | 32 |
| Competitions | 17 | 41 | 108 |
| New audiences | 17 | 54 | 153 |
| Walk-ins | 125 | 125 | 175 |
| **Total** | **2,157** | **2,380** | **2,906** |
| Cost per attendee | ₹139 | ₹126 | ₹103 |

**Base case in one line:** 2,050 + 222 (spend more on proven channels) + 65 (referrals) − 201 (cut paid and creators) + 150 (leak fixes) + 94 (new bets) = **2,380**.

Registrations in the plan are slightly lower than in 2025 (2,755 vs 2,800), yet attendees rise. That is because money moves to channels whose sign-ups show up more, and the leak fixes and new bets are added at the attendance stage.

**The stretch needs everything to go right at once:** proven channels scale almost in a straight line (β = 0.80), 40% of warm leads register, the whole waitlist is promoted, paid and creator show-up rises by 10 points, competitions and new audiences bring about 260 people, and the sign-up desk adds 50 walk-ins. If only the channel assumption holds, the total is 2,539. If the levers hold but β is only 0.55, it is 2,742.

**How sure is the base?** Trying every reasonable β gives a base between 2,175 and 2,615, which is above 2,050 every time. If proven channels respond weakly (β = 0.40), moving money between channels adds almost nothing, and the gain comes from the leak fixes and new bets. That is why spend is released in stages.

---

## 7. Choosing the five bets

**Scoring (1–5 on each, my judgement):** evidence in the data 30%, extra attendees 25%, cost efficiency 20%, feasibility 15%, independence from other bets 10%. Extra attendees are scored on one scale: 5 for +200 or more down to 1 for under +25 or negative.

| Rank | Bet | Budget (vs 2025) | Extra attendees (base / stretch) | Owner and timing | Test and KPI | Score |
|---|---|---|---|---|---|---|
| 1 | Win back warm leads, remind registrants, fix the gate | ₹20k (new) | +150 / +307 | CRM and gate lead, 12 weeks out to the event | Pilot with 100 leads; show-up rate | 4.10 |
| 2 | Spend more on ambassadors, college partners and communities | ₹144k (+₹41k) | +222 / +339 | Partnerships lead, 12 weeks out; money released 50% / 30% / 20% | Colleges with vs without ambassadors; cost per lead | 4.00 |
| 3 | Pay referral rewards only when the friend checks in | ₹28k (+₹9k) | +65 / +100 | Referral owner, 8 weeks out | Group vs individual rewards; friends who attend | 3.20 |
| 4 | Make digital pay for itself: cut paid ads and creators to ₹56k | ₹56k (−₹96k) | −201 / −201 | Digital owner, 10 weeks to 1 week out | Judge each ad after 30 sign-ups; cost per attendee | 2.80 |
| 5 | Test new audiences (Pune, alumni) and competitions | ₹42k (new) | +94 / +261 | Events lead, entries 10 to 5 weeks out | Track each audience; entries and attendance | 2.25 |

**Double down** on bets 1 and 2. **Keep bet 4 small:** it loses about 201 attendees but frees ₹96k for the other bets. **Test bet 5 small** and grow it only if it works. The ₹10k reserve brings the total to ₹3,00,000.

**Rejected ideas**

- **₹100 coupon for everyone:** about ₹1.9 lakh, and most people already show up.
- **Untargeted paid ads:** ₹274 per attendee and 59% show-up in 2025.
- **Paying creators per view:** views are not people. Creators cost ₹337 per attendee.
- **Referral rewards at sign-up:** we would pay for friends who never come.
- **Big headliner or prize pool:** expensive, no evidence, and cannot be tested early.

---

## 8. How we will know what is working

| Bet | Signal | Scale | Change | Stop or escalate |
|---|---|---|---|---|
| Fix the leaks: warm leads | Warm leads who register | 15%+ | 8–15% | Below 8% |
| Fix the leaks: show-up | Paid and creator show-up forecast | 68%+ | 62–68% | Below 62%: escalate (2025 was 59%) |
| Back what already works | Weekly cost per lead | ≤ ₹90 | ₹90–140 | Above ₹140 two weeks running |
| Referrals at check-in | Cost per referred attendee | ≤ ₹100 | ₹100–150 | Above ₹150 |
| Make digital pay for itself | Expected cost per attendee | ≤ ₹150 | ₹150–250 | Above ₹250 |
| New audiences | Competition entries, 5 weeks out | 250+ | 150–250 | Below 150 |

**When a rule turns red:**

- Review weekly, and daily in the last two weeks.
- Move money to the best channel at the weekly review.
- Release spend in three parts (50%, 30%, 20%), and hold the next part if cost per lead rises.
- Never spend more than ₹3,00,000. The ₹10k reserve needs approval.
- If forecast Day-1 visitors pass 90% of venue capacity, stop promoting the waitlist.

**Why show-up fixes are rolled out, not A/B tested:** with all confirmed people split in half, a test can only detect a change of about 5 points, and in the paid and creator group alone about 11 points. Smaller real gains would be invisible, so reconfirmation goes to everyone in that group and is compared with last year. Channel and ad comparisons remain properly testable.

These thresholds are proposals based on 2025 data. The competition and new-audience rules have no past data.

---

## 9. Key assumptions

| Assumption | Value (downside / base / stretch) | Risk if wrong | How we check it |
|---|---|---|---|
| Spend response, channels we grow (β) | 0.40 / 0.55 / 0.80 | Little gain from moving money | Weekly cost-per-lead rule |
| Spend response, channels we cut | 0.5 | Cut loses 180–220 attendees | Track paid and creator leads after the cut |
| Conversion rates stay at 2025 levels | Same | New colleges may convert differently | Weekly funnel by channel |
| Show-up gain from reconfirmation | +3 / +5 / +10 points (paid, creators) | Smaller effect | Compare with 2025 |
| Warm leads won back | 10% / 20% / 40% | Fewer registrations | 100-lead pilot |
| Waitlist promoted | 25% / 50% / 100% | They may have been waitlisted for lack of space | Confirm capacity first |
| Competitions and new audiences | 34 / 94 / 261 attendees | No history at all | Small budget, tracked separately |
| Overlap between levers | 10–15% | Bigger overlap lowers the total | Count each person once |
| Venue capacity | 2,100 a day; 700 an hour at the gate | Caps the stretch | Confirm before scaling |

---

## 10. The product: Growth Center

**Live:** https://risa-growth-center-mauve.vercel.app

A working tool the festival team would use to run the campaign. It uses the same cleaned data as this analysis, so the numbers match the slides (2,050 attendees, 77% show-up, ₹133.66 per attendee).

**What it does**

- **Measure:** the funnel, key numbers, target vs actual, and budget used. A date slider shows every number as it stood on any day from 15 January to 20 April.
- **Diagnose:** each channel gets a scale, change or stop verdict from the rules in section 8. It also shows where people dropped out and which channels moved last week.
- **Decide:** a what-if for moving money between channels, and a run-rate forecast before the event.
- **Manage:** edit campaigns (owner, status, planned budget), create and track tasks, and log spend or registration changes. Every change is saved and updates all the numbers.
- **Constraints:** the thresholds and budget cap can be changed in Settings, and the verdicts and the AI follow the new values.
- **Reset:** restores the original data at any time.

**AI analyst** (Gemini, built into the right-hand panel)

- **Answers only from the app's data.** It calls tools that read the live numbers and never makes up figures. A check flags any number it cannot trace.
- **Says when the data cannot answer,** for example revenue or which college people came from.
- **Diagnoses and recommends,** using the same rules as the dashboard.
- **Drafts actions:** new tasks, task changes or campaign changes. Nothing happens until you press Confirm.
- **Handles follow-ups** ("And what about Creators?").
- **Checks itself:** if it skips a needed task draft or uses a number not in the data, the server sends the answer back once to be fixed.

**Example workflow:** ask "Why is show-up low, and what should we do?" The analyst shows that paid social and creators have the most no-shows and drafts a task for the right owner. Press Confirm, and the task appears under Execution and in the change log.

**Built with:** Next.js and TypeScript on Vercel, a Neon Postgres database, and the Gemini API.

**Testing:** 44 automated checks confirm the engine reproduces every number above and that edits, settings and new campaigns update correctly. Every save and edit flow, and the full AI workflow, was also tested by hand on the live site.

---

## 11. Setup

```
git clone https://github.com/DevanshuJhaGit/risa-growth-center && cd risa-growth-center
npm install
cp .env.example .env.local   # add GEMINI_API_KEY and DATABASE_URL
npm run dev                  # http://localhost:3000
npm test                     # 44 automated checks
```

To deploy: import the repo in Vercel, add a Neon database (this sets `DATABASE_URL`), and add `GEMINI_API_KEY`. Without a database the app runs in demo mode, with changes kept in memory only.

To reproduce the analysis: `python analysis/part_a_analysis.py Attendee_Dataset.xlsx`

---

## 12. Limitations

- **The data is synthetic and covers one event,** so it says nothing about real Mumbai students.
- **Spend response (β) is assumed,** because each channel ran at only one spend level.
- **Cause and effect are not proven:** show-up patterns are correlations.
- **Competitions and new audiences have no history.** They are the least certain part of the plan.
- **Venue capacity and the reason for the waitlist are unknown.**
- **The app has one shared workspace with no login,** so anyone with the link can edit. Use Reset to restore the data.
- **The AI runs on Gemini's free tier.** When it is overloaded, the app shows a plain data summary instead.

---

## 13. Sources and tools

**Sources** (used only for the city choice, not in any calculation)

- University of Mumbai: [Britannica](https://www.britannica.com/topic/University-of-Mumbai), [HRDC](https://hrdc.mu.ac.in/university.html), [Times Higher Education](https://resouces-cms.prd.timeshighereducation.com/world-university-rankings/university-mumbai), [Wikipedia](https://en.wikipedia.com/wiki/Bombay_University)
- Pune–Mumbai travel: [Rome2rio](https://www.rome2rio.com/Train/Pune/Mumbai), [Savaari](https://www.savaari.com/blog/pune-to-mumbai-distance/)

**Tools:** Python (pandas, numpy) for the analysis; PowerPoint for the slides; Next.js, Neon, Vercel and GitHub for the product; the Gemini API for the analyst.

**AI assistance:** I used Claude (Anthropic) to help with the code: the Growth Center app, the analysis script and testing. I reviewed the numbers and decisions, and every figure can be reproduced with the analysis script.
