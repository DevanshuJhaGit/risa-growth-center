#!/usr/bin/env python3
"""
CampusFest Part A - reproducible analysis.
Usage:  python3 -I part_a_analysis.py path/to/Attendee_Dataset.xlsx
Prints every number quoted in README.md. Nothing is hand-typed except the
clearly marked ASSUMPTIONS block (scenario parameters and the proposed budget).
"""
import sys, warnings
import numpy as np
import pandas as pd
warnings.filterwarnings("ignore")
pd.set_option("display.width", 220, "display.max_columns", 40)

PATH = sys.argv[1] if len(sys.argv) > 1 else "Attendee_Dataset.xlsx"
x = pd.read_excel(PATH, sheet_name=None)

def sec(t):
    print("\n" + "=" * 8, t, "=" * 8)

# ---------------------------------------------------------------- 1. LOAD + DEDUP
def dedup(df, key):
    df = df.dropna(subset=[key])
    return df.drop_duplicates(key)

raw_n = {k: len(v.dropna(how="all")) for k, v in x.items()}
ppl = dedup(x["People"], "person_id")
reg = dedup(x["Registrations"], "registration_id")
rh = dedup(x["Registration History"], "history_id").sort_values("effective_at")
ck = dedup(x["Check-ins"], "event_id")
dm = dedup(x["Daily Marketing"], "activity_id")
li = dedup(x["Interest and Engagement"], "interaction_id")
camp = x["Campaigns"].dropna(subset=["campaign_id"])
name = camp.set_index("campaign_id").campaign_name.to_dict()

sec("1. DEDUPLICATION (exact repeated source IDs)")
print("registration_history rows:", raw_n["Registration History"], "->", len(rh))
print("check-in rows           :", raw_n["Check-ins"], "->", len(ck))
print("daily marketing rows    :", raw_n["Daily Marketing"], "->", len(dm))
print("people / registrations / interactions unchanged:", len(ppl), len(reg), len(li))
print("negative (credit) spend rows:", int((dm.marketing_spend_inr < 0).sum()),
      "total", int(dm[dm.marketing_spend_inr < 0].marketing_spend_inr.sum()))

# ---------------------------------------------------------------- 2. HISTORICAL FUNNEL
sec("2. PEOPLE TYPES")
print(ppl.groupby(["person_type", "first_touch_source"]).size())
ext = set(ppl[ppl.person_type == "external"].person_id)
camp_ext = ppl[(ppl.person_type == "external") & (ppl.first_touch_source == "campaign")]

regx = reg[reg.person_id.isin(ext)]
last = rh.groupby("registration_id").tail(1)
last = last[last.person_id.isin(ext)]
ckv = ck[(ck.result == "admitted") & (ck.verification == "verified")]
verx = set(ckv.person_id) & ext
conf = set(last[last.status == "confirmed"].person_id)
walkin = set(ppl[ppl.first_touch_source == "walk_in"].person_id)

sec("3. HISTORICAL FUNNEL (external people only)")
print("identified external (all)           :", len(ext))
print("  of which campaign-attributed      :", len(camp_ext))
print("  of which walk-ins                 :", len(walkin & ext))
print("distinct registered                 :", regx.person_id.nunique())
print("latest status:", last.status.value_counts().to_dict())
print("ever confirmed (incl. later cancelled):",
      rh[(rh.status == "confirmed") & rh.person_id.isin(ext)].person_id.nunique())
print("verified external attendees         :", len(verx))
print("  registered & confirmed attendees  :", len(verx & conf))
print("  walk-ins (never registered)       :", len(verx & walkin))
print("SHOW-UP confirmed->attended         : %d / %d = %.1f%%" % (len(verx & conf), len(conf), 100 * len(verx & conf) / len(conf)))
print("Naive (WRONG) 2050/2500             : %.1f%%" % (100 * len(verx) / len(conf)))
print("no-shows                            :", len(conf - verx))
den = set(ck[ck.result == "denied"].person_id); pen = set(ck[ck.result == "pending"].person_id)
ns = conf - verx
print("  no-shows with a DENIED gate record:", len(ns & den), "| only a PENDING record:", len(ns & pen), "| no gate record:", len(ns - den - pen))
print("denied events:", int((ck.result == 'denied').sum()), "persons:", len(den), "| of whom later admitted:", len(den & verx))
print("pending/unverified events:", int((ck.result == 'pending').sum()))
print("check-in sources among verified external:",
      ckv[ckv.person_id.isin(ext)].groupby("person_id").source.agg(lambda s: "manual" if (s == "manual").any() else "scanner").value_counts().to_dict())
print("verified non-external persons (excluded):", ppl[ppl.person_id.isin(set(ckv.person_id) - ext)].person_type.value_counts().to_dict())

sec("4. TARGETS vs ACTUAL")
t = x["Targets"].dropna(how="all")
print(t.to_string())
print("revised plan attainment: identified %.1f%% (campaign) | registrations %.1f%% | visitors %.1f%% | spend %.1f%% of budget" %
      (100 * len(camp_ext) / 3600, 100 * regx.person_id.nunique() / 3200, 100 * len(verx) / 2200, 100 * dm.marketing_spend_inr.sum() / 300000))

# ---------------------------------------------------------------- 3. CHANNEL TABLE
first = ppl.set_index("person_id").first_campaign_id
vf = pd.Series(sorted(verx)).map(first)
spend = dm.groupby("campaign_id").marketing_spend_inr.sum()
F = pd.DataFrame({
    "channel": pd.Series(name),
    "spend": spend,
    "identified": camp_ext.groupby("first_campaign_id").size(),
    "registered": regx.drop_duplicates("person_id").groupby("campaign_id").size(),
    "confirmed": last[last.status == "confirmed"].drop_duplicates("person_id").merge(ppl[["person_id", "first_campaign_id"]], on="person_id").groupby("first_campaign_id").size(),
    "verified": vf.value_counts(),
})
F["reg/ident"] = F.registered / F.identified
F["conf/reg"] = F.confirmed / F.registered
F["show-up"] = F.verified / F.confirmed
F["cost/lead"] = F.spend / F.identified
F["cost/reg"] = F.spend / F.registered
F["CPVEA"] = F.spend / F.verified
sec("5. CHANNEL FUNNEL AND COST")
print(F.round(3).to_string())
tot = F[["spend", "identified", "registered", "confirmed", "verified"]].sum()
print("TOTAL", tot.to_dict())
print("CPVEA incl walk-ins in denominator: %.2f | campaign-attributed only: %.2f" % (spend.sum() / len(verx), spend.sum() / tot.verified))
pc = F.loc[["C02", "C03"]]
print("Paid+Creators: spend %d (%.0f%% of total), verified %d (%.0f%% of attributed), CPVEA %.0f" % (
    pc.spend.sum(), 100 * pc.spend.sum() / spend.sum(), pc.verified.sum(), 100 * pc.verified.sum() / tot.verified, pc.spend.sum() / pc.verified.sum()))
print("Ambassadors+Partnerships CPVEA: %.1f" % ((F.loc['C01', 'spend'] + F.loc['C04', 'spend']) / (F.loc['C01', 'verified'] + F.loc['C04', 'verified'])))
nos = (F.confirmed - F.verified)
print("no-shows by channel:", nos.to_dict(), "| Paid+Creators share: %.0f%%" % (100 * nos[["C02", "C03"]].sum() / nos.sum()))
print("extra attendees if Paid+Creators showed up at 80%%: %.0f" % (pc.confirmed.sum() * 0.80 - pc.verified.sum()))
mt = li[li.person_id.isin(verx)].groupby("person_id").campaign_id.nunique()
print("verified attendees with interactions in >1 campaign:", int((mt > 1).sum()), "of", len(mt))

sec("6. ANONYMOUS ACTIVITY TOTALS (non-unique, NOT people)")
a = dm.groupby("campaign_id")[["impressions", "clicks", "reported_reach", "landing_page_sessions", "registration_starts"]].sum()
print(a.to_string()); print(a.sum().to_dict())

# ---------------------------------------------------------------- 4. SHOW-UP DRIVERS
sec("7. SHOW-UP DRIVERS (confirmed registrants)")
c = last[last.status == "confirmed"].merge(reg[["registration_id", "registered_at"]], on="registration_id")
c["att"] = c.person_id.isin(verx)
c["days_before"] = (pd.Timestamp("2025-04-12 10:00") - c.registered_at).dt.days
c["bucket"] = pd.cut(c.days_before, [-100, 7, 14, 28, 42, 56, 200], labels=["<=7d", "8-14d", "15-28d", "29-42d", "43-56d", "57d+"])
print(c.groupby("bucket").att.agg(n="size", show="mean").round(3))
li["ev"] = 1
pv = li[li.person_id.isin(c.person_id)].pivot_table(index="person_id", columns="event_type", values="ev", aggfunc="sum", fill_value=0)
pv = (pv > 0).astype(int).reindex(c.person_id.unique(), fill_value=0); pv["att"] = pv.index.isin(verx)
for e in ["nurture_email_sent", "nurture_email_opened", "nurture_email_clicked", "brochure_download", "event_question_submitted"]:
    h, n_ = pv[pv[e] == 1].att, pv[pv[e] == 0].att
    print("%-26s has: n=%4d show=%.3f | not: n=%4d show=%.3f" % (e, len(h), h.mean(), len(n_), n_.mean()))
b = set(li[li.event_type == "brochure_download"].person_id); c["bro"] = c.person_id.isin(b)
print("brochure effect WITHIN channel (show-up: with / without):")
print(c.groupby(["campaign_id", "bro"]).att.mean().unstack().round(3))

# ---------------------------------------------------------------- 5. LEAKS
sec("8. LEAKS")
unreg = camp_ext[~camp_ext.person_id.isin(reg.person_id)]
print("identified but never registered:", len(unreg), unreg.first_campaign_id.value_counts().to_dict())
def tier(s):
    if "opted_out" in s: return "opted_out"
    if "registration_start" in s: return "started_registration"
    if "event_question_submitted" in s: return "asked_question"
    if "brochure_download" in s: return "downloaded_brochure"
    if "nurture_email_clicked" in s: return "clicked_email"
    return "page_visit_only"
tiers = li[li.person_id.isin(unreg.person_id)].groupby("person_id").event_type.agg(set).apply(tier).value_counts()
print(tiers.to_dict()); WARM = int(tiers[["started_registration", "downloaded_brochure", "clicked_email", "asked_question"]].sum())
print("WARM (reachable, with intent signal):", WARM)
print("waitlisted (latest):", int((last.status == 'waitlisted').sum()), "| cancelled:", int((last.status == 'cancelled').sum()), "| interested only:", int((last.status == 'interested').sum()))
w = rh[rh.status == "waitlisted"]; print("waitlist effective_at range:", w.effective_at.min(), "->", w.effective_at.max())
late = dm[dm.activity_date >= "2025-04-08"]
print("spend from 8 Apr onward: INR", int(late.marketing_spend_inr.sum()), late.groupby("campaign_id").marketing_spend_inr.sum().to_dict())
print("campaign-attributed leads first seen from 8 Apr:", int((camp_ext.first_seen_at >= "2025-04-08").sum()))
ckx = ckv[ckv.person_id.isin(ext)].copy(); ckx["d"] = ckx.occurred_at.dt.date; ckx["h"] = ckx.occurred_at.dt.floor("h")
dd = ckx.groupby("d").person_id.nunique(); print("distinct external visitors per day:", dd.to_dict(), "| both days:", int((ckx.groupby('person_id').d.nunique() == 2).sum()))
print("busiest hour (external admissions):", ckx.groupby("h").size().idxmax(), ckx.groupby("h").size().max())

sec("9. PAID SOCIAL SATURATION (weekly)")
camp_ext = camp_ext.assign(wk=camp_ext.first_seen_at.dt.to_period("W")); dm["wk"] = dm.activity_date.dt.to_period("W")
for cid in ["C02", "C03"]:
    z = pd.concat([camp_ext[camp_ext.first_campaign_id == cid].groupby("wk").size().rename("leads"),
                   dm[dm.campaign_id == cid].groupby("wk").marketing_spend_inr.sum().rename("spend")], axis=1).fillna(0)
    z["cost_per_lead"] = (z.spend / z.leads.replace(0, np.nan)).round(0)
    print(name[cid]); print(z.to_string())

# ---------------------------------------------------------------- 6. MDE
sec("10. EXPERIMENT POWER (two-proportion, 80% power, alpha .05)")
def mde(p, n_per_arm): return 2.8 * (2 * p * (1 - p) / n_per_arm) ** 0.5 * 100
for lab, p, n_ in [("all confirmed, 1250/arm", 0.77, 1250), ("paid+creator planned segment ~590, 295/arm", 0.60, 295), ("paid+creator, 15% holdout (~89)", 0.60, 89)]:
    print("%-48s MDE = %.1f pp" % (lab, mde(p, n_)))

# ---------------------------------------------------------------- 7. MODEL
sec("11. HYBRID MODEL")
# ASSUMPTIONS ---------------------------------------------------------------
ALLOC = {"C01": 58000, "C04": 48000, "C05": 28000, "C06": 14000, "C07": 24000, "C02": 38000, "C03": 18000}
NONCH = {"New audiences (Pune, alumni, new colleges)": 22000, "Competition & showcase": 20000,
         "Recovery + reconfirm + gate/QR ops": 20000, "Test reserve": 10000}
SCEN = {
    "Conservative": dict(b_up=0.40, b_dn=0.50, warm=0.10, pc=0.03, oth=0.01, waitl=0.25, gate=10, comp=20, new=20, walk=125, ov=0.15),
    "Base":         dict(b_up=0.55, b_dn=0.50, warm=0.20, pc=0.05, oth=0.02, waitl=0.50, gate=20, comp=45, new=60, walk=125, ov=0.10),
    "Stretch":      dict(b_up=0.80, b_dn=0.50, warm=0.40, pc=0.10, oth=0.04, waitl=1.00, gate=35, comp=120, new=170, walk=175, ov=0.10),
}
# ---------------------------------------------------------------------------
BUDGET = sum(ALLOC.values()) + sum(NONCH.values()); assert BUDGET == 300000, BUDGET
H = F[["spend", "identified", "registered", "confirmed", "verified"]].copy()
CONF_TO_SHOW = len(verx & conf) / len(conf); REG_TO_CONF = len(conf) / regx.person_id.nunique()

def run(p, alloc=ALLOC, verbose=False):
    v1 = {}
    for cid in H.index:
        s0, s1 = H.loc[cid, "spend"], alloc[cid]
        b = p["b_up"] if s1 >= s0 else p["b_dn"]
        v1[cid] = H.loc[cid, "verified"] * (s1 / s0) ** b
    v1 = pd.Series(v1); f = v1 / H.verified
    channels = v1.sum()
    showfix = sum(v1[c_] / H.loc[c_, "verified"] * H.loc[c_, "confirmed"] * (p["pc"] if c_ in ("C02", "C03") else p["oth"]) for c_ in H.index)
    lead_scale = (H.identified * f).sum() / H.identified.sum()
    warm = WARM * lead_scale * p["warm"] * REG_TO_CONF * CONF_TO_SHOW
    wl = 88 * p["waitl"] * CONF_TO_SHOW
    lev = {"show-up fix": showfix, "warm-lead recovery": warm, "waitlist promotion": wl, "gate/QR fix": p["gate"],
           "competitions": p["comp"], "new audiences": p["new"]}
    lev = {k: v * (1 - p["ov"]) for k, v in lev.items()}
    total = channels + sum(lev.values()) + p["walk"]
    return dict(v1=v1, f=f, channels=channels, lev=lev, total=total, walk=p["walk"])

res = {}
for n_, p in SCEN.items():
    r = run(p); res[n_] = r
rows = {n_: {"channels": r["channels"], **r["lev"], "walk-ins": r["walk"], "TOTAL": r["total"], "vs 2050": r["total"] / 2050 - 1,
             "CPVEA": BUDGET / r["total"], "day1 visitors": r["total"] * dd.iloc[0] / len(verx),
             "peak-hr entries": r["total"] * ckx.groupby("h").size().max() / len(verx)} for n_, r in res.items()}
print(pd.DataFrame(rows).round(2).to_string())

print("\nBase case per channel:")
p = SCEN["Base"]; r = res["Base"]
t = pd.DataFrame({"channel": F.channel, "spend_hist": H.spend, "spend_plan": pd.Series(ALLOC),
                  "att_hist": H.verified, "att_plan": r["v1"].round(0)})
b_used = [p["b_up"] if ALLOC[c_] >= H.loc[c_, "spend"] else p["b_dn"] for c_ in t.index]
t["avg_CPVEA_plan"] = (t.spend_plan / t.att_plan).round(0); t["marginal_CPVEA_plan"] = (t.spend_plan / t.att_plan / np.array(b_used)).round(0)
print(t.to_string())
gain_ex_ref = sum(r["v1"][c_] - H.loc[c_, "verified"] for c_ in ["C01", "C04", "C06", "C07"])
gain_ref = r["v1"]["C05"] - H.loc["C05", "verified"]
loss_dig = sum(r["v1"][c_] - H.loc[c_, "verified"] for c_ in ["C02", "C03"])
print("\nBase bridge from 2,050 baseline: proven-channel scale-up (ex referrals) %+.0f | referrals %+.0f | digital cut %+.0f | net channel %+.0f" %
      (gain_ex_ref, gain_ref, loss_dig, gain_ex_ref + gain_ref + loss_dig))
print("  leak-plug (show-up+warm+waitlist+gate) %+.0f | new audiences+competitions %+.0f" %
      (sum(r["lev"][k] for k in ["show-up fix", "warm-lead recovery", "waitlist promotion", "gate/QR fix"]), r["lev"]["competitions"] + r["lev"]["new audiences"]))
print("  incremental spend vs history, scale-up channels: INR", sum(ALLOC[c_] - H.loc[c_, 'spend'] for c_ in ['C01', 'C04', 'C06', 'C07']),
      "| referrals:", ALLOC['C05'] - H.loc['C05', 'spend'], "| digital freed:", sum(H.loc[c_, 'spend'] - ALLOC[c_] for c_ in ['C02', 'C03']))

print("\nChannel-driven funnel by scenario (constant per-channel conversion rates; levers added at verified stage):")
fun = {}
for n_, r_ in res.items():
    fn = r_["f"]
    fun[n_] = {"identified": (H.identified * fn).sum(), "registered": (H.registered * fn).sum(), "confirmed": (H.confirmed * fn).sum(),
               "verified (channels)": r_["channels"], "+levers & walk-ins": r_["total"] - r_["channels"], "TOTAL": r_["total"],
               "reported reach (non-unique)": (a.reported_reach * fn).sum()}
fun["Historical"] = {"identified": H.identified.sum(), "registered": H.registered.sum(), "confirmed": H.confirmed.sum(), "verified (channels)": H.verified.sum(),
                     "+levers & walk-ins": 125, "TOTAL": len(verx), "reported reach (non-unique)": a.reported_reach.sum()}
print(pd.DataFrame(fun).round(0).to_string())

print("\nSensitivity of BASE total to elasticities (rows: beta for scaled-up channels; cols: beta for cut channels):")
sens = {}
for bu in [0.30, 0.40, 0.55, 0.70, 0.80]:
    sens[bu] = {bd: run({**SCEN["Base"], "b_up": bu, "b_dn": bd})["total"] for bd in [0.30, 0.50, 0.70]}
print(pd.DataFrame(sens).T.round(0).to_string())
print("\nSensitivity: Base total if NO budget moved (history allocation, same levers):")
hist_alloc = H.spend.to_dict(); hist_alloc_p = dict(hist_alloc)
r0 = run(SCEN["Base"], alloc=hist_alloc_p); print("channels %.0f | levers+walk %.0f | total %.0f (levers cost the 72k non-channel money, not modelled here)" % (r0["channels"], r0["total"] - r0["channels"], r0["total"]))
print("\nSensitivity of STRETCH total to beta for scaled-up channels (all other stretch levers unchanged):")
for bu in [0.55, 0.65, 0.70, 0.75, 0.80, 0.85]:
    rr = run({**SCEN["Stretch"], "b_up": bu}); print("  beta_up %.2f -> total %.0f" % (bu, rr["total"]))
print("Stretch with levers at BASE settings but beta_up 0.80: %.0f" % run({**SCEN["Base"], "b_up": 0.80})["total"])
rs = res["Stretch"]
print("Stretch per-channel marginal CPVEA:", {c_: round(ALLOC[c_] / rs["v1"][c_] / (SCEN["Stretch"]["b_up"] if ALLOC[c_] >= H.loc[c_, "spend"] else SCEN["Stretch"]["b_dn"])) for c_ in H.index})
print("Stretch per-channel attendees:", rs["v1"].round(0).to_dict())
gx = sum(rs["v1"][c_] - H.loc[c_, "verified"] for c_ in ["C01", "C04", "C06", "C07"]); gr = rs["v1"]["C05"] - H.loc["C05", "verified"]; ld = sum(rs["v1"][c_] - H.loc[c_, "verified"] for c_ in ["C02", "C03"])
print("Stretch bridge: scale-up %+.0f | referrals %+.0f | digital %+.0f | leak-plug %+.0f | new aud+comp %+.0f" % (gx, gr, ld,
      sum(rs["lev"][k] for k in ["show-up fix", "warm-lead recovery", "waitlist promotion", "gate/QR fix"]), rs["lev"]["competitions"] + rs["lev"]["new audiences"]))
