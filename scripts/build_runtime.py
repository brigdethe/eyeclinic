#!/usr/bin/env python3
"""Rebuild local Framer modules from the frozen reference without network access."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

CMS_HELPER = '''// Local static CMS adapter: the frozen files contain the complete binary response.
const files = new Map();
export async function localCMSFetch(input, options) {
  const url = new URL(input, globalThis.location.origin);
  if (url.origin !== globalThis.location.origin || !url.pathname.endsWith(".framercms")) {
    throw new TypeError("Expected a same-origin static CMS file");
  }
  const range = url.searchParams.get("range");
  url.searchParams.delete("range");
  const key = url.href;
  let pending = files.get(key);
  if (!pending) {
    pending = fetch(key, options).then(async response => {
      if (!response.ok) return { response };
      return { bytes: new Uint8Array(await response.arrayBuffer()), headers: [...response.headers] };
    }).catch(error => { files.delete(key); throw error; });
    files.set(key, pending);
  }
  const file = await pending;
  if (!file.bytes) { files.delete(key); return file.response.clone(); }
  let bytes = file.bytes;
  if (range !== null) {
    const slices = range.split(",").map(part => {
      const match = /^(\\d+)-(\\d+)$/.exec(part);
      if (!match) throw new RangeError("Invalid CMS range");
      const from = Number(match[1]), to = Number(match[2]);
      if (!Number.isSafeInteger(from) || !Number.isSafeInteger(to) || from > to || to >= bytes.length) {
        throw new RangeError("CMS range outside frozen file");
      }
      return bytes.subarray(from, to + 1);
    });
    const joined = new Uint8Array(slices.reduce((size, slice) => size + slice.length, 0));
    let offset = 0;
    for (const slice of slices) { joined.set(slice, offset); offset += slice.length; }
    bytes = joined;
  }
  const headers = new Headers(file.headers);
  headers.delete("content-encoding");
  headers.delete("content-range");
  headers.set("content-length", String(bytes.length));
  return new Response(bytes.slice(), { status: 200, headers });
}
'''

def build():
    resources = json.loads((ROOT / 'localization-map.json').read_text())['resources']
    mapping = {item['source_url']: item['url'] for item in resources}
    edges = json.loads((ROOT / 'audit/runtime/runtime-resource-edges.json').read_text())['cms_resources']
    evidence = json.loads((ROOT / 'audit/runtime/cms-range-loader-evidence.json').read_text())
    report = {'modules': 0, 'literal_url_replacements': 0, 'computed_cms_urls': 0, 'cms_fetch_adapters': 0, 'decoded_media_boundaries': 0, 'patches': []}
    for item in resources:
        if item['category'] != 'module':
            continue
        source = ROOT / item['source_file']
        text = source.read_text()
        name = source.name
        # Replace computed expressions first, before their literal bases can change.
        for edge in edges:
            if edge['source_module'] != name:
                continue
            expression = edge['expression']
            count = text.count(expression)
            assert count > 0, (name, expression)
            text = text.replace(expression, json.dumps(mapping[edge['resolved_url']]))
            report['computed_cms_urls'] += count
        # Longest first preserves query-specific frozen assets and escaped HTML/JSON forms.
        for remote, local in sorted(mapping.items(), key=lambda pair: -len(pair[0])):
            for old, new in [(remote, local), (remote.replace('/', '\\/'), local.replace('/', '\\/')), (remote.replace('&', '&amp;'), local.replace('&', '&amp;'))]:
                count = text.count(old)
                if count:
                    text = text.replace(old, new)
                    report['literal_url_replacements'] += count
        if name in evidence:
            assert text.count('await fetch(e,t)') == 1, name
            text = 'import {localCMSFetch as __localCMSFetch, localizeDecoded as __localizeDecoded} from "/local-cms-range.mjs";\n' + text.replace('await fetch(e,t)', 'await __localCMSFetch(e,t)')
            assert text.count('let a=new URL(e),o=r.join(`,`)') == 1, name
            text = text.replace('let a=new URL(e),o=r.join(`,`)', 'let a=new URL(e,globalThis.location.origin),o=r.join(`,`)')
            report['cms_fetch_adapters'] += 1
            for old in ['type:`responsiveimage`,value:e.readJson()', 'type:`richtext`,value:e.readString()', 'type:`string`,value:e.readString()']:
                assert text.count(old) == 1, (name, old)
                expression = old.split('value:')[1]
                text = text.replace(old, old.split('value:')[0] + 'value:__localizeDecoded(' + expression + ')')
                report['decoded_media_boundaries'] += 1
        if name == 'script_main.CYbfar7S.mjs':
            start = text.index('EditorBar:s===void 0?')
            end = text.index(',adaptLayoutToTextDirection:', start)
            text = text[:start] + 'EditorBar:void 0' + text[end:]
            text = text.replace('siteCanonicalURL:`https://morrowoptometry.framer.website`', 'siteCanonicalURL:globalThis.location.origin')
            assert 'function U(){X&&s.__framer_events.push(arguments)}' in text
            text = text.replace('function U(){X&&s.__framer_events.push(arguments)}', 'function U(){}')
            # Keep pageview DOM notifications and scheduling, disable only the service queue write.
            assert 's.__framer_events.push([`published_site_pageview`,' in text
            text = text.replace('s.__framer_events.push([`published_site_pageview`,', '(()=>{})([`published_site_pageview`,')
            report['patches'].append('script_main: remove EditorBar dynamic import/render, local canonical origin, disable error/pageview telemetry queue')
        if name == 'framer.CYhSDiBk.mjs':
            assert 'vt.__framer_events?.push([e,t,n])' in text
            text = text.replace('vt.__framer_events?.push([e,t,n])', 'void 0')
            report['patches'].append('framer: disable telemetry queue emission; preserve custom DOM events and local router HEAD requests')
        output = ROOT / item['output']
        output.parent.mkdir(parents=True, exist_ok=True)
        output.write_text(text)
        report['modules'] += 1
    media_map = sorted([(item['source_url'], item['url']) for item in resources if item['category'] == 'image'], key=lambda pair: -len(pair[0]))
    decoder = '''
// Localize after binary decoding so frozen offsets and range lengths remain exact.
const mediaURLs = __MEDIA_MAP__;
export function localizeDecoded(value) {
  if (typeof value === "string") {
    for (const [remote, local] of mediaURLs) value = value.split(remote).join(local);
    return value;
  }
  if (Array.isArray(value)) return value.map(localizeDecoded);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, localizeDecoded(item)]));
  }
  return value;
}
'''.replace('__MEDIA_MAP__', json.dumps(media_map, separators=(',', ':')))
    (ROOT / 'site/local-cms-range.mjs').write_text(CMS_HELPER + decoder)
    report['helper'] = 'site/local-cms-range.mjs'
    report['validation'] = 'Run node --check on all output modules; helper test uses mocked fetch with no sockets.'
    (ROOT / 'stage3-runtime-report.json').write_text(json.dumps(report, indent=2) + '\n')
    return report

if __name__ == '__main__':
    print(json.dumps(build(), indent=2))
