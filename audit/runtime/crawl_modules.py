"""Read published module text; never import or execute downloaded code."""
import concurrent.futures,hashlib,json,re,urllib.request,urllib.parse
from pathlib import Path
P=Path('/workspaces/morrow-optometry/audit/runtime');D=json.loads((P/'html-inventory.json').read_text());(P/'modules').mkdir(exist_ok=True)
seeds=sorted({t.get('src') for t in D['tags'] if t['tag']=='script' and t.get('type')=='module'}|{t.get('href') for t in D['tags'] if t['tag']=='link' and t.get('rel')=='modulepreload'})
# Literal-only syntactic import/export forms, plus dynamic literal imports. Additional .mjs strings inventoried separately.
static=re.compile(r'''(?:\bimport\s*(?:[^;]*?\bfrom\s*)?|\bexport\s*[^;]*?\bfrom\s*)["'`]([^"'`]+)["'`]''')
dynamic=re.compile(r'''\bimport\s*\(\s*(["'`])([^"'`]+)\1\s*\)''')
anymodule=re.compile(r'''["'`]([^"'`\s]+\.mjs(?:\?[^"'`\s]*)?)["'`]''')
nodes={};edges=[];pending=set(seeds)
def fetch(u):
 name=urllib.parse.urlparse(u).path.rsplit('/',1)[-1]
 try:
  with urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0 (read-only published-site audit)'}),timeout=40) as r:b=r.read();meta={'url':u,'status':r.status,'final_url':r.url,'content_type':r.headers.get('Content-Type'),'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'local_file':'modules/'+name}
  (P/meta['local_file']).write_bytes(b);s=b.decode('utf-8');return meta,s
 except Exception as e:return {'url':u,'error':str(e)},''
while pending:
 batch=sorted(pending);pending=set()
 with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:results=list(pool.map(fetch,batch))
 for meta,s in results:
  u=meta['url'];nodes[u]=meta
  refs=[]
  for m in static.finditer(s):refs.append(('static',m.group(1),m.start()))
  for m in dynamic.finditer(s):refs.append(('dynamic-literal',m.group(2),m.start()))
  # The generated route preloader uses an array of relative module URL strings.
  for m in anymodule.finditer(s):
   if not any(a<=m.start()<=a+200 and v==m.group(1) for k,v,a in refs):refs.append(('module-string',m.group(1),m.start()))
  for kind,ref,offset in refs:
   target=urllib.parse.urljoin(u,ref);edge={'source':u,'target':target,'kind':kind,'specifier':ref,'offset':offset};edges.append(edge)
   parsed=urllib.parse.urlparse(target)
   if parsed.scheme=='https' and parsed.netloc in {'framerusercontent.com'} and parsed.path.endswith('.mjs'):
    if target not in nodes:pending.add(target)
   else:edge['not_fetched_reason']='not an allowlisted public .mjs dependency'
 pending.difference_update(nodes)
 graph={'seed_urls':seeds,'nodes':list(nodes.values()),'edges':edges,'scope':'All literal static/dynamic imports and .mjs string references reachable from homepage main/modulepreload seeds. No code execution. No analytics/editorbar fetches unless a module dependency.', 'parser_caveat':'Text regex scanner, not full JS AST; computed dynamic imports, import maps, string concatenation, worker/WASM/CSS URLs require separate review.'}
 (P/'module-graph.json').write_text(json.dumps(graph,indent=2))
 print('fetched',len(nodes),'edges',len(edges),'pending',len(pending),flush=True)
