import { saveSettings } from "@/lib/store";
import { loadSettings } from "@/lib/service";
import { DEFAULT_SETTINGS, type Range, type Settings } from "@/lib/engine";
export const dynamic = "force-dynamic";
const bad = (m: string) => Response.json({ error: m }, { status: 400 });

export async function GET() { return Response.json({ settings: await loadSettings(), defaults: DEFAULT_SETTINGS }); }

export async function PUT(req: Request) {
  const b = await req.json();
  if (b.restoreDefaults) { await saveSettings(DEFAULT_SETTINGS); return Response.json({ settings: DEFAULT_SETTINGS }); }
  const range = (x: any, name: string, lowerIsBetter: boolean, max: number): Range | string => {
    const scale = Number(x?.scale), change = Number(x?.change);
    if (![scale, change].every((n) => Number.isFinite(n) && n > 0 && n <= max)) return `${name}: values must be between 0 and ${max}`;
    if (lowerIsBetter ? scale > change : scale < change) return `${name}: the scale limit must be ${lowerIsBetter ? "at or below" : "at or above"} the change limit`;
    return { scale, change };
  };
  const cap = b.budgetCap === null || b.budgetCap === "" || b.budgetCap === undefined ? null : Number(b.budgetCap);
  if (cap !== null && !(Number.isFinite(cap) && cap >= 1000 && cap <= 10_000_000)) return bad("Budget cap must be between ₹1,000 and ₹1,00,00,000, or empty to use the dataset target");
  const parts = {
    provenCpl: range(b.provenCpl, "Proven channels, cost per lead", true, 100000),
    digitalCpvea: range(b.digitalCpvea, "Digital, cost per attendee", true, 100000),
    digitalShowUp: range(b.digitalShowUp, "Digital, show-up %", false, 100),
    referralCpvea: range(b.referralCpvea, "Referrals, cost per attendee", true, 100000),
  };
  for (const v of Object.values(parts)) if (typeof v === "string") return bad(v);
  const s = { budgetCap: cap, ...parts } as Settings;
  await saveSettings(s);
  return Response.json({ settings: s });
}
