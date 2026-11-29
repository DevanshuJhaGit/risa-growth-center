import seedJson from "../data/seed.json";
import { compute, defaultRuleGroup, DEFAULT_SETTINGS, type Campaign, type Seed, type Metrics, type Settings } from "./engine";
import { listEdits, listTasks, getLog, persistent, lastReset, getSettings, listCampaignPlans } from "./store";

// The cleaned original dataset. Never modified: campaign plans, settings and edits are overlays.
export const seed = seedJson as unknown as Seed;
export const DEFAULT_ASOF = "2025-04-20";
export const EVENT_DAY = seed.event.start.slice(0, 10);

export function validDate(d: unknown): string {
  return typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= "2025-01-15" && d <= "2025-04-20" ? d : DEFAULT_ASOF;
}

export async function loadSettings(): Promise<Settings> {
  return { ...DEFAULT_SETTINGS, ...((await getSettings()) ?? {}) };
}

// Dataset campaigns with their saved plan (owner, status, planned budget, rule group, notes), then campaigns created in the app.
export async function loadCampaigns(): Promise<Campaign[]> {
  const plans = await listCampaignPlans();
  const base = seed.campaigns.map((c): Campaign => ({ status: "active", plannedBudget: null, ruleGroup: defaultRuleGroup(c.id), notes: "", ...c, ...(plans[c.id] ?? {}), id: c.id, name: c.name, custom: false }));
  const custom = Object.entries(plans)
    .filter(([id]) => !seed.campaigns.some((c) => c.id === id))
    .map(([id, p]): Campaign => ({ name: id, channel: "other", owner: "", start: "", end: "", status: "active", plannedBudget: null, ruleGroup: "proven", notes: "", ...p, id, custom: true }))
    .sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
  return [...base, ...custom];
}

// Everyone who owns a campaign now, plus the dataset's original owners (older tasks may reference them).
export const ownersOf = (campaigns: Campaign[]) => Array.from(new Set([...seed.campaigns, ...campaigns].map((c) => c.owner).filter(Boolean)));

export async function context() {
  const [campaigns, settings, edits] = await Promise.all([loadCampaigns(), loadSettings(), listEdits()]);
  return { seed: { ...seed, campaigns } as Seed, settings, edits, owners: ownersOf(campaigns) };
}

export async function metricsFor(asOf: string): Promise<Metrics> {
  const c = await context();
  return compute(c.seed, c.edits, validDate(asOf), c.settings);
}

export async function fullState(asOf: string) {
  const [ctx, tasks, log, reset] = await Promise.all([context(), listTasks(), getLog(), lastReset()]);
  const metrics = compute(ctx.seed, ctx.edits, validDate(asOf), ctx.settings);
  return { metrics, tasks, edits: ctx.edits, log, persistent, lastReset: reset, campaigns: ctx.seed.campaigns, owners: ctx.owners, settings: ctx.settings, event: seed.event };
}
