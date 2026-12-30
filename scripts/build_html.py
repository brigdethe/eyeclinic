#!/usr/bin/env python3
"""Build localized, original-markup pages from the frozen Stage 2 capture.

Only the map is authoritative. Modules belong to build_runtime; this builder never
executes captured code or writes to frozen-reference.
"""
from collections import Counter
import hashlib
import html
import json
from pathlib import Path
import re
import shutil
from urllib.parse import urljoin, urlsplit, urlunsplit

ROOT = Path(__file__).resolve().parents[1]
ATTR = re.compile(r'(?P<name>\b(?:href|src|srcset|action|poster))(?P<eq>\s*=\s*)(?P<q>[\"\'])(?P<value>.*?)(?P=q)', re.I | re.S)
TAG = re.compile(r'<[a-zA-Z][^>]*>', re.S)
SCRIPT = re.compile(r'<script\b[^>]*>.*?</script\s*>', re.I | re.S)
CSP = ("default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; "
       "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
       "font-src 'self' data:; connect-src 'self'; media-src 'self' data: blob:; "
       "worker-src 'self' blob:; frame-src 'none'; object-src 'none'; "
       "base-uri 'self'; form-action 'none'")


def build():
    resources = json.loads((ROOT / 'localization-map.json').read_text())['resources']
    mapping = {r['source_url']: r['url'] for r in resources}
    # Include source syntax variants without parsing or reserializing markup.
    variants = {}
    for source, target in mapping.items():
        variants[source] = target
        variants[html.escape(source, quote=False)] = html.escape(target, quote=False)
        variants[source.replace('/', r'\/')] = target.replace('/', r'\/')
        variants[source.replace('&', r'\u0026')] = target
    pattern = re.compile('|'.join(re.escape(s) for s in sorted(variants, key=len, reverse=True)))
    counts = Counter()

    def replace_urls(text):
        def replacement(match):
            counts['url_replacements'] += 1
            return variants[match.group()]
        return pattern.sub(replacement, text)

    def local_url(value, base):
        value = html.unescape(value)
        if not value or value.startswith(('#', 'data:', 'blob:', 'mailto:', 'tel:', 'javascript:')):
            return value
        absolute = urljoin(base, value)
        if absolute in mapping:
            return mapping[absolute]
        parsed = urlsplit(absolute)
        without_fragment = urlunsplit(parsed._replace(fragment=''))
        if without_fragment in mapping:
            return mapping[without_fragment] + ('#' + parsed.fragment if parsed.fragment else '')
        # Unmapped external navigation stays intact; no remote resources are added.
        return absolute if not urlsplit(value).scheme and not value.startswith('//') else value

    def localize_page(text, base):
        def strip_script(match):
            value = match.group()
            if 'events.framer.com' in value or 'framer.com/edit/init.mjs' in value:
                counts['remote_scripts_removed'] += 1
                return ''
            return value
        text = SCRIPT.sub(strip_script, text)

        def change_tag(match):
            tag = match.group()
            if re.match(r'<link\b', tag, re.I) and re.search(r'\brel\s*=\s*[\"\'][^\"\']*\b(?:preconnect|dns-prefetch)\b', tag, re.I):
                counts['connection_hints_removed'] += 1
                return ''

            def change_attr(attr):
                name, value = attr['name'], attr['value']
                if name.lower() == 'srcset':
                    # Captured candidates have URL + optional width/density descriptor.
                    candidates = []
                    for candidate in value.split(','):
                        parts = candidate.strip().split(None, 1)
                        if parts:
                            candidates.append(local_url(parts[0], base) + (' ' + parts[1] if len(parts) > 1 else ''))
                    localized = ', '.join(candidates)
                else:
                    localized = local_url(value, base)
                if html.unescape(value) != localized:
                    counts['attributes_localized'] += 1
                return name + attr['eq'] + attr['q'] + html.escape(localized, quote=True) + attr['q']
            return ATTR.sub(change_attr, tag)

        text = TAG.sub(change_tag, text)
        text = replace_urls(text)
        injection = ('\n<meta http-equiv="Content-Security-Policy" content="' + html.escape(CSP, quote=True) + '">'
                     '\n<script src="/local-runtime-guard.js"></script>\n')
        text, inserted = re.subn(r'(<head\b[^>]*>)', lambda m: m.group() + injection, text, count=1, flags=re.I)
        if inserted != 1:
            raise ValueError('No unique head in ' + base)
        counts['guard_injections'] += inserted
        return text

    records = []
    for item in resources:
        if item['category'] == 'module':
            continue
        source, output = ROOT / item['source_file'], ROOT / item['output']
        if not source.is_file():
            raise FileNotFoundError(source)
        output.parent.mkdir(parents=True, exist_ok=True)
        category = item['category']
        if category == 'route-html':
            output.write_text(localize_page(source.read_text(), item['source_url']))
        elif category in ('search-index', 'discovery') or source.suffix.lower() == '.css':
            output.write_text(replace_urls(source.read_text()))
            if category == 'search-index':
                json.loads(output.read_text())
        else:
            shutil.copyfile(source, output)
            assert source.read_bytes() == output.read_bytes()
            counts['byte_identical_copies'] += 1
        counts[category] += 1
        records.append({'source_file': item['source_file'], 'output': item['output'],
                        'category': category, 'sha256': hashlib.sha256(output.read_bytes()).hexdigest()})
    report = {'builder': 'scripts/build_html.py', 'source_map': 'localization-map.json',
              'counts': dict(sorted(counts.items())), 'outputs': records}
    (ROOT / 'stage3-html-report.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps(report['counts'], sort_keys=True))


if __name__ == '__main__':
    build()
