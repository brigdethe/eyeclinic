from pathlib import Path
import json,re,hashlib
R=Path(__file__).parent;A=R.parent
inv=json.loads((R/'asset-inventory.json').read_text()); names=json.loads((R/'font-name-metadata.json').read_text()); samples=json.loads((R/'sample-get-evidence.json').read_text())
notices=[]
for p in sorted((A/'runtime/modules').glob('*.mjs')):
 for m in re.finditer(r'/\*\*?[\s\S]*?\*/',p.read_text()):
  if re.search(r'license|copyright',m.group(),re.I):notices.append({'source':str(p.relative_to(A)),'offset':m.start(),'text':m.group()})
rights={'scope':'Observed notices and unknowns only; this audit is not a rights clearance or a conclusion that public availability grants reuse rights.','fonts':names,'javascript_notices':notices,'site_notice':'© 2026 Morrow Optometry.','image_rights':{'status':'unknown','evidence':'No per-image author, stock attribution, license file, purchase receipt, or reuse grant was established in 21 public route HTML,55 published modules, or five CMS file scans. Opaque Framer CDN names do not establish rights.','action':'Obtain owner confirmation and any original stock/font/icon/template licenses before redistribution.'},'framer_runtime_rights':{'status':'unknown beyond embedded component notices','evidence':'Emotion MIT and React MIT component notices were present; these notices do not establish a blanket license for the entire generated Framer runtime, site design, photographs, copy, or custom components.'}}
(R/'licensing-evidence.json').write_text(json.dumps(rights,indent=2))
for a in inv['assets']:
 if a['kind']=='font':
  if a['base_source_url']==samples[2]['url']:a['license_status']='Sampled exact font contains SIL Open Font License1.1 name-table notice; full license text/redistribution compliance still to be retained.'
  elif '/fontshare/' in a['base_source_url']:a['license_status']='Manrope family: one exact600 sample inspected with SIL OFL1.1; this file not individually inspected.'
  else:a['license_status']='Inter family; exact Latin400 sample has copyright2016 Inter Project Authors,version4.000; inspected name table had no license names13/14. Full license text not retrieved.'
inv['license_evidence']='assets/licensing-evidence.json'; inv['sample_fetch_evidence']='assets/sample-get-evidence.json'
(R/'asset-inventory.json').write_text(json.dumps(inv,indent=2))
# A flat URL mapping is easier for a migration to consume, while preserving the grouped inventory for review.
flat=[]
for a in inv['assets']:
 for v in a['variants']:flat.append({'source_url':v['source_url'],'kind':a['kind'],**v['proposed_local']})
for row in inv['runtime_dependencies']['cms_local_mapping']:flat.append({'source_url':row['source_url'],'kind':'cms',**row['proposed_local'],'warning':row['warning']})
(R/'proposed-local-url-map.json').write_text(json.dumps({'status':'proposal only; assets not bulk-downloaded or installed','mapping':flat},indent=2))
print('mapping rows',len(flat),'notices',len(notices))
