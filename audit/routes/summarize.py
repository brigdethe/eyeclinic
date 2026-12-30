from pathlib import Path
from urllib.parse import urlsplit
import json,collections
P=Path('/workspaces/morrow-optometry/audit/routes')
inv=json.loads((P/'route-inventory.json').read_text()); rows=inv['routes']
# Framer's public flattened handover payload: each object/list value is an index.
def decode(a,i):
 n=a[i]
 if isinstance(n,dict): return {k:decode(a,v) for k,v in n.items()}
 if isinstance(n,list):
  if n and n[0]=='Map': return {'__map__':[[decode(a,n[j]),decode(a,n[j+1])] for j in range(1,len(n),2)]}
  return [decode(a,v) for v in n]
 return n
cms=[]
for r in rows:
 if not r.get('handover_file'):continue
 data=decode(json.loads((P/r['handover_file']).read_text()),0)
 out=r['handover_file'].replace('-handover.json','-cms-decoded.json');(P/out).write_text(json.dumps(data,indent=2));r['cms_decoded_file']=out
 for query,records in data['0']['__map__']:
  q,offset=json.JSONDecoder().raw_decode(query); q['locale_suffix']=query[offset:]; cms.append({'source_path':r['path'],'query':q,'records':records})
(P/'cms-public-records.json').write_text(json.dumps(cms,indent=2))
links=[];dest=collections.defaultdict(lambda:{'texts':set(),'sources':set(),'occurrences':0})
for r in rows:
 for l in r['links']:
  z=dict(source_path=r['path'],**l);links.append(z); d=dest[l['resolved_url']];d['texts'].add(l['text']);d['sources'].add(r['path']);d['occurrences']+=1
summary=[]
for u,d in dest.items():
 parts=urlsplit(u); kind='internal' if parts.netloc=='morrowoptometry.framer.website' else ('email' if parts.scheme=='mailto' else 'phone' if parts.scheme=='tel' else 'external')
 summary.append({'url':u,'kind':kind,'path':parts.path,'fragment':parts.fragment,'texts':sorted(d['texts']),'source_paths':sorted(d['sources']),'occurrences':d['occurrences']})
(P/'link-inventory.json').write_text(json.dumps({'links':links,'destinations':summary},indent=2))
(P/'route-inventory.json').write_text(json.dumps(inv,indent=2))
print('DESTINATIONS',len(summary),'LINK OCCURRENCES',len(links))
for l in summary:print(l['kind'],l['url'],l['texts'])
print('COLLECTION QUERIES')
for c in cms: print(c['source_path'],c['query'].get('from'),len(c['records']),[[(k,v) for k,v in r.items() if k=='id' or (isinstance(v,dict) and isinstance(v.get('value'),str))][:3] for r in c['records']])
