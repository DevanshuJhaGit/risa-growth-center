"use client";
import { Fragment, useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Check, X, RotateCcw, Download, ListChecks } from "lucide-react";
import { defaultDeadline } from "@/lib/dates";
import { Card, PageHead, Status, api, inr, inr2, num, pct, shortDate, type State } from "./ui";
import { useInsights } from "./Overview";

export function Execution({ s, asOf, refresh, askAnalyst }: { s: State; asOf: string; refresh: () => void; askAnalyst: (q: string) => void }) {
  const [f, setF] = useState({ title: "", owner: s.owners[0], deadline: defaultDeadline(asOf), campaign: "", notes: "" });
  const [sp, setSp] = useState({ campaign: s.campaigns[0].id, date: asOf, amount: "1000" });
  const [rs, setRs] = useState({ registrationId: "R0001", status: "cancelled", date: asOf });
  const [ci, setCi] = useState({ registrationId: "R0391", date: "2025-04-12" });
  const [editing, setEditing] = useState<{ id: number; title: string; notes: string } | null>(null);
  const [msg, setMsg] = useState<{ text: string; err?: boolean }>({ text: "" });
  const post = async (url: string, body: unknown) => { const r = await api(url, "POST", body); setMsg(r.ok ? { text: "Saved. Analytics updated" } : { text: r.error, err: true }); refresh(); return r.ok; };
  const patch = async (id: number, p: Record<string, unknown>) => { const r = await api("/api/tasks", "PATCH", { id, ...p }); if (!r.ok) setMsg({ text: r.error, err: true }); refresh(); return r.ok; };
  const open = s.tasks.filter((t) => t.status !== "done");
  const overdue = open.filter((t) => t.deadline < asOf).length;
  const campName = Object.fromEntries(s.campaigns.map((c) => [c.id, c.name]));
  return (
    <>
      <PageHead eyebrow="Execute" title="Tasks and data changes" intro="Who does what by when. Data changes are saved as an overlay on the original dataset and flow into every metric from their date" />
      {s.tasks.length === 0 ? (
        <section className="card empty">
          <div className="iconcircle"><ListChecks size={18} strokeWidth={1.5} /></div>
          <div style={{ flex: 1, minWidth: 220 }}>
            <h2>No tasks yet</h2>
            <p className="small" style={{ margin: "4px 0 0" }}>Add one below, create one from Channels or Leaks, or let the analyst draft one from the data</p>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn sec" onClick={() => document.getElementById("new-task-title")?.focus()}><Plus size={16} strokeWidth={1.5} />Add a task</button>
            <button className="btn" onClick={() => askAnalyst("What should we do first, based on the data? Draft the task.")}>Ask the analyst what to do</button>
          </div>
        </section>
      ) : (
        <div className="grid g3">
          <div className="card stat"><div className="label">Open tasks</div><div className="figure"><div className="value">{num(open.length)}</div><div className="sub">{num(s.tasks.length - open.length)} done</div></div></div>
          <div className="card stat"><div className="label">Overdue at {shortDate(asOf)}</div><div className="figure"><div className="value" style={{ color: overdue ? "var(--bad)" : undefined }}>{num(overdue)}</div><div className="sub">Deadline before the as-of date, not done</div></div></div>
          <div className="card stat"><div className="label">From the analyst</div><div className="figure"><div className="value">{num(s.tasks.filter((t) => t.source === "ai").length)}</div><div className="sub">Drafted by AI, confirmed by a person</div></div></div>
        </div>
      )}

      <Card title="New task">
        <form className="form" onSubmit={async (e) => { e.preventDefault(); if (await post("/api/tasks", { ...f, campaign: f.campaign || null })) setF({ ...f, title: "", notes: "" }); }}>
          <label className="f span2">Title<input id="new-task-title" required minLength={3} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
          <label className="f">Owner<select value={f.owner} onChange={(e) => setF({ ...f, owner: e.target.value })}>{s.owners.map((o) => <option key={o}>{o}</option>)}</select></label>
          <label className="f">Deadline<input type="date" required value={f.deadline} onChange={(e) => setF({ ...f, deadline: e.target.value })} /></label>
          <label className="f">Campaign<select value={f.campaign} onChange={(e) => setF({ ...f, campaign: e.target.value })}><option value="">None</option>{s.campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label className="f span2">Notes<input value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></label>
          <button className="btn"><Plus size={16} strokeWidth={1.5} />Add task</button>
        </form>
      </Card>
      {msg.text && <div className={"msg" + (msg.err ? " err" : "")}>{msg.text}</div>}

      {s.tasks.length > 0 && <section className="card flush tw">
        {(
          <table>
            <thead><tr><th>#</th><th className="l">Task</th><th className="l">Owner</th><th className="l">Due</th><th className="l">Campaign</th><th className="l">Source</th><th className="l">Status</th><th></th></tr></thead>
            <tbody>
              {s.tasks.map((t) => (
                <tr key={t.id}>
                  <td className="num">{t.id}</td>
                  <td className="l wrap" style={{ minWidth: 260 }}>
                    {editing?.id === t.id ? (
                      <div className="grid" style={{ gap: 6 }}>
                        <input value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} aria-label="Task title" />
                        <input value={editing.notes} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} aria-label="Task notes" placeholder="Notes" />
                      </div>
                    ) : (<><div style={{ fontWeight: 600 }}>{t.title}</div>{t.notes && <div className="note">{t.notes}</div>}</>)}
                  </td>
                  <td className="l"><select value={t.owner} onChange={(e) => patch(t.id, { owner: e.target.value })} aria-label="Owner">{s.owners.map((o) => <option key={o}>{o}</option>)}</select></td>
                  <td className="l"><input type="date" value={t.deadline} onChange={(e) => patch(t.id, { deadline: e.target.value })} aria-label="Deadline" style={{ color: t.status !== "done" && t.deadline < asOf ? "var(--bad)" : undefined }} /></td>
                  <td className="l">{t.campaign ? campName[t.campaign] ?? t.campaign : <span className="note">–</span>}</td>
                  <td className="l">{t.source === "ai" ? <span className="pill blue">AI, confirmed</span> : <span className="pill">Manual</span>}</td>
                  <td className="l"><select value={t.status} onChange={(e) => patch(t.id, { status: e.target.value })} aria-label="Status"><option value="todo">To do</option><option value="in_progress">In progress</option><option value="done">Done</option></select></td>
                  <td>
                    <div className="row" style={{ gap: 4, justifyContent: "flex-end" }}>
                      {editing?.id === t.id ? (<>
                        <button className="btn sm icon" title="Save" aria-label="Save" onClick={async () => { if (await patch(t.id, { title: editing.title, notes: editing.notes })) setEditing(null); }}><Check size={14} strokeWidth={1.5} /></button>
                        <button className="btn ghost sm icon" title="Cancel" aria-label="Cancel" onClick={() => setEditing(null)}><X size={14} strokeWidth={1.5} /></button>
                      </>) : <button className="btn ghost sm icon" title="Edit title and notes" aria-label="Edit" onClick={() => setEditing({ id: t.id, title: t.title, notes: t.notes })}><Pencil size={14} strokeWidth={1.5} /></button>}
                      <button className="btn ghost sm icon" title="Delete" aria-label="Delete" onClick={async () => { if (confirm(`Delete task #${t.id}?`)) { await api("/api/tasks?id=" + t.id, "DELETE"); refresh(); } }}><Trash2 size={14} strokeWidth={1.5} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>}

      <Card title="Data changes" meta={`${num(s.edits.length)} applied · Reset in Data & audit restores the original`}>
        <div className="grid g3">
          <form className="form" style={{ gridTemplateColumns: "1fr" }} onSubmit={(e) => { e.preventDefault(); post("/api/edits", { type: "spend", ...sp }); }}>
            <div className="small"><b>Log spend</b> · negative for a credit</div>
            <label className="f">Campaign<select value={sp.campaign} onChange={(e) => setSp({ ...sp, campaign: e.target.value })}>{s.campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <div className="form" style={{ gridTemplateColumns: "1fr 1fr" }}>
              <label className="f">Date<input type="date" min="2025-01-15" max="2025-04-20" value={sp.date} onChange={(e) => setSp({ ...sp, date: e.target.value })} /></label>
              <label className="f">Amount ₹<input type="number" value={sp.amount} onChange={(e) => setSp({ ...sp, amount: e.target.value })} /></label>
            </div>
            <button className="btn sec">Add spend</button>
          </form>
          <form className="form" style={{ gridTemplateColumns: "1fr" }} onSubmit={(e) => { e.preventDefault(); post("/api/edits", { type: "reg_status", ...rs }); }}>
            <div className="small"><b>Change a registration status</b></div>
            <label className="f">Registration id<input value={rs.registrationId} onChange={(e) => setRs({ ...rs, registrationId: e.target.value.trim() })} placeholder="R0001" /></label>
            <div className="form" style={{ gridTemplateColumns: "1fr 1fr" }}>
              <label className="f">New status<select value={rs.status} onChange={(e) => setRs({ ...rs, status: e.target.value })}><option value="interested">Interested</option><option value="confirmed">Confirmed</option><option value="waitlisted">Waitlisted</option><option value="cancelled">Cancelled</option></select></label>
              <label className="f">Effective<input type="date" min="2025-01-15" max="2025-04-20" value={rs.date} onChange={(e) => setRs({ ...rs, date: e.target.value })} /></label>
            </div>
            <button className="btn sec">Apply status</button>
          </form>
          <form className="form" style={{ gridTemplateColumns: "1fr" }} onSubmit={(e) => { e.preventDefault(); post("/api/edits", { type: "checkin", ...ci }); }}>
            <div className="small"><b>Record a verified check-in</b></div>
            <label className="f">Registration id<input value={ci.registrationId} onChange={(e) => setCi({ ...ci, registrationId: e.target.value.trim() })} /></label>
            <label className="f">Day<select value={ci.date} onChange={(e) => setCi({ ...ci, date: e.target.value })}><option value="2025-04-12">Sat 12 Apr</option><option value="2025-04-13">Sun 13 Apr</option></select></label>
            <button className="btn sec">Record check-in</button>
          </form>
        </div>
      </Card>
    </>
  );
}

export function Plan({ s, asOf, version }: { s: State; asOf: string; version: string }) {
  const [q, setQ] = useState({ from: "C02", to: "C05", amount: "10000" });
  const [res, setRes] = useState<any>(null);
  const run = async () => setRes(await (await fetch(`/api/projection?asOf=${asOf}&from=${q.from}&to=${q.to}&amount=${q.amount}`)).json());
  const f = s.metrics.funnel;
  const rows: [string, string, string, string, boolean][] = [
    [`2025 actual at ${shortDate(asOf)}`, num(f.verified), "–", s.metrics.money.cpvea ? inr2(s.metrics.money.cpvea) : "–", true],
    ["Downside check", "2,157", "+5%", "₹139", false], ["Base", "2,380", "+16%", "₹126", false], ["Stretch", "2,906", "+42%", "₹103", false],
  ];
  return (
    <>
      <PageHead eyebrow="Decide" title="Plan and what-if" intro="The Part A targets next to the live numbers, a run-rate outlook before the event, and a budget-shift estimate" />
      <div className="grid split-main">
        <section className="card flush tw">
          <div className="card-head" style={{ padding: "24px 24px 0" }}><h2>Part A plan vs 2025</h2><span className="meta">Scenario rows are Part A model outputs at a ₹3,00,000 cap</span></div>
          <table>
            <thead><tr><th>Scenario</th><th>Verified attendees</th><th>vs 2025</th><th>Cost / attendee</th></tr></thead>
            <tbody>{rows.map(([n, v, d, c, live]) => <tr key={n}><td>{live ? <b>{n}</b> : n}</td><td><span className="strong">{v}</span></td><td>{d}</td><td>{c}</td></tr>)}</tbody>
          </table>
        </section>
        <Card title="Budget-shift what-if" meta="Part A power-law model">
          <div className="form" style={{ gridTemplateColumns: "1fr" }}>
            <label className="f">Move from<select value={q.from} onChange={(e) => setQ({ ...q, from: e.target.value })}>{s.campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <label className="f">To<select value={q.to} onChange={(e) => setQ({ ...q, to: e.target.value })}>{s.campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <label className="f">Amount ₹<input type="number" value={q.amount} onChange={(e) => setQ({ ...q, amount: e.target.value })} /></label>
            <button className="btn" onClick={run}>Estimate</button>
          </div>
          {res && (res.error ? <p className="msg err">{res.error}</p> : (
            <div className="callout blue" style={{ marginTop: 16 }}>
              <b>{res.netVerifiedAttendees.base > 0 ? "+" : ""}{num(res.netVerifiedAttendees.base)} verified attendees</b> (range {num(res.netVerifiedAttendees.low)} to {num(res.netVerifiedAttendees.high)})
              <div className="note" style={{ marginTop: 4 }}>Source {num(res.from.change)}; destination +{num(res.to.low)} to +{num(res.to.high)}. {res.assumptions}</div>
            </div>
          ))}
        </Card>
      </div>
      <Outlook asOf={asOf} version={version} />
    </>
  );
}

function Outlook({ asOf, version }: { asOf: string; version: string }) {
  const [su, setSu] = useState(77), [wk, setWk] = useState(125);
  const d = useInsights(asOf, version, su, wk);
  const o = d?.outlook;
  return (
    <Card title="Projected outcome at the event" meta="Run-rate, not a forecast">
      {!o ? <div className="note">Loading</div> : !o.applicable ? <p className="note" style={{ margin: 0 }}>{o.reason} Move the date earlier than 12 Apr to see a projection</p> : (
        <div className="grid split-main" style={{ gap: 24 }}>
          <div>
            <table>
              <thead><tr><th>Case</th><th>Registrations</th><th>Confirmed</th><th>Verified attendees</th></tr></thead>
              <tbody>{(["low", "base", "high"] as const).map((k) => <tr key={k}><td>{k === "base" ? <b>Base</b> : k === "low" ? "Low" : "High"}</td><td>{num(o.projected[k].registrations)}</td><td>{num(o.projected[k].confirmed)}</td><td><span className="strong">{num(o.projected[k].verifiedAttendees)}</span></td></tr>)}</tbody>
            </table>
            <p className="small" style={{ marginBottom: 0 }}>Base projection is <b>{pct(o.vsGoal.pctOfGoal)}</b> of the {num(o.vsGoal.registrationGoal)} registration goal (gap {num(o.vsGoal.gap)}), and {o.vsPartA.baseProjectionVsPartABase >= 0 ? "+" : "−"}{num(Math.abs(o.vsPartA.baseProjectionVsPartABase))} against the Part A base of 2,380</p>
          </div>
          <div className="grid" style={{ alignContent: "start" }}>
            <label className="f">Assumed show-up %<input type="number" min={40} max={95} value={su} onChange={(e) => setSu(Number(e.target.value))} /></label>
            <label className="f">Assumed walk-ins<input type="number" min={0} max={1000} value={wk} onChange={(e) => setWk(Number(e.target.value))} /></label>
            <div className="note">{o.daysToEvent} days to the event · recent pace {o.runRatePerDay.last7d}/day (7d), {o.runRatePerDay.last14d}/day (14d), {o.runRatePerDay.last28d}/day (28d). {o.assumptions.method}</div>
          </div>
        </div>
      )}
    </Card>
  );
}

type Range = { scale: number; change: number };
const RULES: { key: "provenCpl" | "digitalCpvea" | "digitalShowUp" | "referralCpvea"; title: string; unit: string; lowerIsBetter: boolean; applies: string }[] = [
  { key: "provenCpl", title: "Proven channels · cost per lead", unit: "₹", lowerIsBetter: true, applies: "Ambassadors, college partnerships, organic search, community groups" },
  { key: "digitalCpvea", title: "Digital · cost per verified attendee", unit: "₹", lowerIsBetter: true, applies: "Paid social, creator partners (judged on the worse of cost and show-up)" },
  { key: "digitalShowUp", title: "Digital · show-up", unit: "%", lowerIsBetter: false, applies: "Paid social, creator partners" },
  { key: "referralCpvea", title: "Referrals · cost per verified attendee", unit: "₹", lowerIsBetter: true, applies: "Student referrals" },
];

export function Settings({ s, refresh }: { s: State; refresh: () => void }) {
  const [v, setV] = useState(() => ({ ...s.settings, budgetCap: s.settings.budgetCap === null ? "" : String(s.settings.budgetCap) }));
  const [msg, setMsg] = useState<{ text: string; err?: boolean }>({ text: "" });
  useEffect(() => { setV({ ...s.settings, budgetCap: s.settings.budgetCap === null ? "" : String(s.settings.budgetCap) }); }, [s.settings]);
  const set = (k: (typeof RULES)[number]["key"], part: keyof Range, n: string) => setV({ ...v, [k]: { ...(v[k] as Range), [part]: Number(n) } });
  const save = async (body: unknown) => { const r = await api("/api/settings", "PUT", body); setMsg(r.ok ? { text: "Saved. Every verdict, budget figure and the analyst now use these values" } : { text: r.error, err: true }); refresh(); };
  return (
    <>
      <PageHead eyebrow="Constraints" title="Thresholds and budget" intro="The rules that decide scale, change or stop, and the budget everything is measured against. Defaults are the Part A values" actions={<button className="btn sec" onClick={() => save({ restoreDefaults: true })}><RotateCcw size={16} strokeWidth={1.5} />Restore Part A defaults</button>} />
      <form className="grid" onSubmit={(e) => { e.preventDefault(); save({ ...v, budgetCap: v.budgetCap === "" ? null : Number(v.budgetCap) }); }}>
        <div className="grid g2">
          {RULES.map((r) => {
            const x = v[r.key] as Range;
            return (
              <section key={r.key} className="card">
                <div className="card-head" style={{ marginBottom: 8 }}><h2>{r.title}</h2></div>
                <p className="note" style={{ marginTop: 0 }}>{r.applies}</p>
                <div className="row" style={{ gap: 4, margin: "12px 0 16px", fontSize: 12 }}>
                  <span className="pill scale" style={{ flex: 1, justifyContent: "center" }}>Scale {r.lowerIsBetter ? "≤" : "≥"} {r.unit === "₹" ? "₹" + num(x.scale) : x.scale + "%"}</span>
                  <span className="pill change" style={{ flex: 1, justifyContent: "center" }}>Change {r.lowerIsBetter ? "≤" : "≥"} {r.unit === "₹" ? "₹" + num(x.change) : x.change + "%"}</span>
                  <span className="pill stop" style={{ flex: 1, justifyContent: "center" }}>Stop {r.lowerIsBetter ? ">" : "<"} {r.unit === "₹" ? "₹" + num(x.change) : x.change + "%"}</span>
                </div>
                <div className="form" style={{ gridTemplateColumns: "1fr 1fr" }}>
                  <label className="f">Scale limit {r.unit}<input type="number" min={0} step="any" required value={x.scale} onChange={(e) => set(r.key, "scale", e.target.value)} /></label>
                  <label className="f">Change limit {r.unit}<input type="number" min={0} step="any" required value={x.change} onChange={(e) => set(r.key, "change", e.target.value)} /></label>
                </div>
              </section>
            );
          })}
        </div>
        <Card title="Budget cap" meta={`In force now: ${inr(s.metrics.money.budget)}, from ${s.metrics.money.budgetSource}`}>
          <div className="form" style={{ gridTemplateColumns: "minmax(0, 320px) auto", justifyContent: "start" }}>
            <label className="f">Cap ₹ (leave empty to use the dataset target)<input type="number" min={1000} step={1000} value={v.budgetCap} onChange={(e) => setV({ ...v, budgetCap: e.target.value })} placeholder="Dataset target" /></label>
            <button className="btn">Save settings</button>
          </div>
        </Card>
        {msg.text && <div className={"msg" + (msg.err ? " err" : "")}>{msg.text}</div>}
      </form>
    </>
  );
}

export function Audit({ s, refresh }: { s: State; refresh: () => void }) {
  const m = s.metrics;
  return (
    <>
      <PageHead eyebrow="Trust" title="Data and audit" intro="The original dataset is never modified. Edits, campaign plans and settings are an overlay, and every change is logged" />
      <div className="grid split-main">
        <Card title="Change log" meta={`Last reset ${s.lastReset ? new Date(s.lastReset).toLocaleString("en-GB") : "never"}`}>
          {s.log.length === 0 ? <div className="note">No changes yet</div> : (
            <div className="tw"><table>
              <thead><tr><th className="l">When</th><th className="l">Who</th><th className="l">Action</th><th className="l">Detail</th></tr></thead>
              <tbody>{s.log.map((l) => <tr key={l.id}><td className="l note">{new Date(l.at).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" })}</td><td className="l">{l.actor}</td><td className="l"><code style={{ fontFamily: "var(--mono)", fontSize: 12 }}>{l.action}</code></td><td className="l wrap small">{l.detail}</td></tr>)}</tbody>
            </table></div>
          )}
        </Card>
        <div className="grid" style={{ alignContent: "start" }}>
          <Card title="Original dataset">
            <p className="small" style={{ marginTop: 0 }}>Cleaned from the supplied Attendee Dataset. Reset removes every task, edit, campaign plan and setting</p>
            <div className="row wrap-row">
              <a className="btn sec" href="/original-dataset.json" download><Download size={16} strokeWidth={1.5} />Download JSON</a>
              <button className="btn danger" onClick={async () => { if (confirm("Reset: delete all tasks, data edits, campaign plans and settings, and restore the original dataset?")) { await api("/api/reset", "POST"); refresh(); } }}><RotateCcw size={16} strokeWidth={1.5} />Reset to original</button>
            </div>
          </Card>
          <Card title="Data quality">
            <div className="list" style={{ gap: 8 }}>
              {Object.entries(m.dataQuality.dedupedRows).map(([k, v]) => <div key={k} className="small">{k.replace(/_/g, " ")}: {num(v.raw)} rows, {num(v.removed)} exact duplicates removed</div>)}
              <div className="small">{num(m.dataQuality.internalExcluded)} internal, staff and test people excluded from every external metric</div>
              <div className="small">{num(m.anonymous.rowsFlaggedSessionsGtClicks)} daily rows have more landing sessions than clicks (flagged, not hidden)</div>
              <div className="small">Anonymous marketing, kept apart from people: {num(m.anonymous.impressions)} impressions, {num(m.anonymous.clicks)} clicks (CTR {pct(m.anonymous.ctr)}), {num(m.anonymous.registrationStarts)} form starts</div>
            </div>
          </Card>
        </div>
      </div>
      <Card title="Metric definitions">
        <dl className="kv">{Object.entries(m.definitions).map(([k, v]) => <Fragment key={k}><dt style={{ textTransform: "capitalize" }}>{k}</dt><dd>{v}</dd></Fragment>)}</dl>
      </Card>
    </>
  );
}
