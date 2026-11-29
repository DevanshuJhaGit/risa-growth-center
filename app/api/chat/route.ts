import { runChat } from "@/lib/chat";
import { validDate } from "@/lib/service";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
export async function POST(req: Request) {
  const b = await req.json();
  const history = Array.isArray(b.messages) ? b.messages.filter((m: any) => m && typeof m.text === "string" && (m.role === "user" || m.role === "assistant")).map((m: any) => ({ role: m.role, text: String(m.text).slice(0, 2000) })) : [];
  if (!history.length || history[history.length - 1].role !== "user") return Response.json({ error: "No user message" }, { status: 400 });
  return Response.json(await runChat(history, validDate(b.asOf)));
}
