import { fullState, validDate } from "@/lib/service";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const asOf = validDate(new URL(req.url).searchParams.get("asOf"));
  return Response.json(await fullState(asOf));
}
