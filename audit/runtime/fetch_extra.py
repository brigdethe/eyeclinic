from pathlib import Path
import concurrent.futures,urllib.request,urllib.parse,json,hashlib
P=Path('/workspaces/morrow-optometry/audit/runtime');d=json.loads((P/'runtime-resource-edges.json').read_text());(P/'cms').mkdir(exist_ok=True)
urls=[(x['resolved_url'],'cms') for x in d['cms_resources']]
for x in d['source_map_references']:
 if x['file'].startswith(('script_main.','MorrowRowArrows.','MorrowSmoothScroll.')):urls.append(('https://framerusercontent.com/sites/1flCWqJx731z3yjObdr2FR/'+x['reference'],'sourcemaps'))
def get(t):
 u,kind=t;meta={'url':u,'kind':kind}
 try:
  with urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0 (read-only public resource audit)'}),timeout=35) as r:
   b=r.read();meta.update(status=r.status,content_type=r.headers.get('Content-Type'),bytes=len(b),sha256=hashlib.sha256(b).hexdigest(),accept_ranges=r.headers.get('Accept-Ranges'),access_control_allow_origin=r.headers.get('Access-Control-Allow-Origin'),local_file=f'{kind}/'+urllib.parse.urlparse(u).path.rsplit('/',1)[-1]);(P/kind).mkdir(exist_ok=True);(P/meta['local_file']).write_bytes(b)
  if kind=='sourcemaps':
   j=json.loads(b);meta.update(sources_count=len(j.get('sources',[])),sourcesContent_present='sourcesContent' in j,nonnull_sourcesContent_count=sum(x is not None for x in j.get('sourcesContent',[])))
 except urllib.error.HTTPError as e:meta.update(status=e.code,error=str(e))
 except Exception as e:meta['error']=str(e)
 return meta
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:r=list(pool.map(get,urls))
(P/'extra-resource-fetches.json').write_text(json.dumps(r,indent=2));print(json.dumps(r,indent=2))
