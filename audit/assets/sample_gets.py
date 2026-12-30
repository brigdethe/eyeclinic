from pathlib import Path
from urllib.request import urlopen,Request
import re,json,hashlib,struct,datetime
from html import unescape
R=Path(__file__).parent; E=R/'evidence'; D=E/'samples';D.mkdir(exist_ok=True)
s=(E/'home.html').read_text(); fonts=re.findall(r'https://[^"\s]+\.woff2',s)
samples=[('hero-base.jpg','https://framerusercontent.com/images/zOuOQF0Og3OmxXq6RnmWXTMVDvg.jpg'),('hero-512.jpg','https://framerusercontent.com/images/zOuOQF0Og3OmxXq6RnmWXTMVDvg.jpg?scale-down-to=512&width=736&height=736'),('manrope-600.woff2',fonts[0]),('inter-latin-400.woff2',next(x for x in fonts if 'GrgcKwr' in x))]
def jpeg_dimensions(b):
 i=2
 while i<len(b):
  if b[i]!=255:i+=1;continue
  marker=b[i+1];i+=2
  if marker in [0xd8,0xd9]: continue
  n=int.from_bytes(b[i:i+2],'big')
  if marker in [0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf]:return {'width':int.from_bytes(b[i+5:i+7],'big'),'height':int.from_bytes(b[i+3:i+5],'big')}
  i+=n
rows=[]
for name,u in samples:
 with urlopen(Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=30) as response:
  b=response.read();h=dict(response.headers);status=response.status
 (D/name).write_bytes(b)
 row={'name':name,'url':u,'method':'GET','status':status,'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'headers':h,'path':str((D/name).relative_to(R))}
 if b.startswith(b'\xff\xd8'):row['jpeg_dimensions']=jpeg_dimensions(b)
 rows.append(row)
(R/'sample-get-evidence.json').write_text(json.dumps(rows,indent=2))
print(json.dumps([{k:v for k,v in x.items() if k!='headers'} for x in rows],indent=2))
