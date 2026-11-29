"use client";
import { useEffect, useRef, useState } from "react";

type Proposal = { title: string; owner: string; deadline: string; campaign: string | null; metric: string | null; notes: string };
type Turn = { role: "user" | "assistant"; text: string; proposals?: (Proposal & { state?: "pending" | "created" | "dismissed" })[]; tools?: { name: string }[]; warnings?: string[]; model?: string; error?: string };

const SUGGEST = ["Why is show-up low, and what should we do?", "Which channel should we scale, change or stop?", "How many warm leads can we still recover?", "What was our revenue per attendee?", "If I move ₹10,000 from Paid Social to Referrals, what happens?"];

export default function Chat({ asOf, onChanged }: { asOf: string; onChanged: () => void }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [turns, busy]);

  async function send(q: string) {
    if (!q.trim() || busy) return;
    const next: Turn[] = [...turns, { role: "user", text: q }];
    setTurns(next); setText(""); setBusy(true);
    try {
      const r = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ asOf, messages: next.map((t) => ({ role: t.role, text: t.text })) }) });
      const d = await r.json();
      setTurns([...next, { role: "assistant", text: d.reply ?? d.error ?? "No response", proposals: (d.proposals ?? []).map((p: Proposal) => ({ ...p, state: "pending" })), tools: d.tools, warnings: d.warnings, model: d.model, error: d.error }]);
    } catch { setTurns([...next, { role: "assistant", text: "Network error. Please retry." }]); }
    setBusy(false);
  }
  async function confirm(ti: number, pi: number) {
    const p = turns[ti].proposals![pi];
    const r = await fetch("/api/tasks", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...p, source: "ai" }) });
    setTurns((ts) => ts.map((t, i) => i !== ti ? t : { ...t, proposals: t.proposals!.map((x, j) => j === pi ? { ...x, state: r.ok ? "created" : "pending" } : x) }));
    if (r.ok) onChanged();
  }
  const dismiss = (ti: number, pi: number) => setTurns((ts) => ts.map((t, i) => i !== ti ? t : { ...t, proposals: t.proposals!.map((x, j) => j === pi ? { ...x, state: "dismissed" } : x) }));

  return (
    <aside className="chat">
      <div className="hd"><h2 style={{ margin: 0 }}>Growth Analyst</h2><div className="note">Answers only from this app's data · as of {asOf} · cannot create tasks without your Confirm</div></div>
      <div className="msgs">
        {turns.length === 0 && <div className="note">Ask about funnel, channels, show-up, leaks, budget or what-ifs. I will say so when the data cannot answer.</div>}
        {turns.map((t, ti) => (
          <div key={ti}>
            <div className={"m " + (t.role === "user" ? "u" : "a")}>{t.text}</div>
            {t.role === "assistant" && t.tools && t.tools.length > 0 && <div className="ev">Evidence from: {[...new Set(t.tools.map((x) => x.name))].join(", ")}{t.model ? ` · ${t.model}` : ""}</div>}
            {t.error && <div className="warn">Model note: {t.error.slice(0, 220)}</div>}
            {t.warnings?.map((w, i) => <div key={i} className="warn">⚠ {w}</div>)}
            {t.proposals?.map((p, pi) => p.state === "dismissed" ? null : (
              <div className="prop" key={pi}>
                <b>Proposed task (not created yet)</b>
                <div>{p.title}</div>
                <div className="note">Owner {p.owner} · due {p.deadline}{p.campaign ? ` · ${p.campaign}` : ""}</div>
                <div className="note">{p.notes}</div>
                {p.state === "created" ? <div style={{ color: "var(--good)", fontWeight: 700, marginTop: 6 }}>✓ Created. See the Execution tab.</div> :
                  <div style={{ display: "flex", gap: 6, marginTop: 6 }}><button className="btn" onClick={() => confirm(ti, pi)}>Confirm &amp; create</button><button className="btn sec" onClick={() => dismiss(ti, pi)}>Dismiss</button></div>}
              </div>
            ))}
          </div>
        ))}
        {busy && <div className="m a">Analysing the data…</div>}
        <div ref={end} />
      </div>
      {turns.length === 0 && <div className="sugg">{SUGGEST.map((s) => <button key={s} onClick={() => send(s)}>{s}</button>)}</div>}
      <form className="in" onSubmit={(e) => { e.preventDefault(); send(text); }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask about the data…" maxLength={500} />
        <button className="btn" disabled={busy || !text.trim()}>Send</button>
      </form>
    </aside>
  );
}
