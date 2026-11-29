import { saveCampaignPlan, listCampaignPlans } from "@/lib/store";
import { loadCampaigns, seed } from "@/lib/service";
import type { CampaignStatus, RuleGroup } from "@/lib/engine";
export const dynamic = "force-dynamic";
const bad = (m: string) => Response.json({ error: m }, { status: 400 });
const STATUSES: CampaignStatus[] = ["active", "paused", "stopped"];
const GROUPS: RuleGroup[] = ["proven", "digital", "referral"];

// Shared validation for the editable plan fields. Returns the cleaned patch or an error message.
function cleanPlan(b: any): Record<string, unknown> | string {
  const p: Record<string, unknown> = {};
  if (b.owner !== undefined) { const o = String(b.owner).trim(); if (o.length < 2 || o.length > 60) return "Owner name must be 2 to 60 characters"; p.owner = o; }
  if (b.status !== undefined) { if (!STATUSES.includes(b.status)) return "Status must be active, paused or stopped"; p.status = b.status; }
  if (b.ruleGroup !== undefined) { if (!GROUPS.includes(b.ruleGroup)) return "Rule group must be proven, digital or referral"; p.ruleGroup = b.ruleGroup; }
  if (b.plannedBudget !== undefined) {
    if (b.plannedBudget === null || b.plannedBudget === "") p.plannedBudget = null;
    else { const n = Number(b.plannedBudget); if (!Number.isFinite(n) || n < 0 || n > 10_000_000) return "Planned budget must be between ₹0 and ₹1,00,00,000"; p.plannedBudget = Math.round(n); }
  }
  if (b.notes !== undefined) p.notes = String(b.notes).slice(0, 300);
  return p;
}

export async function GET() { return Response.json({ campaigns: await loadCampaigns() }); }

// Create a campaign that is not in the original dataset (e.g. a new Part A bet). It starts with no people; spend entries can be logged against it.
export async function POST(req: Request) {
  const b = await req.json();
  const name = String(b.name ?? "").trim();
  if (name.length < 3 || name.length > 60) return bad("Name must be 3 to 60 characters");
  const plan = cleanPlan({ status: "active", ruleGroup: "proven", ...b });
  if (typeof plan === "string") return bad(plan);
  if (!plan.owner) return bad("Owner required");
  const existing = await loadCampaigns();
  if (existing.some((c) => c.name.toLowerCase() === name.toLowerCase())) return bad("A campaign with this name already exists");
  const next = Math.max(...existing.map((c) => Number(c.id.slice(1)) || 0)) + 1;
  const id = "C" + String(next).padStart(2, "0");
  const channel = String(b.channel ?? "other").trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 30) || "other";
  await saveCampaignPlan(id, { ...plan, name, channel, start: "", end: "" }, "campaign.create", `${name} (owner ${plan.owner})`);
  return Response.json((await loadCampaigns()).find((c) => c.id === id));
}

export async function PATCH(req: Request) {
  const b = await req.json();
  const id = String(b.id ?? "");
  const plans = await listCampaignPlans();
  if (!seed.campaigns.some((c) => c.id === id) && !plans[id]) return Response.json({ error: "Unknown campaign" }, { status: 404 });
  const patch = cleanPlan(b);
  if (typeof patch === "string") return bad(patch);
  if (!Object.keys(patch).length) return bad("Nothing to change");
  await saveCampaignPlan(id, { ...(plans[id] ?? {}), ...patch }, "campaign.update", JSON.stringify(patch), b.actor === "ai" ? "user (confirmed AI proposal)" : "user");
  return Response.json((await loadCampaigns()).find((c) => c.id === id));
}
