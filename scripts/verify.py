"""Offline checks only; no website execution or listening sockets."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit
import json,subprocess,re,hashlib
ROOT=Path(__file__).resolve().parent.parent
rows=json.loads((ROOT/'localization-map.json').read_text())['resources'];errors=[]
urls={r['url']:ROOT/r['output'] for r in rows}
class Parser(HTMLParser):
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  for k in ['href','src']:
   u=a.get(k,'')
   if not u or u.startswith(('data:','#','mailto:','tel:')):continue
   if u.startswith('http'):
    if tag!='a':errors.append('Remote resource: '+u)
   elif not u.startswith('/'):errors.append('Relative resource/link: '+u)
   elif urlsplit(u).path not in urls and urlsplit(u).path not in ['/local-edits.css','/local-runtime-guard.js']:errors.append('Unmapped reference: '+u)
for r in rows:
 p=ROOT/r['output']
 if not p.is_file():errors.append('Missing '+str(p));continue
 if r['category']=='route-html':Parser().feed(p.read_text())
 if r['category'] in ['image','font','cms-static','sourcemap']:
  if p.read_bytes()!=(ROOT/r['source_file']).read_bytes():errors.append('Changed binary/data '+str(p))
for p in (ROOT/'site').rglob('*.mjs'):
 r=subprocess.run(['node','--check',str(p)],capture_output=True,text=True)
 if r.returncode:errors.append(r.stderr)
 for spec in re.findall(r'(?:from\s*|import\s*\()([\x27\x22`])([^\x27\x22`]+)\1',p.read_text()):
  u=spec[1]
  if u.startswith('./') and not (p.parent/u).exists():errors.append('Missing import '+u)
  if u.startswith('/') and not (ROOT/'site'/u.lstrip('/')).exists():errors.append('Missing root import '+u)
  if u.startswith('https:'):errors.append('Remote import '+u)
# Portable frozen seal; no recrawl or remote resource reads.
for line in (ROOT/'frozen-reference/SHA256SUMS').read_text().splitlines():
 h,name=line.split('  ',1)
 if hashlib.sha256((ROOT/'frozen-reference'/name).read_bytes()).hexdigest()!=h:errors.append('Frozen changed: '+name)
report={'errors':errors,'mapped_resources':len(rows),'html_routes':sum(r['category']=='route-html' for r in rows),'module_syntax_checked':len(list((ROOT/'site').rglob('*.mjs'))),'browser_parity_tested':False,'server_started':False}
(ROOT/'stage3-verification.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2));raise SystemExit(bool(errors))
