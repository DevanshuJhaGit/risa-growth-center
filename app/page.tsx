"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Chat from "@/components/Chat";
import type { fullState } from "@/lib/service";

type State = Awaited<ReturnType<typeof fullState>>;
const START = Date.UTC(2025, 0, 15), DAYS = 96;
const dateOf = (i: number) => new Date(START + i * 864e5).toISOString().slice(0, 10);
const inr = (n: number | null | undefined) => (n === null || n === undefined ? "–" : "₹" + Math.round(n).toLocaleString("en-IN"));
const num = (n: number | null | undefined) => (n === null || n === undefined ? "–" : n.toLocaleString("en-IN"));
const TABS = ["Overview", "Channels", "Leaks", "Execution", "Plan & what-if", "Data & audit"] as const;

export default function Page() {
  const [idx, setIdx] = useState(DAYS - 1);
  const asOf = dateOf(idx);
  const [s, setS] = useState<State | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Overview");
  const [err, setErr] = useState("");
  const load = useCallback(async (d: string) => {
    try { const r = await fetch("/api/state?asOf=" + d, { cache: "no-store" }); setS(await r.json()); setErr(""); } catch { setErr("Could not load data"); }
  }, []);
  useEffect(() => { const t = setTimeout(() => load(asOf), 120); return () => clearTimeout(t); }, [asOf, load]);
  const refresh = useCallback(() => load(asOf), [asOf, load]);

  if (!s) return <div style={{ padding: 40 }}>{err || "Loading CampusFest data…"}</div>;
  const m = s.metrics;
  const ev = s.event;
  const phase = asOf < ev.start.slice(0, 10) ? "Pre-event" : asOf <= ev.end.slice(0, 10) ? "Event days" : "Post-event";

  return (
    <div className="app">
      <div className="main">
        <div className="top"><h1>CampusFest Growth Center</h1><span className="note">Synthetic CampusFest 2025 data · 12–13 Apr 2025 · all times IST</span></div>
        {s.persistent ? <div className="banner ok">Persistent mode: tasks and data edits are saved to the database. Shared workspace · last reset {s.lastReset ? new Date(s.lastReset).toLocaleString() : "never"}.</div>
          : <div className="banner demo">Demo mode: no database connected, so changes live in server memory and may reset. Set DATABASE_URL for persistence.</div>}
        <div className="slider">
          <div className="row"><span>As-of date (every number recomputes as it stood at end of this day)</span><span className="asof">{asOf} · {phase}</span></div>
          <input type="range" min={0} max={DAYS - 1} value={idx} onChange={(e) => setIdx(Number(e.target.value))} aria-label="As-of date" />
          <div className="row"><span>15 Jan</span><span>Event 12–13 Apr</span><span>20 Apr</span></div>
        </div>
        <div className="tabs">{TABS.map((t) => <button key={t} className={"tab" + (tab === t ? " on" : "")} onClick={() => setTab(t)}>{t}</button>)}</div>
        {tab === "Overview" && <Overview s={s} />}
        {tab === "Channels" && <Channels s={s} onTask={refresh} />}
        {tab === "Leaks" && <Leaks s={s} onTask={refresh} setTab={setTab} />}
        {tab === "Execution" && <Execution s={s} asOf={asOf} refresh={refresh} />}
        {tab === "Plan & what-if" && <Plan s={s} asOf={asOf} />}
        {tab === "Data & audit" && <Audit s={s} refresh={refresh} />}
      </div>
      <Chat asOf={asOf} onChanged={refresh} />
    </div>
  );
}

function Tip({ k, s }: { k: string; s: State }) { return <span title={s.metrics.definitions[k]} style={{ cursor: "help", borderBottom: "1px dotted var(--mute)" }}>ⓘ</span>; }
function Kpi({ l, v, sub, k, s }: { l: string; v: string; sub?: string; k?: string; s: State }) {
  return <div className="card kpi"><div className="l">{l} {k && <Tip k={k} s={s} />}</div><div className="v">{v}</div>{sub && <div className="s">{sub}</div>}</div>;
}

function Overview({ s }: { s: State }) {
  const m = s.metrics, f = m.funnel, t = m.targets;
  const stages = [["Identified", f.identified], ["Registered", f.registered], ["Confirmed", f.confirmed], ["Verified attendees", f.verified]] as [string, number][];
  const max = Math.max(...stages.map((x) => x[1]), 1);
  const worst = [...m.channels].filter((c) => c.noShows !== null).sort((a, b) => (b.noShows ?? 0) - (a.noShows ?? 0))[0];
  return (
    <div className="grid">
      <div className="grid g4">
        <Kpi s={s} k="identified" l="Identified people" v={num(f.identified)} sub={`${num(f.identifiedCampaign)} campaign + ${f.walkIns} walk-ins`} />
        <Kpi s={s} k="registered" l="Registered" v={num(f.registered)} sub={`${f.identToRegPct}% of campaign-identified`} />
        <Kpi s={s} k="verified" l="Verified attendees" v={num(f.verified)} sub={`${f.verifiedRegistered} registered + ${f.verifiedWalkIns} walk-in`} />
        <Kpi s={s} k="showUp" l="Show-up" v={f.showUpPct === null ? "n/a" : f.showUpPct + "%"} sub={m.preEvent ? "Not defined before event" : `${f.noShows} no-shows of ${f.confirmed} confirmed`} />
        <Kpi s={s} k="spend" l="Spend (net)" v={inr(m.money.spend)} sub={`${m.money.budgetUsedPct}% of ${inr(m.money.budget)} budget`} />
        <Kpi s={s} k="cpvea" l="Cost / verified attendee" v={m.money.cpvea ? "₹" + m.money.cpvea : "n/a"} sub={m.money.cpveaCampaignAttributed ? `₹${m.money.cpveaCampaignAttributed} campaign-attributed` : "after event begins"} />
      </div>
      <div className="grid g2">
        <div className="card"><h3>Funnel</h3>
          {stages.map(([n, v], i) => (<div key={n} className="frow"><span>{n}</span><div className="bar"><i style={{ width: (v / max) * 100 + "%" }} /></div><span style={{ textAlign: "right" }}>{num(v)}{i > 0 && stages[i - 1][1] ? <span className="note"> {Math.round((v / stages[i - 1][1]) * 100)}%</span> : null}</span></div>))}
          <p className="note">Percent is conversion from the previous stage. Walk-ins join at the gate and are not part of campaign conversion.</p>
        </div>
        <div className="card"><h3>Target vs actual · {t.version}</h3>
          {([["Identified", t.identified], ["Registrations", t.registrations], ["Budget used", t.budget]] as const).map(([n, x]) => (
            <div key={n} className="frow"><span>{n}</span><div className="bar"><i style={{ width: Math.min(100, x.pct ?? 0) + "%", background: (x.pct ?? 0) >= 100 ? "var(--good)" : "var(--navy)" }} /></div><span style={{ textAlign: "right" }}>{n === "Budget used" ? inr(x.actual) : num(x.actual)} / {n === "Budget used" ? inr(x.goal) : num(x.goal)} <b>{x.pct}%</b></span></div>))}
          <p className="note">Targets switch to the revised plan on 15 Mar.</p>
        </div>
      </div>
      <div className="card"><h3>Bottleneck</h3>
        {m.preEvent ? <div>Event has not happened at this date. The open risk is registration volume ({t.registrations.pct}% of goal) and {num(m.leaks.warmRecoverable)} warm never-registered leads.</div>
          : <div>Largest no-show pool: <b>{worst?.name}</b> ({worst?.noShows} no-shows, show-up {worst?.showUp}%). Biggest recoverable leak: {num(m.leaks.warmRecoverable)} warm leads who never registered. Open the <b>Channels</b> and <b>Leaks</b> tabs, or ask the analyst.</div>}
      </div>
    </div>
  );
}

function Channels({ s, onTask }: { s: State; onTask: () => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const m = s.metrics; const maxC = Math.max(...m.channels.map((c) => c.cpvea ?? 0), 1);
  return (
    <div className="grid">
      <div className="card tw"><table>
        <thead><tr><th>Campaign</th><th>Spend</th><th>Identified</th><th>Registered</th><th>Confirmed</th><th>Verified</th><th>Show-up</th><th>Cost/lead</th><th>Cost/attendee</th><th>Verdict</th></tr></thead>
        <tbody>{m.channels.map((c) => (<>
          <tr key={c.id} className="click" onClick={() => setOpen(open === c.id ? null : c.id)}>
            <td><b>{c.name}</b> <span className="note">{c.id}</span></td><td>{inr(c.spend)}</td><td>{num(c.identified)}</td><td>{num(c.registered)}</td><td>{num(c.confirmed)}</td><td>{num(c.verified)}</td>
            <td>{c.showUp === null ? "–" : c.showUp + "%"}</td><td>{c.cpl === null ? "–" : "₹" + c.cpl}</td><td>{c.cpvea === null ? "–" : "₹" + c.cpvea}</td><td><span className={"chip " + c.verdict} title={c.rule}>{c.verdict}</span></td></tr>
          {open === c.id && <tr key={c.id + "d"}><td colSpan={10} style={{ textAlign: "left", background: "#fafbfd" }}>
            <div className="small"><b>Owner:</b> {c.owner} · <b>Registration rate:</b> {c.regRate ?? "–"}% · <b>No-shows:</b> {c.noShows ?? "–"}<br /><b>Rule applied:</b> {c.rule}<br />
              <b>Linked tasks:</b> {s.tasks.filter((t) => t.campaign === c.id).map((t) => `#${t.id} ${t.title} (${t.status})`).join("; ") || "none"}</div>
            <button className="btn sec" style={{ marginTop: 6 }} onClick={async (e) => { e.stopPropagation(); await fetch("/api/tasks", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: `Review ${c.name}: verdict ${c.verdict}`, owner: c.owner, deadline: "2025-04-30", campaign: c.id, metric: "cost_per_attendee", notes: c.rule }) }); onTask(); }}>+ Create review task for {c.owner}</button>
          </td></tr>}</>))}
        </tbody></table>
        <p className="note">Click a row for detail. Verdicts apply the Part A scale/change/stop thresholds; hover a chip for the rule. Before the event, cost per attendee and show-up are not yet defined.</p>
      </div>
      <div className="card"><h3>Cost per verified attendee by campaign</h3>
        {m.channels.map((c) => (<div key={c.id} className="frow"><span>{c.name}</span><div className="bar"><i style={{ width: ((c.cpvea ?? 0) / maxC) * 100 + "%", background: c.verdict === "stop" ? "var(--bad)" : c.verdict === "scale" ? "var(--good)" : "var(--navy)" }} /></div><span style={{ textAlign: "right" }}>{c.cpvea ? "₹" + c.cpvea : "–"}</span></div>))}
      </div>
    </div>
  );
}

function Leaks({ s, onTask, setTab }: { s: State; onTask: () => void; setTab: (t: any) => void }) {
  const l = s.metrics.leaks;
  const pools: [string, number, string, string][] = [
    ["Warm leads who never registered", l.warmRecoverable, `Out of ${l.neverRegistered} never-registered; ${l.optedOutExcluded} opted-out are excluded and must not be contacted.`, "Send a registration nudge to warm leads (not opted-out)"],
    ["Waitlisted", l.waitlisted, "Promote as capacity allows.", "Promote waitlisted registrations and reconfirm"],
    ["Cancelled", l.cancelled, "Re-engage; some re-confirm later in the data.", "Win-back message to cancelled registrations"],
    ["Interested, never confirmed", l.pendingInterested, "Registered but not confirmed.", "Chase confirmation for interested registrations"],
    ["Gate denied, not admitted", l.gateDeniedNotAdmitted, `${l.gatePendingEvents} check-ins are pending verification.`, "Fix gate/QR verification for denied and pending check-ins"],
  ];
  return (<div className="grid g2">{pools.map(([n, v, note, task]) => (
    <div className="card" key={n}><h3>{n}</h3><div className="kpi"><div className="v">{num(v)}</div></div><div className="note">{note}</div>
      <button className="btn sec" style={{ marginTop: 8 }} onClick={async () => { await fetch("/api/tasks", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: task, owner: s.owners[0], deadline: "2025-04-30", metric: "leak_pool", notes: `${n}: ${v} as of ${s.metrics.asOf}` }) }); onTask(); setTab("Execution"); }}>+ Create task</button></div>))}</div>);
}

function Execution({ s, asOf, refresh }: { s: State; asOf: string; refresh: () => void }) {
  const [f, setF] = useState({ title: "", owner: s.owners[0], deadline: "2025-04-30", campaign: "", metric: "", notes: "" });
  const [sp, setSp] = useState({ campaign: s.campaigns[0].id, date: asOf, amount: "1000", note: "" });
  const [rs, setRs] = useState({ registrationId: "R0001", status: "cancelled", date: asOf });
  const [ci, setCi] = useState({ registrationId: "R0001", date: "2025-04-12" });
  const [msg, setMsg] = useState("");
  const post = async (url: string, body: any) => { const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); const d = await r.json(); setMsg(r.ok ? "Saved. Analytics updated." : d.error); refresh(); return r.ok; };
  const patch = async (id: number, p: any) => { await fetch("/api/tasks", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, ...p }) }); refresh(); };
  const open = s.tasks.filter((t) => t.status !== "done").length;
  return (
    <div className="grid">
      <div className="card"><h3>New task</h3>
        <form className="form" onSubmit={async (e) => { e.preventDefault(); if (await post("/api/tasks", { ...f, campaign: f.campaign || null })) setF({ ...f, title: "", notes: "" }); }}>
          <label style={{ gridColumn: "span 2" }}>Title<input required minLength={3} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
          <label>Owner<select value={f.owner} onChange={(e) => setF({ ...f, owner: e.target.value })}>{s.owners.map((o) => <option key={o}>{o}</option>)}</select></label>
          <label>Deadline<input type="date" required value={f.deadline} onChange={(e) => setF({ ...f, deadline: e.target.value })} /></label>
          <label>Campaign<select value={f.campaign} onChange={(e) => setF({ ...f, campaign: e.target.value })}><option value="">–</option>{s.campaigns.map((c) => <option key={c.id} value={c.id}>{c.id} {c.name}</option>)}</select></label>
          <label>Notes<input value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></label>
          <button className="btn">Add task</button></form>
        {msg && <div className="note" style={{ marginTop: 6 }}>{msg}</div>}
      </div>
      <div className="card tw"><h3>Tasks ({open} open)</h3>
        {s.tasks.length === 0 ? <div className="note">No tasks yet. Create one above, from the Channels or Leaks tabs, or confirm one proposed by the analyst.</div> :
          <table><thead><tr><th>#</th><th>Task</th><th>Owner</th><th>Due</th><th>Campaign</th><th>Source</th><th>Status</th><th></th></tr></thead><tbody>
            {s.tasks.map((t) => (<tr key={t.id}><td>{t.id}</td><td style={{ textAlign: "left", whiteSpace: "normal", minWidth: 220 }}>{t.title}<div className="note">{t.notes}</div></td>
              <td><select value={t.owner} onChange={(e) => patch(t.id, { owner: e.target.value })}>{s.owners.map((o) => <option key={o}>{o}</option>)}</select></td>
              <td><input type="date" value={t.deadline} onChange={(e) => patch(t.id, { deadline: e.target.value })} /></td><td>{t.campaign ?? "–"}</td><td>{t.source === "ai" ? "AI (confirmed)" : "manual"}</td>
              <td><select value={t.status} onChange={(e) => patch(t.id, { status: e.target.value })}><option value="todo">To do</option><option value="in_progress">In progress</option><option value="done">Done</option></select></td>
              <td><button className="btn danger" onClick={async () => { await fetch("/api/tasks?id=" + t.id, { method: "DELETE" }); refresh(); }}>Delete</button></td></tr>))}
          </tbody></table>}
      </div>
      <div className="card"><h3>Data changes (overlay on the original dataset; Reset restores it)</h3>
        <p className="note">These edits are saved and flow into every metric, as of their date. Try one, then watch Overview/Channels change.</p>
        <div className="grid g2">
          <form className="form" onSubmit={(e) => { e.preventDefault(); post("/api/edits", { type: "spend", ...sp }); }}><b style={{ gridColumn: "1/-1" }}>Add spend entry</b>
            <label>Campaign<select value={sp.campaign} onChange={(e) => setSp({ ...sp, campaign: e.target.value })}>{s.campaigns.map((c) => <option key={c.id} value={c.id}>{c.id} {c.name}</option>)}</select></label>
            <label>Date<input type="date" min="2025-01-15" max="2025-04-20" value={sp.date} onChange={(e) => setSp({ ...sp, date: e.target.value })} /></label>
            <label>Amount ₹ (negative = credit)<input type="number" value={sp.amount} onChange={(e) => setSp({ ...sp, amount: e.target.value })} /></label><button className="btn">Add</button></form>
          <form className="form" onSubmit={(e) => { e.preventDefault(); post("/api/edits", { type: "reg_status", ...rs }); }}><b style={{ gridColumn: "1/-1" }}>Change a registration status</b>
            <label>Registration id<input value={rs.registrationId} onChange={(e) => setRs({ ...rs, registrationId: e.target.value.trim() })} placeholder="R0001" /></label>
            <label>New status<select value={rs.status} onChange={(e) => setRs({ ...rs, status: e.target.value })}><option>interested</option><option>confirmed</option><option>waitlisted</option><option>cancelled</option></select></label>
            <label>Effective date<input type="date" min="2025-01-15" max="2025-04-20" value={rs.date} onChange={(e) => setRs({ ...rs, date: e.target.value })} /></label><button className="btn">Apply</button></form>
          <form className="form" onSubmit={(e) => { e.preventDefault(); post("/api/edits", { type: "checkin", ...ci }); }}><b style={{ gridColumn: "1/-1" }}>Record a verified check-in</b>
            <label>Registration id<input value={ci.registrationId} onChange={(e) => setCi({ ...ci, registrationId: e.target.value.trim() })} /></label>
            <label>Day<select value={ci.date} onChange={(e) => setCi({ ...ci, date: e.target.value })}><option>2025-04-12</option><option>2025-04-13</option></select></label><button className="btn">Record</button></form>
        </div>
        <div className="note" style={{ marginTop: 8 }}>{s.edits.length} edit(s) applied: {s.edits.slice(-4).map((e) => e.type).join(", ") || "none"}</div>
      </div>
    </div>
  );
}

function Plan({ s, asOf }: { s: State; asOf: string }) {
  const [q, setQ] = useState({ from: "C02", to: "C05", amount: "10000" });
  const [res, setRes] = useState<any>(null);
  const run = async () => setRes(await (await fetch(`/api/projection?asOf=${asOf}&from=${q.from}&to=${q.to}&amount=${q.amount}`)).json());
  const f = s.metrics.funnel;
  return (
    <div className="grid">
      <div className="card tw"><h3>Part A plan vs 2025 actual</h3>
        <table><thead><tr><th>Scenario</th><th>Verified attendees</th><th>vs 2025</th><th>Cost / attendee</th></tr></thead><tbody>
          <tr><td>2025 actual (live, as of {asOf})</td><td>{num(f.verified)}</td><td>–</td><td>{s.metrics.money.cpvea ? "₹" + s.metrics.money.cpvea : "–"}</td></tr>
          <tr><td>Downside check</td><td>2,157</td><td>+5%</td><td>₹139</td></tr><tr><td>Base</td><td>2,380</td><td>+16%</td><td>₹126</td></tr><tr><td>Stretch</td><td>2,906</td><td>+42%</td><td>₹103</td></tr></tbody></table>
        <p className="note">Scenario rows are the Part A model outputs (₹3L cap), static by design. Only the 2025 row is live.</p></div>
      <div className="card"><h3>Budget-shift what-if</h3>
        <div className="form"><label>From<select value={q.from} onChange={(e) => setQ({ ...q, from: e.target.value })}>{s.campaigns.map((c) => <option key={c.id} value={c.id}>{c.id} {c.name}</option>)}</select></label>
          <label>To<select value={q.to} onChange={(e) => setQ({ ...q, to: e.target.value })}>{s.campaigns.map((c) => <option key={c.id} value={c.id}>{c.id} {c.name}</option>)}</select></label>
          <label>Amount ₹<input type="number" value={q.amount} onChange={(e) => setQ({ ...q, amount: e.target.value })} /></label><button className="btn" onClick={run}>Estimate</button></div>
        {res && (res.error ? <p className="note" style={{ color: "var(--bad)" }}>{res.error}</p> : <div style={{ marginTop: 10 }}>
          <b>Net verified attendees: {res.netVerifiedAttendees.low} to {res.netVerifiedAttendees.high} (base {res.netVerifiedAttendees.base})</b>
          <div className="note">Source channel {res.from.change}; destination +{res.to.low} to +{res.to.high}. {res.assumptions}</div></div>)}
      </div>
    </div>
  );
}

function Audit({ s, refresh }: { s: State; refresh: () => void }) {
  const m = s.metrics;
  return (
    <div className="grid">
      <div className="card"><h3>Original dataset</h3><p className="note">The original data is never modified. Your edits are an overlay. <a href="/original-dataset.json" download>Download the cleaned original dataset (JSON)</a>.</p>
        <button className="btn danger" onClick={async () => { if (confirm("Reset: delete all tasks and data edits and restore the original dataset?")) { await fetch("/api/reset", { method: "POST" }); refresh(); } }}>Reset to original dataset</button></div>
      <div className="grid g2">
        <div className="card"><h3>Metric definitions</h3>{Object.entries(m.definitions).map(([k, v]) => <p key={k} className="small"><b>{k}:</b> {v}</p>)}</div>
        <div className="card"><h3>Data quality</h3>
          {Object.entries(m.dataQuality.dedupedRows).map(([k, v]) => <p key={k} className="small"><b>{k}:</b> {v.raw} raw → {v.unique} unique ({v.removed} identical duplicates removed)</p>)}
          <p className="small">{m.dataQuality.internalExcluded} internal/staff/test people excluded from all external metrics.</p>
          <p className="small">{m.anonymous.rowsFlaggedSessionsGtClicks} daily rows have landing sessions greater than clicks (flagged, not hidden).</p>
          <p className="small">Anonymous marketing (aggregates, not people): {num(m.anonymous.impressions)} impressions, {num(m.anonymous.clicks)} clicks, {num(m.anonymous.landingSessions)} sessions, {num(m.anonymous.registrationStarts)} form starts (CTR {m.anonymous.ctr}%).</p></div></div>
      <div className="card tw"><h3>Change log</h3>{s.log.length === 0 ? <div className="note">No changes yet.</div> :
        <table><thead><tr><th>When</th><th>Who</th><th>Action</th><th>Detail</th></tr></thead><tbody>{s.log.map((l) => <tr key={l.id}><td>{new Date(l.at).toLocaleString()}</td><td>{l.actor}</td><td>{l.action}</td><td style={{ textAlign: "left", whiteSpace: "normal" }}>{l.detail}</td></tr>)}</tbody></table>}</div>
    </div>
  );
}
