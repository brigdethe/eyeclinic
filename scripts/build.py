"""Repeatable offline build; downloaded browser modules are never executed here."""
from pathlib import Path
import subprocess,sys,json,hashlib
ROOT=Path(__file__).resolve().parent.parent
for name in ['build_html.py','build_runtime.py']:
 subprocess.run([sys.executable,str(ROOT/'scripts'/name)],cwd=ROOT,check=True)
# Apply intentional local emitted-code edits only where HTML and hydrated modules agree.
edits=json.loads((ROOT/'edits.json').read_text())
html=list((ROOT/'site').rglob('*.html')); modules=list((ROOT/'site').rglob('*.mjs'))
for edit in edits.get('text',[]):
 old,new=edit['from'],edit['to']
 assert old and isinstance(new,str)
 if any(c in new for c in ['`', '\\', '<', '>', '"', "'", '${']):raise SystemExit('Use plain text edits without code/markup delimiters')
 cms=[ROOT/r['output'] for r in json.loads((ROOT/'localization-map.json').read_text())['resources'] if r['category']=='cms-static']
 if any(old.encode() in p.read_bytes() for p in cms):raise SystemExit('CMS-backed text requires synchronized binary-data decoding edits; refused to avoid hydration reversion: '+repr(old))
 hs=[p for p in html if old in p.read_text()];ms=[p for p in modules if old in p.read_text()]
 if not hs or not ms:raise SystemExit('Unsafe text edit: must match both HTML and browser module literals. CMS-only content needs synchronized data editing: '+repr(old))
 for p in hs+ms:p.write_text(p.read_text().replace(old,new))
css=(ROOT/'styles.local.css').read_text()
(ROOT/'site/local-edits.css').write_text(css)
for p in html:
 s=p.read_text();s=s.replace('</head>','<link rel="stylesheet" href="/local-edits.css"></head>');p.write_text(s)
paths=[r['url'] for r in json.loads((ROOT/'localization-map.json').read_text())['resources']]
paths+=['/local-edits.css','/local-runtime-guard.js']
guard=(ROOT/'scripts/local-runtime-guard.js').read_text().replace('__LOCAL_PATHS__',json.dumps(paths))
(ROOT/'site/local-runtime-guard.js').write_text(guard)
print('Built site/ from frozen originals; local text edits:',len(edits.get('text',[])))
