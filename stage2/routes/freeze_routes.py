#!/usr/bin/env python3
"""Copy hash-verified Stage 1 public responses as data, without network or execution.

Default operation writes only frozen-reference/routes and stage2/routes.
--check verifies existing frozen bodies/manifest without changing frozen-reference.
No fetched HTML, CSS, JavaScript, or inline content is transformed or executed.
"""
import argparse
from collections import Counter
from datetime import datetime, timezone
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import xml.etree.ElementTree as ET
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "audit/routes"
FROZEN = ROOT / "frozen-reference/routes"
REPORT = ROOT / "stage2/routes/verification.json"


def digest(data):
    return hashlib.sha256(data).hexdigest()


def load(path):
    return json.loads(path.read_text())


def save(path, data):
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")


class References(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.scripts = []
        self.module_preloads = []
        self.stylesheet_links = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "script":
            self.scripts.append({"src": a.get("src"), "type": a.get("type")})
        if tag == "link":
            rel = (a.get("rel") or "").lower().split()
            if "modulepreload" in rel:
                self.module_preloads.append(a.get("href"))
            if "stylesheet" in rel:
                self.stylesheet_links.append(a.get("href"))


def inventory(body):
    # HTMLParser and regex inspect local bytes as text; neither evaluates site code.
    p = References()
    p.feed(body.decode("utf-8"))
    styles = re.findall(rb"<style\b[^>]*>(.*?)</style\s*>", body, re.I | re.S)
    script_blocks = re.findall(rb"<script\b([^>]*)>(.*?)</script\s*>", body, re.I | re.S)
    inline = [content for attrs, content in script_blocks
              if not re.search(rb"\bsrc\s*=", attrs, re.I)]
    return {
        "inline_stylesheet_count": len(styles),
        "inline_stylesheet_content_sha256": [digest(b) for b in styles],
        "script_element_count": len(p.scripts),
        "inline_script_count": len(inline),
        "inline_script_content_sha256": [digest(b) for b in inline],
        "script_references": p.scripts,
        "module_script_srcs": [s["src"] for s in p.scripts if s["type"] == "module" and s["src"]],
        "module_preload_hrefs": p.module_preloads,
        "stylesheet_link_hrefs": p.stylesheet_links,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    routes = load(SOURCE / "route-inventory.json")["routes"]
    initial = load(SOURCE / "initial-fetches.json")
    evidence = {x["file"]: x for x in load(SOURCE / "evidence-manifest.json")["files"]}
    sitemap_bytes = (SOURCE / "sitemap.xml").read_bytes()
    sitemap_urls = [e.text for e in ET.fromstring(sitemap_bytes).findall("{*}url/{*}loc")]
    assert len(sitemap_urls) == 20 and len(set(sitemap_urls)) == 20
    sitemap_routes = [r for r in routes if r["requested_url"] in sitemap_urls]
    assert {r["requested_url"] for r in sitemap_routes} == set(sitemap_urls)
    assert Counter(r["status"] for r in sitemap_routes) == Counter({200: 19, 404: 1})
    assert [r["path"] for r in sitemap_routes if r["status"] == 404] == ["/404"]
    diagnostic = [r for r in routes if r["requested_url"] not in sitemap_urls]
    assert len(diagnostic) == 1 and diagnostic[0]["status"] == 404
    discovery = [r for r in initial if urlsplit(r["requested_url"]).path in {"/robots.txt", "/sitemap.xml"}]
    assert len(discovery) == 2
    records = [(r, "captured_route_404" if r["status"] == 404 else "captured_route_html",
                "audit/routes/route-inventory.json", True) for r in sitemap_routes]
    records += [(r, "diagnostic_404", "audit/routes/route-inventory.json", False) for r in diagnostic]
    records += [(r, "captured_discovery_xml" if r["evidence_file"].endswith(".xml") else "captured_discovery_text",
                 "audit/routes/initial-fetches.json", False) for r in discovery]
    frozen_at = datetime.now(timezone.utc).isoformat()
    existing = load(FROZEN / "manifest.json") if args.check else None
    existing_by_url = {r["requested_url"]: r for r in existing["resources"]} if existing else {}
    if existing:
        assert len(existing_by_url) == len(records) == len(existing["resources"])
    resources, checks = [], []
    for r, classification, metadata_path, in_sitemap in records:
        name = r["evidence_file"]
        source = SOURCE / name
        body = source.read_bytes()
        h = digest(body)
        assert h == r["sha256"] == evidence[name]["sha256"], name
        assert len(body) == r["bytes"] == evidence[name]["bytes"], name
        destination = FROZEN / name
        if not args.check:
            destination.write_bytes(body)
        frozen = destination.read_bytes()
        assert frozen == body and digest(frozen) == h, name
        parsed = urlsplit(r["requested_url"])
        item = {
            "requested_url": r["requested_url"], "final_url": r["final_url"],
            "path": parsed.path, "query": parsed.query,
            "method": "GET", "status": r["status"], "http_status": r["status"],
            "classification": classification, "in_sitemap": in_sitemap,
            "local_path": destination.relative_to(ROOT).as_posix(),
            "bytes": len(body), "sha256": h,
            "content_type": next((v for k, v in r["headers"].items() if k.lower() == "content-type"), None),
            "source_evidence_file": source.relative_to(ROOT).as_posix(),
            "source_metadata_file": metadata_path,
            "fetched_at": r["fetched_at"], "frozen_at": frozen_at,
            "headers": r["headers"], "redirects": r.get("redirects", []),
            "redirects_evidence": "recorded_in_stage1" if "redirects" in r else "not_recorded_in_stage1_initial_fetches",
            "stage1_hash_match": True,
            "provenance_reuse": {
                "reused_stage1_body": True, "new_network_request": False,
                "body_transformed": False,
                "verified_against": [metadata_path, "audit/routes/evidence-manifest.json"],
            },
        }
        if existing:
            previous = existing_by_url[r["requested_url"]]
            item["frozen_at"] = previous["frozen_at"]
            assert previous == item, name + " manifest differs"
        resources.append(item)
        check = {"requested_url": r["requested_url"], "local_path": item["local_path"],
                 "classification": classification, "status": r["status"],
                 "stage1_metadata_hash_match": True, "stage1_evidence_manifest_hash_match": True,
                 "frozen_bytes_equal_stage1": True, "bytes": len(body), "sha256": h}
        if "html" in item["content_type"]:
            inv = inventory(body)
            assert inventory(frozen) == inv
            assert inv["script_references"] == r["scripts"], name + " script refs"
            assert inv["inline_stylesheet_count"] > 0 and inv["inline_script_count"] > 0
            assert inv["module_script_srcs"], name + " module ref missing"
            check.update({"inline_and_reference_inventory_equal": True, **inv})
        checks.append(check)
    manifest = {
        "schema_version": "1.0",
        "scope": "Unmodified Stage 1 GET response bodies: all 20 sitemap routes, separately classified diagnostic 404, and original robots.txt/sitemap.xml discovery bodies. No localization or runtime changes.",
        "resources": resources,
    }
    if not args.check:
        save(FROZEN / "manifest.json", manifest)
    else:
        assert existing == manifest
    html_checks = [c for c in checks if "inline_script_count" in c]
    report = {
        "schema_version": "1.0", "verified_at": datetime.now(timezone.utc).isoformat(),
        "mode": "check_existing" if args.check else "copy_and_check",
        "result": "pass", "network_requests": 0, "downloaded_code_executed": False,
        "sitemap_route_count": len(sitemap_routes), "sitemap_status_counts": {"200": 19, "404": 1},
        "diagnostic_404_count": len(diagnostic), "discovery_body_count": len(discovery),
        "frozen_body_count": len(resources), "frozen_body_bytes": sum(r["bytes"] for r in resources),
        "html_body_count": len(html_checks),
        "inline_stylesheet_count": sum(c["inline_stylesheet_count"] for c in html_checks),
        "inline_script_count": sum(c["inline_script_count"] for c in html_checks),
        "module_script_reference_count": sum(len(c["module_script_srcs"]) for c in html_checks),
        "caveats": ["Initial robots.txt/sitemap.xml provenance did not record a redirects field; the manifest explicitly distinguishes that absence from recorded empty route redirect lists.",
                    "HTTP headers/statuses and original fetched_at values are reused Stage 1 observations, not new observations.",
                    "HTML and inline CSS/scripts remain within the original untouched response bodies; this collection is a reference capture, not a localized runnable application."],
        "checks": checks,
    }
    save(REPORT, report)
    print(json.dumps({k: v for k, v in report.items() if k != "checks"}, indent=2))


if __name__ == "__main__":
    main()
