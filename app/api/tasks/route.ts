import { createTask, updateTask, deleteTask } from "@/lib/store";
import { context } from "@/lib/service";
export const dynamic = "force-dynamic";
const bad = (m: string) => Response.json({ error: m }, { status: 400 });
const isDate = (d: unknown) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d));
export async function POST(req: Request) {
  const b = await req.json();
  if (!b.title || String(b.title).trim().length < 3) return bad("Title required");
  if (!isDate(b.deadline)) return bad("Deadline must be YYYY-MM-DD");
  const { seed, owners } = await context();
  const campaign = seed.campaigns.some((c) => c.id === b.campaign) ? b.campaign : null;
  const t = await createTask({ title: String(b.title).trim().slice(0, 140), owner: owners.includes(b.owner) ? b.owner : owners[0], deadline: b.deadline, campaign, metric: b.metric ?? null, notes: String(b.notes ?? "").slice(0, 600), source: b.source === "ai" ? "ai" : "manual" }, b.source === "ai" ? "user (confirmed AI draft)" : "user");
  return Response.json(t);
}
export async function PATCH(req: Request) {
  const b = await req.json();
  const patch: any = {};
  for (const k of ["title", "owner", "deadline", "status", "notes"]) if (b[k] !== undefined) patch[k] = b[k];
  if (patch.status && !["todo", "in_progress", "done"].includes(patch.status)) return bad("Bad status");
  if (patch.deadline !== undefined && !isDate(patch.deadline)) return bad("Deadline must be YYYY-MM-DD");
  if (patch.title !== undefined) { patch.title = String(patch.title).trim().slice(0, 140); if (patch.title.length < 3) return bad("Title required"); }
  if (patch.notes !== undefined) patch.notes = String(patch.notes).slice(0, 600);
  if (patch.owner !== undefined && !(await context()).owners.includes(patch.owner)) return bad("Unknown owner");
  const t = await updateTask(Number(b.id), patch, b.actor === "ai" ? "user (confirmed AI proposal)" : "user");
  return t ? Response.json(t) : Response.json({ error: "Not found" }, { status: 404 });
}
export async function DELETE(req: Request) {
  await deleteTask(Number(new URL(req.url).searchParams.get("id")));
  return Response.json({ ok: true });
}
