"use client";
import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { Card, Meter, PageHead, Stat, inr, inr2, num, pct, shortDate, type State } from "./ui";

const START = Date.UTC(2025, 0, 15);
export const DAYS = 96;
export const dateOf = (i: number) => new Date(START + i * 864e5).toISOString().slice(0, 10);
const indexOf = (d: string) => Math.round((Date.parse(d + "T00:00:00Z") - START) / 864e5);

export function useInsights(asOf: string, version: string, showUp = 77, walkIns = 125) {
  const [d, setD] = useState<any>(null);
  useEffect(() => {
    let live = true;
    const t = setTimeout(async () => {
      try { const r = await fetch(`/api/insights?asOf=${asOf}&showUp=${showUp}&walkIns=${walkIns}`, { cache: "no-store" }); const j = await r.json(); if (live) setD(j); } catch {}
    }, 150);
    return () => { live = false; clearTimeout(t); };
  }, [asOf, version, showUp, walkIns]);
  return d;
}

// The as-of control drawn as a run-sheet: weekly sign-ups behind the scrubber, event days as a ticket stub.
export function Timeline({ idx, setIdx, version, phase }: { idx: number; setIdx: (i: number) => void; version: string; phase: string }) {
  const full = useInsights("2025-04-20", version);
  const rows: any[] = full?.trend.rows ?? [];
  // Slim strip: viewBox is wide and short so the track renders about 48px tall at typical widths.
  const W = 960, H = 100, base = 80, pad = 10; // pad keeps the marker inside the frame at both ends, matching the range thumb
  const x = (i: number) => pad + (i / (DAYS - 1)) * (W - 2 * pad);
  const maxReg = Math.max(1, ...rows.map((r) => r.newRegistrations));
  const asOf = dateOf(idx);
  const ev0 = x(indexOf("2025-04-12")), ev1 = x(indexOf("2025-04-13") + 1);
  const help = "Bars are new registrations per week; the black block is the event (12–13 Apr). Drag or use arrow keys: every number recomputes as it stood at the end of that day (IST)";
  return (
    <section className="card flush timeline" title={help}>
      <div className="tl-date">
        <div className="eyebrow">Data as of</div>
        <div className="row" style={{ gap: 8 }}>
          <span className="when">{new Date(asOf + "T00:00:00Z").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}</span>
          <span className={"pill " + (phase === "Post-event" ? "" : phase === "Event days" ? "warn" : "blue")}>{phase}</span>
        </div>
      </div>
      <div className="tl-right">
      <div className="tl-track">
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        <line x1={pad} x2={W - pad} y1={base} y2={base} stroke="var(--line)" />
        {rows.map((r, i) => {
          const prev = i ? indexOf(rows[i - 1].date) : 0, cur = indexOf(r.date);
          if (cur <= prev) return null;
          const h = (r.newRegistrations / maxReg) * (base - 16);
          // Accent only on the week that contains the as-of date; elapsed weeks soft blue, future weeks grey.
          const current = rows[i - 1]?.date < asOf && asOf <= r.date || (i === 0 && asOf <= r.date);
          return <rect key={r.date} x={x(prev) + 2} y={base - h} width={Math.max(2, x(cur) - x(prev) - 4)} height={h} rx={3} fill={current ? "var(--blue)" : r.date <= asOf ? "#c4d4ff" : "#e3e6ec"} />;
        })}
        <rect x={ev0} y={30} width={ev1 - ev0} height={base - 30} rx={4} fill="var(--ink)" />
        <text x={(ev0 + ev1) / 2} y={22} fontSize="22" textAnchor="middle" fill="var(--ink)" fontFamily="var(--mono)">Event</text>
        <line x1={x(idx)} x2={x(idx)} y1={4} y2={H - 6} stroke="var(--ink)" strokeWidth={3} />
        <circle cx={x(idx)} cy={base} r={8} fill="#fff" stroke="var(--ink)" strokeWidth={3} />
      </svg>
      <input type="range" min={0} max={DAYS - 1} value={idx} onChange={(e) => setIdx(Number(e.target.value))} aria-label="As-of date" aria-valuetext={asOf} />
      </div>
      <div className="ticks">
        {([["2025-01-15", "15 Jan"], ["2025-02-01", "1 Feb"], ["2025-03-01", "1 Mar"], ["2025-04-01", "1 Apr"], ["2025-04-20", "20 Apr"]] as const).map(([d, l]) => <span key={d} className={d === "2025-02-01" || d === "2025-04-01" ? "opt" : undefined} style={{ left: (x(indexOf(d)) / W) * 100 + "%" }}>{l}</span>)}
      </div>
      </div>
    </section>
  );
}

export function Overview({ s, asOf, version, go }: { s: State; asOf: string; version: string; go: (v: string) => void }) {
  const m = s.metrics, f = m.funnel, t = m.targets, l = m.leaks;
  const worst = [...m.channels].filter((c) => c.noShows !== null).sort((a, b) => (b.noShows ?? 0) - (a.noShows ?? 0))[0];
  return (
    <>
      <PageHead eyebrow="CampusFest 2025 · Mumbai · attendee growth" title={m.preEvent ? "How the festival is filling" : "How the festival filled"} intro="Every person from first campaign touch to the festival gate, against the plan and the budget" />

      <div className="hero enter">
        <div className="deep">
          <div className="eyebrow">Verified attendees</div>
          <div className="big">{m.preEvent ? "–" : num(f.verified)}</div>
          <p>{m.preEvent ? "The event has not started on this date. Confirmed registrations so far: " + num(f.confirmed) : `${num(f.verifiedRegistered)} registered guests verified at the gate, plus ${num(f.verifiedWalkIns)} walk-ins. Part A plans 2,380 (base) and 2,906 (stretch)`}</p>
          <hr />
          <div className="eyebrow">Cost per verified attendee</div>
          <div className="mid">{m.money.cpvea ? inr2(m.money.cpvea) : "–"}</div>
          <p>{m.money.cpveaCampaignAttributed ? `${inr2(m.money.cpveaCampaignAttributed)} counting only campaign-attributed attendees` : "Defined once the gate opens"}</p>
        </div>
        <div className="grid g2 stats">
          <Stat label="People identified" value={num(f.identified)} sub={`${num(f.identifiedCampaign)} through campaigns, ${num(f.walkIns)} walk-ins`} def={m.definitions.identified} />
          <Stat label="Registered" value={num(f.registered)} sub={`${pct(t.registrations.pct)} of the ${num(t.registrations.goal)} goal`} def={m.definitions.registered} />
          <Stat label="Show-up" value={f.showUpPct === null ? "–" : f.showUpPct + "%"} sub={m.preEvent ? "Defined once the gate opens" : `${num(f.noShows)} of ${num(f.confirmed)} confirmed did not come`} def={m.definitions.showUp} />
          <Stat label="Spend, net" value={inr(m.money.spend)} sub={`${pct(m.money.budgetUsedPct)} of ${inr(m.money.budget)} budget`} def={m.definitions.spend} />
        </div>
      </div>

      <div className="grid split-main">
        <Card title="From lead to the gate" meta="Each rate is against the stage above">
          <Funnel s={s} />
        </Card>
        <div className="grid" style={{ alignContent: "start" }}>
          <Card title="Target vs actual" meta={t.version}>
            <div className="list">
              {([["Identified", t.identified, num], ["Registrations", t.registrations, num], ["Budget used", t.budget, inr]] as const).map(([n, x, fmt]) => (
                <div key={n} className="lrow">
                  <span className="name">{n}</span><span className="val">{pct(x.pct)}</span>
                  <Meter value={x.actual} max={x.goal} tone={n === "Budget used" ? "ink" : ""} />
                  <span className="hint">{fmt(x.actual)} of {fmt(x.goal)}</span>
                </div>
              ))}
            </div>
            <p className="note" style={{ margin: "16px 0 0" }}>Targets switch to the revised plan on 15 Mar · budget from {m.money.budgetSource}</p>
          </Card>
          <div className="callout bad">
            <div className="row" style={{ alignItems: "flex-start" }}>
              <AlertTriangle size={18} strokeWidth={1.5} style={{ color: "var(--bad)", flex: "none", marginTop: 2 }} />
              {m.preEvent
                ? <div><b>Open risk: registration volume.</b> {pct(t.registrations.pct)} of goal, and {num(l.warmRecoverable)} warm leads never registered</div>
                : <div><b>Bottleneck: show-up.</b> {worst?.name} has the most no-shows ({num(worst?.noShows)}, show-up {pct(worst?.showUp)}). {num(l.warmRecoverable)} warm leads never registered</div>}
            </div>
            <div className="row" style={{ marginTop: 12 }}><button className="btn sec sm" onClick={() => go("Channels")}>Open channels</button><button className="btn sec sm" onClick={() => go("Leaks")}>Open leaks</button></div>
          </div>
        </div>
      </div>

      <Trends asOf={asOf} version={version} />
    </>
  );
}

function Funnel({ s }: { s: State }) {
  const m = s.metrics, f = m.funnel, l = m.leaks;
  const max = Math.max(f.identifiedCampaign, 1);
  const stages: { label: string; sub: string; v: number; tone: string }[] = [
    { label: "Campaign leads", sub: "Reached and identified", v: f.identifiedCampaign, tone: "ink" },
    { label: "Registered", sub: `${pct(f.identToRegPct)} of leads`, v: f.registered, tone: "" },
    { label: "Confirmed", sub: `${pct(f.regToConfPct)} of registered`, v: f.confirmed, tone: "" },
  ];
  return (
    <div className="funnel">
      {stages.map((st, i) => (
        <div key={st.label} style={{ display: "contents" }}>
          <div className="fstage"><div className="lbl">{st.label}<small>{st.sub}</small></div><Meter thick value={st.v} max={max} tone={st.tone} /><div className="v">{num(st.v)}</div></div>
          {i === 0 && <div className="fleak"><span /><span className="pill bad">{num(l.neverRegistered)} never registered · {num(l.warmRecoverable)} still warm</span></div>}
          {i === 1 && l.cancelled + l.waitlisted > 0 && <div className="fleak"><span /><span className="pill warn">{num(l.cancelled)} cancelled · {num(l.waitlisted)} waitlisted · {num(l.pendingInterested)} not yet confirmed</span></div>}
        </div>
      ))}
      {m.preEvent ? (
        <div className="fstage"><div className="lbl">Verified at the gate<small>Opens 12 Apr</small></div><Meter thick value={0} max={max} /><div className="v">–</div></div>
      ) : (
        <>
          <div className="fleak"><span /><span className="pill bad">{num(f.noShows)} confirmed did not show</span></div>
          <div className="fstage"><div className="lbl">Verified at the gate<small>{pct(f.showUpPct)} show-up</small></div><Meter thick value={f.verifiedRegistered} max={max} /><div className="v">{num(f.verifiedRegistered)}</div></div>
          <div className="fstage"><div className="lbl">Walk-ins<small>Joined at the gate, no campaign</small></div><Meter thick value={f.verifiedWalkIns} max={max} tone="muted" /><div className="v">+{num(f.verifiedWalkIns)}</div></div>
          <div className="fstage ftotal"><div className="lbl"><b>Verified attendees</b><small>Counted once per person</small></div><span /><div className="v">{num(f.verified)}</div></div>
        </>
      )}
    </div>
  );
}

function Trends({ asOf, version }: { asOf: string; version: string }) {
  const d = useInsights(asOf, version);
  if (!d) return <Card title="Trend"><div className="note">Loading trend</div></Card>;
  const rows = d.trend.rows as any[]; const names: Record<string, string> = d.trend.channelNames;
  const W = 560, H = 360, P = { l: 48, r: 12, t: 12, b: 28 };
  const maxY = Math.max(...rows.map((r) => r.identified), 1);
  const x = (i: number) => P.l + (rows.length <= 1 ? 0 : (i / (rows.length - 1)) * (W - P.l - P.r));
  const y = (v: number) => P.t + (1 - v / maxY) * (H - P.t - P.b);
  // Smooth monotone-ish path through weekly points.
  const path = (k: string) => rows.map((r, i) => {
    if (!i) return `M${x(0)},${y(r[k])}`;
    const x0 = x(i - 1), x1 = x(i), y0 = y(rows[i - 1][k]), y1 = y(r[k]), cx = (x0 + x1) / 2;
    return `C${cx},${y0} ${cx},${y1} ${x1},${y1}`;
  }).join(" ");
  const series: [string, string, string, number][] = [["identified", "Identified", "#c3c9d4", 1.5], ["registered", "Registered", "var(--ink)", 2], ["confirmed", "Confirmed", "#8a93a6", 1.5], ["verified", "Verified attendees", "var(--blue)", 2.5]];
  const ins = d.trend.insight;
  const last = rows[rows.length - 1];
  const latestByChannel = Object.entries(ins.latestPeriod ? (rows.find((r) => r.date === ins.latestPeriod.to)?.newRegByChannel ?? last.newRegByChannel) : last.newRegByChannel) as [string, number][];
  latestByChannel.sort((a, b) => b[1] - a[1]);
  const maxCh = Math.max(1, ...latestByChannel.map(([, v]) => v));
  const change = Object.fromEntries((ins.biggestChanges as any[]).map((c) => [c.id, c.change]));
  return (
    <div className="grid split-main">
      <Card title="Cumulative funnel, week by week" meta={`15 Jan to ${shortDate(asOf)}`}>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Cumulative funnel trend">
          {[0, 0.25, 0.5, 0.75, 1].map((g) => <g key={g}><line x1={P.l} x2={W - P.r} y1={y(maxY * g)} y2={y(maxY * g)} stroke="#eceef2" /><text x={P.l - 8} y={y(maxY * g) + 4} fontSize="13" textAnchor="end" fill="var(--muted)" fontFamily="var(--mono)">{num(Math.round(maxY * g))}</text></g>)}
          {series.map(([k, , c, w]) => <path key={k} d={path(k)} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" />)}
          {[0, Math.floor(rows.length / 2), rows.length - 1].map((i) => <text key={i} x={x(i)} y={H - 6} fontSize="13" fontFamily="var(--mono)" textAnchor={i === rows.length - 1 && i > 0 ? "end" : i === 0 ? "start" : "middle"} fill="var(--muted)">{shortDate(rows[i].date)}</text>)}
        </svg>
        <div className="legend" style={{ marginTop: 8 }}>{series.map(([, l, c]) => <span key={l}><i style={{ background: c }} />{l}</span>)}</div>
      </Card>
      <Card title="What moved last week" meta={ins.latestPeriod ? `${shortDate(ins.latestPeriod.from)} to ${shortDate(ins.latestPeriod.to)}` : undefined}>
        {ins.latestPeriod ? (
          <>
            <div className="small" style={{ marginBottom: 16 }}><b className="num">{num(ins.newRegistrations)}</b> new registrations vs {num(ins.previousNewRegistrations)} the week before · net spend {inr(ins.newSpend)}</div>
            <div className="list compact">
              {latestByChannel.map(([id, v]) => (
                <div key={id} className="lrow">
                  <span className="name">{names[id]}</span>
                  <span className="val">{change[id] !== undefined && <span className="delta">{change[id] > 0 ? "+" : "−"}{num(Math.abs(change[id]))}</span>}{num(v)}</span>
                  <Meter value={Math.max(0, v)} max={maxCh} />
                </div>
              ))}
            </div>
            <p className="note" style={{ margin: "16px 0 0" }}>Grey figures are the change vs the prior week. Association only: the data shows which channels moved, not why</p>
          </>
        ) : <div className="note">Not enough history before this date</div>}
      </Card>
    </div>
  );
}
