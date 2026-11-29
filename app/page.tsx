"use client";
import { useCallback, useEffect, useState } from "react";
import { LayoutDashboard, BarChart3, Megaphone, Filter, ListChecks, Target, SlidersHorizontal, Database, MessageSquareText } from "lucide-react";
import Chat from "@/components/Chat";
import { Overview, Timeline, DAYS, dateOf } from "@/components/Overview";
import { Channels, Campaigns, Leaks } from "@/components/Channels";
import { Execution, Plan, Settings, Audit } from "@/components/Manage";
import type { State } from "@/components/ui";

const VIEWS = [
  { id: "Overview", icon: LayoutDashboard },
  { id: "Channels", icon: BarChart3 },
  { id: "Campaigns", icon: Megaphone },
  { id: "Leaks", icon: Filter },
  { id: "Execution", icon: ListChecks },
  { id: "Plan & what-if", icon: Target },
  { id: "Settings", icon: SlidersHorizontal },
  { id: "Data & audit", icon: Database },
] as const;

export default function Page() {
  const [idx, setIdx] = useState(DAYS - 1);
  const asOf = dateOf(idx);
  const [s, setS] = useState<State | null>(null);
  const [view, setView] = useState<string>("Overview");
  const [chatOpen, setChatOpen] = useState(true);
  const [ask, setAsk] = useState<{ q: string; n: number } | null>(null); // question sent to the analyst from elsewhere in the app
  const askAnalyst = useCallback((q: string) => { setChatOpen(true); setAsk((a) => ({ q, n: (a?.n ?? 0) + 1 })); }, []);
  const [err, setErr] = useState("");
  const load = useCallback(async (d: string) => {
    try { const r = await fetch("/api/state?asOf=" + d, { cache: "no-store" }); setS(await r.json()); setErr(""); } catch { setErr("Could not load data. Check the connection and refresh"); }
  }, []);
  useEffect(() => { const t = setTimeout(() => load(asOf), 120); return () => clearTimeout(t); }, [asOf, load]);
  useEffect(() => {
    if (window.innerWidth <= 1360) setChatOpen(false);
    const v = new URLSearchParams(window.location.search).get("view"); // deep link, e.g. ?view=Campaigns
    if (v && VIEWS.some((x) => x.id === v)) setView(v);
  }, []);
  const refresh = useCallback(() => load(asOf), [asOf, load]);

  if (!s) return <div className="main" style={{ minHeight: "100vh" }}><div className="main-inner"><div className="note">{err || "Loading CampusFest data"}</div></div></div>;
  const ev = s.event;
  const phase = asOf < ev.start.slice(0, 10) ? "Pre-event" : asOf <= ev.end.slice(0, 10) ? "Event days" : "Post-event";
  // Changes whenever saved data changes, so charts that fetch separately reload.
  const version = `${s.edits.length}:${s.log[0]?.id ?? 0}`;
  const openTasks = s.tasks.filter((t) => t.status !== "done").length;

  return (
    <div className="shell">
      <aside className="side">
        <div className="brand"><div className="name">CampusFest</div><div className="sub">Growth Center · Mumbai 2025</div></div>
        <nav className="nav" aria-label="Views">
          {VIEWS.map(({ id, icon: Icon }) => (
            <button key={id} className={view === id ? "on" : ""} aria-current={view === id ? "page" : undefined} onClick={() => setView(id)}>
              <Icon size={18} strokeWidth={1.5} />{id}{id === "Execution" && openTasks > 0 && <span className="count">{openTasks}</span>}
            </button>
          ))}
        </nav>
        <div className="foot">
          <div className="row"><span className={"dot " + (s.persistent ? "ok" : "demo")} />{s.persistent ? "Saved to database" : "Demo mode, changes reset"}</div>
          <div>Synthetic CampusFest 2025 data · times in IST</div>
          <div>RISA Labs Growth APM assignment · Devanshu Jha</div>
        </div>
      </aside>

      <main className="main">
        <div className="main-inner">
          {(!s.persistent || !chatOpen) && (
            <div className="row between">
              {!s.persistent ? <span className="pill warn long">Demo mode: no database connected, so changes live in server memory and may reset</span> : <span />}
              {!chatOpen && <button className="btn sec" onClick={() => setChatOpen(true)}><MessageSquareText size={16} strokeWidth={1.5} />Ask the analyst</button>}
            </div>
          )}
          <Timeline idx={idx} setIdx={setIdx} version={version} phase={phase} />
          {view === "Overview" && <Overview s={s} asOf={asOf} version={version} go={setView} />}
          {view === "Channels" && <Channels s={s} asOf={asOf} refresh={refresh} />}
          {view === "Campaigns" && <Campaigns s={s} refresh={refresh} />}
          {view === "Leaks" && <Leaks s={s} asOf={asOf} refresh={refresh} go={setView} />}
          {view === "Execution" && <Execution s={s} asOf={asOf} refresh={refresh} askAnalyst={askAnalyst} />}
          {view === "Plan & what-if" && <Plan s={s} asOf={asOf} version={version} />}
          {view === "Settings" && <Settings s={s} refresh={refresh} />}
          {view === "Data & audit" && <Audit s={s} refresh={refresh} />}
        </div>
      </main>

      <Chat asOf={asOf} onChanged={refresh} open={chatOpen} onClose={() => setChatOpen(false)} ask={ask} />
    </div>
  );
}
