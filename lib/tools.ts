// Deterministic tools the chatbot may call. All read-only. propose_task only returns a draft; the UI writes it after Confirm.
import { projectShift, trend, outlook } from "./engine";
import { metricsFor, seed, OWNERS, validDate } from "./service";
import { listTasks, listEdits } from "./store";

export type Proposal = { title: string; owner: string; deadline: string; campaign: string | null; metric: string | null; notes: string };

const asOfProp = { type: "STRING", description: "Date YYYY-MM-DD between 2025-01-15 and 2025-04-20. Leave EMPTY: the UI-selected date is used. Only set if the user explicitly asks for another date." };

const raw = [
  { name: "get_trend", description: "Weekly cumulative trend up to the as-of date (identified, registered, confirmed, verified, spend) with weekly new registrations and spend by channel and an insight block comparing the latest week to the week before (which channels moved). Use to explain trends and what is driving changes.", parameters: { type: "OBJECT", properties: { as_of: asOfProp } } },
  { name: "get_outlook", description: "Projection of registrations and verified attendees at the event from the recent registration run-rate, compared with the target and Part A scenarios. Only meaningful BEFORE the event (as-of before 12 Apr 2025); otherwise returns applicable:false. Show-up and walk-ins are assumptions the user may change.", parameters: { type: "OBJECT", properties: { as_of: asOfProp, show_up_pct: { type: "NUMBER", description: "Assumed show-up percent 40-95, default 77" }, walk_ins: { type: "NUMBER", description: "Assumed walk-ins, default 125" } } } },
  { name: "get_snapshot", description: "ONE-CALL overview for diagnosis or summary questions: funnel, money, targets, all channels with verdicts, and leak pools, as of the selected date. Prefer this over calling get_overview + get_channels + get_leaks separately.", parameters: { type: "OBJECT", properties: { as_of: asOfProp } } },
  { name: "get_overview", description: "Funnel (identified, registered, confirmed, verified attendees, show-up, no-shows), spend, cost per verified attendee, targets vs actual and budget use as of a date.", parameters: { type: "OBJECT", properties: { as_of: asOfProp } } },
  { name: "get_channels", description: "Per-campaign table: spend, identified, registered, confirmed, verified, show-up %, cost per lead, cost per verified attendee, no-shows, and the scale/change/stop verdict with the threshold rule used.", parameters: { type: "OBJECT", properties: { as_of: asOfProp } } },
  { name: "get_leaks", description: "Recoverable leak pools: never-registered leads (warm count excludes opted-out), waitlisted, cancelled, pending-interested, gate denials not admitted.", parameters: { type: "OBJECT", properties: { as_of: asOfProp } } },
  { name: "get_anonymous_marketing", description: "Aggregate anonymous daily marketing metrics (impressions, clicks, landing sessions, registration starts). These are NOT people and must not be mixed with identified counts.", parameters: { type: "OBJECT", properties: { as_of: asOfProp } } },
  { name: "get_definitions", description: "Canonical metric definitions and data-quality notes (duplicates removed, exclusions).", parameters: { type: "OBJECT", properties: {} } },
  { name: "list_tasks", description: "Current campaign/execution tasks with owner, deadline and status.", parameters: { type: "OBJECT", properties: {} } },
  { name: "run_projection", description: "Directional what-if: move budget (INR) from one campaign to another and estimate net change in verified attendees using the Part A power-law model, as a low/base/high range.", parameters: { type: "OBJECT", properties: { from_campaign: { type: "STRING", description: "Campaign id e.g. C02" }, to_campaign: { type: "STRING", description: "Campaign id e.g. C05" }, amount_inr: { type: "NUMBER" } }, required: ["from_campaign", "to_campaign", "amount_inr"] } },
  { name: "calculate", description: "Evaluate an arithmetic expression exactly (+ - * / ( ) ^ %). Use for ALL arithmetic; never compute in your head.", parameters: { type: "OBJECT", properties: { expression: { type: "STRING" } }, required: ["expression"] } },
  { name: "data_coverage", description: "Returns which fields exist and which do NOT exist in the dataset. Call before answering anything about data that may not be tracked (revenue, college, demographics, feedback, creatives...).", parameters: { type: "OBJECT", properties: { topic: { type: "STRING" } } } },
  { name: "propose_task", description: "Draft a task for the user to approve. This does NOT create the task. The user must press Confirm in the UI. Only call when an action is clearly recommended or requested.", parameters: { type: "OBJECT", properties: { title: { type: "STRING" }, owner: { type: "STRING", description: "One of: " + OWNERS.join(", ") }, deadline: { type: "STRING", description: "YYYY-MM-DD" }, campaign_id: { type: "STRING" }, metric: { type: "STRING", description: "Metric this task should move, e.g. show_up" }, notes: { type: "STRING", description: "Why, with the supporting numbers from tools" } }, required: ["title", "owner", "deadline", "notes"] } },
];

// Gemini rejects OBJECT schemas with empty properties, so omit parameters for no-arg tools.
export const declarations = raw.map((d: any) => (d.parameters && Object.keys(d.parameters.properties ?? {}).length === 0 ? { name: d.name, description: d.description } : d));

function safeCalc(expr: string) {
  const e = String(expr).replace(/\s+/g, "").replace(/,/g, "").replace(/\^/g, "**").replace(/(\d+(?:\.\d+)?)%/g, "($1/100)");
  if (!/^[0-9+\-*/().]+$/.test(e) || e.length > 200) return { error: "Unsupported expression" };
  try { const v = Function(`"use strict";return (${e})`)(); return Number.isFinite(v) ? { result: Math.round(v * 1e6) / 1e6 } : { error: "Not a finite number (division by zero?)" }; } catch { return { error: "Could not evaluate" }; }
}

const COVERAGE = {
  available: ["Identified people (campaign-sourced + walk-ins) with first-touch campaign and date", "Registrations and status history (interested/confirmed/waitlisted/cancelled)", "Gate check-ins (admitted/denied/pending, verified/unverified, scanner/manual)", "Daily marketing spend (net ledger incl. credits) per campaign", "Anonymous daily impressions, clicks, landing sessions, registration starts", "Interest and engagement events (page visit, brochure, nurture email sent/opened/clicked, opt-out, question)", "Campaign owners and planned dates", "Targets and budget in two versions (15 Jan, 15 Mar)", "Task and edit data entered in this app"],
  notAvailable: ["Revenue, ticket price, sponsorship income", "College / institution / city / age / gender of attendees", "Post-event feedback, NPS, satisfaction", "Creative-level or ad-level performance, audience targeting details", "Contact details (email/phone) of individuals", "Individual referral codes or who referred whom", "Any data after 20 Apr 2025 or about any other event", "Cost of staff time, venue costs, other non-marketing budget lines", "Causal proof that an intervention works (data shows association only)"],
};

export async function runTool(name: string, args: any, defaultAsOf: string, proposals: Proposal[]): Promise<unknown> {
  const asOf = validDate(args?.as_of ?? defaultAsOf);
  switch (name) {
    case "get_snapshot": { const m = await metricsFor(asOf); return { asOf: m.asOf, preEvent: m.preEvent, funnel: m.funnel, money: m.money, targets: m.targets, channels: m.channels, leaks: m.leaks }; }
    case "get_trend": return trend(seed, await listEdits(), asOf);
    case "get_outlook": return outlook(seed, await listEdits(), asOf, Math.min(95, Math.max(40, Number(args?.show_up_pct ?? 77))) / 100, Math.max(0, Math.min(1000, Number(args?.walk_ins ?? 125))));
    case "get_overview": { const m = await metricsFor(asOf); return { asOf: m.asOf, preEvent: m.preEvent, funnel: m.funnel, money: m.money, targets: m.targets }; }
    case "get_channels": { const m = await metricsFor(asOf); return { asOf: m.asOf, preEvent: m.preEvent, channels: m.channels }; }
    case "get_leaks": { const m = await metricsFor(asOf); return { asOf: m.asOf, leaks: m.leaks }; }
    case "get_anonymous_marketing": { const m = await metricsFor(asOf); return { asOf: m.asOf, anonymous: m.anonymous, note: "Aggregates, not people." }; }
    case "get_definitions": { const m = await metricsFor(asOf); return { definitions: m.definitions, dataQuality: m.dataQuality }; }
    case "list_tasks": return { tasks: await listTasks(), editsApplied: (await listEdits()).length };
    case "run_projection": { const m = await metricsFor(asOf); return projectShift(m, String(args.from_campaign), String(args.to_campaign), Number(args.amount_inr)); }
    case "calculate": return safeCalc(args?.expression);
    case "data_coverage": return COVERAGE;
    case "propose_task": {
      const camp = seed.campaigns.find((c) => c.id === args.campaign_id)?.id ?? null;
      const owner = OWNERS.includes(args.owner) ? args.owner : OWNERS[0];
      const deadline = /^\d{4}-\d{2}-\d{2}$/.test(args.deadline) ? args.deadline : "2025-04-30";
      const p: Proposal = { title: String(args.title).slice(0, 140), owner, deadline, campaign: camp, metric: args.metric ? String(args.metric) : null, notes: String(args.notes ?? "").slice(0, 600) };
      proposals.push(p);
      return { status: "DRAFT_ONLY_NOT_CREATED", message: "Shown to the user as a card. It is created only if they press Confirm.", draft: p };
    }
    default: return { error: `Unknown tool ${name}` };
  }
}
