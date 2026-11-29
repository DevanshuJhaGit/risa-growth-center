// Pure metrics engine: compute(seed, edits, asOfDate) -> metrics. No I/O, no randomness.
// All timestamps are naive IST strings "YYYY-MM-DD HH:MM:SS" so lexicographic compare == chronological.

export type RuleGroup = "proven" | "digital" | "referral";
export type CampaignStatus = "active" | "paused" | "stopped";
export type Campaign = {
  id: string; name: string; channel: string; owner: string; start: string; end: string;
  // Plan fields managed in the app (not in the original dataset).
  status?: CampaignStatus; plannedBudget?: number | null; ruleGroup?: RuleGroup; notes?: string; custom?: boolean;
};
export type Range = { scale: number; change: number };
export type Settings = {
  budgetCap: number | null; // null: use the marketing budget of the dataset target version in force
  provenCpl: Range; digitalCpvea: Range; digitalShowUp: Range; referralCpvea: Range;
};
// Part A thresholds (slide 3). Cost ranges: <= scale, <= change, else stop. Show-up (%): >= scale, >= change, else stop.
export const DEFAULT_SETTINGS: Settings = {
  budgetCap: null,
  provenCpl: { scale: 90, change: 140 }, digitalCpvea: { scale: 150, change: 250 },
  digitalShowUp: { scale: 68, change: 62 }, referralCpvea: { scale: 100, change: 150 },
};
export const defaultRuleGroup = (id: string): RuleGroup => (id === "C02" || id === "C03" ? "digital" : id === "C05" ? "referral" : "proven");

export type Seed = {
  event: { name: string; start: string; end: string; historyEnd: string };
  rawCounts: Record<string, [number, number]>;
  campaigns: Campaign[];
  targets: { at: string; identified: number; registrations: number; visitors: number; budget: number; version: string }[];
  people: [string, string, string, string, string | null][]; // id,type,firstSeen,source,campaign
  regs: [string, string, string, string][]; // regId, person, campaign, registeredAt
  hist: [string, string, string][]; // regId,status,effectiveAt
  checkins: [string, string | null, string | null, string, string, string][]; // person,reg,campaign,at,result,verification
  daily: [string, string, number, number, number, number, number, number][]; // campaign,date,impr,clicks,reach,sessions,starts,spend
  interactions: [string, string, string][]; // person,at,type
};

export type Edit =
  | { id: number; type: "spend"; campaign: string; date: string; amount: number; note?: string }
  | { id: number; type: "reg_status"; registrationId: string; status: "interested" | "confirmed" | "waitlisted" | "cancelled"; at: string }
  | { id: number; type: "checkin"; registrationId: string; at: string; result: "admitted" | "denied" };

export const cutoff = (d: string) => `${d} 23:59:59`;
const pct = (a: number, b: number) => (b > 0 ? a / b : null);
const round = (n: number | null, d = 1) => (n === null ? null : Math.round(n * 10 ** d) / 10 ** d);

export type Verdict = "scale" | "hold" | "change" | "stop" | "insufficient";
const rank: Record<Verdict, number> = { scale: 0, hold: 1, change: 2, stop: 3, insufficient: -1 };
const worse = (a: Verdict, b: Verdict) => (rank[a] >= rank[b] ? a : b);

// Lower-is-better cost rules and higher-is-better show-up rules; limits come from Settings.
function costVerdict(v: number | null, r: Range): Verdict {
  if (v === null) return "insufficient";
  return v <= r.scale ? "scale" : v <= r.change ? "change" : "stop";
}
function showVerdict(v: number | null, r: Range): Verdict {
  if (v === null) return "insufficient";
  return v * 100 >= r.scale ? "scale" : v * 100 >= r.change ? "change" : "stop";
}
const rs = (n: number) => "₹" + n.toLocaleString("en-IN");

export function compute(seed: Seed, edits: Edit[], asOfDate: string, settings: Settings = DEFAULT_SETTINGS) {
  const cut = cutoff(asOfDate);
  const preEvent = cut < seed.event.start;

  const person = new Map(seed.people.map((p) => [p[0], p]));
  const isExt = (id: string) => person.get(id)?.[1] === "external";
  const regInfo = new Map(seed.regs.map((r) => [r[0], r]));

  // ---- identified (external, first seen by cutoff)
  const identified = seed.people.filter((p) => p[1] === "external" && p[2] <= cut);
  const identCampaign = identified.filter((p) => p[3] === "campaign");
  const walkinsSeen = identified.filter((p) => p[3] === "walk_in");

  // ---- registrations & latest status as-of (history + overlay edits)
  const events = new Map<string, [string, string][]>();
  for (const [rid, st, at] of seed.hist) if (at <= cut) (events.get(rid) ?? events.set(rid, []).get(rid)!).push([at, st]);
  for (const e of edits) if (e.type === "reg_status" && e.at <= cut) (events.get(e.registrationId) ?? events.set(e.registrationId, []).get(e.registrationId)!).push([e.at, e.status]);
  const latest = new Map<string, string>();
  for (const [rid, arr] of events) {
    let best = arr[0];
    for (const x of arr) if (x[0] >= best[0]) best = x; // stable: later (or equal, later-in-list) wins
    latest.set(rid, best[1]);
  }
  const regs = seed.regs.filter((r) => isExt(r[1]) && r[3] <= cut);
  const statusOf = (rid: string) => latest.get(rid) ?? "interested";

  // ---- verified attendees: admitted AND verified, once per person, external only
  const verifiedPeople = new Map<string, string | null>(); // person -> campaign (null for walk-in)
  const denied = new Set<string>();
  let pendingGate = 0;
  for (const [pid, rid, camp, at, result, ver] of seed.checkins) {
    if (at > cut || !isExt(pid)) continue;
    if (result === "admitted" && ver === "verified") verifiedPeople.set(pid, rid ? person.get(pid)?.[4] ?? camp : null);
    else if (result === "denied") denied.add(pid);
    else if (result === "pending") pendingGate++;
  }
  for (const e of edits) {
    if (e.type !== "checkin" || e.at > cut) continue;
    const r = regInfo.get(e.registrationId);
    if (!r || !isExt(r[1])) continue;
    if (e.result === "admitted") verifiedPeople.set(r[1], person.get(r[1])?.[4] ?? r[2]);
  }
  const verifiedReg = [...verifiedPeople.entries()].filter(([, c]) => c !== null);
  const verifiedWalk = verifiedPeople.size - verifiedReg.length;

  // ---- spend (net ledger incl. credits) as-of
  const spendBy: Record<string, number> = {};
  for (const [c, d, , , , , , s] of seed.daily) if (d <= asOfDate) spendBy[c] = (spendBy[c] ?? 0) + s;
  for (const e of edits) if (e.type === "spend" && e.date <= asOfDate) spendBy[e.campaign] = (spendBy[e.campaign] ?? 0) + e.amount;
  const spend = Object.values(spendBy).reduce((a, b) => a + b, 0);

  // ---- counts
  const registered = regs.length;
  const confirmedRegs = regs.filter((r) => statusOf(r[0]) === "confirmed");
  const confirmed = confirmedRegs.length;
  const verifiedTotal = verifiedPeople.size;
  const showUp = preEvent ? null : pct(verifiedReg.length, confirmed);
  const noShows = preEvent ? null : confirmed - verifiedReg.length;

  // ---- targets in force
  const tgt = [...seed.targets].filter((t) => t.at <= cut).pop() ?? seed.targets[0];

  // ---- channels
  const channels = seed.campaigns.map((c) => {
    const ident = identCampaign.filter((p) => p[4] === c.id).length;
    const cr = regs.filter((r) => person.get(r[1])?.[4] === c.id);
    const conf = cr.filter((r) => statusOf(r[0]) === "confirmed");
    const ver = verifiedReg.filter(([, cc]) => cc === c.id).length;
    const sp = spendBy[c.id] ?? 0;
    const su = preEvent ? null : pct(ver, conf.length);
    const cpl = ident ? sp / ident : null;
    const cpvea = !preEvent && ver ? sp / ver : null;
    // Part A thresholds: digital on cost per attendee + show-up; referrals on cost per attendee; proven channels on cost per lead.
    const group = c.ruleGroup ?? defaultRuleGroup(c.id);
    const t = settings;
    let verdict: Verdict = "insufficient";
    let rule = "";
    if (group === "digital") {
      verdict = worse(costVerdict(cpvea, t.digitalCpvea), showVerdict(su, t.digitalShowUp));
      rule = `Digital: cost/attendee ≤${rs(t.digitalCpvea.scale)} scale, ≤${rs(t.digitalCpvea.change)} change, >${rs(t.digitalCpvea.change)} stop; show-up ≥${t.digitalShowUp.scale}% scale, ≥${t.digitalShowUp.change}% change, <${t.digitalShowUp.change}% stop (worse of the two)`;
    } else if (group === "referral") {
      verdict = costVerdict(cpvea, t.referralCpvea);
      rule = `Referrals: cost/attendee ≤${rs(t.referralCpvea.scale)} scale, ≤${rs(t.referralCpvea.change)} change, >${rs(t.referralCpvea.change)} stop`;
    } else {
      verdict = costVerdict(cpl, t.provenCpl);
      rule = `Proven channel: cost/lead ≤${rs(t.provenCpl.scale)} scale, ≤${rs(t.provenCpl.change)} change, >${rs(t.provenCpl.change)} stop`;
    }
    if (sp <= 0 && ident === 0) verdict = "insufficient";
    const planned = c.plannedBudget ?? null;
    return {
      id: c.id, name: c.name, channel: c.channel, owner: c.owner,
      status: c.status ?? "active", ruleGroup: group, custom: !!c.custom, notes: c.notes ?? "",
      plannedBudget: planned, budgetUsedPct: planned ? round((sp / planned) * 100) : null,
      spend: sp, identified: ident, registered: cr.length, confirmed: conf.length, verified: ver,
      showUp: round(su === null ? null : su * 100), cpl: round(cpl), cpvea: round(cpvea),
      regRate: round(pct(cr.length, ident) === null ? null : pct(cr.length, ident)! * 100),
      noShows: preEvent ? null : conf.length - ver, verdict, rule,
    };
  });

  // ---- leak pools
  const regPersons = new Set(regs.map((r) => r[1]));
  const sig = new Map<string, Set<string>>();
  for (const [pid, at, t] of seed.interactions) if (at <= cut) (sig.get(pid) ?? sig.set(pid, new Set()).get(pid)!).add(t);
  const never = identCampaign.filter((p) => !regPersons.has(p[0]));
  let warm = 0, opted = 0;
  const warmSet = ["registration_start", "brochure_download", "nurture_email_clicked", "event_question_submitted"];
  // Per-campaign breakdown of each pool, so a leak can be routed to the owner of the campaign holding most of it.
  type Pool = "warmRecoverable" | "waitlisted" | "cancelled" | "pendingInterested" | "gateDeniedNotAdmitted";
  const byCampaign: Record<Pool, Record<string, number>> = { warmRecoverable: {}, waitlisted: {}, cancelled: {}, pendingInterested: {}, gateDeniedNotAdmitted: {} };
  const bump = (pool: Pool, camp: string | null | undefined) => { const k = camp ?? "walk_in"; byCampaign[pool][k] = (byCampaign[pool][k] ?? 0) + 1; };
  for (const p of never) {
    const s = sig.get(p[0]) ?? new Set<string>();
    if (s.has("opted_out")) opted++;
    else if (warmSet.some((w) => s.has(w))) { warm++; bump("warmRecoverable", p[4]); }
  }
  const statusPool: Record<string, Pool> = { waitlisted: "waitlisted", cancelled: "cancelled", interested: "pendingInterested" };
  for (const r of regs) { const pool = statusPool[statusOf(r[0])]; if (pool) bump(pool, person.get(r[1])?.[4]); }
  const deniedOnly = [...denied].filter((p) => !verifiedPeople.has(p));
  for (const p of deniedOnly) bump("gateDeniedNotAdmitted", person.get(p)?.[4]);
  const total = (pool: Pool) => Object.values(byCampaign[pool]).reduce((a, b) => a + b, 0);
  const leaks = {
    neverRegistered: never.length, warmRecoverable: warm, optedOutExcluded: opted,
    waitlisted: total("waitlisted"), cancelled: total("cancelled"), pendingInterested: total("pendingInterested"),
    gateDeniedNotAdmitted: deniedOnly.length, gatePendingEvents: pendingGate,
    byCampaign,
  };

  // ---- anonymous daily marketing (never mixed with identified people)
  let impr = 0, clicks = 0, sessions = 0, starts = 0, flagged = 0;
  for (const [, d, i, c, , s, st] of seed.daily) if (d <= asOfDate) { impr += i; clicks += c; sessions += s; starts += st; if (s > c) flagged++; }
  const anonymous = {
    impressions: impr, clicks, landingSessions: sessions, registrationStarts: starts, rowsFlaggedSessionsGtClicks: flagged,
    ctr: round(pct(clicks, impr) === null ? null : pct(clicks, impr)! * 100, 2),
  };

  const budget = settings.budgetCap ?? tgt.budget;
  const plannedTotal = seed.campaigns.reduce((a, c) => a + (c.status === "stopped" ? 0 : c.plannedBudget ?? 0), 0);

  return {
    asOf: asOfDate, preEvent, definitions: DEFINITIONS,
    funnel: {
      identified: identified.length, identifiedCampaign: identCampaign.length, walkIns: walkinsSeen.length,
      registered, confirmed, verifiedRegistered: verifiedReg.length, verifiedWalkIns: verifiedWalk, verified: verifiedTotal,
      showUpPct: round(showUp === null ? null : showUp * 100), noShows,
      identToRegPct: round(pct(registered, identCampaign.length)! * 100),
      regToConfPct: round(pct(confirmed, registered)! * 100),
    },
    money: {
      spend, cpvea: round(!preEvent && verifiedTotal ? spend / verifiedTotal : null, 2),
      cpveaCampaignAttributed: round(!preEvent && verifiedReg.length ? spend / verifiedReg.length : null, 2),
      budget, budgetSource: settings.budgetCap === null ? `dataset target (${tgt.version})` : "budget cap set in Settings",
      budgetUsedPct: round((spend / budget) * 100), budgetLeft: budget - spend,
      plannedTotal, plannedVsBudgetPct: round((plannedTotal / budget) * 100),
    },
    targets: {
      version: tgt.version, effectiveAt: tgt.at,
      identified: { goal: tgt.identified, actual: identCampaign.length + walkinsSeen.length, pct: round(((identCampaign.length + walkinsSeen.length) / tgt.identified) * 100) },
      registrations: { goal: tgt.registrations, actual: registered, pct: round((registered / tgt.registrations) * 100) },
      budget: { goal: budget, actual: spend, pct: round((spend / budget) * 100) },
    },
    settings, channels, leaks, anonymous,
    dataQuality: {
      dedupedRows: Object.fromEntries(Object.entries(seed.rawCounts).map(([k, v]) => [k, { raw: v[0], unique: v[1], removed: v[0] - v[1] }])),
      internalExcluded: seed.people.filter((p) => p[1] !== "external").length,
      note: "Anonymous daily metrics are aggregates and are kept separate from identified people.",
    },
  };
}

export type Metrics = ReturnType<typeof compute>;

export const DEFINITIONS: Record<string, string> = {
  identified: "External people first seen by the as-of date (campaign-sourced + walk-ins). Internal, staff and test records excluded.",
  registered: "External people with a registration on or before the as-of date, any status.",
  confirmed: "Registrations whose latest status version at the as-of date is 'confirmed'.",
  verified: "External people with at least one check-in that is admitted AND verified, counted once per person (includes walk-ins).",
  showUp: "Registered attendees verified at the gate ÷ confirmed registrations. Not defined before the event starts.",
  spend: "Net marketing ledger up to the as-of date, including credit/refund rows (can be negative).",
  cpvea: "Spend ÷ verified attendees (cost per verified external attendee).",
  attribution: "Single-touch: a person belongs to the first campaign that identified them. Walk-ins have no campaign.",
};

// Part A projection model: V = V0 * (S/S0)^beta; scaling-up channels use beta_up, cutting uses beta_down.
export function projectShift(m: Metrics, from: string, to: string, amount: number) {
  const f = m.channels.find((c) => c.id === from), t = m.channels.find((c) => c.id === to);
  if (!f || !t) return { error: "Unknown campaign id" };
  if (!f.verified || !t.verified || f.spend <= 0 || t.spend <= 0) return { error: "Needs verified attendees and spend on both channels (not available before the event)." };
  if (amount >= f.spend) return { error: "Cannot move more than the source channel's spend." };
  const down = f.verified * (((f.spend - amount) / f.spend) ** 0.5 - 1);
  const up = (b: number) => t.verified * (((t.spend + amount) / t.spend) ** b - 1);
  const lo = down + up(0.4), mid = down + up(0.55), hi = down + up(0.8);
  return {
    assumptions: "Per-channel power law V=V0*(S/S0)^β from Part A; β_down=0.5, β_up 0.4 / 0.55 / 0.8. Directional estimate, not a forecast.",
    from: { id: from, change: Math.round(down) }, to: { id: to, low: Math.round(up(0.4)), base: Math.round(up(0.55)), high: Math.round(up(0.8)) },
    netVerifiedAttendees: { low: Math.round(lo), base: Math.round(mid), high: Math.round(hi) },
  };
}

// ---------------------------------------------------------------- trends, drivers, outlook
const addDays = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 864e5);
const HIST_START = "2025-01-15";

// Weekly cumulative snapshots up to asOf (never beyond: no future leakage), with weekly deltas and per-channel drivers.
export function trend(seed: Seed, edits: Edit[], asOf: string) {
  const dates: string[] = [];
  for (let d = HIST_START; d <= asOf; d = addDays(d, 7)) dates.push(d);
  if (dates[dates.length - 1] !== asOf) dates.push(asOf);
  const names = Object.fromEntries(seed.campaigns.map((c) => [c.id, c.name]));
  let prev: { registered: number; identified: number; spend: number; by: Record<string, number>; byIdent: Record<string, number>; bySpend: Record<string, number> } | null = null;
  const rows = dates.map((date) => {
    const m = compute(seed, edits, date);
    const by = Object.fromEntries(m.channels.map((c) => [c.id, c.registered]));
    const byIdent = Object.fromEntries(m.channels.map((c) => [c.id, c.identified]));
    const bySpend = Object.fromEntries(m.channels.map((c) => [c.id, c.spend]));
    const row = {
      date, identified: m.funnel.identified, registered: m.funnel.registered, confirmed: m.funnel.confirmed, verified: m.funnel.verified, spend: m.money.spend,
      newIdentified: m.funnel.identified - (prev?.identified ?? 0), newRegistrations: m.funnel.registered - (prev?.registered ?? 0), newSpend: m.money.spend - (prev?.spend ?? 0),
      newRegByChannel: Object.fromEntries(Object.keys(by).map((k) => [k, by[k] - (prev?.by[k] ?? 0)])),
      newSpendByChannel: Object.fromEntries(Object.keys(bySpend).map((k) => [k, bySpend[k] - (prev?.bySpend[k] ?? 0)])),
    };
    prev = { registered: m.funnel.registered, identified: m.funnel.identified, spend: m.money.spend, by, byIdent, bySpend };
    return row;
  });
  // Driver analysis: compare the latest week with the week before.
  // Compare the latest period that had sign-ups with the one before (after registration closes, empty weeks say nothing).
  let k = rows.length - 1;
  while (k > 1 && rows[k].newRegistrations <= 0) k--;
  const last = rows[k], before = k >= 1 ? rows[k - 1] : null;
  const drivers = before
    ? Object.keys(last.newRegByChannel).map((id) => ({ id, name: names[id], latest: last.newRegByChannel[id], previous: before.newRegByChannel[id], change: last.newRegByChannel[id] - before.newRegByChannel[id] }))
        .filter((d) => d.change !== 0).sort((a, b) => Math.abs(b.change) - Math.abs(a.change)).slice(0, 3)
    : [];
  const share = Object.entries(last.newRegByChannel).sort((a, b) => b[1] - a[1])[0];
  return {
    asOf, channelNames: names, rows,
    insight: {
      latestPeriod: before ? { from: before.date, to: last.date, days: daysBetween(before.date, last.date) } : null,
      newRegistrations: last.newRegistrations, previousNewRegistrations: before?.newRegistrations ?? null,
      newSpend: last.newSpend, previousNewSpend: before?.newSpend ?? null,
      spendPerNewRegistration: last.newRegistrations > 0 ? round(last.newSpend / last.newRegistrations, 1) : null,
      topChannelThisPeriod: share ? { id: share[0], name: names[share[0]], newRegistrations: share[1] } : null,
      biggestChanges: drivers,
      note: "Differences between the latest period (up to 7 days, shorter if the as-of date is mid-week) and the period before. Association only: the data shows which channels moved, not why.",
    },
  };
}

// Run-rate outlook to the event start. Uses only data up to asOf. Show-up and walk-ins are explicit assumptions (default Part A planning values).
export function outlook(seed: Seed, edits: Edit[], asOf: string, showUp = 0.77, walkIns = 125, settings: Settings = DEFAULT_SETTINGS) {
  const eventDay = seed.event.start.slice(0, 10);
  if (asOf >= eventDay) return { applicable: false, reason: "Event has started at this date; actuals replace projections.", asOf };
  const now = compute(seed, edits, asOf, settings);
  const daysLeft = daysBetween(asOf, eventDay);
  const rate = (w: number) => {
    const from = addDays(asOf, -w) < HIST_START ? HIST_START : addDays(asOf, -w);
    const span = Math.max(1, daysBetween(from, asOf));
    return (now.funnel.registered - compute(seed, edits, from).funnel.registered) / span;
  };
  const rates = { r7: rate(7), r14: rate(14), r28: rate(28) };
  // Low case assumes registration pace halves as the event nears (an assumption, not derived from data); high = fastest recent rate.
  const lo = 0.5 * Math.min(...Object.values(rates)), hi = Math.max(...Object.values(rates)), base = rates.r14;
  const confRate = now.funnel.registered ? now.funnel.confirmed / now.funnel.registered : 0;
  const build = (r: number) => {
    const reg = now.funnel.registered + r * daysLeft;
    const verified = reg * confRate * showUp + walkIns;
    return { registrations: Math.round(reg), confirmed: Math.round(reg * confRate), verifiedAttendees: Math.round(verified) };
  };
  const goal = now.targets.registrations.goal;
  const baseP = build(base);
  const partA = { downside: 2157, base: 2380, stretch: 2906 };
  return {
    applicable: true, asOf, eventStarts: eventDay, daysToEvent: daysLeft,
    now: { registered: now.funnel.registered, confirmed: now.funnel.confirmed, spend: now.money.spend, budgetLeft: now.money.budgetLeft },
    runRatePerDay: { last7d: round(rates.r7, 1), last14d: round(rates.r14, 1), last28d: round(rates.r28, 1) },
    assumptions: { showUpPct: Math.round(showUp * 100), walkIns, confirmedShareOfRegistered: round(confRate * 100, 1), method: "Registrations continue at the recent daily rate; confirmed share held at today's level; verified = confirmed × assumed show-up + walk-ins. Base = 14-day rate; high = fastest of the 7/14/28-day rates; low = half the slowest rate (assumes sign-ups slow as the event nears)." },
    projected: { low: build(lo), base: baseP, high: build(hi) },
    vsGoal: { registrationGoal: goal, projectedBase: baseP.registrations, gap: baseP.registrations - goal, pctOfGoal: round((baseP.registrations / goal) * 100) },
    vsPartA: { ...partA, baseProjectionVsPartABase: baseP.verifiedAttendees - partA.base },
    caution: "Run-rate extrapolation, not a forecast. Registration pace usually changes near the event.",
  };
}
