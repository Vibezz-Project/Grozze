import json, sys
out = sys.argv[1]
A = {"accountId": "0", "containerId": "0"}
ids = iter(range(5001, 6000))
def T(k, v, t="TEMPLATE"): return {"type": t, "key": k, "value": v}
def table(key, rows, kn="parameter", vn="parameterValue"):
    return {"type": "LIST", "key": key, "list": [
        {"type": "MAP", "map": [T(kn, a), T(vn, b)]} for a, b in rows]}
CONSENT = {"consentStatus": "NEEDED", "consentType": {"type": "LIST",
    "list": [{"type": "TEMPLATE", "value": "analytics_storage"}]}}

common = ["schema_version","environment","studio_id","page_type","film_id","market_id"]
session = ["cinema_id","exhibitor_id","showtime_id","session_date","session_format","session_language"]
other = ["placement_id","creative_id","schedule_status","result_count","destination_type","destination_host"]
page = ["page_location","page_referrer","page_title"]
fields = common + session + other + page

variables = [{**A, "variableId": str(next(ids)), "name": "gz - objeto", "type": "v",
    "notes": "Versao 1: le o objeto gz do ultimo push inteiro, sem mesclar com pushes anteriores.",
    "parameter": [T("dataLayerVersion","1","INTEGER"), T("setDefaultValue","false","BOOLEAN"), T("name","gz")]}]
for f in fields:
    js = ("function(){var g={{gz - objeto}};if(!g||typeof g!=='object')return undefined;"
          "var v=g['%s'];return v===null||v===''?undefined:v;}" % f)
    variables.append({**A, "variableId": str(next(ids)), "name": "gz - %s" % f, "type": "jsm",
        "parameter": [T("javascript", js)]})
variables += [
 {**A, "variableId": str(next(ids)), "name": "gz - GA4 ID QA", "type": "c", "parameter": [T("value","G-QAXXXXXXXX")]},
 {**A, "variableId": str(next(ids)), "name": "gz - GA4 ID producao", "type": "c", "parameter": [T("value","G-PRODXXXXXX")]},
 {**A, "variableId": str(next(ids)), "name": "gz - hosts de producao", "type": "c",
  "notes": "Hosts do site em producao, separados por virgula.",
  "parameter": [T("value","grozze.com.br,www.grozze.com.br")]},
 {**A, "variableId": str(next(ids)), "name": "gz - GA4 ID", "type": "jsm",
  "notes": "Propriedade pelo ambiente do evento e pelo host. Ambiente e host divergentes = none (bloqueia).",
  "parameter": [T("javascript",
   "function(){var env={{gz - environment}};var host={{Page Hostname}};"
   "var prod=({{gz - hosts de producao}}||'').split(',').map(function(h){return h.trim();});"
   "var isProdHost=prod.indexOf(host)>-1;"
   "if(env==='prod'&&isProdHost)return {{gz - GA4 ID producao}};"
   "if(env==='qa'&&!isProdHost)return {{gz - GA4 ID QA}};return 'none';}")]},
 {**A, "variableId": str(next(ids)), "name": "gz - nome GA4", "type": "smm",
  "notes": "gz_page_view vira page_view; os demais seguem com o mesmo nome.",
  "parameter": [T("setDefaultValue","true","BOOLEAN"), T("input","{{Event}}"), T("defaultValue","{{Event}}"),
    table("map", [("gz_page_view","page_view")], "key", "value")]},
]

def ce(name, pattern, regex=False, extra=None):
    t = {**A, "triggerId": str(next(ids)), "name": name, "type": "CUSTOM_EVENT",
        "customEventFilter": [{"type": "MATCH_REGEX" if regex else "EQUALS", "parameter": [
            T("arg0", "{{_event}}"), T("arg1", pattern)]}]}
    if extra: t["filter"] = extra
    return t
events = ["sessions_view","showtime_select","exhibitor_click","creative_view","creative_click","trailer_start","trailer_open"]
t_page = ce("gz - CE gz_page_view", "gz_page_view")
t_events = ce("gz - CE eventos", "^gz_(%s)$" % "|".join(events), True)
t_block = ce("gz - bloquear (ambiente x host)", "^gz_", True,
    [{"type": "EQUALS", "parameter": [T("arg0", "{{gz - GA4 ID}}"), T("arg1", "none")]}])

triggers = [t_page, t_events, t_block]

google = {**A, "tagId": str(next(ids)), "name": "gz - Tag do Google", "type": "googtag",
   "parameter": [T("tagId", "{{gz - GA4 ID}}"),
                 table("configSettingsTable", [("send_page_view", "false")])],
   "tagFiringOption": "ONCE_PER_LOAD", "consentSettings": CONSENT,
   "notes": "Sem acionador proprio: carregada pelas tags de evento (sequenciamento). send_page_view=false."}
def ga4(name, event_name, trigger, params):
    return {**A, "tagId": str(next(ids)), "name": name, "type": "gaawe",
        "parameter": [T("eventName", event_name), T("measurementIdOverride", "{{gz - GA4 ID}}"),
            table("eventSettingsTable", [(p, "{{gz - %s}}" % p) for p in params])],
        "firingTriggerId": [trigger["triggerId"]], "blockingTriggerId": [t_block["triggerId"]],
        "tagFiringOption": "ONCE_PER_EVENT", "consentSettings": CONSENT,
        "setupTag": [{"tagName": google["name"], "stopOnSetupFailure": True}]}
page_params = common + page
event_params = common + session + other
assert len(page_params) <= 25 and len(event_params) <= 25
tags = [google,
  ga4("gz - GA4 page_view", "page_view", t_page, page_params),
  ga4("gz - GA4 eventos", "{{gz - nome GA4}}", t_events, event_params)]

builtins = [{**A, "type": t, "name": n} for t, n in [("PAGE_HOSTNAME","Page Hostname"),("EVENT","Event")]]
container = {"exportFormatVersion": 2, "exportTime": "2026-12-21 00:00:00",
 "containerVersion": {**A, "containerVersionId": "0",
   "container": {**A, "name": "Grozze", "publicId": "GTM-WZSJ4749", "usageContext": ["WEB"]},
   "tag": tags, "trigger": triggers, "variable": variables, "builtInVariable": builtins}}
json.dump(container, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print(len(variables), "vars", len(triggers), "triggers", len(tags), "tags", "page", len(page_params), "events", len(event_params))
