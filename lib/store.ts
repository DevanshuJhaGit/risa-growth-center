// Persistence: Neon Postgres when DATABASE_URL is set; otherwise in-memory (demo mode, resets on cold start).
import { neon } from "@neondatabase/serverless";
import type { Campaign, Edit, Settings } from "./engine";

export type Task = {
  id: number; title: string; owner: string; deadline: string; status: "todo" | "in_progress" | "done";
  campaign: string | null; metric: string | null; notes: string; source: "manual" | "ai"; createdAt: string; updatedAt: string;
};
export type LogEntry = { id: number; at: string; actor: string; action: string; detail: string };

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
const sql = url ? neon(url) : null;
export const persistent = !!sql;

// Kept on globalThis so every route bundle in the same server process shares one demo store.
type Mem = { tasks: Task[]; edits: Edit[]; log: LogEntry[]; meta: Map<string, string>; seq: number; lastReset: string };
const g = globalThis as typeof globalThis & { __gcMem?: Mem };
const mem: Mem = (g.__gcMem ??= { tasks: [], edits: [], log: [], meta: new Map(), seq: 1, lastReset: new Date().toISOString() });
let ready = false;
let initPromise: Promise<void> | null = null;

async function init() {
  if (!sql || ready) return;
  // Share one initialization promise within this serverless instance. Several
  // state reads run in parallel, and must not all issue CREATE TABLE together.
  if (!initPromise) {
    initPromise = (async () => {
      // The transaction-scoped advisory lock also serializes first-time schema
      // creation across separate Vercel instances connected to the same Neon DB.
      await sql.transaction([
        sql`SELECT pg_advisory_xact_lock(724193851)`,
        sql`CREATE TABLE IF NOT EXISTS gc_tasks (id SERIAL PRIMARY KEY, title TEXT NOT NULL, owner TEXT NOT NULL, deadline TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'todo', campaign TEXT, metric TEXT, notes TEXT DEFAULT '', source TEXT DEFAULT 'manual', created_at TIMESTAMPTZ DEFAULT now(), updated_at TIMESTAMPTZ DEFAULT now())`,
        sql`CREATE TABLE IF NOT EXISTS gc_edits (id SERIAL PRIMARY KEY, payload JSONB NOT NULL, created_at TIMESTAMPTZ DEFAULT now())`,
        sql`CREATE TABLE IF NOT EXISTS gc_log (id SERIAL PRIMARY KEY, at TIMESTAMPTZ DEFAULT now(), actor TEXT, action TEXT, detail TEXT)`,
        sql`CREATE TABLE IF NOT EXISTS gc_meta (k TEXT PRIMARY KEY, v TEXT)`,
      ]);
      ready = true;
    })().catch((error) => {
      // Permit a later request to retry if Neon was temporarily unavailable.
      initPromise = null;
      throw error;
    });
  }
  await initPromise;
}

const rowToTask = (r: any): Task => ({ id: r.id, title: r.title, owner: r.owner, deadline: r.deadline, status: r.status, campaign: r.campaign, metric: r.metric, notes: r.notes ?? "", source: r.source, createdAt: new Date(r.created_at).toISOString(), updatedAt: new Date(r.updated_at).toISOString() });

export async function logAction(actor: string, action: string, detail: string) {
  if (sql) { await init(); await sql`INSERT INTO gc_log (actor, action, detail) VALUES (${actor}, ${action}, ${detail})`; }
  else mem.log.unshift({ id: mem.seq++, at: new Date().toISOString(), actor, action, detail });
}
export async function getLog(): Promise<LogEntry[]> {
  if (!sql) return mem.log.slice(0, 100);
  await init();
  const rows = await sql`SELECT * FROM gc_log ORDER BY id DESC LIMIT 100`;
  return rows.map((r: any) => ({ id: r.id, at: new Date(r.at).toISOString(), actor: r.actor, action: r.action, detail: r.detail }));
}

export async function listTasks(): Promise<Task[]> {
  if (!sql) return [...mem.tasks].sort((a, b) => a.deadline.localeCompare(b.deadline));
  await init();
  return (await sql`SELECT * FROM gc_tasks ORDER BY deadline, id`).map(rowToTask);
}
export async function createTask(t: Pick<Task, "title" | "owner" | "deadline" | "campaign" | "metric" | "notes" | "source">, actor = "user"): Promise<Task> {
  let out: Task;
  if (!sql) {
    const now = new Date().toISOString();
    out = { id: mem.seq++, status: "todo", createdAt: now, updatedAt: now, ...t };
    mem.tasks.push(out);
  } else {
    await init();
    const r = await sql`INSERT INTO gc_tasks (title, owner, deadline, campaign, metric, notes, source) VALUES (${t.title}, ${t.owner}, ${t.deadline}, ${t.campaign}, ${t.metric}, ${t.notes}, ${t.source}) RETURNING *`;
    out = rowToTask(r[0]);
  }
  await logAction(actor, "task.create", `#${out.id} ${out.title} (owner ${out.owner}, due ${out.deadline})`);
  return out;
}
export async function updateTask(id: number, patch: Partial<Pick<Task, "title" | "owner" | "deadline" | "status" | "notes">>, actor = "user") {
  if (!sql) {
    const t = mem.tasks.find((x) => x.id === id); if (!t) return null;
    Object.assign(t, patch, { updatedAt: new Date().toISOString() });
    await logAction(actor, "task.update", `#${id} ${JSON.stringify(patch)}`); return t;
  }
  await init();
  const cur = (await sql`SELECT * FROM gc_tasks WHERE id=${id}`)[0]; if (!cur) return null;
  const n = { ...rowToTask(cur), ...patch };
  const r = await sql`UPDATE gc_tasks SET title=${n.title}, owner=${n.owner}, deadline=${n.deadline}, status=${n.status}, notes=${n.notes}, updated_at=now() WHERE id=${id} RETURNING *`;
  await logAction(actor, "task.update", `#${id} ${JSON.stringify(patch)}`);
  return rowToTask(r[0]);
}
export async function deleteTask(id: number, actor = "user") {
  if (!sql) mem.tasks = mem.tasks.filter((t) => t.id !== id);
  else { await init(); await sql`DELETE FROM gc_tasks WHERE id=${id}`; }
  await logAction(actor, "task.delete", `#${id}`);
}

export async function listEdits(): Promise<Edit[]> {
  if (!sql) return mem.edits;
  await init();
  return (await sql`SELECT id, payload FROM gc_edits ORDER BY id`).map((r: any) => ({ ...r.payload, id: r.id }) as Edit);
}
type NewEdit = Edit extends infer E ? (E extends { id: number } ? Omit<E, "id"> : never) : never;
export async function addEdit(e: NewEdit, actor = "user"): Promise<Edit> {
  let out: Edit;
  if (!sql) { out = { ...e, id: mem.seq++ } as Edit; mem.edits.push(out); }
  else { await init(); const r = await sql`INSERT INTO gc_edits (payload) VALUES (${JSON.stringify(e)}::jsonb) RETURNING id`; out = { ...e, id: r[0].id } as Edit; }
  await logAction(actor, `data.${e.type}`, JSON.stringify(e));
  return out;
}
// ---- key/value meta: settings ('settings') and campaign plans ('campaign:<id>'), stored as JSON
async function metaGet(prefix: string): Promise<[string, string][]> {
  if (!sql) return [...mem.meta].filter(([k]) => k.startsWith(prefix));
  await init();
  return (await sql`SELECT k, v FROM gc_meta WHERE k LIKE ${prefix + "%"} ORDER BY k`).map((r: any) => [r.k, r.v] as [string, string]);
}
async function metaSet(k: string, v: string) {
  if (!sql) { mem.meta.set(k, v); return; }
  await init();
  await sql`INSERT INTO gc_meta (k, v) VALUES (${k}, ${v}) ON CONFLICT (k) DO UPDATE SET v=EXCLUDED.v`;
}

export async function getSettings(): Promise<Partial<Settings> | null> {
  const r = await metaGet("settings");
  return r.length ? JSON.parse(r[0][1]) : null;
}
export async function saveSettings(s: Settings, actor = "user") {
  await metaSet("settings", JSON.stringify(s));
  await logAction(actor, "settings.update", JSON.stringify(s));
}

export type CampaignPlan = Partial<Campaign>;
export async function listCampaignPlans(): Promise<Record<string, CampaignPlan>> {
  return Object.fromEntries((await metaGet("campaign:")).map(([k, v]) => [k.slice("campaign:".length), JSON.parse(v)]));
}
export async function saveCampaignPlan(id: string, plan: CampaignPlan, action: "campaign.create" | "campaign.update", detail: string, actor = "user") {
  await metaSet(`campaign:${id}`, JSON.stringify(plan));
  await logAction(actor, action, `${id} ${detail}`);
}

export async function resetAll(actor = "user") {
  if (!sql) { mem.tasks = []; mem.edits = []; mem.meta.clear(); mem.lastReset = new Date().toISOString(); }
  else {
    await init();
    await sql.transaction([
      sql`TRUNCATE gc_tasks, gc_edits RESTART IDENTITY`,
      sql`DELETE FROM gc_meta`,
      sql`INSERT INTO gc_meta (k, v) VALUES ('last_reset', ${new Date().toISOString()})`,
    ]);
  }
  await logAction(actor, "reset", "Dataset restored to original; tasks, edits, campaign plans and settings cleared");
}
export async function lastReset(): Promise<string | null> {
  if (!sql) return mem.lastReset;
  await init();
  const r = await sql`SELECT v FROM gc_meta WHERE k='last_reset'`;
  return r[0]?.v ?? null;
}
