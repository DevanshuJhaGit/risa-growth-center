import { runChat } from "@/lib/chat";
import { validDate } from "@/lib/service";

export const dynamic = "force-dynamic";
export const maxDuration = 50;

export async function POST(req: Request) {
  try {
    const b = await req.json();
    const history = Array.isArray(b.messages)
      ? b.messages
          .filter((m: any) => m && typeof m.text === "string" && (m.role === "user" || m.role === "assistant"))
          .map((m: any) => ({ role: m.role, text: String(m.text).slice(0, 1600) }))
      : [];
    if (!history.length || history[history.length - 1].role !== "user") {
      return Response.json({ error: "No user message" }, { status: 400 });
    }
    return Response.json(await runChat(history, validDate(b.asOf)));
  } catch (error: any) {
    return Response.json(
      { error: "CHAT_ROUTE_ERROR", detail: String(error?.message ?? error), reply: "The chat request could not be processed. Please try again." },
      { status: 500 },
    );
  }
}
