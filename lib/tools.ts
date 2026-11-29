// Deterministic tools the chatbot may call. All read-only. propose_* tools only return drafts; the UI applies them after Confirm.
import { projectShift, trend, outlook, compute } from "./engine";
import { context, validDate } from "./service";
import { listTasks } from "./store";
import { defaultDeadline } from "./dates";

type TaskFields = { status?: "todo" | "in_progress" | "done"; deadline?: string; owner?: string; title?: string; notes?: string };
type CampaignFields = { status?: "active" | "paused" | "stopped"; plannedBudget?: number | null; owner?: string };
export type Proposal =
  | { kind: "task"; title: string; owner: string; deadline: string; campaign: string | null; metric: string | null; notes: string }
  | { kind: "task_update"; taskId: number; taskTitle: string; changes: TaskFields; reason: string }
  | { kind: "campaign_update"; campaignId: string; campaignName: string; changes: CampaignFields; reason: string };

const asOfProp = { type: "STRING", description: "Date YYYY-MM-DD between 2025-01-15 and 2025-04-20. Leave EMPTY: the UI-selected date is used. Only set if the user explicitly asks for another date." };

const raw = [
  { name: "get_trend", description: "Weekly cumulative trend up to the as-of date (identified, registered, confirmed, verified, spend) with weekly new registrations and spend by channel and an insight block comparing the latest week to the week before (which channels moved). Use to explain trends and what is driving changes.", parameters: { type: "OBJECT", properties: { as_of: asOfProp } } },
  { name: "get_outlook", description: "Projection of registrations and verified attendees at the event from the recent registration run-rate, compared with the target and Part A scenarios. Only meaningful BEFORE the event (as-of before 12 Apr 2025); otherwise returns applicable:false. Show-up and walk-ins are assumptions the user may change.", parameters: { type: "OBJECT", properties: { as_of: asOfProp, show_up_pct: { type: "NUMBER", description: "Assumed show-up percent 40-95, default 77" }, walk_ins: { type: "NUMBER", description: "Assumed walk-ins, default 125" } } } },
  { name: "get_snapshot", description: "ONE-CALL overview for diagnosis or summary questions: funnel, money (spend, budget in force, planned budgets), targets, the decision thresholds in force, all campaigns with status, owner, planned budget, verdicts, and leak pools with their per-campaign split, as of the selected date. Prefer this over calling get_overview + get_channels + get_leaks separately.", parameters: { type: "OBJECT", properties: { as_of: asOfProp } } },
  { name: "get_overview", description: "Funnel (identified, registered, confirmed, verified attendees, show-up, no-shows), spend, cost per verified attendee, budget in force, targets vs actual and budget use as of a date.", parameters: { type: "OBJECT", properties: { as_of: asOfProp } } },
  { name: "get_channels", description: "Per-campaign table: owner, status (active/paused/stopped), planned budget and % used, spend, identified, registered, confirmed, verified, show-up %, cost per lead, cost per verified attendee, no-shows, and the scale/change/stop verdict with the threshold rule in force.", parameters: { type: "OBJECT", properties: { as_of: asOfProp } } },
  { name: "get_leaks", description: "Recoverable leak pools: never-registered leads (warm count excludes opted-out), waitlisted, cancelled, pending-interested, gate denials not admitted, each split by first-touch campaign (walk_in = no campaign).", parameters: { type: "OBJECT", properties: { as_of: asOfProp } } },
  { name: "get_anonymous_marketing", description: "Aggregate anonymous daily marketing metrics (impressions, clicks, landing sessions, registration starts). These are NOT people and must not be mixed with identified counts.", parameters: { type: "OBJECT", properties: { as_of: asOfProp } } },
  { name: "get_definitions", description: "Canonical metric definitions, data-quality notes (duplicates removed, exclusions) and the decision thresholds and budget cap currently set in Settings.", parameters: { type: "OBJECT", properties: {} } },
  { name: "list_tasks", description: "Current campaign/execution tasks with id, owner, deadline and status.", parameters: { type: "OBJECT", properties: {} } },
  { name: "run_projection", description: "Directional what-if: move budget (INR) from one campaign to another and estimate net change in verified attendees using the Part A power-law model, as a low/base/high range.", parameters: { type: "OBJECT", properties: { from_campaign: { type: "STRING", description: "Campaign id e.g. C02" }, to_campaign: { type: "STRING", description: "Campaign id e.g. C05" }, amount_inr: { type: "NUMBER" } }, required: ["from_campaign", "to_campaign", "amount_inr"] } },
  { name: "calculate", description: "Evaluate an arithmetic expression exactly (+ - * / ( ) ^ %). Use for ALL arithmetic; never compute in your head.", parameters: { type: "OBJECT", properties: { expression: { type: "STRING" } }, required: ["expression"] } },
  { name: "data_coverage", description: "Returns which fields exist and which do NOT exist in the dataset. Call before answering anything about data that may not be tracked (revenue, college, demographics, feedback, creatives...).", parameters: { type: "OBJECT", properties: { topic: { type: "STRING" } } } },
  { name: "propose_task", description: "Draft a NEW task for the user to approve. This does NOT create the task. The user must press Confirm in the UI. Only call when an action is clearly recommended or requested.", parameters: { type: "OBJECT", properties: { title: { type: "STRING" }, owner: { type: "STRING", description: "A campaign owner from get_channels" }, deadline: { type: "STRING", description: "YYYY-MM-DD" }, campaign_id: { type: "STRING" }, metric: { type: "STRING", description: "Metric this task should move, e.g. show_up" }, notes: { type: "STRING", description: "Why, with the supporting numbers from tools" } }, required: ["title", "owner", "deadline", "notes"] } },
  { name: "propose_task_update", description: "Draft a change to an EXISTING task (status, deadline, owner, title or notes) for the user to approve. Does NOT change anything until the user presses Confirm. Get the task id from list_tasks first.", parameters: { type: "OBJECT", properties: { task_id: { type: "NUMBER" }, status: { type: "STRING", description: "todo, in_progress or done" }, deadline: { type: "STRING", description: "YYYY-MM-DD" }, owner: { type: "STRING" }, title: { type: "STRING" }, notes: { type: "STRING" }, reason: { type: "STRING", description: "Why, with supporting numbers" } }, required: ["task_id", "reason"] } },
  { name: "propose_campaign_update", description: "Draft a change to a campaign's plan (status active/paused/stopped, planned budget in INR, owner) for the user to approve, e.g. to act on a scale/change/stop verdict. Does NOT change anything until the user presses Confirm.", parameters: { type: "OBJECT", properties: { campaign_id: { type: "STRING" }, status: { type: "STRING", description: "active, paused or stopped" }, planned_budget_inr: { type: "NUMBER" }, owner: { type: "STRING" }, reason: { type: "STRING", description: "Why, with supporting numbers" } }, required: ["campaign_id", "reason"] } },
];

// Gemini rejects OBJECT schemas with empty properties, so omit parameters for no-arg tools.
export const declarations = raw.map((d: any) => (d.parameters && Object.keys(d.parameters.properties ?? {}).length === 0 ? { name: d.name, description: d.description } : d));

function safeCalc(expr: string) {
  const e = String(expr).replace(/\s+/g, "").replace(/,/g, "").replace(/\^/g, "**").replace(/(\d+(?:\.\d+)?)%/g, "($1/100)");
  if (!/^[0-9+\-*/().]+$/.test(e) || e.length > 200) return { error: "Unsupported expression" };
  try { const v = Function(`"use strict";return (${e})`)(); return Number.isFinite(v) ? { result: Math.round(v * 1e6) / 1e6 } : { error: "Not a finite number (division by zero?)" }; } catch { return { error: "Could not evaluate" }; }
}

const COVERAGE = {
  available: ["Identified people (campaign-sourced + walk-ins) with first-touch campaign and date", "Registrations and status history (interested/confirmed/waitlisted/cancelled)", "Gate check-ins (admitted/denied/pending, verified/unverified, scanner/manual)", "Daily marketing spend (net ledger incl. credits) per campaign", "Anonymous daily impressions, clicks, landing sessions, registration starts", "Interest and engagement events (page visit, brochure, nurture email sent/opened/clicked, opt-out, question)", "Campaign owners and planned dates", "Targets and budget in two versions (15 Jan, 15 Mar)", "Campaign plans entered in this app (status, planned budget, owner) and new campaigns created here", "Decision thresholds and budget cap set in Settings", "Task and edit data entered in this app"],
  notAvailable: ["Revenue, ticket price, sponsorship income", "College / institution / city / age / gender of attendees", "Post-event feedback, NPS, satisfaction", "Creative-level or ad-level performance, audience targeting details", "Contact details (email/phone) of individuals", "Individual referral codes or who referred whom", "Any data after 20 Apr 2025 or about any other event", "Cost of staff time, venue costs, other non-marketing budget lines", "Causal proof that an intervention works (data shows association only)"],
};

const isDate = (d: unknown): d is string => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d);

export async function runTool(name: string, args: any, defaultAsOf: string, proposals: Proposal[]): Promise<unknown> {
  const asOf = validDate(args?.as_of ?? defaultAsOf);
  const ctx = await context();
  const metrics = () => compute(ctx.seed, ctx.edits, asOf, ctx.settings);
  switch (name) {
    case "get_snapshot": { const m = metrics(); return { asOf: m.asOf, preEvent: m.preEvent, funnel: m.funnel, money: m.money, targets: m.targets, thresholds: m.settings, channels: m.channels, leaks: m.leaks }; }
    case "get_trend": return trend(ctx.seed, ctx.edits, asOf);
    case "get_outlook": return outlook(ctx.seed, ctx.edits, asOf, Math.min(95, Math.max(40, Number(args?.show_up_pct ?? 77))) / 100, Math.max(0, Math.min(1000, Number(args?.walk_ins ?? 125))), ctx.settings);
    case "get_overview": { const m = metrics(); return { asOf: m.asOf, preEvent: m.preEvent, funnel: m.funnel, money: m.money, targets: m.targets }; }
    case "get_channels": { const m = metrics(); return { asOf: m.asOf, preEvent: m.preEvent, thresholds: m.settings, channels: m.channels }; }
    case "get_leaks": { const m = metrics(); return { asOf: m.asOf, leaks: m.leaks, campaignNames: Object.fromEntries(m.channels.map((c) => [c.id, c.name])) }; }
    case "get_anonymous_marketing": { const m = metrics(); return { asOf: m.asOf, anonymous: m.anonymous, note: "Aggregates, not people." }; }
    case "get_definitions": { const m = metrics(); return { definitions: m.definitions, dataQuality: m.dataQuality, thresholds: m.settings, budget: { amount: m.money.budget, source: m.money.budgetSource } }; }
    case "list_tasks": return { tasks: await listTasks(), editsApplied: ctx.edits.length };
    case "run_projection": return projectShift(metrics(), String(args.from_campaign), String(args.to_campaign), Number(args.amount_inr));
    case "calculate": return safeCalc(args?.expression);
    case "data_coverage": return COVERAGE;
    case "propose_task": {
      const camp = ctx.seed.campaigns.find((c) => c.id === args.campaign_id) ?? null;
      const owner = ctx.owners.includes(args.owner) ? args.owner : camp?.owner ?? ctx.owners[0];
      const deadline = isDate(args.deadline) && args.deadline > asOf ? args.deadline : defaultDeadline(asOf);
      const p: Proposal = { kind: "task", title: String(args.title).slice(0, 140), owner, deadline, campaign: camp?.id ?? null, metric: args.metric ? String(args.metric) : null, notes: String(args.notes ?? "").slice(0, 600) };
      proposals.push(p);
      return { status: "DRAFT_ONLY_NOT_CREATED", message: "Shown to the user as a card. It is created only if they press Confirm.", draft: p };
    }
    case "propose_task_update": {
      const task = (await listTasks()).find((t) => t.id === Number(args.task_id));
      if (!task) return { error: `No task with id ${args.task_id}. Call list_tasks to see ids.` };
      const changes: TaskFields = {};
      if (["todo", "in_progress", "done"].includes(args.status)) changes.status = args.status;
      if (isDate(args.deadline)) changes.deadline = args.deadline;
      if (args.owner !== undefined) { if (!ctx.owners.includes(args.owner)) return { error: `Unknown owner. Valid owners: ${ctx.owners.join(", ")}` }; changes.owner = args.owner; }
      if (args.title) changes.title = String(args.title).slice(0, 140);
      if (args.notes) changes.notes = String(args.notes).slice(0, 600);
      if (!Object.keys(changes).length) return { error: "No valid change given (status, deadline, owner, title or notes)." };
      const p: Proposal = { kind: "task_update", taskId: task.id, taskTitle: task.title, changes, reason: String(args.reason ?? "").slice(0, 600) };
      proposals.push(p);
      return { status: "DRAFT_ONLY_NOT_APPLIED", message: "Shown to the user as a card. Applied only if they press Confirm.", current: task, draft: p };
    }
    case "propose_campaign_update": {
      const camp = ctx.seed.campaigns.find((c) => c.id === args.campaign_id);
      if (!camp) return { error: `Unknown campaign id ${args.campaign_id}.` };
      const changes: CampaignFields = {};
      if (["active", "paused", "stopped"].includes(args.status)) changes.status = args.status;
      if (args.planned_budget_inr !== undefined && Number.isFinite(Number(args.planned_budget_inr)) && Number(args.planned_budget_inr) >= 0) changes.plannedBudget = Math.round(Number(args.planned_budget_inr));
      if (args.owner && String(args.owner).trim().length >= 2) changes.owner = String(args.owner).trim();
      if (!Object.keys(changes).length) return { error: "No valid change given (status, planned_budget_inr or owner)." };
      const p: Proposal = { kind: "campaign_update", campaignId: camp.id, campaignName: camp.name, changes, reason: String(args.reason ?? "").slice(0, 600) };
      proposals.push(p);
      return { status: "DRAFT_ONLY_NOT_APPLIED", message: "Shown to the user as a card. Applied only if they press Confirm.", current: { status: camp.status, plannedBudget: camp.plannedBudget, owner: camp.owner }, draft: p };
    }
    default: return { error: `Unknown tool ${name}` };
  }
}
