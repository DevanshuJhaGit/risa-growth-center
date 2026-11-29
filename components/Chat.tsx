"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, Check, Database, PanelRightClose, PenLine, AlertTriangle, Trash2 } from "lucide-react";
import type { Proposal } from "@/lib/tools";

type Draft = Proposal & { state?: "pending" | "applied" | "dismissed"; error?: string };
type Turn = { role: "user" | "assistant"; text: string; proposals?: Draft[]; tools?: { name: string }[]; warnings?: string[]; model?: string; error?: string };

const SUGGEST = [
  "Why is show-up low, and what should we do?",
  "Which channel should we scale, change or stop?",
  "How many warm leads can we still recover, and through which campaign?",
  "What was our revenue per attendee?",
  "If I move ₹10,000 from Paid Social to Referrals, what happens?",
];
const STORE = "gc-chat-v2";
const FIELD: Record<string, string> = { status: "Status", deadline: "Deadline", owner: "Owner", title: "Title", notes: "Notes", plannedBudget: "Planned budget" };
// The model answers in light markdown. Render only **bold**, bullet lines and paragraphs, as React elements (no HTML injection);
// single-asterisk emphasis is dropped to plain text.
function inline(s: string) {
  return s.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") && part.length > 4 ? <strong key={i}>{part.slice(2, -2)}</strong> : part.replace(/(^|[^*\w])\*([^*\n]+)\*(?!\*)/g, "$1$2"),
  );
}
export function Rich({ text }: { text: string }) {
  const blocks: { list: boolean; lines: string[] }[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trimEnd();
    if (!line.trim()) { blocks.push({ list: false, lines: [] }); continue; }
    const bullet = /^\s*(?:[*\-•]|\d+[.)])\s+/.exec(line);
    const last = blocks[blocks.length - 1];
    if (bullet) {
      if (last?.list) last.lines.push(line.slice(bullet[0].length)); else blocks.push({ list: true, lines: [line.slice(bullet[0].length)] });
    } else if (last && !last.list && last.lines.length) last.lines.push(line);
    else blocks.push({ list: false, lines: [line] });
  }
  return <>{blocks.filter((b) => b.lines.length).map((b, i) => b.list
    ? <ul key={i}>{b.lines.map((l, j) => <li key={j}>{inline(l)}</li>)}</ul>
    : <p key={i}>{b.lines.map((l, j) => <span key={j}>{j > 0 && <br />}{inline(l)}</span>)}</p>)}</>;
}

const show = (k: string, v: unknown) => (k === "plannedBudget" ? (v === null ? "not set" : "₹" + Number(v).toLocaleString("en-IN")) : String(v).replace("_", " "));

export default function Chat({ asOf, onChanged, open, onClose, ask }: { asOf: string; onChanged: () => void; open: boolean; onClose: () => void; ask?: { q: string; n: number } | null }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const asked = useRef(0);

  // Conversation survives a refresh in this browser only; the server keeps no chat history.
  useEffect(() => { try { const saved = localStorage.getItem(STORE); if (saved) setTurns(JSON.parse(saved)); } catch {} }, []);
  useEffect(() => { try { localStorage.setItem(STORE, JSON.stringify(turns.slice(-40))); } catch {} }, [turns]);
  // Scroll only the message list; scrollIntoView would also scroll the page.
  useEffect(() => { const el = box.current; if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" }); }, [turns, busy]);

  async function send(q: string) {
    if (!q.trim() || busy) return;
    const next: Turn[] = [...turns, { role: "user", text: q }];
    setTurns(next); setText(""); setBusy(true);
    try {
      const r = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ asOf, messages: next.map((t) => ({ role: t.role, text: t.text })) }) });
      const d = await r.json();
      setTurns([...next, { role: "assistant", text: d.reply ?? d.error ?? "No response", proposals: (d.proposals ?? []).map((p: Proposal) => ({ ...p, state: "pending" })), tools: d.tools, warnings: d.warnings, model: d.model, error: d.error }]);
    } catch { setTurns([...next, { role: "assistant", text: "Network error. Please retry" }]); }
    setBusy(false);
  }
  // A question sent from elsewhere in the app (e.g. the Execution empty state); n changes for each new request.
  useEffect(() => { if (ask && ask.n !== asked.current) { asked.current = ask.n; send(ask.q); } }, [ask]); // eslint-disable-line react-hooks/exhaustive-deps

  async function confirm(ti: number, pi: number) {
    const p = turns[ti].proposals![pi];
    const req = p.kind === "task" ? { url: "/api/tasks", method: "POST", body: { ...p, source: "ai" } }
      : p.kind === "task_update" ? { url: "/api/tasks", method: "PATCH", body: { id: p.taskId, ...p.changes, actor: "ai" } }
      : { url: "/api/campaigns", method: "PATCH", body: { id: p.campaignId, ...p.changes, actor: "ai" } };
    const r = await fetch(req.url, { method: req.method, headers: { "content-type": "application/json" }, body: JSON.stringify(req.body) });
    const d = await r.json().catch(() => ({}));
    setTurns((ts) => ts.map((t, i) => i !== ti ? t : { ...t, proposals: t.proposals!.map((x, j) => j === pi ? { ...x, state: r.ok ? "applied" : "pending", error: r.ok ? undefined : d.error ?? "Could not apply" } : x) }));
    if (r.ok) onChanged();
  }
  const dismiss = (ti: number, pi: number) => setTurns((ts) => ts.map((t, i) => i !== ti ? t : { ...t, proposals: t.proposals!.map((x, j) => j === pi ? { ...x, state: "dismissed" } : x) }));

  return (
    <aside className={"chat" + (open ? "" : " closed")} aria-label="Growth analyst">
      <div className="hd">
        <div>
          <div className="eyebrow">AI growth analyst</div>
          <h2>Ask the data</h2>
          <div className="note">Answers only from this app&apos;s data as of {asOf}. Drafts actions; you confirm them</div>
        </div>
        <div className="row" style={{ gap: 4 }}>
          {turns.length > 0 && <button className="btn ghost sm icon" title="Clear conversation" aria-label="Clear conversation" onClick={() => setTurns([])}><Trash2 size={16} strokeWidth={1.5} /></button>}
          <button className="btn ghost sm icon" title="Close panel" aria-label="Close panel" onClick={onClose}><PanelRightClose size={16} strokeWidth={1.5} /></button>
        </div>
      </div>
      <div className="msgs" ref={box}>
        {turns.length === 0 && (
          <div className="intro">
            <div className="note">Answers come only from this app&apos;s data, and it says when the data can&apos;t answer</div>
            <div className="sugg">{SUGGEST.map((q) => <button key={q} onClick={() => send(q)}>{q}</button>)}</div>
          </div>
        )}
        {turns.map((t, ti) => (
          <div key={ti} style={{ display: "grid" }}>
            <div className={"m " + (t.role === "user" ? "u" : "a rich")}>{t.role === "user" ? t.text : <Rich text={t.text} />}</div>
            {t.role === "assistant" && t.tools && t.tools.length > 0 && <div className="ev"><Database size={14} strokeWidth={1.5} style={{ flex: "none", marginTop: 1 }} /><span>Evidence from {[...new Set(t.tools.map((x) => x.name))].map((n, i) => <span key={n}>{i ? ", " : ""}<code>{n}</code></span>)}{t.model ? ` · ${t.model}` : ""}</span></div>}
            {t.error && <div className="warnline"><AlertTriangle size={14} strokeWidth={1.5} style={{ flex: "none", marginTop: 1 }} />Model note: {t.error.slice(0, 220)}</div>}
            {t.warnings?.map((w, i) => <div key={i} className="warnline"><AlertTriangle size={14} strokeWidth={1.5} style={{ flex: "none", marginTop: 1 }} />{w}</div>)}
            {t.proposals?.map((p, pi) => p.state === "dismissed" ? null : (
              <div className="prop" key={pi}>
                <div className="tag"><PenLine size={14} strokeWidth={1.5} />AI draft · {p.kind === "task" ? "new task" : p.kind === "task_update" ? `change to task #${p.taskId}` : `change to ${p.campaignName}`} · confirm to apply</div>
                {p.kind === "task" ? (<>
                  <div className="t">{p.title}</div>
                  <div className="note">Owner {p.owner} · due {p.deadline}{p.campaign ? ` · ${p.campaign}` : ""}</div>
                  <div className="small">{p.notes}</div>
                </>) : (<>
                  <div className="t">{p.kind === "task_update" ? p.taskTitle : p.campaignName}</div>
                  <div className="changes">{Object.entries(p.changes).map(([k, v]) => <div key={k}>{FIELD[k] ?? k}: <b>{show(k, v)}</b></div>)}</div>
                  <div className="small">{p.reason}</div>
                </>)}
                {p.error && <div className="msg err">{p.error}</div>}
                {p.state === "applied" ? <div className="done"><Check size={16} strokeWidth={1.5} />{p.kind === "task" ? "Created. See Execution" : "Applied. Analytics updated"}</div> :
                  <div className="row" style={{ gap: 8, marginTop: 4 }}><button className="btn sm" onClick={() => confirm(ti, pi)}>{p.kind === "task" ? "Confirm and create" : "Confirm change"}</button><button className="btn ghost sm" onClick={() => dismiss(ti, pi)}>Dismiss</button></div>}
              </div>
            ))}
          </div>
        ))}
        {busy && <div className="m a busy">Reading the data</div>}
      </div>
      <form className="in" onSubmit={(e) => { e.preventDefault(); send(text); }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask about the data" maxLength={500} aria-label="Message" />
        <button className="btn icon" disabled={busy || !text.trim()} aria-label="Send"><ArrowUp size={18} strokeWidth={1.5} /></button>
      </form>
    </aside>
  );
}
