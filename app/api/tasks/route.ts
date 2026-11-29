import { createTask, updateTask, deleteTask } from "@/lib/store";
import { seed, OWNERS } from "@/lib/service";
export const dynamic = "force-dynamic";
const bad = (m: string) => Response.json({ error: m }, { status: 400 });
export async function POST(req: Request) {
  const b = await req.json();
  if (!b.title || String(b.title).trim().length < 3) return bad("Title required");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.deadline ?? "")) return bad("Deadline must be YYYY-MM-DD");
  const campaign = seed.campaigns.some((c) => c.id === b.campaign) ? b.campaign : null;
  const t = await createTask({ title: String(b.title).slice(0, 140), owner: OWNERS.includes(b.owner) ? b.owner : OWNERS[0], deadline: b.deadline, campaign, metric: b.metric ?? null, notes: String(b.notes ?? "").slice(0, 600), source: b.source === "ai" ? "ai" : "manual" }, b.source === "ai" ? "user (confirmed AI draft)" : "user");
  return Response.json(t);
}
export async function PATCH(req: Request) {
  const b = await req.json();
  const patch: any = {};
  for (const k of ["title", "owner", "deadline", "status", "notes"]) if (b[k] !== undefined) patch[k] = b[k];
  if (patch.status && !["todo", "in_progress", "done"].includes(patch.status)) return bad("Bad status");
  const t = await updateTask(Number(b.id), patch);
  return t ? Response.json(t) : Response.json({ error: "Not found" }, { status: 404 });
}
export async function DELETE(req: Request) {
  await deleteTask(Number(new URL(req.url).searchParams.get("id")));
  return Response.json({ ok: true });
}
