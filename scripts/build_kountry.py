from pathlib import Path
import json,re,html,shutil,subprocess
ROOT=Path(__file__).resolve().parent.parent
src=ROOT/'site'; dst=ROOT/'site-kountry'; temp=ROOT/'.site-kountry-building'
if temp.exists(): shutil.rmtree(temp)
shutil.copytree(src,temp)
copy=json.loads((ROOT/'kountry-copy.json').read_text())
short={'morrow','Closed'}
def variants(old,new):
 return {(old,new),(html.escape(old,quote=False),html.escape(new,quote=False)),(html.escape(old,quote=True),html.escape(new,quote=True)),(json.dumps(old,ensure_ascii=True)[1:-1],json.dumps(new,ensure_ascii=True)[1:-1]),(old.replace("'","&#39;"),new.replace("'","&#39;")),(old.replace("'","&apos;"),new.replace("'","&apos;"))}
pairs={}
for a,b in copy.items():
 if a in short:continue
 for x,y in variants(a,b):pairs[x]=y
patterns=[]
for x in sorted(pairs,key=len,reverse=True):
 patterns.append(r'(?<![\w-])'+re.escape(x)+r'(?![\w-])' if x=='Morrow' else re.escape(x))
pattern=re.compile('|'.join(patterns))
counts={}; file_counts={}
def apply(s):
 def rep(m):
  k=m.group();counts[k]=counts.get(k,0)+1;return pairs[k]
 return pattern.sub(rep,s)
for p in sorted(temp.rglob('*')):
 if not p.is_file() or p.suffix not in ('.html','.mjs'):continue
 before=p.read_text(); after=apply(before)
 if p.suffix=='.html':
  for a in short:after=after.replace('>'+a+'<','>'+copy[a]+'<')
 else:
  for a in short:
   for q in [chr(96),'"',"'"]:
    if a=='morrow':after=after.replace(q+a+q,q+copy[a]+q)
    for prefix in ['children:','text:','title:','label:']:
     after=after.replace(prefix+q+a+q,prefix+q+copy[a]+q)
 if after!=before:p.write_text(after);file_counts[str(p.relative_to(temp))]=1
# Preserve CMS binary bytes; transform text only after the existing decoding step.
p=temp/'local-cms-range.mjs'; s=p.read_text()
clean={a:b for a,b in copy.items() if a not in short}
jsmap=json.dumps(clean,ensure_ascii=False,separators=(',',':'))
js=chr(10).join(['','const kountryCopy = '+jsmap+';','const kountryRx = new RegExp('+json.dumps('|'.join(re.escape(k) for k in sorted(clean,key=len,reverse=True)))+',"g");','const adaptKountryText = s => s.replace(kountryRx, val => kountryCopy[val] ?? val);',''])
needle='export function localizeDecoded(value) {'
assert s.count(needle)==1
old='    return value;'+chr(10)+'  }'+chr(10)+'  if (Array.isArray(value))'
new='    return adaptKountryText(value);'+chr(10)+'  }'+chr(10)+'  if (Array.isArray(value))'
assert old in s
s=s.replace(needle,js+needle).replace(old,new,1);p.write_text(s)
errors=[]
for p in temp.rglob('*'):
 if not p.is_file():continue
 original=src/p.relative_to(temp)
 if p.suffix not in ('.html','.mjs') and p.read_bytes()!=original.read_bytes():errors.append(str(p))
 if p.suffix=='.mjs':
  result=subprocess.run(['node','--check',str(p)],capture_output=True,text=True)
  if result.returncode:errors.append(str(p)+': '+result.stderr)
if errors:raise SystemExit(chr(10).join(errors))
report={'routes':len(list(temp.rglob('*.html'))),'changed_html':sum(x.endswith('.html') for x in file_counts),'changed_modules':sum(x.endswith('.mjs') for x in file_counts),'mapping_entries':len(copy),'literal_matches':sum(counts.values()),'non_text_files_byte_identical':True,'errors':errors}
if dst.exists():shutil.rmtree(dst)
temp.rename(dst)
(ROOT/'kountry-copy-report.json').write_text(json.dumps(report,indent=2)+chr(10));print(json.dumps(report,indent=2))

