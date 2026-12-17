#!/usr/bin/env python3
"""hf.py jobs.json [parallel]: run Higgsfield generations through the `higgsfield` CLI and download each result to its
'out' path under $NOROI_MEDIA (default: this folder). Skips files that exist. Local media paths in params are uploaded by
the CLI. Keeps a ledger in data/ledger.jsonl (not committed)."""
import json,subprocess,sys,os,re,time,urllib.request
from concurrent.futures import ThreadPoolExecutor,as_completed
LED='data/ledger.jsonl'
def run(j):
    out=j['out']
    if os.path.exists(out) and os.path.getsize(out)>500: return out,'cached'
    cmd=['higgsfield','--json','generate','create',j['model'],'--wait','--wait-timeout','10m']
    for k,v in j['params'].items(): cmd+=['--'+k.replace('_','-') if k in('audio_references','video_references') else '--'+k, v if isinstance(v,str) else json.dumps(v,ensure_ascii=False)]
    p=subprocess.run(cmd,capture_output=True,text=True)
    m=re.findall(r'"result_url"\s*:\s*"(https://[^"]+)"',p.stdout)
    for w in (8,20,40):
        if m or 'rate_limit' not in p.stdout+p.stderr: break
        time.sleep(w); p=subprocess.run(cmd,capture_output=True,text=True); m=re.findall(r'"result_url"\s*:\s*"(https://[^"]+)"',p.stdout)
    if not m: return out,'FAIL '+(p.stderr+p.stdout)[-300:]
    os.makedirs(os.path.dirname(out),exist_ok=True)
    url=m[0]; ext=url.rsplit('.',1)[1]; out2=out
    req=urllib.request.Request(url,headers={'User-Agent':'curl/8'})
    open(out2,'wb').write(urllib.request.urlopen(req,timeout=120).read())
    ids=re.findall(r'"(?:id|job_id)"\s*:\s*"([0-9a-f-]{36})"',p.stdout)
    open(LED,'a').write(json.dumps({'out':out,'model':j['model'],'url':url,'id':ids[:1],'params':j['params']},ensure_ascii=False)+'\n')
    return out,'ok '+url[-12:]
jobs=json.load(open(sys.argv[1])); os.chdir(os.environ.get('NOROI_MEDIA',os.path.dirname(os.path.abspath(__file__)))); os.makedirs('data',exist_ok=True); n=int(sys.argv[2]) if len(sys.argv)>2 else 8
with ThreadPoolExecutor(n) as ex:
    for r in as_completed([ex.submit(run,j) for j in jobs]): print(*r.result(),flush=True)
