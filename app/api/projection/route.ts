import { metricsFor, validDate } from "@/lib/service";
import { projectShift } from "@/lib/engine";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const m = await metricsFor(validDate(q.get("asOf")));
  return Response.json(projectShift(m, String(q.get("from")), String(q.get("to")), Number(q.get("amount"))));
}
