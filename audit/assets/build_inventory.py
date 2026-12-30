"""Static evidence inventory. No network calls and no execution of downloaded site code."""
from pathlib import Path
from html.parser import HTMLParser
from html import unescape
from urllib.parse import urlsplit,urlunsplit,urljoin,parse_qsl
from collections import defaultdict,Counter
import re,json,hashlib,datetime
R=Path(__file__).parent; A=R.parent
route_data=json.loads((A/'routes/route-inventory.json').read_text())
pages=[(r['path'],A/'routes'/r['evidence_file']) for r in route_data['routes'] if r.get('evidence_file')]
assetrefs=defaultdict(list); cssrefs=[]; fontfaces={}; imgs=[]; inlines=[]; htmlcounts=[]; resource_refs=[]
# Only complete media/font URLs; generic documentation/runtime URL strings are separate.
media_re=re.compile(r'https?://[^\s"\'`<>\\()]+?\.(?:avif|webp|png|jpe?g|gif|svg|ico|woff2?|ttf|otf|eot|mp4|webm|mov|mp3|wav|ogg|m4a)(?:\?[^\s"\'`<>\\()]*?)?(?=[\s"\'`<>\\(),]|$)',re.I)
def add(u,source,kind,detail=None):
 u=unescape(u)
 if not u.startswith(('https://','http://','data:','#')):return
 ref={'source':source,'kind':kind}
 if detail is not None:ref['detail']=detail
 if ref not in assetrefs[u]:assetrefs[u].append(ref)
def css_urls(s):
 # Quoted CSS values may contain literal parentheses. Preserve their complete bytes.
 # HTML CSS uses literal quote delimiters; JS-generated strings may escape them.
 for m in re.finditer(r'url\(\s*(["\'])(.*?)\1\s*\)',s,re.S):
  yield m.group(2)
 for m in re.finditer(r'url\(\s*([^"\'`()\n]+?)\s*\)',s):
  value=m.group(1)
  if not any(token in value for token in [';if(', '=>', '${', 'return']):yield value
class P(HTMLParser):
 def __init__(self,path,file):super().__init__();self.path=path;self.file=file;self.n=Counter();self.svgdepth=0;self.svg=[]
 def handle_starttag(self,t,a):
  d=dict(a);self.n[t]+=1
  if t=='img':
   row={'route':self.path,'source':self.file,**d};imgs.append(row)
   if d.get('src'):add(d['src'],self.file,'img.src',{'route':self.path,'width':d.get('width'),'height':d.get('height')})
   for part in (d.get('srcset') or '').split(','):
    bits=part.strip().split()
    if bits:add(bits[0],self.file,'img.srcset',{'route':self.path,'descriptor':bits[1] if len(bits)>1 else None})
  if t in ['video','audio','source','track']:
   for attr in ['src','poster']:
    if d.get(attr):add(d[attr],self.file,f'{t}.{attr}',{'route':self.path})
  if t=='link' and d.get('href'):
   if any(x in d.get('rel','') for x in ['icon','stylesheet','modulepreload','preload']):resource_refs.append({'route':self.path,'source':self.file,'tag':t,**d})
   if 'icon' in d.get('rel',''):add(d['href'],self.file,'link.icon',{'route':self.path,'media':d.get('media')})
  if t=='script' and d.get('src'):resource_refs.append({'route':self.path,'source':self.file,'tag':t,**d})
  if t=='svg':self.svgdepth+=1;self.svg.append(self.get_starttag_text())
  elif self.svgdepth:self.svg.append(self.get_starttag_text())
 def handle_endtag(self,t):
  if self.svgdepth:
   self.svg.append('</'+t+'>')
   if t=='svg':
    self.svgdepth-=1
    if not self.svgdepth:
     raw=''.join(self.svg); inlines.append({'route':self.path,'source':self.file,'sha256':hashlib.sha256(raw.encode()).hexdigest(),'markup':raw});self.svg=[]
 def handle_data(self,d):
  if self.svgdepth:self.svg.append(d)
for route,p in pages:
 source=str(p.relative_to(A));s=p.read_text();parser=P(route,source);parser.feed(s);htmlcounts.append({'route':route,'source':source,'counts':dict(parser.n)})
 for block in re.findall(r'@font-face\s*\{([^}]+)\}',s):
  key=' '.join(block.split());row=fontfaces.setdefault(key,{'css':block,'sources':[]})
  row['sources'].append(source)
  for u in re.findall(r'url\(["\']?([^\)"\']+)',block):add(u,source,'font-face')
 for u in css_urls(s):
  v=unescape(u);cssrefs.append({'source':source,'route':route,'value':v});add(v,source,'css.url')
 for m in media_re.finditer(unescape(s)):add(m.group(),source,'html.media-literal')
graph=json.loads((A/'runtime/module-graph.json').read_text())
module_sources=[A/'runtime'/node['local_file'] for node in graph['nodes']]
for p in sorted(module_sources):
 source=str(p.relative_to(A));s=p.read_text()
 for m in media_re.finditer(s):add(m.group(),source,'module.media-literal')
 for u in css_urls(s):
  v=unescape(u);cssrefs.append({'source':source,'value':v});add(v,source,'module.css.url')
# CMS data is binary; scan only bounded textual media literals, without decoding or executing its format.
for p in sorted((A/'runtime/cms').glob('*.framercms')):
 source=str(p.relative_to(A));s=re.sub(r'[\x00-\x1f]', '\n',p.read_bytes().decode('utf8',errors='ignore'))
 for m in media_re.finditer(s):add(m.group(),source,'cms.binary.media-literal')
def mapping(u):
 if u.startswith(('data:','#')):return {'action':'preserve-inline','local_url':u}
 x=urlsplit(u); ext=Path(x.path).suffix; stem=x.path[:-len(ext)] if ext else x.path
 q='--q-'+hashlib.sha256(x.query.encode()).hexdigest()[:12] if x.query else ''
 path='/assets/vendor/'+x.netloc+stem+q+ext
 return {'action':'local-file-proposal','local_path':'public'+path,'local_url':path+('#'+x.fragment if x.fragment else ''),'query_preserved_via':'exact-url manifest lookup; query bytes hashed into distinct filename' if x.query else None}
groups=defaultdict(list)
for u,refs in sorted(assetrefs.items()):
 x=urlsplit(u); base=urlunsplit((x.scheme,x.netloc,x.path,'','')) if not u.startswith(('data:','#')) else u
 groups[base].append({'source_url':u,'query':x.query,'query_pairs':parse_qsl(x.query,keep_blank_values=True),'fragment':x.fragment,'references':refs,'proposed_local':mapping(u)})
assets=[]
for base,variants in sorted(groups.items()):
 ext=Path(urlsplit(base).path).suffix.lower()
 kind='font' if ext in ['.woff','.woff2','.ttf','.otf','.eot'] else 'audio' if ext in ['.mp3','.wav','.ogg','.m4a'] else 'video' if ext in ['.mp4','.webm','.mov'] else 'inline' if base.startswith(('data:','#')) else 'image'
 assets.append({'base_source_url':base,'kind':kind,'base_is_original_candidate':kind=='image' and '/images/' in base,'original_caveat':'CDN base URL is the public source candidate, not proof of editor-original resolution or rights.' if kind=='image' else None,'base_proposed_local':mapping(base),'observed_variant_count':len(variants),'variants':variants,'license_status':'unverified; no per-asset reuse license established by public visibility'})
fontrows=[]
for row in fontfaces.values():
 d={}
 for k,v in re.findall(r'([\w-]+)\s*:\s*([^;]+)',row['css']):d[k]=v.strip().strip('"')
 fontrows.append({'family':d.get('font-family'),'weight':d.get('font-weight'),'style':d.get('font-style'),'display':d.get('font-display'),'unicode_range':d.get('unicode-range'),'source':d.get('src'),'sources':row['sources'],'raw_css':row['css']})
counts={'html_documents':len(pages),'sitemap_routes':20,'synthetic_404_documents':sum('nonexistent' in r or 'audit-' in r for r,_ in pages),'published_mjs_files':len(module_sources),'cms_binary_files_scanned':len(list((A/'runtime/cms').glob('*.framercms'))),'base_assets_by_kind':dict(Counter(x['kind'] for x in assets)),'observed_urls_by_kind':dict(Counter(x['kind'] for x in assets for _ in x['variants'])),'image_elements_in_all_html':len(imgs),'inline_svg_instances_in_all_html':len(inlines),'unique_inline_svg_markup':len(set(x['sha256'] for x in inlines)),'unique_font_face_declarations':len(fontrows),'css_url_references':len(cssrefs),'data_uri_urls':sum(u.startswith('data:') for u in assetrefs),'fragment_only_urls':sum(u.startswith('#') for u in assetrefs),'external_stylesheet_links':sum(x.get('rel')=='stylesheet' for x in resource_refs)}
output={'schema_version':1,'site':'https://morrowoptometry.framer.website/','created_at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'discovery_scope':'20 sitemap route HTML documents plus one deliberate nonexistent route 404 response; all 55 runtime module graph nodes and five computed public CMS binary files (textual media references only). Static references only; downloaded code was never executed. No media/video/audio bulk download. Two JPEG and two font samples fetched separately.','counts':counts,'mapping_policy':{'algorithm':'Keep exact source URL identity. Group only for reporting by scheme/host/path with query and fragment omitted. Retain query ordering/encoding exactly, hash query bytes to 12 hex characters in filename; persist explicit source_url=>local_url mapping. Preserve fragment suffix on replacement.','responsive':'Rewrite every img src/srcset and CSS url independently via manifest. Keep each sizes string, descriptor, object-fit, object-position, width/height and art direction. Do not collapse query variants into a base file.','svg':'Keep inline SVG markup and IDs; preserve fragment-only href/url refs and data URIs exactly; external.svg#id maps file then reattaches #id.','query_caveat':'URL fragment is not part of GET bytes. Query variants are distinct files even if bytes happen to match. CDN source width/height may be intrinsic metadata rather than transformation; scale-down-to confirmed by sample.'},'runtime_dependencies':{'module_graph':'runtime/module-graph.json','computed_resource_edges':'runtime/runtime-resource-edges.json','cms_fetch_evidence':'runtime/extra-resource-fetches.json','cms_local_mapping':[{'source_url':x['resolved_url'],'proposed_local':mapping(x['resolved_url']),'warning':'CMS loader ?range=from-to[,from-to] needs faithful query-byte handler or reviewed loader patch; ordinary static file hosting is insufficient.'} for x in json.loads((A/'runtime/runtime-resource-edges.json').read_text())['cms_resources']]},'assets':assets,'font_faces':fontrows,'html_documents':htmlcounts}
(R/'asset-inventory.json').write_text(json.dumps(output,indent=2))
(R/'image-elements.json').write_text(json.dumps(imgs,indent=2))
(R/'inline-svg-inventory.json').write_text(json.dumps(inlines,indent=2))
(R/'css-url-references.json').write_text(json.dumps(cssrefs,indent=2))
(R/'resource-links.json').write_text(json.dumps(resource_refs,indent=2))
print(json.dumps(counts,indent=2))
print('MEDIA BASES')
for a in assets:
 if a['kind']!='font':print(a['kind'],a['observed_variant_count'],a['base_source_url'])
