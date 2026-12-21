"""Turn the Social Palette System sheet exports (JSON from the Sheets API) into seed SQL."""
import json, sys, re
from datetime import datetime

src = dict(a.split("=", 1) for a in sys.argv[1:])
def rows(key):
    v = json.load(open(src[key]))["values"]
    return v[1:]

def q(x):
    if x is None or str(x).strip() == "": return "null"
    return "'" + str(x).strip().replace("'", "''") + "'"
def dte(x):
    x = (x or "").strip()
    if not x: return "null"
    for f in ("%d-%b-%Y", "%d-%b-%y", "%Y-%m-%d"):
        try: return "'" + datetime.strptime(x, f).strftime("%Y-%m-%d") + "'"
        except ValueError: pass
    return "null"
def money(x):
    x = re.sub(r"[^\d.]", "", x or "")
    return x if x else "null"
def g(r, i): return r[i] if len(r) > i else ""

STAGES = {'New Lead','RNR','Connected','Qualified','Discovery Call','Prospect','Proposal','Negotiation','Closed Won','Lost','Junk'}
out = ["-- Seed from Google Sheets export (" + datetime.now().strftime("%d %b %Y") + ")", "begin;"]

# clients
for r in rows("clients"):
    if not g(r,0): continue
    status = g(r,2) if g(r,2) in ("Active","On Hold","Closed") else "On Hold"
    note = g(r,9) + (f" (sheet status: {g(r,2)})" if status != g(r,2) else "")
    billing = g(r,4) if g(r,4) in ("Monthly","One-time","Campaign","Internal") else None
    services = "{" + ",".join('"' + s.strip().replace('"','') + '"' for s in g(r,3).split(",") if s.strip()) + "}"
    out.append(
        "insert into public.clients (name,type,status,services,billing,fee,contact,next_step,main_link,notes) values ("
        f"{q(g(r,0))},{q(g(r,1) if g(r,1) in ('Client','Internal') else 'Client')},{q(status)},{q(services)},{q(billing)},{money(g(r,5))},{q(g(r,6))},{q(g(r,7))},{q(g(r,8))},{q(note)}) on conflict (name) do nothing;")

# leads
for r in rows("leads"):
    if not g(r,1): continue
    stage = g(r,8) if g(r,8) in STAGES else "New Lead"
    level = g(r,7) if g(r,7) in ("Hot","Warm","Cold","Junk") else None
    ps = re.sub(r"\D","",g(r,22)) or "null"
    out.append(
        "insert into public.leads (code,name,business,phone,whatsapp,service,source,level,stage,last_contact,next_follow_up,next_action,deal_value,latest_remark,lead_date,closed_date,lost_reason,industry,city,email,old_remarks,priority_score) values ("
        + ",".join([q(g(r,0)),q(g(r,1)),q(g(r,2)),q(g(r,3)),q(g(r,4)),q(g(r,5)),q(g(r,6)),q(level),q(stage),dte(g(r,9)),dte(g(r,11) or g(r,10)),q(g(r,12)),money(g(r,13)),q(g(r,14)),dte(g(r,15)),dte(g(r,16)),q(g(r,17)),q(g(r,18)),q(g(r,19)),q(g(r,20)),q(g(r,21)),ps])
        + ") on conflict (code) do nothing;")

# tasks
TS = {"To Do":"To Do","In Progress":"In Progress","Done":"Done"}
for r in rows("tasks"):
    if not g(r,1): continue
    pr = re.match(r"(\d)", g(r,4)); pr = pr.group(1) if pr else "2"
    st = TS.get(g(r,5), "Waiting" if "wait" in g(r,5).lower() else "To Do")
    est = re.sub(r"[^\d.]","",g(r,7)) or "null"
    out.append(
        "insert into public.tasks (code,title,client_id,service,priority,status,deadline,est_hours,done_on,link,notes) values ("
        f"{q(g(r,0))},{q(g(r,1))},(select id from public.clients where name={q(g(r,2))}),{q(g(r,3))},{pr},{q(st)},{dte(g(r,6))},{est},{dte(g(r,8))},{q(g(r,9))},{q(g(r,10))}) on conflict (code) do nothing;")

# payments
for r in rows("payments"):
    if not g(r,1): continue
    out.append(
        "insert into public.payments (client_id,service,details,amount_due,due_date,received,received_on,mode,notes) values ("
        f"(select id from public.clients where name={q(g(r,1))}),{q(g(r,2))},{q(g(r,3))},{money(g(r,4))},{dte(g(r,5))},{money(g(r,6)) if money(g(r,6))!='null' else 0},{dte(g(r,7))},{q(g(r,10))},{q(g(r,11))});")

# content
CF = {"Reel","Post","Carousel","Story","Short","Long video","LinkedIn"}
CS = {"To Do","Script ready","Shot","Edited","Posted","Skipped"}
for r in rows("content"):
    if not g(r,2) or dte(g(r,0)) == "null": continue
    fmt = "Carousel" if g(r,2).lower().startswith("carousel") else (g(r,1) if g(r,1) in CF else "Post")
    st = g(r,7) if g(r,7) in CS else ("Posted" if g(r,7).lower().startswith("post") else "To Do")
    cam = "true" if g(r,4).lower().startswith("y") else "false"
    reach = re.sub(r"\D","",g(r,9)) or "null"; enq = re.sub(r"\D","",g(r,10)) or "null"
    out.append(
        "insert into public.content (publish_on,format,title,style,on_camera,industry,cta,status,post_link,reach,enquiries) values ("
        f"{dte(g(r,0))},{q(fmt)},{q(g(r,2))},{q(g(r,3))},{cam},{q(g(r,5))},{q(g(r,6))},{q(st)},{q(g(r,8))},{reach},{enq});")

out.append("commit;")
print("\n".join(out))
