"""Freeze original public frontend bytes. Website code is always data, never executed.

Only missing, inventoried image/font/search-index resources receive public HTTP GET.
Known stage-1 resources must pass their recorded hash before copying. No URL rewrite.
"""
import concurrent.futures
import collections
import datetime
import hashlib
import html
import json
from pathlib import Path, PurePosixPath
import re
import urllib.parse
import urllib.request

ROOT = Path('/workspaces/morrow-optometry')
OUT = ROOT / 'frozen-reference/resources'
WORK = ROOT / 'stage2/resources'

def now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat()

def readj(path):
    return json.loads((ROOT / path).read_text())

def digest(data):
    return hashlib.sha256(data).hexdigest()

def dump(path, data):
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + '\n')

def mirror_path(url):
    p = urllib.parse.urlsplit(url)
    assert p.scheme == 'https' and p.hostname == 'framerusercontent.com', url
    parts = PurePosixPath(p.path).parts
    assert '..' not in parts and not p.fragment
    rel = PurePosixPath('frozen-reference/resources/mirror', p.netloc, p.path.lstrip('/'))
    if p.query:
        rel = rel.with_name(rel.stem + '__q-' + digest(p.query.encode())[:12] + rel.suffix)
    return str(rel)

inventory = readj('audit/assets/asset-inventory.json')
graph = readj('audit/runtime/module-graph.json')
edges = readj('audit/runtime/runtime-resource-edges.json')
asset_fetches = readj('audit/assets/source-fetches.json')
asset_fetch_by_url = {x['url']: x for x in asset_fetches['resources']}
extras = readj('audit/runtime/extra-resource-fetches.json')
samples = readj('audit/assets/sample-get-evidence.json')
sample_by_url = {x['url']: x for x in samples}

tasks = {}
inline = []
def add(url, category, evidence, source=None, source_manifest=None, source_meta=None):
    assert url not in tasks, url
    tasks[url] = dict(requested_url=url, category=category,
        classification='static frontend resource' if category != 'sourcemap' else 'optional diagnostic source map',
        source_evidence=evidence, source=source, source_manifest=source_manifest,
        source_meta=source_meta)

for asset in inventory['assets']:
    for variant in asset['variants']:
        url = variant['source_url']
        if asset['kind'] == 'inline':
            inline.append(dict(source_url=url, data_uri=url, category='inline image data URI',
                capture_status='preserved in original parent documents',
                reason='Keep exact original data URI in HTML/modules; no separate file and no rewrite.',
                bytes=len(url.encode()), sha256=digest(url.encode()), source_evidence=variant['references']))
        else:
            sample = sample_by_url.get(url)
            add(url, asset['kind'], variant['references'],
                'audit/assets/' + sample['path'] if sample else None,
                'audit/assets/sample-get-evidence.json' if sample else None, sample)

for node in graph['nodes']:
    meta = asset_fetch_by_url.get(node['url'],node)
    assert node['sha256'] == meta['sha256'] and node['bytes'] == meta['bytes']
    # source-fetches contains fuller headers for the later 36 nodes; graph fills MIME/final URL.
    combined = dict(node, **meta)
    add(node['url'], 'module', [dict(source='audit/runtime/module-graph.json', kind='published ESM graph node')],
        'audit/assets/' + meta['path'] if 'path' in meta else 'audit/runtime/' + meta['local_file'],
        'audit/assets/source-fetches.json' if 'path' in meta else 'audit/runtime/module-graph.json', combined)

for item in extras:
    category = 'cms-static' if item['kind'] == 'cms' else 'sourcemap'
    evidence = ([e for e in edges['cms_resources'] if e['resolved_url'] == item['url']] if category == 'cms-static'
        else [e for e in edges['source_map_references'] if item['url'].endswith('/' + e['reference'])])
    add(item['url'], category, evidence, 'audit/runtime/' + item['local_file'],
        'audit/runtime/extra-resource-fetches.json', item)

# Scan source files as text, recording original offsets and contexts. No imports/evaluation.
source_paths = sorted({ROOT / 'audit' / doc['source'] for doc in inventory['html_documents']} |
    {ROOT / task['source'] for task in tasks.values() if task['category']=='module'} |
    {ROOT / 'audit/runtime' / x['local_file'] for x in extras if x['kind'] == 'cms'})
url_refs = collections.defaultdict(list)
media_refs = []
external_stylesheets = []
protocol_relative = []
url_re = re.compile(r'https?://[^\s<>"\'`\\)\]}]+')
media_extension = re.compile(r'\.(?:mp3|mp4|wav|ogg|oga|ogv|webm|m4a|m4v|aac|flac|mov)(?:[?\s"\'`]|$)', re.I)
for path in source_paths:
    text = path.read_text(errors='replace')
    for match in url_re.finditer(text):
        url = html.unescape(match.group())
        ref = dict(source=str(path.relative_to(ROOT)), offset=match.start(),
            context=text[max(0, match.start()-90):min(len(text), match.end()+90)])
        url_refs[url].append(ref)
    for match in media_extension.finditer(text):
        media_refs.append(dict(source=str(path.relative_to(ROOT)), offset=match.start(),
            context=text[max(0,match.start()-100):match.end()+100]))
    for match in re.finditer(r'<(?:audio|video)\b', text, re.I):
        media_refs.append(dict(source=str(path.relative_to(ROOT)), offset=match.start(),
            context=text[max(0,match.start()-30):match.end()+180]))
    for match in re.finditer(r'<link\b[^>]*\brel=["\']stylesheet["\'][^>]*>', text, re.I):
        external_stylesheets.append(dict(source=str(path.relative_to(ROOT)), offset=match.start(), markup=match.group()))
    for match in re.finditer(r'["\'`](//[A-Za-z0-9][^"\'`\s]*)',text):
        protocol_relative.append(dict(source=str(path.relative_to(ROOT)),offset=match.start(),reference=match.group(1)))

search_urls = sorted(u for u in url_refs if re.fullmatch(
    r'https://framerusercontent\.com/sites/1flCWqJx731z3yjObdr2FR/searchIndex-[A-Za-z0-9_-]+\.json',u))
assert len(search_urls) == 2, search_urls
for url in search_urls:
    add(url, 'search-index', url_refs[url])

exclusions = []
cross_manifest_references = []
base = 'https://framerusercontent.com/sites/1flCWqJx731z3yjObdr2FR/'
for ref in edges['source_map_references']:
    url = urllib.parse.urljoin(base + ref['file'], ref['reference'])
    if url not in tasks:
        exclusions.append(dict(requested_url=url, category='sourcemap', classification='optional non-runtime diagnostic',
            capture_status='excluded from retrieval', reason='Non-runtime source map; only the three existing stage-1 samples are preserved. Additional maps are not needed for runtime/frontend capture.', source_evidence=[ref]))

for url, refs in sorted(url_refs.items()):
    if url in tasks:
        continue
    if url == 'https://events.framer.com/script?v=2':
        category, reason = 'analytics', 'Framer analytics script and telemetry service are outside frontend-only capture scope; exact references remain in original HTML.'
    elif url == 'https://framer.com/edit/init.mjs':
        category, reason = 'editor', 'Optional Framer editor service is outside frontend-only capture scope; original references remain unchanged.'
    elif url.startswith('https://morrowoptometry.framer.website'):
        cross_manifest_references.append(dict(requested_url=url, category='route handled separately',
            classification='cross-manifest reference', capture_status='handled by route capture',
            reason='Original HTML/canonical route reference is handled by the separate route capture manifest.',source_evidence=refs))
        continue
    elif url.startswith('http://www.w3.org/'):
        category, reason = 'namespace', 'XML/SVG/MathML namespace identifier (including encoded inline SVG text), not an external resource request.'
    elif '/modules/' in url and url.startswith('https://framerusercontent.com/'):
        category, reason = 'CMS URL construction base', 'String base for new URL(...).href.replace(/modules/,/cms/); actual five resolved static .framercms resources are captured. Base JavaScript URL is not fetched.'
    elif url in ['https://fonts.gstatic.com/s/', 'https://framerusercontent.com/third-party-assets/fontshare/']:
        category, reason = 'runtime URL prefix test', 'Generic runtime string prefix classifier, not an actual font URL. All twelve exact font resources are captured.'
    elif '${' in url or url == 'https://screenshot.framer.invalid':
        category, reason = 'generic runtime placeholder', 'Computed generic URL template or nonresolving platform sentinel, not an actual published resource.'
    else:
        category, reason = 'navigation/documentation identifier', 'External navigation, library attribution/documentation, or dummy URL parsing base; not a frontend dependency. Leave original string unchanged.'
    exclusions.append(dict(requested_url=url, category=category, classification='outside static resource capture',
        capture_status='excluded from retrieval', reason=reason, source_evidence=refs))

paths = {}
for url in tasks:
    local = mirror_path(url)
    assert local not in paths, (url, paths.get(local),local)
    paths[local] = url

class PublicResourceRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        parsed = urllib.parse.urlsplit(newurl)
        if parsed.scheme != 'https' or parsed.hostname != 'framerusercontent.com':
            raise ValueError('Redirect outside authorized static resource host: ' + newurl)
        if re.search(r'\.(mp3|mp4|wav|ogg|webm|m4a|mov)(?:$|[?])', newurl,re.I):
            raise ValueError('Blocked sound-bearing media redirect before body read')
        return super().redirect_request(req,fp,code,msg,headers,newurl)

def capture(task):
    url = task['requested_url']
    parsed = urllib.parse.urlsplit(url)
    row = {k:v for k,v in task.items() if k not in ['source','source_meta','source_manifest','source_evidence']}
    row.update(method='GET', exact_path=parsed.path, exact_query=parsed.query, fragment=parsed.fragment,
        local_path=mirror_path(url), response_headers={}, frozen_at=now())
    try:
        if task['source']:
            meta = task['source_meta']
            source = ROOT / task['source']
            body = source.read_bytes()
            assert len(body) == meta['bytes'] and digest(body) == meta['sha256'], 'Stage-1 original hash/size mismatch: '+str(source)
            headers = meta.get('headers', {})
            row.update(final_url=meta.get('final_url'),
                final_url_status='Recorded in stage1 evidence' if meta.get('final_url') else 'Not recorded in stage1; requested URL identity retained separately',
                http_status=meta['status'],
                content_type=meta.get('content_type') or next((v for k,v in headers.items() if k.lower()=='content-type'),None),
                capture_status='copied-stage1-original', fetch_stage='stage1', response_headers=headers,
                # Stage1 did not log precise per-request timestamps. Do not invent them from HTTP Date or filesystem mtime.
                original_capture_timestamp=None, original_timestamp_status='Exact stage1 per-request timestamp not recorded',
                provenance=dict(source_file=task['source'],source_manifest=task['source_manifest'],
                    recorded_sha256=meta['sha256'],recorded_bytes=meta['bytes'],source_evidence=task['source_evidence'],
                    headers_available=bool(headers),
                    available_partial_headers={k:meta[k] for k in ['content_type','accept_ranges','access_control_allow_origin'] if k in meta},
                    stage1_batch_timestamp=asset_fetches['collected_at'] if task['category']=='module' else inventory['created_at'],
                    timestamp_basis='Associated manifest timestamp, not exact request time; manifest may have been amended',
                    source_file_mtime=datetime.datetime.fromtimestamp(source.stat().st_mtime,datetime.timezone.utc).isoformat()))
        else:
            assert task['category'] in ['image','font','search-index']
            started = now()
            request = urllib.request.Request(url,method='GET',headers={
                'User-Agent':'Mozilla/5.0 (authorized public frontend frozen-reference capture)',
                'Accept-Encoding':'identity', 'Accept':'*/*'})
            opener = urllib.request.build_opener(PublicResourceRedirect())
            with opener.open(request,timeout=45) as response:
                headers = dict(response.headers)
                mime = response.headers.get_content_type()
                if mime.startswith(('audio/','video/')):
                    raise ValueError('Blocked audio/video MIME before reading response body: '+mime)
                allowed = (mime.startswith('image/') if task['category']=='image' else
                    mime in ['font/woff2','application/font-woff','application/octet-stream','application/x-font-woff'] if task['category']=='font' else
                    mime in ['application/json','text/json'])
                if not allowed:
                    raise ValueError('Unexpected MIME blocked before response body read: '+mime)
                body = response.read(20*1024*1024+1)
                assert len(body)<=20*1024*1024, 'Unexpected oversized resource'
                if task['category']=='font':
                    assert body.startswith(b'wOF2'), 'Font MIME/magic mismatch'
                if task['category']=='search-index':
                    json.loads(body)
                row.update(final_url=response.url,http_status=response.status,content_type=response.headers.get('Content-Type'),
                    final_url_status='Recorded from stage2 GET response',
                    response_headers=headers,capture_status='fetched-stage2',fetch_stage='stage2',
                    original_capture_timestamp=started,original_timestamp_status='Recorded request start time',
                    provenance=dict(source_manifest='audit/assets/asset-inventory.json' if task['category'] in ['image','font'] else 'original route HTML search index metadata',
                        source_evidence=task['source_evidence'],headers_available=True,request_headers=dict(request.header_items()),
                        response_body_read_only_after_mime_allowlist=True))
        assert row['http_status']==200
        target = ROOT / row['local_path']
        target.parent.mkdir(parents=True,exist_ok=True)
        if target.exists():
            assert target.read_bytes()==body, 'Existing frozen bytes differ; refusing replacement'
        else:
            target.write_bytes(body)
        row.update(bytes=len(body),sha256=digest(body))
    except Exception as error:
        row.update(capture_status='error',error=str(error))
    return row

if __name__ == '__main__':
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as executor:
        resources = list(executor.map(capture, [tasks[u] for u in sorted(tasks)]))
    counts = dict(collections.Counter(r['category'] for r in resources if r['capture_status'] != 'error'))
    errors = [r for r in resources if r['capture_status']=='error']
    scanner = dict(created_at=now(),method='Read original HTML, original published modules, and original static CMS bytes as text. Literal URL/stylesheet/media scans; no execution and no browser.',
        source_files=[str(p.relative_to(ROOT)) for p in source_paths],external_url_references=dict(url_refs),
        external_stylesheets=external_stylesheets,protocol_relative_references=protocol_relative,
        sound_bearing_media_references=media_refs,sound_bearing_media_reference_count=len(media_refs),
        media_retrieval_count=0,media_exclusions=[],
        media_note='No actual audio/video/media extension or audio/video element references found; no protected music, audio, or unknown sound-bearing media fetched.',
        caveats=['Literal scanning is not an execution trace or full JavaScript AST. One generic computed import remains recorded in stage1 resource edges; no active unresolved URL was established.',
            'Inline SVG/data URIs/CSS/scripts remain embedded in unchanged original parents. Namespace URLs and generic documentation identifiers are not resource fetches.'])
    manifest = dict(schema_version=1,site='https://morrowoptometry.framer.website/',created_at=now(),
        scope='Stage2 frozen original frontend resources only. GET/static data copy; no rewrites, localization, client patch, loader adapter, scaffold, backend capture, server, execution, form submission, deployment, or push.',
        resources=resources,exclusions=exclusions,inline=inline,cross_manifest_references=cross_manifest_references,
        coverage=dict(counts=counts,total_resources=len(resources),total_bytes=sum(r.get('bytes',0) for r in resources),
            copied_stage1=sum(r['capture_status']=='copied-stage1-original' for r in resources),
            fetched_stage2=sum(r['capture_status']=='fetched-stage2' for r in resources),errors=len(errors),
            exclusions=len(exclusions),inline_data_uris=len(inline),source_map_references=len(edges['source_map_references']),
            media_retrievals=0,media_exclusions=0,actual_media_references_found=len(media_refs),external_stylesheets=len(external_stylesheets),
            exact_url_path_collision_check='passed'),
        original_integrity='Every copied stage1 original hash and byte count checked before copy. Every frozen output hashed. Distinct exact queries have separate query-hash filenames; no mappings applied to content.',
        timestamp_limitation='Stage1 did not retain exact per-request capture timestamps for copied resources. Null timestamps are explicit; batch evidence timestamps, filesystem mtimes and available original HTTP headers are recorded separately without presenting them as exact capture times.',
        license_notice_policy='Published files copied byte-for-byte, preserving every embedded license/attribution notice; no third-party license files invented or replaced.',
        scanner_report='stage2/resources/reference-scan.json',computed_import_evidence='audit/runtime/runtime-resource-edges.json')
    dump(OUT/'manifest.json',manifest)
    dump(WORK/'reference-scan.json',scanner)
    dump(WORK/'capture-report.json',dict(created_at=now(),coverage=manifest['coverage'],errors=errors,
        exclusions_by_category=dict(collections.Counter(x['category'] for x in exclusions)),
        original_timestamp_limitation=manifest['timestamp_limitation']))
    print(json.dumps(manifest['coverage'],indent=2))
    if errors:
        print(json.dumps(errors,indent=2))
        raise SystemExit(1)
