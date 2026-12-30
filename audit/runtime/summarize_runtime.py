from pathlib import Path
from html.parser import HTMLParser
from collections import Counter
from urllib.parse import urljoin
import re,json
P=Path('/workspaces/morrow-optometry/audit/runtime');R=P.parent/'routes';graph=json.loads((P/'module-graph.json').read_text());known={n['url'] for n in graph['nodes']}
class Parser(HTMLParser):
 def __init__(self):super().__init__();self.tags=[];self.scripts=[];self.styles=[];self.kind=None
 def handle_starttag(self,t,a):
  d=dict(a);self.tags.append({'tag':t,**d})
  if t in ('script','style'):self.kind=t;getattr(self,t+'s').append({'attrs':d,'text':''})
 def handle_endtag(self,t):
  if t==self.kind:self.kind=None
 def handle_data(self,d):
  if self.kind:getattr(self,self.kind+'s')[-1]['text']+=d
pages=[];missed=set()
for f in sorted(R.glob('page-*.html')):
 s=f.read_text();h=Parser();h.feed(s);tags=h.tags
 classes=Counter(c for t in tags for c in t.get('class','').split());datas=Counter(k for t in tags for k in t if k.startswith('data-'))
 modules=sorted({t['href'] for t in tags if t['tag']=='link' and t.get('rel')=='modulepreload'}|{t['src'] for t in tags if t['tag']=='script' and t.get('type')=='module' and t.get('src')});missed.update(set(modules)-known)
 hydration=[t for t in tags if t.get('id')=='main'];breakpoints=[json.loads(x['text']) for x in h.scripts if x['attrs'].get('id')=='__framer__breakpoints']
 pages.append({'file':str(f.relative_to(P.parent)),'html_bytes':len(s.encode()),'tag_count':len(tags),'class_token_count':sum(classes.values()),'unique_class_count':len(classes),'class_examples':classes.most_common(15),'ids':[t['id'] for t in tags if 'id' in t],'data_attribute_counts':dict(datas),'style_blocks':[{'attrs':x['attrs'],'bytes':len(x['text'].encode())} for x in h.styles],'inline_style_attribute_count':sum('style' in t for t in tags),'scripts':[{'attrs':x['attrs'],'inline_bytes':len(x['text'].encode())} for x in h.scripts],'module_urls':modules,'hydration':hydration,'breakpoints':breakpoints,'media_queries':sorted(set(re.findall(r'@media\s*([^\{]+)','\n'.join(x['text'] for x in h.styles)))),'controls':[t for t in tags if t['tag'] in ('form','input','select','textarea','button','iframe','video','audio')],'nested_link_count':sum('data-nested-link' in t for t in tags)})
(P/'all-route-runtime.json').write_text(json.dumps({'pages':pages,'modulepreload_or_script_urls_missing_from_graph':sorted(missed)},indent=2))
# Computed resource URLs are not syntactic import edges; record separately.
resources=[];computed=[];sourcemaps=[];examples={}
terms={'hydration':['framerHydrateV2','getElementById(`main`)','onRecoverableError','serverDatabaseClient:J','Framer-Navigation'], 'menu':['onTap','Open','Closed','Menu Button','menu'], 'row_arrows':['scrollLeft','prefers-reduced-motion','rowName'], 'smooth_scroll':['minimumWidth:r=1200','prefers-reduced-motion'], 'visit':['Requests aren’t submitted','onTap:ie','inputName:`Name`','inputName:`Email`','inputName:`Appointment type`','inputName:`Preferred day`']}
for f in (P/'modules').glob('*.mjs'):
 s=f.read_text()
 for m in re.finditer(r'new URL\(`([^`]+)`,`(https://[^`]+)`\)\.href\.replace\(`/modules/`,`/cms/`\)',s):
  resources.append({'source_module':f.name,'relative_path':m.group(1),'base':m.group(2),'resolved_url':urljoin(m.group(2),m.group(1)).replace('/modules/','/cms/'),'expression':m.group(0)})
 for m in re.finditer(r'\bimport\s*\(',s):
  tail=s[m.end():];literal=re.match(r'\s*([\"\'`])([^\"\'`]+)\1\s*\)',tail)
  if not literal:computed.append({'file':f.name,'offset':m.start(),'excerpt':s[max(0,m.start()-160):m.start()+180]})
 for m in re.finditer(r'//# sourceMappingURL=(\S+)',s):sourcemaps.append({'file':f.name,'reference':m.group(1),'fetched':False})
 for category,values in terms.items():
  relevant=(category=='hydration' and f.name.startswith(('script_main','framer.')))or(category=='menu' and f.name.startswith('toplevel-deps'))or(category=='row_arrows' and f.name.startswith('MorrowRow'))or(category=='smooth_scroll' and f.name.startswith('MorrowSmooth'))or(category=='visit' and f.name.startswith('l10-'))
  if not relevant:continue
  for term in values:
   m=s.find(term)
   if m>=0:examples.setdefault(category,[]).append({'file':f.name,'offset':m,'term':term,'excerpt':s[max(0,m-200):m+600]})
unique={x['resolved_url']:x for x in resources}
(P/'runtime-resource-edges.json').write_text(json.dumps({'cms_resources':list(unique.values()),'computed_dynamic_imports':computed,'source_map_references':sourcemaps,'notes':'CMS URL derivation evaluated as URL string arithmetic only, without executing website code. Source maps were not fetched; availability and sourcesContent unknown. Generic runtime computed imports may be inactive.'},indent=2))
(P/'behavior-evidence.json').write_text(json.dumps(examples,indent=2))
print('Pages',len(pages),'missed preloads',sorted(missed),'CMS resources',len(unique),'computed imports',len(computed))
for x in pages:
 print(x['file'],x['html_bytes'],'styles',sum(y['bytes'] for y in x['style_blocks']),'controls',Counter(t['tag'] for t in x['controls']))
print('CMS',*unique,sep='\n')
