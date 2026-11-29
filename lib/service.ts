import seedJson from "../data/seed.json";
import { compute, type Seed, type Metrics } from "./engine";
import { listEdits, listTasks, getLog, persistent, lastReset } from "./store";

export const seed = seedJson as unknown as Seed;
export const DEFAULT_ASOF = "2025-04-20";
export const OWNERS = Array.from(new Set(seed.campaigns.map((c) => c.owner)));

export function validDate(d: unknown): string {
  return typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= "2025-01-15" && d <= "2025-04-20" ? d : DEFAULT_ASOF;
}
export async function metricsFor(asOf: string): Promise<Metrics> {
  return compute(seed, await listEdits(), validDate(asOf));
}
export async function fullState(asOf: string) {
  const [metrics, tasks, edits, log, reset] = await Promise.all([metricsFor(asOf), listTasks(), listEdits(), getLog(), lastReset()]);
  return { metrics, tasks, edits, log, persistent, lastReset: reset, campaigns: seed.campaigns, owners: OWNERS, event: seed.event };
}
