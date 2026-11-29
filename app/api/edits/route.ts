import { addEdit } from "@/lib/store";
import { seed, loadCampaigns } from "@/lib/service";
export const dynamic = "force-dynamic";
const bad = (m: string) => Response.json({ error: m }, { status: 400 });
export async function POST(req: Request) {
  const b = await req.json();
  const inRange = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= "2025-01-15" && d <= "2025-04-20";
  if (b.type === "spend") {
    if (!(await loadCampaigns()).some((c) => c.id === b.campaign)) return bad("Unknown campaign");
    if (!inRange(b.date) || !Number.isFinite(Number(b.amount)) || Math.abs(Number(b.amount)) > 500000) return bad("Invalid date or amount");
    return Response.json(await addEdit({ type: "spend", campaign: b.campaign, date: b.date, amount: Number(b.amount), note: String(b.note ?? "").slice(0, 200) }));
  }
  if (b.type === "reg_status") {
    if (!seed.regs.some((r) => r[0] === b.registrationId)) return bad("Unknown registration id");
    if (!["interested", "confirmed", "waitlisted", "cancelled"].includes(b.status)) return bad("Bad status");
    if (!inRange(b.date)) return bad("Invalid date");
    return Response.json(await addEdit({ type: "reg_status", registrationId: b.registrationId, status: b.status, at: `${b.date} 12:00:00` }));
  }
  if (b.type === "checkin") {
    if (!seed.regs.some((r) => r[0] === b.registrationId)) return bad("Unknown registration id");
    const d = b.date;
    if (!/^2025-04-1[23]$/.test(d)) return bad("Check-in date must be 2025-04-12 or 2025-04-13");
    return Response.json(await addEdit({ type: "checkin", registrationId: b.registrationId, at: `${d} 12:00:00`, result: "admitted" }));
  }
  return bad("Unknown edit type");
}
