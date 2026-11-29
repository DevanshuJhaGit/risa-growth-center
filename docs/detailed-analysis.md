# CampusFest Mumbai — Attendee Growth Strategy (Challenge A)

**Author:** Devanshu Jha · **Challenge:** A — Attendee Growth · **City:** Mumbai · **Event:** CampusFest (two-day inter-college festival)

> This README covers **Part 1 (the three-slide strategy)** in full: research, data handling, every calculation, assumptions, the prioritisation framework, experiment design and limitations. **Part 2 (the Growth Center: dashboard, task manager, AI analyst)** is described in section 16, with the live link.

All numbers in this document are reproduced by one script, `part_a_analysis.py`, run against the supplied `Attendee_Dataset.xlsx`. Its full output is in `analysis_output.txt`.

**Evidence labels used throughout**

| Tag | Meaning |
|---|---|
| **[DATA]** | Computed directly from the supplied dataset after the cleaning rules in section 3 |
| **[DERIVED]** | Arithmetic on [DATA] values, no new assumptions |
| **[SOURCE]** | From an external web source (listed in section 15) |
| **[ASSUMPTION]** | My judgement. It is not proven by the data and is stress-tested in section 9 |

**Where to find each required README item** (assignment item 3)

| Required | Where |
|---|---|
| Research | Sections 4 (city choice), 5 (audiences), 6 (what the data says), 15 (sources) |
| Assumptions | Section 14 (assumptions register), plus [ASSUMPTION] tags and the stress tests in section 9 |
| Detailed calculations | Sections 3 (cleaning), 6 (historical), 7 (capacity), 8 (model and scenarios), 9 (sensitivity), 12 (thresholds and experiment power) |
| Data sources | Section 3 (the supplied dataset) and section 15 (external web sources) |
| Prioritisation framework | Sections 10 and 11 |
| Setup instructions | Section 18 (Part 1 numbers) and section 16.5 (Part 2 app) |
| Tools used | Section 19 |
| Known limitations | Section 17 (Part 1) and section 16.7 (Part 2) |

**Plain-language glossary** (the slides and this README use these terms)

| Term | What it means |
|---|---|
| Verified attendee | A person admitted at the gate and verified, counted once. Includes walk-ins; excludes staff, internal and test records |
| Show-up rate | Registered people who were verified at the gate ÷ people with a confirmed registration (2025: 77.0%) |
| Lead | A person we identified through a campaign (name known), whether or not they registered |
| Warm lead | A lead who never registered but showed interest (started the form, downloaded the brochure, clicked an email or asked a question) and has not opted out |
| Leak | A place where interested people drop out and could be recovered: warm leads who never registered, the waitlist, cancelled registrations, people turned away at the gate |
| Cost per lead / cost per verified attendee | Campaign spend ÷ leads, and spend ÷ verified attendees. The second is shortened to CPVEA in the detailed tables |
| Base / stretch | Our two planning cases for verified attendees: 2,380 (base) and 2,906 (stretch), against 2,050 in 2025 |
| Bet | One of five spending decisions, each with a budget, a test and a measure |
| Tranche | A part of the budget released in stages (50%, 30%, 20%) so spend can be held back if results are weak |
| Overlap allowance (haircut) | A 10–15% reduction because the same person can be counted by two bets (for example a referred friend who is also a recovered lead) |
| T-5 weeks | Five weeks before the event |

**Slides to README map**

| Slide | What it says | Detail in the README |
|---|---|---|
| 1. How high we can aim | Expected 2,380 and stretch 2,906 verified attendees; why Mumbai; funnel by case with 2025 conversion rates and cost per lead; the base-case bridge; target audiences in priority order with size, cost and show-up; three findings (digital cost and show-up, 77% not 82%, recoverable leaks); capacity check | Sections 1, 4, 5, 6, 7, 8 and 9 |
| 2. Where the money goes | Five ranked bets with budget (and change vs 2025), extra attendees (base / stretch), owner and timeline, how each is tested and what we watch; what we ruled out | Sections 10 and 11 |
| 3. How we will know what is working | Rules to keep scaling, change, or stop or escalate; what happens when a signal turns red; how the Growth Center app supports it | Sections 12, 13 and 16 |

---

## 1. Executive summary

**Goal.** Maximise *verified external attendees* at CampusFest within the approved ₹3,00,000 marketing budget.

| Scenario | Verified external attendees | vs 2025 actual (2,050) | Cost per verified attendee | What has to be true |
|---|---|---|---|---|
| Downside check (not a target) | 2,157 | +5% | ₹139 | Proven channels saturate quickly (β = 0.40); every new lever under-delivers |
| **Base** | **2,380** | **+16%** | **₹126** | Moderate diminishing returns on proven channels (β = 0.55) and mid-range lever outcomes |
| **Stretch** | **2,906 (~2,900)** | **+42%** | **₹103** | Proven channels scale almost linearly (β = 0.80, marginal cost ₹90–144 per attendee) **and** every leak lever lands at the top of its range, including the new-audience bet (section 8.5) |

**The core insight.** Last year's problem was less "not enough awareness" than three things hiding in the data:

1. **Channel quality varies enormously.** Paid Social and Creator Partners consumed 55% of spend and delivered 27% of campaign-attributed attendees at about ₹295 each. College Partnerships, Referrals and Organic cost ₹69–81.
2. **Show-up is a channel problem.** Overall confirmed→attended is **77.0%**, not the 82% that appears if walk-ins are mixed in. Paid and Creators show up at about 59–60% against 81–92% elsewhere. They produce 62% of all no-shows.
3. **Cheap leaks exist.** 357 warm leads never registered. 88 registrants sat on a waitlist and never attended. 50 confirmed registrants were denied at the gate. About ₹21,100 was spent after 8 April for 10 leads.

**The plan.** Five ranked bets within the ₹3L cap: fix the leaks, scale the proven channels in gated tranches, reward referrals on check-in, contain and make digital accountable, and test new audiences and competitions as a small experiment.

---

## 2. Assignment mapping

| Requirement | Where addressed |
|---|---|
| Choose a Tier-1 city and justify | Section 4 |
| Slide 1: target audiences, funnel, conversions, acquisition costs, capacity, base and stretch | Sections 5, 6, 7, 8, 9 |
| Slide 2: five ranked strategies, contribution, budget, timeline, tests, KPIs, framework, rejected ideas | Sections 10, 11 |
| Slide 3: variables, early signals, thresholds, actions, dashboard and AI role | Sections 12, 13 |
| README: research, assumptions, calculations, sources, framework, setup, tools, limitations | Whole document |
| Part 2: dashboard, management tool, AI analyst | Section 16 (live link: https://risa-growth-center-mauve.vercel.app) |

---

## 3. Data and cleaning rules

**Source.** `Attendee_Dataset.xlsx` — CampusFest 2025, a **fictional** two-day event on 12–13 April 2025, with records from 15 Jan to 20 Apr 2025. All people and activity are synthetic. Sheets used: Event, Targets, Campaigns, Daily Marketing, People, Interest and Engagement, Registrations, Registration History, Check-ins.

**Cleaning rules, taken from the dataset's own Read me** [DATA]

| Rule | Effect |
|---|---|
| Drop exact repeated source IDs (import retries) | Registration history 5,911→5,907 · Check-ins 3,390→3,370 · Daily marketing 483→481 |
| Use the **latest** registration-history version per `registration_id` | Latest status of external registrations: confirmed 2,500 · cancelled 183 · waitlisted 88 · interested 29 |
| A person is identified by `person_id`, never by name | Names repeat |
| "Verified attendee" = check-in with `result=admitted` **and** `verification=verified`, counted once per person | 2,090 distinct persons admitted |
| Restrict to `person_type = external` | Excludes 20 internal, 10 staff and 10 test persons who were admitted |
| Spend = net posted ledger (credits are negative) | 4 credit rows total −₹6,500, already netted |
| Anonymous daily metrics (impressions, clicks, reach, sessions) are **not** people | Used only as context, never as audience size |
| Attribution = first campaign (`people.first_campaign_id`) | Identical to registration campaign here. No attendee touched more than one campaign, so attribution is single-touch |

**Metric definitions**

- **Verified external attendee (VEA):** a distinct external person with ≥1 admitted+verified check-in.
- **Show-up rate:** VEAs who were *confirmed registrants* ÷ confirmed registrants. Walk-ins are excluded from the numerator because they have no registration.
- **CPVEA (North Star):** net marketing spend ÷ VEAs. Reported two ways: all VEAs (₹133.66) and campaign-attributed only (₹142.34).

> **Pitfall avoided.** 2,050 ÷ 2,500 = 82%, but 2,050 includes 125 walk-ins who were never in the 2,500. The correct figure is 1,925 ÷ 2,500 = **77.0%**, so there were **575** no-shows, not 450.

---

## 4. City choice: Mumbai

**Choice:** Mumbai (with Navi Mumbai and Thane as the secondary catchment).

**Why** [SOURCE for the first three]

- Very large, dense student base. The University of Mumbai alone reports roughly 0.55–0.7 million students and 700–800 affiliated colleges (sources differ by date; see section 15).
- Its affiliated colleges span Mumbai, Thane, Raigad, Palghar and neighbouring districts, which matches the Mumbai / Navi Mumbai / Thane catchment.
- Pune, the tertiary audience, is about 150 km away and roughly 2h45m–3h by fast train or expressway.
- **Operational condition [ASSUMPTION]:** the venue should be close to a rail or metro interchange. Interest does not equal travel, and the data shows the gap between confirmed and attended is the weakest funnel stage (77%).

**Why it is not binding.** Even the stretch case (2,906 attendees) is about 0.5% of the University of Mumbai's reported enrolment. The audience is not the constraint; efficiency and conversion are.

---

## 5. Target audiences

The dataset has **no audience-size field**. The census of "reachable students" cannot be derived from it. I therefore size audiences by *what the data proves* (identified people per channel) and use external numbers only as a plausibility check.

| Priority | Audience | How reached (channel) | Evidence | Why this priority |
|---|---|---|---|---|
| 1 | Students in partner colleges (clubs, societies) | College Partnerships, Campus Ambassadors | 385 + 390 verified attendees at ₹81 and ₹108 CPVEA; 92% and 81% show-up | Highest quality and lowest cost |
| 2 | Friends invited by registered students | Student Referrals | 275 attendees at ₹69; 86% show-up | Cheapest, but dependent on other channels creating referrers |
| 3 | Interest communities (film, music, gaming, entrepreneurship) | Community Groups, Organic Search | 165 + 195 attendees at ₹97 and ₹72; 89% and 87% show-up | Good quality, smaller scale |
| 4 | Warm leads who never registered | CRM re-engagement | 357 reachable leads with intent signals (section 6.5) | Near-zero acquisition cost |
| 5 | New: Pune students, alumni, newly onboarded colleges, competition finalists' supporters | Competitions plus partner outreach | **No historical data** | High potential, unproven, so small test budget |
| 6 | Cold social audiences | Paid Social, Creators | 515 attendees at ₹295 CPVEA; 59–60% show-up | Deprioritised, kept at accountable minimum |

**Illustrative reach universe [ASSUMPTION].** A bottom-up planning figure such as "25 priority colleges × ~1,000 relevant students ≈ 25,000" is *not used by the model's mechanics*. The model scales from observed per-channel conversion and spend response (section 8). The 25,000 figure is not supported by any file I was given, so it is kept out of the targets.

---

## 6. What last year's data says

### 6.1 Historical funnel [DATA]

| Stage | Count | Rate vs previous |
|---|---|---|
| Identified external people (all) | 3,625 | — |
| ↳ campaign-attributed | 3,500 | |
| ↳ walk-ins (no campaign, no registration) | 125 | |
| Registered (distinct) | 2,800 | 80.0% of campaign-attributed |
| Confirmed (latest status) | 2,500 | 89.3% |
| Attended, registered | 1,925 | **77.0%** |
| Attended, walk-in | 125 | — |
| **Verified external attendees** | **2,050** | |

Registered who ended otherwise: cancelled 183, waitlisted 88, interested-only 29. 2,683 people were confirmed at some point, so 183 confirmed people later cancelled.

**Plan vs actual** (revised plan of 15 March) [DATA]: identified 97.2% of target (3,500 campaign-sourced of 3,600; 100.7% when the 125 walk-ins are counted) · registrations 87.5% · visitors 93.2% · spend 91.3% of the ₹3L budget. The launch plan had a ₹2.4L budget, 1,800 visitors and 2,800 registrations.

### 6.2 Channel table [DATA]

| Channel | Spend (₹) | Identified | Registered | Confirmed | Verified | Reg / Ident | Show-up | Cost per lead (₹) | **CPVEA (₹)** |
|---|---|---|---|---|---|---|---|---|---|
| Campus Ambassadors | 42,000 | 600 | 520 | 480 | 390 | 86.7% | 81.2% | 70 | **108** |
| Paid Social | 93,000 | 960 | 680 | 580 | 340 | 70.8% | 58.6% | 97 | **274** |
| Creator Partners | 59,000 | 490 | 350 | 290 | 175 | 71.4% | 60.3% | 120 | **337** |
| College Partnerships | 31,000 | 500 | 450 | 420 | 385 | 90.0% | 91.7% | 62 | **81** |
| Student Referrals | 19,000 | 410 | 350 | 320 | 275 | 85.4% | 85.9% | 46 | **69** |
| Organic Search | 14,000 | 290 | 250 | 225 | 195 | 86.2% | 86.7% | 48 | **72** |
| Community Groups | 16,000 | 250 | 200 | 185 | 165 | 80.0% | 89.2% | 64 | **97** |
| **Total** | **2,74,000** | **3,500** | **2,800** | **2,500** | **1,925** | 80.0% | 77.0% | 78 | **142** (₹134 with walk-ins) |

Key derived facts [DERIVED]:

- Paid + Creators: ₹152,000 (55% of spend) → 515 attendees (27% of attributed) → **₹295 CPVEA**.
- Ambassadors + Partnerships combined CPVEA: **₹94.2**.
- No-shows by channel: Paid 240, Creators 115, Ambassadors 90, Referrals 45, Partnerships 35, Organic 30, Community 20. **Paid + Creators = 62% of the 575.**
- If Paid + Creators had shown up at 80%, there would have been **+181** attendees.
- Anonymous activity totals (non-unique, not people): 1.03M impressions, 666k reported reach, 32,070 clicks, 24,645 landing sessions, 5,548 registration starts.

### 6.3 What predicts show-up [DATA]

| Signal | Show-up (has / does not have) | Read |
|---|---|---|
| Registered ≤14 days before event | ~81% | Short lead time shows up better |
| Registered 43–56 days before event | 71.5% | Long lead times decay |
| Nurture email sent / opened / clicked | 77.2% vs 76.9% / 77.2% vs 77.0% / 77.0% vs 77.0% | **No visible relationship** — weak support for email reminders |
| Brochure downloaded | 82.4% vs 70.6% overall | **Confounded by channel.** Within channels the sign flips (e.g. Ambassadors 79.6% vs 83.5%; Referrals 83.9% vs 89.9%), so there is no consistent effect |

The lesson: **show-up is explained by channel, not by engagement behaviour.** A single blanket reminder or coupon aimed at everyone would spend money on the 82–92% segments that barely need it.

### 6.4 Gate and capacity facts [DATA]

- Distinct external visitors per day: **1,430** (12 Apr), **1,345** (13 Apr). **725** attended both days (1,430 + 1,345 − 725 = 2,050).
- Busiest hour: 12 Apr 18:00–19:00 with **400** external admissions.
- 50 confirmed registrants were **denied** at the scanner (20 were later admitted). 30 external check-ins stayed pending/unverified.
- Of the 575 no-shows: 30 have a denied record and never got in, 30 only a pending record, 515 have no gate record.
- Verified external attendance: 1,810 scanner, 240 manual. All 125 walk-ins were manual.

### 6.5 Leakage pools [DATA]

| Pool | Size | Notes |
|---|---|---|
| Identified, never registered | 700 | Paid 280, Creators 140, Ambassadors 80, Referrals 60, Partnerships 50, Community 50, Organic 40 |
| ↳ **warm** (intent signal, not opted out) | **357** | 161 downloaded brochure, 115 started registration, 59 clicked email, 22 asked a question |
| ↳ not recoverable | 343 | 160 opted out, 183 page-visit-only |
| Waitlisted, never attended | 88 | Waitlist entries date from 31 Jan to 11 Apr. The reason (capacity or approval) is **not in the data** |
| Cancelled after registering | 183 | Win-back pool |
| Spend after 8 Apr | ₹21,100 | Produced 10 campaign-attributed leads (Paid ₹6,600, Creators ₹4,100, Ambassadors ₹3,300, Partnerships ₹2,650, Community ₹1,600, Referrals ₹1,450, Organic ₹1,400) |

### 6.6 Diminishing returns evidence [DATA]

Monthly cost per lead (spend ÷ new identified leads):

| Channel | Jan | Feb | Mar | Apr |
|---|---|---|---|---|
| Paid Social | — | ₹82 | ₹118 | ₹236 |
| Creators | — | ₹130 | ₹111 | ₹146 |
| Ambassadors | ₹42 | ₹90 | ₹60 | ₹110 |
| Partnerships | ₹93 | ₹117 | ₹36 | ₹166 |

Paid Social is the only channel whose cost per lead worsened from Feb to Mar (+44%) while its monthly leads fell from 647 to 285. April rises for every channel, which is the normal last-weeks tail. **This is suggestive, not proof** of saturation, because spend is posted in lumps and each channel was observed at only one spend level.

---

## 7. Capacity

| Metric | Historical | Base (2,380) | Stretch (2,906) |
|---|---|---|---|
| Distinct external visitors, Day 1 | 1,430 | ~1,660 | ~2,030 |
| Peak-hour external admissions | 400 | ~465 | ~567 |

[DERIVED by scaling historical day-1 share (1,430/2,050) and peak-hour share (400/2,050).]

**Requirements before scaling spend [ASSUMPTION]:** confirm venue safe capacity of at least ~2,100 external visitors/day plus an operations buffer (staff, performers, internal visitors; last year 40 non-external persons were admitted), and a gate plan sized for ≥700 entries/hour (stretch peak plus ~20% buffer). Concurrent occupancy cannot be computed because the data has no exit scans.

---

## 8. The model

### 8.1 Structure [ASSUMPTION for form, DATA for starting values]

For each channel *c*, attendees respond to spend with a **diminishing-returns power law**:

`V_c(plan) = V_c(2025) × (S_c(plan) / S_c(2025))^β`

- `V` = verified attendees, `S` = spend, `β` = spend elasticity (0 < β < 1).
- Marginal cost per attendee at the plan level = average CPVEA ÷ β, which is always above the average.
- β is **not estimable** from the data because each channel appears at one spend level only. It is a stated assumption, tested in section 9.
- Per-channel conversion rates (identified → registered → confirmed → attended) are held at their 2025 values. Mix shifts therefore change the blended funnel.

Non-channel levers (all added after the channel total and then reduced for overlap):

| Lever | Formula | Parameters (Downside / Base / Stretch) |
|---|---|---|
| Show-up fix | confirmed × uplift (pp), Paid/Creators and others separately | Paid+Creators +3 / +5 / +10 pp; other channels +1 / +2 / +4 pp |
| Warm-lead recovery | 357 × lead scale × recovery % × 0.893 (reg→confirm) × 0.770 (show-up) | 10% / 20% / 40% |
| Waitlist promotion | 88 × promoted % × 0.770 | 25% / 50% / 100% |
| Gate / QR fix | direct attendees | 10 / 20 / 35 |
| Competitions | direct attendees (no history) | 20 / 45 / 120 |
| New audiences | direct attendees (no history) | 20 / 60 / 170 |
| Overlap haircut | applied to all of the above | 15% / 10% / 10% |
| Walk-ins | 2025 value; Stretch adds an on-site registration desk | 125 / 125 / 175 |

Elasticities: scaled-up channels **β = 0.40 / 0.55 / 0.80**; cut channels (Paid, Creators) **β = 0.50** in all scenarios.

### 8.2 Budget [ASSUMPTION]

| Item | 2025 spend (₹) | Plan (₹) | Change |
|---|---|---|---|
| Campus Ambassadors | 42,000 | 58,000 | +16,000 |
| College Partnerships | 31,000 | 48,000 | +17,000 |
| Community Groups | 16,000 | 24,000 | +8,000 |
| Organic Search | 14,000 | 14,000 | — |
| Student Referrals | 19,000 | 28,000 | +9,000 |
| Paid Social | 93,000 | 38,000 | −55,000 |
| Creator Partners | 59,000 | 18,000 | −41,000 |
| New audiences (Pune, alumni, new colleges) | — | 22,000 | new |
| Competition & showcase | — | 20,000 | new |
| Recovery + reconfirm + gate/QR ops | — | 20,000 | new |
| Test reserve | — | 10,000 | new |
| **Total** | **2,74,000** | **3,00,000** | +26,000 |

The ₹3,00,000 total equals the revised approved cap. Nothing is stacked on top of last year's spend: new bets are funded by freeing ₹96,000 from digital and adding ₹26,000.

### 8.3 Scenario results [DERIVED from the model above]

| | Downside check | **Base** | Stretch |
|---|---|---|---|
| Channel attendees | 1,927 | 2,011 | 2,163 |
| Show-up fix | 29 | 59 | 125 |
| Warm-lead recovery | 19 | 42 | 90 |
| Waitlist promotion | 14 | 30 | 61 |
| Gate / QR fix | 9 | 18 | 32 |
| Competitions | 17 | 41 | 108 |
| New audiences | 17 | 54 | 153 |
| Walk-ins | 125 | 125 | 175 |
| **Total** | **2,157** | **2,380** | **2,906** |
| Cost per attendee | ₹139 | ₹126 | ₹103 |

**Base-case bridge from 2,050**

| Component | Attendees |
|---|---|
| Scale-up of Ambassadors, Partnerships, Community (₹41,000 extra) | +222 |
| Referrals (₹9,000 extra) | +65 |
| Digital cut (₹96,000 freed) | **−201** |
| *Net channel effect* | *+86* |
| Leak-plug (show-up + warm leads + waitlist + gate) | +150 |
| New audiences + competitions | +94 |
| **Base total** | **2,050 + 86 + 150 + 94 = 2,380** |

Per-channel base case: Ambassadors 390→466 (marginal ₹226/attendee), Partnerships 385→490 (₹178), Community 165→206 (₹212), Referrals 275→340 (₹150), Organic flat 195 (₹131), Paid 340→217 (₹350), Creators 175→97 (₹371).

### 8.4 Funnel by scenario (channel-driven; levers added at the verified stage)

| Stage | 2025 actual | Downside check | Base | Stretch |
|---|---|---|---|---|
| Identified (campaign) | 3,500 | 3,225 | 3,347 | 3,565 |
| Registered | 2,800 | 2,650 | 2,755 | 2,944 |
| Confirmed | 2,500 | 2,394 | 2,491 | 2,665 |
| Verified via channels | 1,925 | 1,927 | 2,011 | 2,163 |
| Levers + walk-ins | 125 | 230 | 369 | 743 |
| **Total** | **2,050** | **2,157** | **2,380** | **2,906** |
| Reported reach (non-unique) | 666k | 578k | 597k | 632k |

**The base plan does not need more top-of-funnel volume.** Identified leads and reported reach are *lower* than 2025, and the stretch needs only about 2% more identified leads, because the mix moves toward channels that convert and show up better. The growth comes from funnel quality and the leak fixes.

### 8.5 What the stretch (2,906) requires [ASSUMPTION]

**Stretch bridge from 2,050**

| Component | Attendees |
|---|---|
| Scale-up of Ambassadors, Partnerships, Community | +339 |
| Referrals | +100 |
| Digital cut | −201 |
| Leak-plug (show-up + warm leads + waitlist + gate) | +307 |
| New audiences + competitions | +261 |
| Walk-ins (on-site registration desk) | +50 |
| **Stretch total** | **2,050 + 339 + 100 − 201 + 307 + 261 + 50 = 2,906** |

Stretch per-channel attendees: Ambassadors 505, Partnerships 546, Community 228, Referrals 375, Organic 195, Paid 217, Creators 97. Marginal cost per attendee in the proven channels is ₹90–144, only about 25–36% above each channel's 2025 average cost per attendee, which implies almost linear returns.

**This is genuinely a stretch.** It needs all of the following at once:

1. Proven channels scale with β = 0.80. Their 2025 spend was observed at one level only, so this cannot be checked in advance; the cost-per-lead gates in section 12 test it weekly.
2. 40% of the 357 warm leads register, every waitlisted registrant is promoted (this needs spare venue capacity), and reconfirmation lifts Paid/Creator show-up by 10 pp.
3. Competitions and new audiences, which have no history, deliver about 260 attendees for ₹42,000 (about ₹161 each, somewhat above the proven channels' marginal cost).
4. An on-site registration desk lifts walk-ins from 125 to 175.

**If only the channel assumption holds** (β = 0.80, levers at base settings) the total is **2,539**. **If the levers hold but β is only 0.55**, the total is **2,742**. The stretch is therefore best read as "the plan if everything works", not a forecast.

---

## 9. Sensitivity and robustness

**Base total by elasticity** (rows: β for scaled-up channels; columns: β for cut channels):

| β up \ β down | 0.30 | 0.50 | 0.70 |
|---|---|---|---|
| 0.30 | 2,313 | 2,237 | 2,175 |
| 0.40 | 2,369 | 2,293 | 2,230 |
| **0.55** | 2,457 | **2,380** | 2,318 |
| 0.70 | 2,550 | 2,473 | 2,411 |
| 0.80 | 2,615 | 2,539 | 2,476 |

Reading it:

- Across the plausible grid the base total ranges **2,175–2,615**; every cell beats 2,050.
- **The rebalance alone is thin.** At β(up) = 0.40 the net channel effect is about zero (+2); the plan's gain then comes from the leak fixes and new bets. That is why scale-up is released in tranches (section 11).
- **The leak-plug and new-audience levers do not depend on the rebalance.** Holding spend at the 2025 allocation and applying the same levers gives about 2,306 before paying for them, confirming they have standalone value.
- **Stretch sensitivity:** with all stretch levers held, the total moves with β for scaled-up channels: β 0.55 → 2,742 · 0.65 → 2,806 · 0.70 → 2,839 · 0.75 → 2,872 · **0.80 → 2,906** · 0.85 → 2,941.
- Digital is cut by ₹96,000 for a loss of about 201 attendees (≈₹478 per attendee lost). If digital's true β is lower than 0.5 the cut costs less (β = 0.3 raises the base total by 77); if higher, it costs more (β = 0.7 lowers it by 62).

---

## 10. Prioritisation framework

**Weighted scoring (1–5 per criterion), my judgement [ASSUMPTION]:**

| Criterion | Weight | Meaning |
|---|---|---|
| Evidence in the dataset | 30% | How strongly last year's data supports it |
| Incremental attendees | 25% | Base-case contribution |
| Cost efficiency | 20% | Attendees per rupee at the margin |
| Feasibility / timeline | 15% | Can it be executed before the event |
| Independence | 10% | Low overlap and low dependence on other bets |

| Rank | Bet | Evidence | Impact | Cost-eff. | Feasible | Indep. | **Score** |
|---|---|---|---|---|---|---|---|
| 1 | Fix the leaks ("leak-plug": win back warm leads, reconfirm, waitlist, gate) | 4 | 4 | 5 | 4 | 3 | **4.10** |
| 2 | Back what already works ("proven-channel scale-up") | 4 | 5 | 4 | 3 | 3 | **4.00** |
| 3 | Pay referral rewards only when the friend checks in | 3 | 2 | 5 | 4 | 2 | **3.20** |
| 4 | Make digital pay for itself: cut paid ads and creators to a tracked minimum ("digital: cut, contain, track") | 4 | 1 | 2 | 5 | 2 | **2.80** |
| 5 | Reach new audiences and run competitions | 1 | 3 | 3 | 2 | 3 | **2.25** |

Impact is scored on one scale from the base-case contribution: 5 for +200 or more, 4 for +125 to +199, 3 for +75 to +124, 2 for +25 to +74, 1 for under +25 or negative. Bet 4 scores 1 because it loses about 201 attendees; it stays in the plan as the funding move that frees ₹96,000 for the other bets.

**Double down:** 1 and 2. **Contain:** 4. **Test small, scale only on proof:** 5.

**Overlap handling.** Contributions are not additive. A referred friend, a warm-lead recovery and a competition supporter can be the same person. A 10–15% haircut is applied to the non-channel levers, and attendees are counted once by `person_id`. In the product, attribution is first-touch, as in the dataset.

---

## 11. The five bets

**Slide 2 in full** (the slide shows a short version of each cell; extra verified attendees are against last year's 2,050; base / stretch):

| # | What we will do | Budget | Extra attendees | Who and when | How we will test it · what we will watch |
|---|---|---|---|---|---|
| 1 | Win back warm leads, remind registered people and fix the gate. | ₹20k (new) | +150 / +307 | CRM owner, gate lead · 12 weeks out to the event | Pilot with 100 leads first. Watch: leads won back, show-up rate. |
| 2 | Spend more on ambassadors, college partnerships and community groups. | ₹144k (+₹41k vs 2025) | +222 / +339 | Partnerships lead, ambassadors · 12 weeks out; released 50/30/20 | Compare colleges with and without ambassadors. Watch: cost per lead, show-up rate. |
| 3 | Pay referral rewards only after the friend checks in. | ₹28k (+₹9k vs 2025) | +65 / +100 | Referral owner · 8 weeks out to the event | Compare group and individual rewards. Watch: referred friends who check in. |
| 4 | Make digital pay for itself: cut paid ads and creators from ₹152k to ₹56k. | ₹56k (−₹96k vs 2025) | −201 / −201; frees ₹96k for other bets | Digital owner · 10 weeks out to 1 week out | Judge each ad after 30 sign-ups. Watch: expected cost per attendee. |
| 5 | Reach new audiences (Pune, alumni) with competitions. | ₹42k (new) | +94 / +261 | Events lead, jury · entries 10 to 5 weeks out | Track each audience separately. Watch: competition entries, check-ins. |

The budget column is the full planned spend; the change against 2025 is in brackets, so bet 2's +222 attendees come from its extra ₹41k, not from all ₹144k.

We will put most effort into bets 1 and 2, keep bet 4 small, and test bet 5 on a small scale. We rejected a ₹100 coupon for everyone, untargeted paid ads, paying creators per view, and a large prize pool. Each bet is ranked on evidence, impact, cost, ease and independence, with a 10 to 15 percent allowance for overlap. Budgets sum to ₹290k with a ₹10k reserve, total ₹3,00,000. Cutting paid ads and creators loses about 201 attendees but frees ₹96k that pays for the other bets. The stretch gain for bet 1 leaves out a further 50 attendees from an on-site sign-up desk. The sections below give the detail for each bet.

### Bet 1 — Fix the leaks (called "leak-plug" in the tables; rank 1) · ₹20,000 · base +150 attendees

**Concept.** Convert people we already paid to reach, using targeted rather than blanket tactics.

| Component | What | Evidence |
|---|---|---|
| Warm-lead recovery | WhatsApp/SMS/email plus personal follow-up to the 357 leads with intent signals, starting with the 115 who started registration | 700 never registered; 357 warm [DATA] |
| Channel-targeted reconfirmation | Reconfirmation message + schedule + directions + QR pass at T-14, T-7, T-1 for **Paid and Creator** registrants (show-up ~59–60%). Lighter touch elsewhere | 62% of no-shows [DATA] |
| Waitlist promotion | Promote the 88-type waitlist where capacity allows, with a hard cut-off | 88 never attended [DATA]; reason unknown |
| Gate fix | QR scanning at all lanes, resolve denied/pending cases on the spot, manual check-in as fallback only | 50 denied, 30 pending [DATA] |

**Budget [ASSUMPTION, indicative]:** messaging ₹6,000 · QR + gate ops ₹8,000 · warm-lead outreach ₹4,000 · CRM/analytics ₹2,000.
**Resources:** one CRM/communications owner, gate operations lead.
**Timeline:** build T-12 to T-8; run warm-lead recovery T-8 to T-2; reconfirmation T-14 to T-1; gate fix on event days.
**Test:** warm-lead pilot on 100 leads in weeks 1–2 (channel comparison WhatsApp vs email). Reconfirmation is shipped by default and measured against the 59% segment baseline with staggered rollout by college cohort.
**KPIs:** warm-lead registration rate · reconfirmation response rate · Paid/Creator show-up rate · waitlist-to-attendance · denied/pending gate events.
**No blanket ₹100 coupon.** The numbers do not support it. 2,500 confirmed × ₹100 × ~77% redemption ≈ ₹1.9L, far above any budget, and a 2-pp lift cannot be detected (section 12).

### Bet 2 — Back what already works (ambassadors, partnerships, community; rank 2) · ₹144,000 · base +222 attendees

**Concept.** Put money where last year's cost and show-up were best: Ambassadors (₹58k), Partnerships (₹48k), Community (₹24k), Organic (₹14k, flat).
**Evidence:** ₹81–108 CPVEA and 81–92% show-up [DATA]. Marginal cost in the model is ₹131–226, still well below digital.
**Execution:** 20–30 colleges (the 2025 data does not give a count), 2–3 ambassadors per priority college, unique links, college leaderboard.
**Tranches:** release 50% at T-12, 30% at T-8, 20% at T-5. Each release is gated on the thresholds in section 12.
**Timeline:** T-12 to T-1.
**Test:** randomly assign colleges to "partnership only" vs "partnership + ambassadors" (stepped rollout, wave 2 starts at T-9) and compare leads per college.
**KPIs:** active colleges, active ambassadors, cost per lead, registration rate, show-up per college.

### Bet 3 — Pay referral rewards only when the friend checks in (rank 3) · ₹28,000 · base +65 attendees

**Concept.** Unique referral links for every registrant. Rewards (group and individual) pay out only when the referred friend is **verified at the gate**, not at registration.
**Evidence:** ₹69 CPVEA and 86% show-up [DATA]. **Caveat:** referrals draw on people another channel created, and the referrer's acquisition cost sits in that other channel. 2025's ₹69 therefore understates the true cost, and the channel cannot scale linearly [ASSUMPTION].
**Timeline:** T-8 to event days.
**Test:** randomise referrers to group rewards vs individual rewards.
**KPIs:** referred registrations, referred check-ins per referrer, cost per referred attendee.

### Bet 4 — Make digital pay for itself (rank 4) · ₹56,000 · base −201 attendees vs 2025 channel level, frees ₹96,000

**Concept.** Reduce Paid Social (₹93k→₹38k) and Creators (₹59k→₹18k) to retargeting and the best creators only, all with trackable links and a pause rule.
**Evidence:** ₹274–337 CPVEA, 59–60% show-up, 62% of no-shows, Paid cost per lead +44% Feb→Mar [DATA].
**Rejected within this bet:** impression-based creator pay; untargeted paid reach; any spend after T-5 days.
**Timeline:** T-10 to T-1.
**Test:** compare creator and creative variants through unique links, with a minimum sample of 30 confirmed registrations before judging.
**KPIs:** cost per confirmed registration, expected CPVEA = cost per confirmed ÷ segment show-up (59%), show-up per creative.

### Bet 5 — Reach new audiences and run competitions (rank 5) · ₹42,000 · base +94 attendees

**Concept.** (a) Pune students, alumni and new colleges via partner outreach (₹22k). (b) Short-film, photography, dance, music and gaming competitions with a live showcase and finalist promo kits (₹20k).
**Evidence:** **none in the dataset.** This is a test. Haircut hardest (base contribution 94 vs 261 under the stretch case and 34 under the downside check).
**Budget [ASSUMPTION, indicative]:** Pune/alumni outreach ₹12k + new colleges ₹10k; prizes ₹8k + jury/logistics ₹6k + promo ₹4k + platform ₹2k.
**Timeline:** submissions open T-10, close T-5, finals on event days.
**Test:** compare categories by submissions, finalists' supporter registrations and eventual check-ins.
**KPIs:** submissions, finalists, supporter registrations per finalist, verified attendance per category.

### Ideas considered and rejected

| Idea | Why not |
|---|---|
| Blanket ₹100 activity coupon for all confirmed | ~₹1.9L cost at ~77% redemption; any effect below ~4.7 pp is statistically invisible; email reminders show no link to attendance in the data |
| Broad untargeted paid ads | ₹274 CPVEA and 59% show-up last year |
| Paying creators for impressions or views | Impressions are not people; Creators cost ₹337 per verified attendee |
| Referral rewards on registration | Rewards would be paid for the 41% of Paid-style leads who never show up |
| Large headliner / prize pool | No historical evidence, high fixed cost, cannot be tested early |
| Buying attendance via ticket discounts | Inflates registrations, not verified attendance |

---

## 12. Experiments, thresholds and adaptation (Slide 3)

**All thresholds are proposed management rules [ASSUMPTION], anchored on 2025 values.**

### 12.1 Thresholds

**Slide 3 in full** (the slide shows a short version; the detailed table below adds minimum sample sizes and anchors):

| Part of the plan | What we measure | Keep scaling if | Change if | Stop or escalate if |
|---|---|---|---|---|
| Fix the leaks: warm leads | Share of warm leads who then register | 15% or more | 8% to 15% | Below 8% |
| Fix the leaks: show-up | Forecast show-up rate of paid and creator sign-ups | 68% or more | 62% to 68% | Below 62%: escalate, not stop (2025 was 59%) |
| Back what already works | Cost per lead, measured every week | ₹90 or less | ₹90 to ₹140 | Above ₹140 two weeks in a row |
| Pay referral rewards at check-in | Cost per referred friend who attends | ₹100 or less | ₹100 to ₹150 | Above ₹150 |
| Make digital pay for itself | Expected cost per attendee | ₹150 or less | ₹150 to ₹250 | Above ₹250 |
| Reach new audiences | Competition entries five weeks before the event | 250 or more | 150 to 250 | Below 150 |

When a rule signals trouble, we move money to the best channel at the weekly review. We release spend in three parts (50%, 30% and 20%) and hold back the next part until cost per lead recovers. We never spend more than ₹3,00,000, and the ₹10k reserve needs approval. These are proposed rules based on 2025 data; show-up gains are compared with last year's level, not proven. The competition and new-audience rules have no past data and are assumptions. The Growth Center app (section 16) shows each of these signals and flags the ones that turn red.

**Detailed table:**

| Bet / KPI | Scale | Change / investigate | Stop / pause | Anchor |
|---|---|---|---|---|
| Proven channels: cost per lead (min 25 leads/week) | ≤ ₹90 (~1.3× 2025: Partnerships ₹62, Community ₹64, Ambassadors ₹70) | ₹90–140 | > ₹140 for 2 consecutive weeks → hold the next tranche | 2025 cost per lead |
| Proven channels: registration / identified | ≥ 85% | 75–85% | < 75% | 86.7–90% in 2025 |
| Warm-lead recovery: registered of those contacted | ≥ 15% by T-4 | 8–15% | < 8% → stop manual follow-up | 357 warm; 20% base assumption |
| Paid/Creator show-up (final forecast) | ≥ 68% | 62–68% | < 62% → add targeted measure | 59.2% in 2025 |
| Reconfirmation response rate | Baseline set in weeks 1–2; no 2025 baseline exists | | | Not in data |
| Referrals: cost per referred attendee | ≤ ₹100 | ₹100–150 | > ₹150 | 2025 ₹69 plus attribution caveat |
| Digital: expected CPVEA (after 30 confirmed) | ≤ ₹150 | ₹150–250 | > ₹250 | 2025 ₹274–337 |
| Competitions: submissions by T-5 | ≥ 250 | 150–250 | < 150 | No history — pure assumption |
| New audiences: cost per confirmed registration | ≤ ₹250 | ₹250–450 | > ₹450 | No history |
| Overall CPVEA forecast | ≤ ₹126 | ₹126–150 | > ₹150 after adequate sample | Plan ₹126 / 2025 ₹134–142 |

### 12.2 Experiment power

| Design | Sample | Minimum detectable effect (80% power, α 0.05) |
|---|---|---|
| Show-up lift, all confirmed split 50/50 | 1,250 / arm | **4.7 pp** |
| Show-up lift, Paid/Creator segment only (~590 confirmed, 50/50) | 295 / arm | **11.3 pp** |
| Same segment with 15% holdout | ~89 | **20.6 pp** |

A "≥2 pp" success criterion cannot be measured at these sample sizes. For the same reason, **show-up fixes are rolled out by default and tracked against baseline and staggered cohorts rather than proven by a clean experiment.** The decisions that remain properly testable are channel-level and creative-level comparisons.

### 12.3 Adaptation rules

- Weekly growth review; daily in the final two weeks and on event days.
- **Budget guardrail:** never exceed ₹3,00,000. Test reserve (₹10,000) is released only by explicit review.
- **Tranche and reserve release:** tranche 3 (20% of scale-up spend) and the test reserve are released only if (1) ≥2 proven channels are at ≤ 1.3× 2025 cost per lead, (2) confirmed registrations are on pace for ≥ the base case, and (3) venue capacity is confirmed ≥ 2,100/day.
- **Capacity-triggered rules:** if forecast Day-1 external visitors exceed 90% of the confirmed safe capacity, stop waitlist promotion and shift spend to reconfirmation.
- **Overbooking forecast:** forecast attendees = Σ over channels of confirmed × that channel's show-up rate (2025 rate until live data replaces it) + walk-ins (125; 175 if the on-site desk is live).

### 12.4 Worked adaptive example

Registrations are on target but the Paid/Creator show-up forecast falls below 62%:

1. Dashboard flags the show-up bottleneck by channel.
2. The AI analyst compares reconfirmation response by channel and registration age.
3. It recommends a targeted measure (earlier reconfirmation, then a small capped incentive limited to that segment) and proposes tasks with owners.
4. A manager confirms; tasks are created and tracked.
5. QR check-in data updates show-up and incremental cost.
6. The team scales or stops the measure by threshold.

---

## 13. Dashboard and AI analyst: how they serve the plan

(Detailed implementation is in Part 2, section 16.)

| View | Decisions it supports |
|---|---|
| Funnel (reach → identified → registered → confirmed → verified) with plan vs actual | Where the bottleneck is |
| Channel table (cost per lead, per registration, per verified attendee, show-up) | Scale / change / stop per channel |
| Budget tracker with tranche gates | Release or hold spend |
| Forecast (confirmed × channel show-up + walk-ins) vs scenario targets | Are we tracking to Base or Stretch |
| Leak monitor (warm leads, waitlist, cancelled, gate denials) | Where free attendees are |
| Experiments and thresholds with scale/change/stop status | Evidence-based decisions |
| Tasks, owners, deadlines, status linked to insights | Insight-to-action |

---

## 14. Assumptions register

| # | Assumption | Value | Type | Risk if wrong | How it is validated |
|---|---|---|---|---|---|
| A1 | Spend elasticity, scaled-up channels | β = 0.40 / 0.55 / 0.80 | Assumption | Rebalance gain falls to ~0 at β = 0.40; stretch drops to 2,742 at β = 0.55 | Weekly cost-per-lead gates |
| A2 | Spend elasticity, cut channels | β = 0.50 | Assumption | Cut loses 180–220 attendees | Track Paid/Creator leads after the cut |
| A3 | Per-channel conversion rates stay at 2025 values | Same | Assumption | New colleges may convert differently | Weekly funnel by channel |
| A4 | Show-up uplift from reconfirmation | +3 / +5 / +10 pp (Paid+Creators) | Assumption | Effect smaller | Compare with baseline; segment too small for a clean test |
| A5 | Warm-lead recovery rate | 10 / 20 / 40% | Assumption | Fewer registrations | 100-lead pilot |
| A6 | Waitlist promotion | 25 / 50 / 100% | Assumption | Capacity may have been the reason they were waitlisted | Confirm venue capacity first |
| A7 | Competitions + new audiences | 34 / 94 / 261 attendees | Assumption | No historical data | Category-level tracking; small budget |
| A8 | Overlap between levers | 10–15% | Assumption | Greater overlap lowers the total | Count by `person_id` |
| A9 | Walk-ins | 125 / 125 / 175 | Assumption (stretch) | The on-site desk may not add 50 | Track on-site registrations |
| A10 | Venue capacity and gate throughput | ≥2,100/day; ≥700/hour | Assumption | Cap on stretch | Confirm before scaling |

---

## 15. Sources

- University of Mumbai — Britannica: https://www.britannica.com/topic/University-of-Mumbai (more than 700 affiliated institutions as of 2024, across Palghar, Raigad, Ratnagiri, Sindhudurg and Thane)
- University of Mumbai — HRDC: https://hrdc.mu.ac.in/university.html (792 affiliated colleges)
- University of Mumbai — Times Higher Education: https://resouces-cms.prd.timeshighereducation.com/world-university-rankings/university-mumbai (more than 700,000 students, around 800 affiliates)
- University of Mumbai — Wikipedia: https://en.wikipedia.com/wiki/Bombay_University (over 549,000 students; dated figure)
- Pune–Mumbai travel — Rome2rio: https://www.rome2rio.com/Train/Pune/Mumbai (fastest train 2h43m)
- Pune–Mumbai distance — Savaari: https://www.savaari.com/blog/pune-to-mumbai-distance/ (~151 km, ~2h55m by expressway)

The university enrolment and college counts differ between sources and years; I use them only as plausibility context. They do not enter any calculation.

---

## 16. Part 2 (Part B) — Growth Center

**Live app:** https://risa-growth-center-mauve.vercel.app · **Code:** https://github.com/DevanshuJhaGit/risa-growth-center · **Slides:** `slides/` (PDF and editable PPTX)

A working command center for CampusFest 2025: analytics dashboard, campaign and task manager, and an embedded AI analyst. It runs on the same cleaned dataset as this strategy, so its numbers match the slides: 3,625 identified, 2,800 registered, 2,500 confirmed, 2,050 verified attendees, 77.0% show-up, ₹274,000 spend, ₹133.66 per verified attendee (checked by automated tests).

### 16.1 What it does, mapped to the brief

| Brief | In the app |
|---|---|
| 1. Measure | Overview: funnel with stage conversion, KPIs, target vs actual (using the targets version in force on the chosen date), budget use. **As-of slider** recomputes every number as it stood at the end of that day (IST) with no future data. Plan tab: **projected outcome at the event** from the recent registration run-rate (low / base / high), compared with the goal and the Part 1 scenarios, with editable show-up and walk-in assumptions. |
| 2. Diagnose | Channels: spend, volume, show-up, cost per lead, cost per verified attendee, and a scale / change / stop verdict per campaign using the Part 1 thresholds (the applied rule is shown). Bottleneck callout. Leaks: five recoverable pools (warm never-registered leads excluding opt-outs, waitlisted, cancelled, interested-never-confirmed, gate-denied). **Trend and drivers:** weekly cumulative funnel and new registrations by channel, with a note on which channels moved most versus the previous period (association only). |
| 3. Decide | Verdicts per channel, Plan what-if (move budget between campaigns, estimate net verified attendees as a range using the Part 1 power-law model), and one-click tasks from any channel or leak pool. |
| 4. Manage execution | **Campaigns:** edit each campaign's owner, status (active / paused / stopped), how it is judged (proven, digital or referral rule) and planned budget, with planned-versus-spent bars and an over-allocation warning against the budget in force; add new campaigns (for example a Part 1 bet) and log spend against them. **Tasks:** create, edit (title, notes, owner, deadline, status) and delete; overdue tasks are flagged at the chosen date. Quick tasks from a channel or leak pool go to the owner of the campaign holding most of that pool, with a deadline that respects the event date. **Data changes:** add spend entries, change a registration status, record a check-in. Everything is saved as an overlay on the original data and flows into every metric, chart and analyst answer. Change log. **Reset to original dataset** restores everything; the original data is never modified and is downloadable. |
| Constraints | **Settings:** the scale / change / stop thresholds for each rule group and the budget cap are editable and saved. Verdicts, budget figures and the analyst's instructions all use the values in force, so changing a constraint changes the recommendations immediately. **Restore Part A defaults** is one click. |
| 5. AI analyst | Docked on every page (details below). |

### 16.2 AI analyst

Gemini (via the Gemini API) with function calling over deterministic tools. The model never sees raw tables and does not do arithmetic. Tools: `get_snapshot`, `get_overview`, `get_channels`, `get_leaks`, `get_trend`, `get_outlook`, `get_anonymous_marketing`, `get_definitions`, `list_tasks`, `run_projection`, `calculate`, `data_coverage`, `propose_task`, `propose_task_update`, `propose_campaign_update`. Its instructions are rebuilt on every request from the live campaigns, owners, thresholds and budget, so they follow any change made in Campaigns or Settings.

- **Grounded:** every figure must come from a tool result; the as-of date is stated; a post-check flags any number in the answer that cannot be traced to tool output.
- **Analyse and diagnose:** compares channels, finds the bottleneck (e.g. Paid Social 58.6% and Creator Partners 60.3% show-up versus 81 to 92% elsewhere), separates evidence from assumption, and labels any cause not in the data as a possible reason.
- **Recommend:** applies the Part 1 thresholds; low-regret fixes (reconfirmation, reminders, gate fixes, waitlist promotion) come before budget cuts; recommendations are framed for the next edition when the chosen date is after the event.
- **Execute with confirmation:** it can draft a new task, a change to an existing task (for example mark done or move a deadline) or a campaign change (pause, stop, re-budget, reassign). Each draft appears as a card and is applied only when the user presses **Confirm**; the model has no write tool, and confirmed changes are logged as "confirmed AI proposal".
- **Follow-ups:** conversation history is kept ("And what about Creators?") and survives a page refresh in the same browser.
- **Uncertainty:** before answering about data that may not exist, it calls `data_coverage`. For revenue, college, demographics, feedback, creative-level results or contact details it says the data cannot answer and offers the closest available metric.
- **Safety:** text in tool results is treated as data, not instructions; there is no tool that deletes or edits data.
- **Self-correction:** before replying, the server checks the answer. If the user asked what to do and no task was drafted, or the answer contains a figure that is not in any tool result, the draft goes back to the model once with the specific rule it broke. In live testing this fixed a recomputed show-up rate (73.1%, verified ÷ registered) back to the defined 77% and added the missing task draft.
- **Reliability:** uses the fast `gemini-flash-lite-latest` first, retries an overloaded model once, then rotates through fallback models within a 52-second budget. If Gemini is unavailable it returns a rule-based summary from the same data and says why (no key configured, or model unavailable).

**One complete workflow (demonstrated in the app):** ask "Why is show-up low, and what should we do?" → the analyst reads the snapshot and shows Paid Social and Creator Partners as the no-show pools → proposes a reconfirmation task (owner, deadline, campaign, supporting numbers) → the user confirms → the task appears under Execution and in the change log → ask a follow-up or run a budget what-if.

### 16.3 Stack

Next.js 15 (App Router, TypeScript) on Vercel; Neon Postgres (`@neondatabase/serverless`) for tasks, data edits, campaign plans, settings, change log and reset time; Gemini API over REST; no UI library (CSS and SVG charts, `lucide-react` icons). The interface follows the typography and layout of my earlier case deck (Palatino headings, Segoe UI body) in RISA Labs' brand colours (blue `#0F5BFF`, ink `#0A0A0A`). The metrics engine (`lib/engine.ts`) is a pure function of (cleaned data, edits, as-of date) and feeds the dashboard, the API and the chatbot tools. The cleaned original dataset is in `data/seed.json` (built by `scripts/build_seed.py` from the provided workbook with the rules in section 3).

### 16.4 Data rules applied on import and in the engine

Exact duplicate IDs removed (registration history 5,911 to 5,907, check-ins 3,390 to 3,370, daily marketing 483 to 481; duplicates verified identical). Registration status is the latest version by effective time. Verified attendee is admitted and verified, once per person, external only (internal, staff and test records excluded). Spend is the net ledger including credit rows. Attribution is single-touch by first campaign; walk-ins have no campaign. Anonymous daily marketing (impressions, clicks, sessions, form starts) is never merged with identified people. Rows where sessions exceed clicks are flagged in the Data and audit tab, not hidden.

### 16.5 Setup

```
git clone https://github.com/DevanshuJhaGit/risa-growth-center && cd risa-growth-center
npm install
cp .env.example .env.local     # set GEMINI_API_KEY; optional DATABASE_URL and GEMINI_MODEL
npm run dev                    # http://localhost:3000
npm test                       # automated checks of the engine
```
Deploy: push to GitHub, import in Vercel, add Neon from Vercel Storage (sets `DATABASE_URL`), add `GEMINI_API_KEY`, redeploy. Without `DATABASE_URL` the app runs in a clearly labelled demo mode (changes held in server memory). Without a Gemini key the chat falls back to the rule-based summary.

### 16.6 Testing

- **Automated (44 checks, `npm test`):** the engine reproduces the Part 1 numbers (identified, registered, confirmed, verified, show-up, no-shows, spend, cost per attendee, per-channel cost, leak pools); pre-event as-of dates give zero verified attendees and null show-up; an added spend entry changes totals; trend rows never extend past the as-of date and weekly deltas sum to the totals; the projection is not applicable after the event, its range is ordered, and a lower show-up assumption lowers verified attendees. Added for the management features: the default verdicts per channel; a tighter referral threshold flips Student Referrals to stop and a looser digital threshold flips Paid Social to scale, with the rule text following the settings; a budget cap overrides the dataset budget; planned budgets, rule-group overrides and stopped campaigns are reflected; a campaign created in the app carries its spend; leak splits by campaign sum to each pool; a check-in edit adds one attendee and is ignored for internal registrations; default task deadlines stay before the event pre-event. `npx tsx tests/tools.ts` exercises the chatbot tools, including rejected proposals.
- **Manual:** every API flow (settings validation and save, campaign create and update, spend on a new campaign, task create, edit and validation, reset) was exercised against a running server, and each view was checked at desktop and phone widths. On the live app: a diagnosis question followed by confirming a drafted task and seeing it in Execution; a follow-up question; an unanswerable question (revenue per attendee), which the analyst declines and redirects; a budget-shift what-if returned as a range.
- **Checked at engine level only:** the `get_trend` and `get_outlook` chatbot tools (the underlying functions are tested; chat wording on these two was not separately reviewed).

### 16.7 Known limitations of the build

- One shared workspace with no login: anyone with the link can edit; use Reset. A per-visitor sandbox was considered and cut for time.
- Synthetic single-event data; no revenue, college, demographics, feedback or contact details, so the analyst will say it cannot answer those.
- Thresholds and projections are proposals from 2025 data (association, not proven causal effects). The outlook is a run-rate extrapolation with an assumed show-up rate; its low case assumes sign-ups slow near the event, which is an assumption, not derived from the data.
- Free tiers: Gemini can be slow or overloaded, in which case the chat shows a rule-based summary and a note; the first request after idle may be slower while Neon wakes.
- The grounding check flags untraceable numbers but cannot catch a wrong claim built from correct numbers; answers should be read with the evidence line shown under each reply.
- Edits are limited to 15 Jan to 20 Apr 2025, and check-in edits to the two event days.
- Planned budgets and campaign statuses are plans entered in the app, not 2025 data; a campaign created in the app has no people data, so it is judged on spend only until it has leads.
- Chat history is stored only in the visitor's browser; the server keeps none.

---

## 17. Known limitations

1. **The data is synthetic and covers one event.** Nothing here is evidence about real Mumbai students.
2. **Spend response is assumed, not estimated.** Each channel is observed at one spend level. The β values are judgement, bounded by the sensitivity table.
3. **Single-touch attribution.** No attendee touched more than one campaign, so cross-channel influence (for example referrals depending on paid reach) is invisible.
4. **No control groups.** Show-up drivers are correlations. The channel effect is strong, but causality is untested.
5. **Spend is posted in lumps,** so weekly cost per lead is noisy. I use monthly figures for trends.
6. **Waitlist reason, venue capacity and concurrent occupancy are unknown.** Capacity is stated as a requirement, not computed.
7. **Competitions and new audiences have no history.** Their contribution is the least reliable part of the plan.
8. **Experiments cannot prove small effects** (section 12.2).
9. **City-specific facts** come from external sources, not the dataset, and were not independently verified beyond the cited pages.
10. **Budget line items inside bets are indicative.** Only the bet-level totals and the ₹3L cap are firm.

---

## 18. Reproducing the numbers (Part 1)

```bash
pip install pandas openpyxl numpy
python3 analysis/part_a_analysis.py path/to/Attendee_Dataset.xlsx > analysis/analysis_output.txt
```

The script applies the section 3 cleaning rules, prints every table quoted above, and contains an `ASSUMPTIONS` block (budget allocation and scenario parameters) that can be edited to re-run the model. `Attendee_Dataset.xlsx` is the file supplied with the assignment and is not modified.

**Repository contents**

| Path | What it is |
|---|---|
| `README.md` | This document |
| `analysis/part_a_analysis.py`, `analysis/analysis_output.txt` | Part 1 analysis script and its full output |
| `slides/` | The three-slide strategy as PDF (submission) and editable PPTX |
| `app/`, `components/`, `lib/`, `data/`, `public/`, `scripts/`, `tests/` | Part 2 Growth Center (section 16) |
| `.env.example` | Environment variables the app needs (no secrets are committed) |

---

## 19. Tools used

- **Part 1 analysis:** Python 3 with pandas, numpy and openpyxl (`analysis/part_a_analysis.py`); web search for the city and travel context in section 15; a three-slide deck in PowerPoint (Palatino Linotype headings, Segoe UI body, RISA brand colours), exported to PDF.
- **Part 2 app:** Next.js 15 and TypeScript, Neon Postgres, Vercel for hosting, GitHub for source, and the Gemini API for the analyst (details in section 16.3).
- **AI assistance:** I used Claude (Anthropic) to help with the data audit, the model, the code, the interface and slide design, and the drafting of this document and the app. I reviewed the numbers and decisions, and every calculation in this README can be reproduced with the script in section 18. The analyst inside the app uses Gemini.
