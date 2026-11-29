import { listEdits } from "@/lib/store";
import { seed, validDate } from "@/lib/service";
import { trend, outlook } from "@/lib/engine";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const asOf = validDate(q.get("asOf"));
  const edits = await listEdits();
  const showUp = Math.min(95, Math.max(40, Number(q.get("showUp") ?? 77))) / 100;
  const walkIns = Math.max(0, Math.min(1000, Number(q.get("walkIns") ?? 125)));
  return Response.json({ trend: trend(seed, edits, asOf), outlook: outlook(seed, edits, asOf, showUp, walkIns) });
}
