"""Read-only GET collector; never executes downloaded content. Audit source evidence only."""
from pathlib import Path
from urllib.request import Request,urlopen
from urllib.parse import urljoin,urlsplit
from html.parser import HTMLParser
from concurrent.futures import ThreadPoolExecutor
import re,json,hashlib,datetime
ROOT=Path(__file__).parent; E=ROOT/'evidence'; M=E/'modules'; M.mkdir(exist_ok=True)
pages=[E/'home.html']+sorted((ROOT.parent/'routes').glob('page-*.html'))
class Parser(HTMLParser):
 def __init__(self): super().__init__(); self.mods=[]
 def handle_starttag(self,t,a):
  d=dict(a)
  u=d.get('src') if t=='script' else d.get('href') if t=='link' and d.get('rel')=='modulepreload' else None
  if u and urlsplit(u).path.endswith('.mjs'): self.mods.append(u)
p=Parser()
for page in pages: p.feed(page.read_text())
seen=set(); queue=set(p.mods); rows=[]
def fetch(u):
 name=urlsplit(u).path.rsplit('/',1)[-1]; dest=M/name
 if dest.exists():
  b=dest.read_bytes(); return {'url':u,'status':200,'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'path':str(dest.relative_to(ROOT)),'cached_evidence':True},b.decode('utf8')
 try:
  with urlopen(Request(u,headers={'User-Agent':'Mozilla/5.0'}), timeout=30) as r:
   b=r.read(); h=dict(r.headers); status=r.status; final=r.url
  dest.write_bytes(b)
  return {'url':u,'final_url':final,'status':status,'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'path':str(dest.relative_to(ROOT)),'headers':h},b.decode('utf8')
 except Exception as ex: return {'url':u,'error':str(ex)},''
while queue:
 current=sorted(queue-seen); queue=set()
 if not current: break
 seen.update(current)
 with ThreadPoolExecutor(max_workers=5) as pool:
  for row,s in pool.map(fetch,current):
   rows.append(row)
   # Follow explicit static/dynamic mjs imports, not source map links or arbitrary endpoints.
   refs=re.findall(r'(?:from\s*|import\s*\(|import\s*)["\']([^"\']+\.mjs(?:\?[^"\']*)?)["\']',s)
   for ref in refs:
    u=urljoin(row['url'],ref)
    if urlsplit(u).netloc=='framerusercontent.com' and '/sites/1flCWqJx731z3yjObdr2FR/' in u and u not in seen: queue.add(u)
   print(row.get('status','ERR'),row['url'],row.get('bytes',row.get('error')))
(ROOT/'source-fetches.json').write_text(json.dumps({'collected_at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'scope':'All 20 sitemap routes plus synthetic 404 explicit modulepreload/main and transitive explicit mjs imports on same published build; GET only; downloaded JS never executed.','resources':rows},indent=2))
