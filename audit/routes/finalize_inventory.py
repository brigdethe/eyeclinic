from pathlib import Path
from urllib.parse import urlsplit
from collections import defaultdict,Counter
from bs4 import BeautifulSoup
import json,csv,hashlib,datetime
P=Path('/workspaces/morrow-optometry/audit/routes'); inv=json.loads((P/'route-inventory.json').read_text());rows=[r for r in inv['routes'] if r['path']!='/audit-nonexistent-route-20261229'];links=json.loads((P/'link-inventory.json').read_text()); links['links']=[l for l in links['links'] if l['source_path']!='/audit-nonexistent-route-20261229'];
for d in links['destinations']:
 d['source_paths']=[x for x in d['source_paths'] if x!='/audit-nonexistent-route-20261229'];d['occurrences']=sum(l['resolved_url']==d['url'] for l in links['links'])
links['scope']='20 sitemap routes only. Synthetic nonexistent-path probe excluded from link counts. HTML responsive variants cause repeated occurrences.'
(P/'link-inventory.json').write_text(json.dumps(links,indent=2))
issues={'empty_href':[],'bare_hash_href':[],'javascript_href':[],'links_to_404':[],'missing_fragment_targets':[],'anchors_without_href':[],'internal_link_targets_not_in_sitemap':[],'unlinked_sitemap_routes':[],'journal_card_service_destinations':[]}
by_path={r['path']:r for r in rows}
for r in rows:
 s=BeautifulSoup((P/r['evidence_file']).read_text(),'html.parser')
 r['controls']=[{'tag':a.name,'attributes':dict(a.attrs),'text':a.get_text(' ',strip=True)} for a in s.find_all(['input','textarea','select','button'])]
 for a in s.find_all('a'):
  v={'path':r['path'],'text':a.get_text(' ',strip=True),'attributes':dict(a.attrs)}
  if not a.has_attr('href'):issues['anchors_without_href'].append(v)
 for l in r['links']:
  v={'path':r['path'],**l};parts=urlsplit(l['resolved_url'])
  if l['href']=='':issues['empty_href'].append(v)
  if l['href']=='#':issues['bare_hash_href'].append(v)
  if l['href'].lower().startswith('javascript:'):issues['javascript_href'].append(v)
  if parts.netloc=='morrowoptometry.framer.website':
   if parts.path=='/404':issues['links_to_404'].append(v)
   if parts.path not in by_path: issues['internal_link_targets_not_in_sitemap'].append(v)
   elif parts.fragment and parts.fragment not in [a['id'] for a in by_path[parts.path]['anchors']]:issues['missing_fragment_targets'].append(v)
 if r['path']=='/journal':
  cards=s.find_all(attrs={'data-framer-name':'Article Details'})
  for c in cards:
   h=c.find(['h2','h3']);a=c.find('a',href=True)
   if h and a:issues['journal_card_service_destinations'].append({'title':h.get_text(' ',strip=True),'link_text':a.get_text(' ',strip=True),'href':a['href']})
linked={urlsplit(l['resolved_url']).path for l in links['links'] if urlsplit(l['resolved_url']).netloc=='morrowoptometry.framer.website'}
issues['unlinked_sitemap_routes']=sorted(set(by_path)-linked)
(P/'link-issues.json').write_text(json.dumps(issues,indent=2));(P/'route-inventory.json').write_text(json.dumps(inv,indent=2))
with (P/'routes.csv').open('w') as f:
 w=csv.DictWriter(f,fieldnames=['path','status','final_url','canonical','title','sha256','evidence_file']);w.writeheader();w.writerows({k:r[k] for k in w.fieldnames} for r in rows)
cms=json.loads((P/'cms-public-records.json').read_text());groups={}
for c in cms:
 coll=c['query']['from'];g=groups.setdefault(coll,{'collection_query_id':coll,'inferred_name':{'8981fecd-45e2-4fa8-a103-ff2784cd8d23':'Eye-care services','3063cd7f-8c51-485c-8087-65e1e5a7e501':'Journal','f0b63de8-6a85-4f3b-8ac7-4a52df2483b0':'Eyewear gallery'}[coll],'records':{}})
 for rec in c['records']:
  titlekey='RJ58wle3V' if 'RJ58wle3V' in rec else 'laeaUiqQj' if 'laeaUiqQj' in rec else 'mQxS5rIof' if 'mQxS5rIof' in rec else None
  rid=rec.get('id',{}).get('value')
  if not rid and titlekey:
   title=rec[titlekey]['value'];rid=next((k for k,v in g['records'].items() if v['fields'].get(titlekey)==title),None)
  if not rid:continue
  obj=g['records'].setdefault(rid,{'id':rid,'fields':{},'source_paths':[]})
  obj['fields'].update({k:(v.get('value') if isinstance(v,dict) and 'value' in v else v) for k,v in rec.items()})
  if c['source_path'] not in obj['source_paths']:obj['source_paths'].append(c['source_path'])
for g in groups.values():g['records']=list(g['records'].values());g['observed_count']=len(g['records'])
(P/'cms-collections.json').write_text(json.dumps({'source':'Public inline framer/handover JSON, decoded as data; inferred collection names','unpublished_records':'Unknown; not observable publicly','collections':list(groups.values())},indent=2))
counts={k:len(v) for k,v in issues.items()};counts['sitemap_routes']=len(rows);counts['sitemap_statuses']=dict(Counter(r['status'] for r in rows));counts['link_occurrences']=len(links['links']);counts['unique_destinations']=len(links['destinations']);counts['cms_records']=sum(g['observed_count'] for g in groups.values());(P/'counts.json').write_text(json.dumps(counts,indent=2));print(json.dumps(counts,indent=2));print('unlinked',issues['unlinked_sitemap_routes']);print('no href',[(a['path'],a['text']) for a in issues['anchors_without_href']]);print('CMS',[(g['inferred_name'],g['observed_count']) for g in groups.values()]);print('cards',issues['journal_card_service_destinations'])
