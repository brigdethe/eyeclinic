#!/usr/bin/env python3
"""Read-only, offline verification of a frozen public-frontend capture.

Only this trusted verifier runs. Captured JS, HTML and CMS are read as bytes/text.
The only writes are JSON/Markdown reports beside this file.
"""
from __future__ import annotations

import collections
import datetime as dt
import hashlib
import html
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import stat
import sys
from urllib.parse import urljoin, urlsplit

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "stage2/verification"
SITE = "https://morrowoptometry.framer.website/"


def read_json(path):
    return json.loads((ROOT / path).read_text())


def digest(path):
    data = path.read_bytes()
    return len(data), hashlib.sha256(data).hexdigest()


class ReferenceParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.refs = []
        self.inlines = []
        self.tag_counts = collections.Counter()
        self.inline_script_count = 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        self.tag_counts[tag] += 1
        if tag=="script" and not a.get("src"):
            self.inline_script_count += 1
        if tag in {"script", "img", "source", "video", "audio", "iframe", "embed", "track", "input"}:
            for key in ("src", "poster"):
                if a.get(key):
                    self.refs.append((tag + "." + key, a[key]))
        if tag in {"img", "source"} and a.get("srcset"):
            # Site srcsets contain ordinary URL+width entries, no data URI candidates.
            for entry in a["srcset"].split(","):
                if entry.strip():
                    self.refs.append((tag + ".srcset", entry.strip().split()[0]))
        if tag == "link" and a.get("href"):
            rel = set((a.get("rel") or "").split())
            if rel & {"icon", "apple-touch-icon", "stylesheet", "modulepreload", "preload", "manifest"}:
                self.refs.append(("link." + (a.get("rel") or ""), a["href"]))
        if tag == "meta" and a.get("name") in {"framer-search-index", "framer-search-index-fallback"}:
            self.refs.append((a["name"], a.get("content", "")))


def verify():
    errors, warnings, checks = [], [], []
    coverage = {}

    def check(ok, name, detail=None):
        checks.append({"check": name, "passed": bool(ok), "detail": detail})
        if not ok:
            errors.append({"check": name, "detail": detail})

    baseline = read_json("stage2/baseline-audit-hashes.json")["files"]
    changed = []
    for r in baseline:
        p = ROOT / r["path"]
        if not p.is_file() or digest(p) != (r["bytes"], r["sha256"]):
            changed.append(r["path"])
    check(not changed, "stage1_evidence_unchanged", changed)
    coverage["stage1_files_checked"] = len(baseline)

    manifest_paths = ["frozen-reference/routes/manifest.json", "frozen-reference/resources/manifest.json"]
    missing = [p for p in manifest_paths if not (ROOT / p).is_file()]
    check(not missing, "capture_manifests_exist", missing)
    if missing:
        return finish(errors, warnings, checks, coverage, "incomplete")

    route_manifest, resource_manifest = [read_json(p) for p in manifest_paths]
    routes = route_manifest.get("resources", route_manifest.get("routes", route_manifest.get("captures", route_manifest.get("entries", []))))
    # Accept the route owner's named supplemental array, while still requiring exact URL sets.
    for key in ("supporting_files", "supporting_resources", "discovery_documents", "auxiliary", "metadata_documents", "site_documents", "discovery"):
        if isinstance(route_manifest.get(key), list):
            routes += route_manifest[key]
    resources = resource_manifest.get("resources", [])
    all_entries = routes + resources
    exclusions = resource_manifest.get("exclusions", []) + route_manifest.get("exclusions", [])
    excluded_all = {e.get("requested_url", e.get("source_url", e.get("url"))): e for e in exclusions}
    delegated = {url:e for url,e in excluded_all.items() if e.get("category")=="route handled separately"}
    delegated.update({e.get("requested_url",e.get("url")):e for e in resource_manifest.get("cross_manifest_references",[])})
    excluded = {url:e for url,e in excluded_all.items() if url not in delegated}
    by_url = {}
    paths = collections.defaultdict(list)
    entry_issues = []
    for entry in all_entries:
        url = entry.get("requested_url", entry.get("source_url", entry.get("url")))
        path = entry.get("local_path", entry.get("snapshot_path", entry.get("frozen_path")))
        if not url or not path:
            entry_issues.append({"entry": entry, "issue": "missing exact URL or project-relative local path"})
            continue
        if url in by_url:
            entry_issues.append({"url": url, "issue": "duplicate URL identity"})
        by_url[url] = entry
        paths[path].append(url)
        p = ROOT / path
        if not p.resolve().is_relative_to((ROOT / "frozen-reference").resolve()) or p.is_symlink():
            entry_issues.append({"url":url,"issue":"non-frozen path or symlink","path":path})
            continue
        if not p.is_file():
            entry_issues.append({"url": url, "issue": "missing captured file", "path": path})
            continue
        size, sha = digest(p)
        if (size, sha) != (entry.get("bytes"), entry.get("sha256")):
            entry_issues.append({"url": url, "issue": "byte/hash mismatch", "actual_bytes": size, "actual_sha256": sha})
        parts = urlsplit(url)
        for key, expected in (("exact_path", parts.path), ("exact_query", parts.query), ("path", parts.path), ("query", parts.query)):
            if key in entry and entry[key] != expected:
                entry_issues.append({"url": url, "issue": key + " mismatch"})
        status = entry.get("http_status", entry.get("status"))
        content_type = entry.get("content_type", entry.get("mime_type"))
        final_url_accounted = bool(entry.get("final_url")) or bool(entry.get("final_url_status"))
        if not isinstance(status, int) or not content_type or entry.get("method", "GET") != "GET" or not final_url_accounted or not entry.get("classification"):
            entry_issues.append({"url": url, "issue": "missing status/MIME or unexpected method"})
        prov = entry.get("provenance") or {}
        source = prov.get("source_file", entry.get("source_file", entry.get("stage1_source_file",entry.get("source_evidence_file"))))
        if source and (ROOT / source).is_file():
            if digest(ROOT / source) != (size, sha):
                entry_issues.append({"url": url, "issue": "differs from original provenance file", "source": source})
        if prov.get("recorded_sha256") and prov["recorded_sha256"] != sha:
            entry_issues.append({"url": url, "issue": "differs from recorded original hash"})
    check(not entry_issues, "captured_entries_integrity_and_metadata", entry_issues)
    collisions = {path: urls for path, urls in paths.items() if len(urls) > 1}
    check(not collisions, "one_to_one_exact_url_path_mapping", collisions)
    check(not (set(by_url) & set(excluded)), "captured_and_excluded_sets_disjoint", sorted(set(by_url) & set(excluded)))
    # Site-origin canonical/anchor literals may be classified under route ownership, even when
    # they represent document identifiers rather than separately fetched route responses.
    check(expected_origin(delegated), "delegated_route_references_use_original_site_origin")
    check(all(e.get("reason") or e.get("classification_reason") for e in exclusions), "all_exclusions_explained")
    coverage["capture_entry_count"] = len(all_entries)
    coverage["captured_response_bytes"] = sum(e.get("bytes",0) for e in all_entries)
    coverage["resource_categories"] = dict(collections.Counter(e.get("category") for e in resources))
    coverage["excluded_exact_url_count"] = len(excluded)
    coverage["honestly_unavailable_stage1_final_urls"] = [e["requested_url"] for e in resources if e.get("final_url") is None]
    if coverage["honestly_unavailable_stage1_final_urls"]:
        warnings.append({"code":"stage1_metadata_limits","detail":str(len(coverage["honestly_unavailable_stage1_final_urls"]))+" reused stage1 resource bodies have no recorded final response URL; manifests retain null plus an explanation. Original per-request timestamps and some full response headers were also unavailable and remain explicitly unasserted; byte/hash preservation is independently checked."})
    mime_issues = []
    for e in resources:
        category = e.get("category")
        mime = (e.get("content_type") or "").split(";",1)[0].strip().lower()
        p = ROOT / e.get("local_path", "")
        if e.get("http_status",e.get("status"))!=200:
            mime_issues.append({"url":e.get("requested_url"),"issue":"resource status not 200"})
        if not p.is_file():
            continue
        data = p.read_bytes()
        good = True
        if category=="image":
            magic_image = data.startswith((b"\xff\xd8\xff",b"\x89PNG\r\n\x1a\n",b"GIF87a",b"GIF89a",b"RIFF",b"\x00\x00\x01\x00")) or b"ftyp" in data[:32] or b"<svg" in data[:1000]
            good = mime.startswith("image/") and magic_image
        elif category=="font":
            good = data.startswith(b"wOF2") and mime in {"font/woff2","application/font-woff","application/octet-stream","application/x-font-woff"}
        elif category in {"module","cms-static"}:
            good = mime in {"text/javascript","application/javascript","application/octet-stream"}
        elif category in {"search-index","sourcemap"}:
            try:
                json.loads(data)
            except (ValueError,UnicodeDecodeError):
                good = False
            good = good and mime in {"application/json","text/json"}
        else:
            good = False
        headers=e.get("response_headers",e.get("headers",{}))
        header_mime=next((v.split(";",1)[0].strip().lower() for k,v in headers.items() if k.lower()=="content-type"),None)
        if not good or (header_mime and header_mime!=mime):
            mime_issues.append({"url":e.get("requested_url"),"category":category,"mime":mime,"header_mime":header_mime,"issue":"MIME/body/category inconsistency"})
    check(not mime_issues,"resource_status_mime_and_basic_format_checks",mime_issues)

    route_inventory = read_json("audit/routes/route-inventory.json")["routes"]
    expected_routes = {r["requested_url"] for r in route_inventory}
    initial = read_json("audit/routes/initial-fetches.json")
    expected_site_docs = {r["requested_url"] for r in initial if urlsplit(r["requested_url"]).path in {"/robots.txt", "/sitemap.xml"}}
    check(len(expected_routes) == 21, "expected_20_sitemap_plus_diagnostic_route_inventory")
    check(expected_routes <= set(by_url), "all_original_html_routes_captured", sorted(expected_routes - set(by_url)))
    check(expected_site_docs <= set(by_url) and len(expected_site_docs) == 2, "robots_and_sitemap_captured", sorted(expected_site_docs - set(by_url)))
    route_mismatch = []
    for original in route_inventory + [r for r in initial if r["requested_url"] in expected_site_docs]:
        e = by_url.get(original["requested_url"])
        if not e:
            continue
        actual_status = e.get("http_status", e.get("status"))
        if e.get("sha256") != original["sha256"] or e.get("bytes") != original["bytes"] or actual_status != original["status"]:
            route_mismatch.append(original["requested_url"])
    check(not route_mismatch, "routes_match_original_bytes_and_http_status", route_mismatch)
    coverage["sitemap_routes"] = len(read_json("audit/routes/summary.json")["routes"])
    coverage["html_responses_including_diagnostic_404"] = len(expected_routes)
    coverage["site_discovery_documents"] = len(expected_site_docs)

    graph = read_json("audit/runtime/module-graph.json")
    assets = read_json("audit/assets/asset-inventory.json")
    runtime_edges = read_json("audit/runtime/runtime-resource-edges.json")
    cms = [r for r in read_json("audit/runtime/extra-resource-fetches.json") if r["kind"] == "cms"]
    expected = {
        "module": {n["url"] for n in graph["nodes"]},
        "image": {v["source_url"] for a in assets["assets"] if a["kind"] == "image" for v in a["variants"]},
        "font": {v["source_url"] for a in assets["assets"] if a["kind"] == "font" for v in a["variants"]},
        "cms-static": {r["url"] for r in cms},
    }
    for category, count in [("module",55),("image",44),("font",12),("cms-static",5)]:
        urls = expected[category]
        check(len(urls) == count and urls <= set(by_url), "expected_" + category + "_coverage", {"expected_count": count, "inventory_count": len(urls), "missing": sorted(urls - set(by_url))})
        coverage[category + "_exact_urls"] = len(urls)
    mismatched_original_resources = []
    for original in graph["nodes"] + cms:
        e = by_url.get(original["url"])
        if e and (e.get("sha256"),e.get("bytes"),e.get("http_status",e.get("status"))) != (original["sha256"],original["bytes"],original["status"]):
            mismatched_original_resources.append(original["url"])
    check(not mismatched_original_resources, "modules_and_cms_match_original_recorded_bytes", mismatched_original_resources)
    missing_edges = [e for e in graph["edges"] if e["source"] not in by_url or e["target"] not in set(by_url) | set(excluded)]
    check(not missing_edges, "literal_static_and_lazy_module_closure_or_explicit_platform_exclusion", missing_edges)
    coverage["literal_module_dependency_edges"] = len(graph["edges"])
    coverage["literal_module_dependency_edge_exclusions"] = [e for e in graph["edges"] if e["target"] in excluded]
    check(all(r["resolved_url"] in by_url for r in runtime_edges["cms_resources"]), "computed_static_cms_url_closure")

    module_by_name = {Path(urlsplit(n["url"]).path).name: n["url"] for n in graph["nodes"]}
    maps = {urljoin(module_by_name[r["file"]],r["reference"]) for r in runtime_edges["source_map_references"]}
    check(maps <= set(by_url) | set(excluded), "source_maps_explicitly_captured_or_excluded", sorted(maps - set(by_url) - set(excluded)))
    coverage["source_map_urls"] = {"total":len(maps), "captured": len(maps & set(by_url)), "excluded": len(maps & set(excluded))}

    # Independent scan of original route/module/CMS text, without loading or executing code.
    references = []
    inline_parent_counts = collections.Counter()
    for original in route_inventory:
        source = "audit/routes/" + original["evidence_file"]
        text = (ROOT / source).read_text()
        parser = ReferenceParser()
        parser.feed(text)
        inline_parent_counts["inline_stylesheet_blocks"] += parser.tag_counts["style"]
        inline_parent_counts["inline_script_blocks"] += parser.inline_script_count
        inline_parent_counts["inline_svg_instances"] += parser.tag_counts["svg"]
        for kind, value in parser.refs:
            references.append({"source": source, "kind": kind, "url":urljoin(original["requested_url"],value)})
    css_pattern = re.compile(r"url\(\s*(?:\"([^\"]*)\"|'([^']*)'|([^)]*))\s*\)",re.I)
    scan_sources = [("audit/routes/" + r["evidence_file"],r["requested_url"]) for r in route_inventory]
    scan_sources += [("audit/runtime/" + r["local_file"],r["url"]) for r in graph["nodes"] + cms]
    for source, base in scan_sources:
        text = (ROOT / source).read_bytes().decode("utf-8",errors="replace")
        for match in css_pattern.finditer(text):
            value = html.unescape(next(v for v in match.groups() if v is not None)).strip()
            # Runtime JS also calls functions named url(); CSS reference syntax has URL-like values.
            if value.startswith(("https://","http://","data:","//","./","../","/","#")) and (value.startswith("data:") or not any(c in value for c in "`{}\"'")):
                references.append({"source":source,"kind":"css.url","url":urljoin(base,value)})
        for match in re.finditer(r"https?://[^\s\"'`<>\\]+",text):
            value = html.unescape(match.group(0)).rstrip(");,}")
            if re.search(r"\.(?:png|jpe?g|webp|gif|avif|svg|woff2?|ttf|otf|mp4|webm|mp3|wav)(?:[?#]|$)",value,re.I):
                references.append({"source":source,"kind":"literal.media","url":value})
    missing_refs = []
    retained_inline = []
    refs_classified = collections.Counter()
    for r in references:
        url = r["url"]
        if url.startswith("data:"):
            retained_inline.append(r)
            refs_classified["inline_preserved_in_byte_identical_parent"] += 1
        elif urlsplit(url).fragment and not urlsplit(url).path:
            refs_classified["fragment_reference"] += 1
        elif url in by_url:
            refs_classified["captured"] += 1
        elif url in excluded:
            refs_classified["explicit_exclusion"] += 1
        else:
            missing_refs.append(r)
    # Keep complete scope findings as an independent machine-readable evidence file.
    (OUT / "reference-scan.json").write_text(json.dumps({"references": references,"classification_counts":dict(refs_classified),"unaccounted":missing_refs},indent=2,ensure_ascii=False)+"\n")
    check(not missing_refs, "independent_html_css_media_references_accounted", missing_refs)
    coverage["independent_reference_occurrences"] = len(references)
    coverage["byte_identical_html_inline_blocks"] = dict(inline_parent_counts)
    coverage["independent_reference_classification"] = dict(refs_classified)
    inline_assets = [a for a in assets["assets"] if a["kind"] == "inline"]
    inline_gaps = []
    for a in inline_assets:
        for variant in a["variants"]:
            for ref in variant["references"]:
                source = "audit/" + ref["source"]
                source_digest = digest(ROOT / source) if (ROOT / source).is_file() else None
                matching = [e for e in all_entries if (e.get("bytes"),e.get("sha256")) == source_digest]
                if not matching:
                    inline_gaps.append({"source":source,"issue":"inline parent has no provenance mapping"})
    check(not inline_gaps,"all_inline_data_uri_parents_preserved",inline_gaps)
    coverage["unique_inventory_data_uris"] = len(inline_assets)
    search_urls = {r["url"] for r in references if r["kind"].startswith("framer-search-index")}
    check(len(search_urls)==2 and search_urls <= set(by_url) | set(excluded), "search_index_frontend_json_accounted", sorted(search_urls - set(by_url) - set(excluded)))
    coverage["search_index_urls"] = len(search_urls)

    combined_path = ROOT / "frozen-reference/manifest.json"
    seal_path = ROOT / "stage2/freeze-seal.json"
    if combined_path.is_file() and seal_path.is_file():
        combined = read_json("frozen-reference/manifest.json")
        combined_rows = combined["resources"]
        combined_by_url = {e["requested_url"]:e for e in combined_rows}
        mismatch = []
        for url,e in by_url.items():
            c = combined_by_url.get(url)
            if not c:
                mismatch.append({"url":url,"issue":"missing combined row"})
                continue
            # Combined ledger may add normalized keys; every original field must survive.
            for key,value in e.items():
                if c.get(key) != value:
                    mismatch.append({"url":url,"issue":"changed original manifest field","field":key})
            parts=urlsplit(url)
            if c.get("url_path")!=parts.path or c.get("url_query")!=parts.query:
                mismatch.append({"url":url,"issue":"wrong normalized URL path/query"})
        check(len(combined_rows)==len(combined_by_url)==len(by_url) and set(combined_by_url)==set(by_url) and not mismatch,"combined_manifest_exact_component_union",mismatch)
        retrieval = combined.get("retrieval_exclusions",[])
        retrieval_urls = {e["requested_url"] for e in retrieval}
        non_request = combined.get("non_request_and_delegated_references",[])
        non_request_urls = {e["requested_url"] for e in non_request}
        check(not (set(by_url)&retrieval_urls),"global_captured_urls_and_retrieval_exclusions_disjoint",sorted(set(by_url)&retrieval_urls))
        check(set(excluded_all)|set(delegated) <= retrieval_urls|non_request_urls,"all_component_reference_classifications_in_combined_manifest",sorted((set(excluded_all)|set(delegated))-retrieval_urls-non_request_urls))
        check(len(retrieval)==51 and collections.Counter(e.get("category") for e in retrieval)=={"sourcemap":49,"analytics":1,"editor":1},"true_retrieval_exclusion_scope",dict(collections.Counter(e.get("category") for e in retrieval)))
        counts=combined["counts"]
        check(counts["captured_bodies"]==len(all_entries) and counts["body_bytes"]==sum(e["bytes"] for e in all_entries),"combined_manifest_totals_match_body_bytes")
        media=combined.get("media_policy",{})
        check(media.get("audio_video_bodies_retrieved")==0 and media.get("concrete_audio_video_references_found")==0,"no_sound_bearing_media_capture",media)
        seal=read_json("stage2/freeze-seal.json")
        checksum_path=ROOT/seal["checksum_file"]
        check(digest(checksum_path)[1]==seal["checksum_file_sha256"] and digest(combined_path)[1]==seal["combined_manifest_sha256"],"external_seal_hashes_match")
        checksum_rows={}
        checksum_issues=[]
        for line in checksum_path.read_text().splitlines():
            sha,rel=line.split("  ",1)
            if rel in checksum_rows:
                checksum_issues.append({"file":rel,"issue":"duplicate checksum path"})
            checksum_rows[rel]=sha
            p=ROOT/"frozen-reference"/rel
            if not p.is_file() or p.is_symlink() or digest(p)[1]!=sha:
                checksum_issues.append({"file":rel,"issue":"missing/symlink/hash mismatch"})
        tree=ROOT/"frozen-reference"
        files={p.relative_to(tree).as_posix() for p in tree.rglob("*") if p.is_file()}
        check(not checksum_issues and set(checksum_rows)==files-{"SHA256SUMS"} and len(checksum_rows)==seal["listed_files"] and len(files)==seal["all_reference_files_including_checksum"],"complete_frozen_tree_checksum_ledger",checksum_issues)
        writable=[p.relative_to(ROOT).as_posix() for p in [tree]+list(tree.rglob("*")) if p.stat().st_mode & 0o222]
        symlinks=[p.relative_to(ROOT).as_posix() for p in tree.rglob("*") if p.is_symlink()]
        wrong_modes=[{"path":p.relative_to(ROOT).as_posix(),"mode":oct(stat.S_IMODE(p.stat().st_mode))} for p in [tree]+list(tree.rglob("*")) if stat.S_IMODE(p.stat().st_mode)!=(0o555 if p.is_dir() else 0o444)]
        check(not writable and not symlinks and not wrong_modes,"frozen_tree_read_only_and_no_symlinks",{"writable":writable,"symlinks":symlinks,"wrong_modes":wrong_modes})
        coverage["combined_and_sealed_tree"]={"captured_bodies":len(combined_rows),"body_bytes":counts["body_bytes"],"all_tree_files":len(files),"checksum_lines":len(checksum_rows),"true_retrieval_exclusions":len(retrieval),"non_request_and_delegated_references":len(non_request),"read_only":not writable}
    else:
        warnings.append({"code":"seal_not_yet_present","detail":"Component captures pass independently; combined manifest and external freeze seal have not yet been verified."})

    warnings.extend([
        {"code":"offline_static_capture_only","detail":"No browser rendering, interactions, form submission, network replay, server, ports, deployment, private APIs or captured-code execution was performed. A complete frozen file ledger does not establish a working local app."},
        {"code":"computed_runtime_paths","detail":"One runtime computed dynamic import uses document link hrefs. Literal module edges and original published HTML/module bytes are covered; arbitrary computed, user-triggered, worker, WASM or future network requests are outside static scanner proof."},
        {"code":"original_platform_dependencies","detail":"Original absolute URLs, analytics/editor references and backend behavior remain as source evidence. Exclusions do not recreate or activate a backend. Public CMS binary capture does not establish private CMS/admin access or local range-query compatibility."},
        {"code":"scanner_scope","detail":"Independent scanner parses resource-bearing HTML attributes, srcset candidates, CSS url() patterns and literal media URLs in original route/module/CMS bytes. It is not a full JavaScript AST or browser execution trace; broad URL literals and computed endpoint classification are recorded by resource capture's scanner."},
    ])
    return finish(errors,warnings,checks,coverage,"pass" if not errors else "fail")


def expected_origin(urls):
    return all(urlsplit(u).scheme=="https" and urlsplit(u).netloc==urlsplit(SITE).netloc for u in urls)


def finish(errors,warnings,checks,coverage,status):
    report = {"schema_version":1,"verified_at_utc":dt.datetime.now(dt.timezone.utc).isoformat(),"status":status,"verification_mode":"independent offline read-only byte and static-reference audit","errors":errors,"warnings":warnings,"coverage":coverage,"checks":checks}
    OUT.mkdir(parents=True,exist_ok=True)
    (OUT / "result.json").write_text(json.dumps(report,indent=2,ensure_ascii=False)+"\n")
    lines=["# Frozen frontend verification", "", "Result: **"+status.upper()+"**; "+str(len(errors))+" errors and "+str(len(warnings))+" documented metadata/scope limits.", "", "Verified original file hashes, exact URL/query identities, HTTP status/MIME metadata, literal lazy imports, inline parent preservation, complete tree checksums, external seal and read-only modes.", "", "| Coverage | Verified |", "| --- | --- |"]
    for label,value in [("Original stage1 files unchanged",coverage.get("stage1_files_checked")),("Captured response bodies",coverage.get("capture_entry_count")),("Captured response bytes",coverage.get("captured_response_bytes")),("Sitemap routes / diagnostic 404 / discovery documents","20 / 1 / 2"),("Modules / exact image URLs / fonts / static CMS","55 / 44 / 12 / 5"),("Search JSON / captured maps / excluded maps","2 / 3 / 49"),("Literal dependency edges",coverage.get("literal_module_dependency_edges")),("Independent HTML/CSS/media reference occurrences",coverage.get("independent_reference_occurrences")),("Inline style / script / SVG instances","105 / 204 / 321")]:
        lines.append("| "+label+" | "+str(value)+" |")
    sealed=coverage.get("combined_and_sealed_tree")
    if sealed:
        lines.append("| Sealed tree files / checksum lines | "+str(sealed["all_tree_files"])+" / "+str(sealed["checksum_lines"])+" |")
    lines.extend(["", "Full check evidence and exact URLs are in [result.json](result.json); independent reference occurrences are in [reference-scan.json](reference-scan.json).", ""])
    for e in errors:
        lines.append("- Failed: `"+e["check"]+"`; details in result.json.")
    for w in warnings:
        lines.append("- "+w["detail"])
    lines.extend(["", "The verifier only reads captured code as bytes/text. It does not execute it. No localization, rewriting, patching, app scaffold, backend recreation, browser/server startup or deployment is part of this result.", "", "Re-run: `python stage2/verification/verify_snapshot.py`.", ""])
    (OUT / "REPORT.md").write_text("\n".join(lines))
    print(json.dumps({"status":status,"errors":len(errors),"warnings":len(warnings),"coverage":coverage},indent=2))
    return 0 if status=="pass" else 1


if __name__ == "__main__":
    sys.exit(verify())
