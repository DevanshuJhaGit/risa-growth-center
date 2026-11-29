"use client";
import { Fragment, useState } from "react";
import { Plus, UserX, Hourglass, XCircle, CircleDashed, ShieldAlert, ChevronDown, ChevronRight } from "lucide-react";
import { defaultDeadline } from "@/lib/dates";
import { Card, Meter, PageHead, Status, Verdict, api, inr, num, pct, GROUP_LABEL, type State } from "./ui";

export function Channels({ s, asOf, refresh }: { s: State; asOf: string; refresh: () => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const m = s.metrics;
  const ranked = [...m.channels].filter((c) => c.cpvea !== null).sort((a, b) => (a.cpvea ?? 0) - (b.cpvea ?? 0));
  const maxC = Math.max(1, ...ranked.map((c) => c.cpvea ?? 0));
  const reviewTask = async (c: (typeof m.channels)[number]) => {
    const r = await api("/api/tasks", "POST", { title: `Review ${c.name}: verdict ${c.verdict}`, owner: c.owner, deadline: defaultDeadline(asOf), campaign: c.id, metric: "cost_per_attendee", notes: c.rule });
    setMsg(r.ok ? `Task created for ${c.owner}. See Execution` : r.error); refresh();
  };
  return (
    <>
      <PageHead eyebrow="Diagnose" title="Which channels earn their budget" intro="Each campaign is judged against the scale, change or stop thresholds set in Settings. Hover a verdict for the rule, click a row for detail" />
      <section className="card flush tw">
        <table>
          <thead><tr><th>Campaign</th><th className="l">Status</th><th>Spend</th><th>Leads</th><th>Registered</th><th>Confirmed</th><th>Verified</th><th>Show-up</th><th>Cost / lead</th><th>Cost / attendee</th><th className="l">Verdict</th></tr></thead>
          <tbody>
            {m.channels.map((c) => (
              <Fragment key={c.id}>
                <tr className="click" onClick={() => setOpen(open === c.id ? null : c.id)} aria-expanded={open === c.id}>
                  <td><span className="row" style={{ gap: 6 }}>{open === c.id ? <ChevronDown size={16} strokeWidth={1.5} /> : <ChevronRight size={16} strokeWidth={1.5} />}<span className="strong">{c.name}</span><span className="id">{c.id}</span></span></td>
                  <td className="l"><Status s={c.status} /></td>
                  <td>{inr(c.spend)}</td><td>{num(c.identified)}</td><td>{num(c.registered)}</td><td>{num(c.confirmed)}</td><td>{num(c.verified)}</td>
                  <td>{pct(c.showUp)}</td><td>{c.cpl === null ? "–" : inr(c.cpl)}</td><td>{c.cpvea === null ? "–" : inr(c.cpvea)}</td>
                  <td className="l"><Verdict v={c.verdict} rule={c.rule} /></td>
                </tr>
                {open === c.id && (
                  <tr className="detail"><td colSpan={11}>
                    <div className="grid g2" style={{ gap: 24, padding: "8px 4px" }}>
                      <dl className="kv">
                        <dt>Owner</dt><dd>{c.owner}</dd>
                        <dt>Judged as</dt><dd>{GROUP_LABEL[c.ruleGroup]}</dd>
                        <dt>Rule</dt><dd>{c.rule}</dd>
                        <dt>Registration rate</dt><dd>{pct(c.regRate)} of leads · {c.noShows === null ? "no-shows after the event" : `${num(c.noShows)} no-shows`}</dd>
                        <dt>Planned budget</dt><dd>{c.plannedBudget === null ? "Not set (Campaigns)" : `${inr(c.plannedBudget)} · ${pct(c.budgetUsedPct)} used`}</dd>
                      </dl>
                      <div>
                        <div className="small" style={{ marginBottom: 8 }}><b>Linked tasks</b></div>
                        {s.tasks.filter((t) => t.campaign === c.id).map((t) => <div key={t.id} className="row" style={{ marginBottom: 6 }}><Status s={t.status} /><span className="small">#{t.id} {t.title}</span></div>)}
                        {!s.tasks.some((t) => t.campaign === c.id) && <div className="note">None yet</div>}
                        <button className="btn sec sm" style={{ marginTop: 12 }} onClick={(e) => { e.stopPropagation(); reviewTask(c); }}><Plus size={14} strokeWidth={1.5} />Review task for {c.owner}</button>
                      </div>
                    </div>
                  </td></tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </section>
      {msg && <div className="msg">{msg}</div>}
      <Card title="Cost per verified attendee, cheapest first" meta={m.preEvent ? "Defined once the gate opens" : `Overall ${inr(m.money.cpvea)}`}>
        {ranked.length === 0 ? <div className="note">No verified attendees at this date</div> : (
          <div className="list">
            {ranked.map((c) => (
              <div key={c.id} className="lrow">
                <span className="name">{c.name} <Verdict v={c.verdict} rule={c.rule} /></span><span className="val">{inr(c.cpvea)}</span>
                <Meter thick value={c.cpvea ?? 0} max={maxC} tone={c.verdict === "stop" ? "bad" : c.verdict === "scale" ? "" : "muted"} />
              </div>
            ))}
          </div>
        )}
      </Card>
    </>
  );
}

export function Campaigns({ s, refresh }: { s: State; refresh: () => void }) {
  const m = s.metrics;
  const [msg, setMsg] = useState<{ text: string; err?: boolean }>({ text: "" });
  const [f, setF] = useState({ name: "", owner: s.owners[0] ?? "", channel: "", plannedBudget: "", ruleGroup: "proven" });
  const save = async (id: string, patch: Record<string, unknown>) => {
    const r = await api("/api/campaigns", "PATCH", { id, ...patch });
    setMsg(r.ok ? { text: "Saved. Verdicts and budgets updated" } : { text: r.error, err: true }); refresh();
  };
  const over = m.money.plannedTotal > m.money.budget;
  return (
    <>
      <PageHead eyebrow="Manage" title="Campaign plans" intro="Owner, status, how each campaign is judged and how much it is planned to spend. Changes save immediately and flow into verdicts, budgets and the analyst" />
      <div className="grid g3">
        <div className="card stat"><div className="label">Planned across live campaigns</div><div className="value">{inr(m.money.plannedTotal)}</div><div className="sub">{m.money.plannedTotal ? `${pct(m.money.plannedVsBudgetPct)} of the ${inr(m.money.budget)} budget` : "No planned budgets set yet. Add them in the table"}</div></div>
        <div className="card stat"><div className="label">Spent so far</div><div className="value">{inr(m.money.spend)}</div><div className="sub">{inr(m.money.budgetLeft)} left in budget</div></div>
        <div className="card stat"><div className="label">Campaigns</div><div className="value">{m.channels.filter((c) => c.status === "active").length} active</div><div className="sub">{m.channels.filter((c) => c.status === "paused").length} paused · {m.channels.filter((c) => c.status === "stopped").length} stopped</div></div>
      </div>
      {over && <div className="callout bad"><b>Over-allocated.</b> Planned budgets total {inr(m.money.plannedTotal)}, {inr(m.money.plannedTotal - m.money.budget)} above the budget in force</div>}
      <section className="card flush tw">
        <table>
          <thead><tr><th>Campaign</th><th className="l">Owner</th><th className="l">Status</th><th className="l">Judged as</th><th>Planned ₹</th><th className="l" style={{ minWidth: 150 }}>Spent</th><th className="l">Verdict</th></tr></thead>
          <tbody>
            {m.channels.map((c) => (
              <tr key={c.id}>
                <td><span className="strong">{c.name}</span><span className="id">{c.id}</span>{c.custom && <span className="pill blue" style={{ marginLeft: 8 }}>Added in app</span>}</td>
                <td className="l"><input list="owners" defaultValue={c.owner} key={c.owner} onBlur={(e) => e.target.value.trim() !== c.owner && save(c.id, { owner: e.target.value })} style={{ width: 132 }} aria-label={`Owner of ${c.name}`} /></td>
                <td className="l"><select value={c.status} onChange={(e) => save(c.id, { status: e.target.value })} aria-label={`Status of ${c.name}`} style={{ minWidth: 100 }}><option value="active">Active</option><option value="paused">Paused</option><option value="stopped">Stopped</option></select></td>
                <td className="l"><select value={c.ruleGroup} onChange={(e) => save(c.id, { ruleGroup: e.target.value })} aria-label={`Rule group of ${c.name}`} style={{ minWidth: 104 }}><option value="proven">Proven</option><option value="digital">Digital</option><option value="referral">Referral</option></select></td>
                <td><input type="number" min={0} step={1000} placeholder="Not set" defaultValue={c.plannedBudget ?? ""} key={String(c.plannedBudget)} onBlur={(e) => { const v = e.target.value === "" ? null : Number(e.target.value); if (v !== c.plannedBudget) save(c.id, { plannedBudget: v }); }} style={{ width: 112, textAlign: "right" }} aria-label={`Planned budget of ${c.name}`} /></td>
                <td className="l">
                  <div className="num">{inr(c.spend)}{c.plannedBudget ? <span className="note"> · {pct(c.budgetUsedPct)}</span> : null}</div>
                  {c.plannedBudget ? <div style={{ marginTop: 4 }}><Meter value={c.spend} max={c.plannedBudget} tone={(c.budgetUsedPct ?? 0) > 100 ? "bad" : ""} /></div> : null}
                </td>
                <td className="l"><Verdict v={c.verdict} rule={c.rule} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        <datalist id="owners">{s.owners.map((o) => <option key={o} value={o} />)}</datalist>
      </section>
      {msg.text && <div className={"msg" + (msg.err ? " err" : "")}>{msg.text}</div>}
      <Card title="Add a campaign" meta="For a new bet such as a referral push or an inter-college contest. It starts with no people; log its spend in Execution">
        <form className="form" onSubmit={async (e) => {
          e.preventDefault();
          const r = await api("/api/campaigns", "POST", { ...f, plannedBudget: f.plannedBudget === "" ? null : Number(f.plannedBudget) });
          if (r.ok) { setF({ ...f, name: "", channel: "", plannedBudget: "" }); setMsg({ text: `${r.data.name} added as ${r.data.id}` }); } else setMsg({ text: r.error, err: true });
          refresh();
        }}>
          <label className="f span2">Name<input required minLength={3} maxLength={60} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Inter-college quiz league" /></label>
          <label className="f">Owner<input required list="owners" value={f.owner} onChange={(e) => setF({ ...f, owner: e.target.value })} /></label>
          <label className="f">Channel<input value={f.channel} onChange={(e) => setF({ ...f, channel: e.target.value })} placeholder="events" /></label>
          <label className="f">Judged as<select value={f.ruleGroup} onChange={(e) => setF({ ...f, ruleGroup: e.target.value })}><option value="proven">Proven · cost per lead</option><option value="digital">Digital</option><option value="referral">Referral</option></select></label>
          <label className="f">Planned budget ₹<input type="number" min={0} step={1000} value={f.plannedBudget} onChange={(e) => setF({ ...f, plannedBudget: e.target.value })} /></label>
          <button className="btn"><Plus size={16} strokeWidth={1.5} />Add campaign</button>
        </form>
      </Card>
    </>
  );
}

const POOLS = [
  { key: "warmRecoverable", title: "Warm leads who never registered", icon: UserX, task: "Send a registration nudge to warm leads (not opted-out)" },
  { key: "waitlisted", title: "Waitlisted", icon: Hourglass, task: "Promote waitlisted registrations and reconfirm" },
  { key: "cancelled", title: "Cancelled", icon: XCircle, task: "Win-back message to cancelled registrations" },
  { key: "pendingInterested", title: "Interested, never confirmed", icon: CircleDashed, task: "Chase confirmation for interested registrations" },
  { key: "gateDeniedNotAdmitted", title: "Turned away at the gate", icon: ShieldAlert, task: "Fix gate/QR verification for denied and pending check-ins" },
] as const;

export function Leaks({ s, asOf, refresh, go }: { s: State; asOf: string; refresh: () => void; go: (v: string) => void }) {
  const l = s.metrics.leaks;
  const camp = Object.fromEntries(s.metrics.channels.map((c) => [c.id, c]));
  const notes: Record<string, string> = {
    warmRecoverable: `Out of ${num(l.neverRegistered)} who never registered. ${num(l.optedOutExcluded)} opted out and must not be contacted`,
    waitlisted: "Promote as capacity allows",
    cancelled: "Some re-confirm later in the data",
    pendingInterested: "Registered but not confirmed",
    gateDeniedNotAdmitted: `${num(l.gatePendingEvents)} more check-ins are pending verification`,
  };
  return (
    <>
      <PageHead eyebrow="Diagnose" title="Where interested people drop out" intro="Each pool is split by the campaign that first reached them, and its task goes to the owner of the campaign holding the most" />
      <div className="grid g3">
        {POOLS.map(({ key, title, icon: Icon, task }) => {
          const split = Object.entries(l.byCampaign[key]).sort((a, b) => b[1] - a[1]);
          const top = split.find(([id]) => camp[id]);
          const owner = top ? camp[top[0]].owner : s.owners[0];
          const v = l[key];
          return (
            <section key={key} className="card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div className="iconcircle"><Icon size={18} strokeWidth={1.5} /></div>
              <h2>{title}</h2>
              <div className="stat"><div className="value">{num(v)}</div><div className="sub">{notes[key]}</div></div>
              <div className="list" style={{ gap: 8 }}>
                {split.slice(0, 3).map(([id, n]) => (
                  <div key={id} className="lrow"><span className="small">{camp[id]?.name ?? "Walk-ins"}</span><span className="num small">{num(n)}</span><Meter value={n} max={Math.max(1, v)} tone="muted" /></div>
                ))}
              </div>
              <button className="btn sec sm" style={{ marginTop: "auto", alignSelf: "flex-start" }} disabled={!v} onClick={async () => {
                const where = split.slice(0, 3).map(([id, n]) => `${camp[id]?.name ?? "walk-ins"} ${n}`).join(", ");
                await api("/api/tasks", "POST", { title: task, owner, deadline: defaultDeadline(asOf), campaign: top?.[0] ?? null, metric: "leak_pool", notes: `${title}: ${v} as of ${s.metrics.asOf} (${where})` });
                refresh(); go("Execution");
              }}><Plus size={14} strokeWidth={1.5} />Task for {owner}</button>
            </section>
          );
        })}
      </div>
    </>
  );
}
