"""Opt-in TSX integration copy. Never modifies the migrated site/ baseline."""
from pathlib import Path
import shutil,json
root=Path(__file__).resolve().parent.parent
out=root/'site-authoring'
shutil.copytree(root/'site',out,dirs_exist_ok=True)
assets=out/'local-authoring';assets.mkdir(exist_ok=True)
shutil.copyfile(root/'authoring-dist/index.js',assets/'index.js')
(assets/'bootstrap.js').write_text('import {mountRouteAdditions} from "./index.js";\nmountRouteAdditions();\n')
for row in json.loads((root/'localization-map.json').read_text())['resources']:
 if row['category']!='route-html':continue
 p=out/Path(row['output']).relative_to('site')
 body=p.read_bytes();p.write_bytes(body.replace(b'</body>',b'<script type="module" src="/local-authoring/bootstrap.js"></script></body>'))
print('Integrated compiled TSX into site-authoring/ only; default component returns null')
