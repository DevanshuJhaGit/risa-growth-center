"use client";
import type { ReactNode } from "react";
import type { fullState } from "@/lib/service";

export type State = Awaited<ReturnType<typeof fullState>>;
export type Channel = State["metrics"]["channels"][number];

// One number format across the app: Indian grouping, rupee prefix, no stray decimals.
export const num = (n: number | null | undefined) => (n === null || n === undefined ? "–" : n.toLocaleString("en-IN"));
export const inr = (n: number | null | undefined) => (n === null || n === undefined ? "–" : (n < 0 ? "−₹" : "₹") + Math.abs(Math.round(n)).toLocaleString("en-IN"));
export const inr2 = (n: number | null | undefined) => (n === null || n === undefined ? "–" : "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
export const pct = (n: number | null | undefined) => (n === null || n === undefined ? "–" : `${n}%`);
export const shortDate = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

export const VERDICT_LABEL: Record<string, string> = { scale: "Scale", hold: "Hold", change: "Change", stop: "Stop", insufficient: "Not enough data" };
export const STATUS_LABEL: Record<string, string> = { active: "Active", paused: "Paused", stopped: "Stopped", todo: "To do", in_progress: "In progress", done: "Done" };
export const GROUP_LABEL: Record<string, string> = { proven: "Proven · cost per lead", digital: "Digital · cost per attendee + show-up", referral: "Referral · cost per attendee" };

export async function api(url: string, method: string, body?: unknown) {
  const r = await fetch(url, { method, headers: { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  return { ok: r.ok, data: d as any, error: r.ok ? "" : (d as any).error ?? "Request failed" };
}

export function PageHead({ eyebrow, title, intro, actions }: { eyebrow: string; title: string; intro?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="head">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        {intro && <p>{intro}</p>}
      </div>
      {actions && <div className="head-actions">{actions}</div>}
    </header>
  );
}

export function Card({ title, meta, children, className = "" }: { title?: string; meta?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={"card " + className}>
      {(title || meta) && <div className="card-head">{title && <h2>{title}</h2>}{meta && <span className="meta">{meta}</span>}</div>}
      {children}
    </section>
  );
}

export function Stat({ icon, label, value, sub, def }: { icon?: ReactNode; label: string; value: string; sub?: string; def?: string }) {
  return (
    <div className="card stat" title={def}>
      {icon && <div className="ico">{icon}</div>}
      <div className="label">{label}</div>
      <div className="value">{value}</div>
      {sub && <div className="sub">{sub}</div>}
    </div>
  );
}

export const Verdict = ({ v, rule }: { v: string; rule?: string }) => <span className={"pill " + v} title={rule}>{VERDICT_LABEL[v] ?? v}</span>;
export const Status = ({ s }: { s: string }) => <span className={"pill " + s}>{STATUS_LABEL[s] ?? s}</span>;

export function Meter({ value, max, tone = "", thick = false }: { value: number; max: number; tone?: string; thick?: boolean }) {
  const w = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return <div className={"bar" + (thick ? " thick" : "")}><i className={tone} style={{ width: w + "%" }} /></div>;
}
