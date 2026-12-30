from pathlib import Path
from datetime import datetime,timezone
from urllib.parse import urljoin,urlsplit
import urllib.request,urllib.error,json,hashlib,concurrent.futures,xml.etree.ElementTree as ET
from bs4 import BeautifulSoup
ROOT=Path('/workspaces/morrow-optometry/audit/routes')
BASE='https://morrowoptometry.framer.website'
class Track(urllib.request.HTTPRedirectHandler):
 def __init__(self): self.redirects=[]
 def redirect_request(self,req,fp,code,msg,headers,newurl):
  self.redirects.append({'from':req.full_url,'status':code,'to':newurl})
  return super().redirect_request(req,fp,code,msg,headers,newurl)
def fetch(url):
 row={'requested_url':url,'path':urlsplit(url).path,'fetched_at':datetime.now(timezone.utc).isoformat(),'method':'GET'}
 tr=Track(); op=urllib.request.build_opener(tr)
 try:
  with op.open(url,timeout=40) as r: data=r.read(); row.update(status=r.status,final_url=r.geturl(),headers=dict(r.headers))
 except urllib.error.HTTPError as e:
  data=e.read(); row.update(status=e.code,final_url=e.geturl(),headers=dict(e.headers))
 except Exception as e:
  row['error']=str(e);return row
 row['redirects']=tr.redirects
 name='page-'+(urlsplit(url).path.strip('/').replace('/','__') or 'home')+'.html'
 (ROOT/name).write_bytes(data);row.update(evidence_file=name,bytes=len(data),sha256=hashlib.sha256(data).hexdigest())
 s=BeautifulSoup(data,'html.parser')
 can=s.find('link',rel='canonical')
 row.update(title=s.title.get_text(' ',strip=True) if s.title else None,canonical=can.get('href') if can else None,lang=s.html.get('lang') if s.html else None,meta=[dict(m.attrs) for m in s.find_all('meta')],headings=[{'tag':h.name,'text':h.get_text(' ',strip=True)} for h in s.find_all(['h1','h2','h3','h4','h5','h6'])],anchors=[{'id':x['id'],'tag':x.name} for x in s.find_all(id=True)],links=[{'text':a.get_text(' ',strip=True),'href':a['href'],'resolved_url':urljoin(row['final_url'],a['href']),'target':a.get('target'),'rel':a.get('rel'),'aria_label':a.get('aria-label')} for a in s.find_all('a',href=True)],forms=[{'attributes':dict(f.attrs),'controls':[{'tag':a.name,'attributes':dict(a.attrs),'text':a.get_text(' ',strip=True)} for a in f.find_all(['input','textarea','select','button','option'])]} for f in s.find_all('form')],scripts=[{'src':x.get('src'),'type':x.get('type')} for x in s.find_all('script')])
 hand=s.find('script',type='framer/handover')
 if hand:
  handname=name.replace('.html','-handover.json');(ROOT/handname).write_text(hand.get_text());row['handover_file']=handname
 for x in s(['script','style','noscript']): x.decompose()
 txtname=name.replace('.html','.txt');(ROOT/txtname).write_text(s.get_text('\n',strip=True));row['text_file']=txtname
 return row
urls=[e.text for e in ET.parse(ROOT/'sitemap.xml').getroot().iter() if e.tag.endswith('loc')]
urls+= [BASE+'/audit-nonexistent-route-20261229']
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as ex: rows=list(ex.map(fetch,urls))
(ROOT/'route-inventory.json').write_text(json.dumps({'site':BASE,'scope':'Sitemap routes plus one deliberately nonexistent public route; GET only','routes':rows},indent=2))
for r in rows: print(r['status'],r['path'],repr(r['title']),r['canonical'],'links',len(r.get('links',[])),'redirects',r.get('redirects'))
