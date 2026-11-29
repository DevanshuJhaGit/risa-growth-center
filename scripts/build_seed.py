import pandas as pd, json, warnings, sys
warnings.filterwarnings('ignore')
x=pd.read_excel(sys.argv[1],sheet_name=None)
d={k:v.dropna(how='all') for k,v in x.items()}
f=lambda s: None if pd.isna(s) else pd.Timestamp(s).strftime('%Y-%m-%d %H:%M:%S')
P=d['People'].drop_duplicates('person_id'); R=d['Registrations'].drop_duplicates('registration_id')
H=d['Registration History'].drop_duplicates('history_id'); C=d['Check-ins'].drop_duplicates('event_id')
D=d['Daily Marketing'].drop_duplicates('activity_id'); L=d['Interest and Engagement'].drop_duplicates('interaction_id')
raw_counts={'registration_history':[len(d['Registration History']),len(H)],'checkins':[len(d['Check-ins']),len(C)],'daily_marketing':[len(d['Daily Marketing']),len(D)]}
nn=lambda v: None if pd.isna(v) else v
seed={
 'event':{'name':'CampusFest 2025','start':f(d['Event'].event_starts_at.iloc[0]),'end':f(d['Event'].event_ends_at.iloc[0]),'historyEnd':f(d['Event'].history_end.iloc[0])},
 'rawCounts':raw_counts,
 'campaigns':[{'id':r.campaign_id,'name':r.campaign_name,'channel':r.channel,'owner':r.owner_name,'start':f(r.planned_start_at),'end':f(r.planned_end_at)} for r in d['Campaigns'].itertuples()],
 'targets':[{'at':f(r.effective_at),'identified':int(r.identified_external_people_goal),'registrations':int(r.registration_goal),'visitors':int(r.unique_external_visitors_goal),'budget':int(r.marketing_budget_inr),'version':r.target_version} for r in d['Targets'].itertuples()],
 'people':[[r.person_id,r.person_type,f(r.first_seen_at),r.first_touch_source,nn(r.first_campaign_id)] for r in P.itertuples()],
 'regs':[[r.registration_id,r.person_id,r.campaign_id,f(r.registered_at)] for r in R.itertuples()],
 'hist':[[r.registration_id,r.status,f(r.effective_at)] for r in H.itertuples()],
 'checkins':[[r.person_id,nn(r.registration_id),nn(r.campaign_id),f(r.occurred_at),r.result,r.verification] for r in C.itertuples()],
 'daily':[[r.campaign_id,pd.Timestamp(r.activity_date).strftime('%Y-%m-%d'),int(r.impressions),int(r.clicks),int(r.reported_reach),int(r.landing_page_sessions),int(r.registration_starts),int(r.marketing_spend_inr)] for r in D.itertuples()],
 'interactions':[[r.person_id,f(r.occurred_at),r.event_type] for r in L.itertuples()],
}
json.dump(seed,open('growth-center/data/seed.json','w'),separators=(',',':'))
print({k:(len(v) if isinstance(v,list) else v) for k,v in seed.items()})
