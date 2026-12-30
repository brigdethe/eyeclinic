"""Assemble and seal captured frontend bytes; never run downloaded website code."""
from pathlib import Path
from urllib.parse import urlsplit
from collections import Counter
import datetime
import hashlib
import json

ROOT = Path(__file__).resolve().parent.parent
REF = ROOT / "frozen-reference"

def digest(data):
    return hashlib.sha256(data).hexdigest()

def readj(path):
    return json.loads((ROOT / path).read_text())

def writej(path, value):
    (ROOT / path).write_text(json.dumps(value, indent=2, ensure_ascii=False) + "\n")

def main():
    components = ["frozen-reference/routes/manifest.json", "frozen-reference/resources/manifest.json"]
    route_manifest, resource_manifest = [readj(p) for p in components]
    entries = []
    seen_urls, seen_paths = set(), set()
    for source, manifest in zip(components, [route_manifest, resource_manifest]):
        for original in manifest["resources"]:
            row = dict(original)
            url = row["requested_url"]
            path = row["local_path"]
            assert url not in seen_urls and path not in seen_paths, (url, path)
            seen_urls.add(url)
            seen_paths.add(path)
            file = ROOT / path
            assert file.resolve().is_relative_to(REF.resolve()) and not file.is_symlink()
            body = file.read_bytes()
            assert len(body) == row["bytes"] and digest(body) == row["sha256"], path
            status = row.get("http_status", row.get("status"))
            assert status in (200, 404), (url, status)
            parts = urlsplit(url)
            row.update(component_manifest=source, http_status=status,
                       url_path=parts.path, url_query=parts.query)
            row.setdefault("category", "route-html" if row["content_type"].startswith("text/html") else "discovery")
            row.setdefault("capture_status", "copied-stage1-original")
            entries.append(row)
    reference_categories = {"namespace", "CMS URL construction base", "runtime URL prefix test",
                            "generic runtime placeholder", "navigation/documentation identifier", "route handled separately"}
    exclusions, references = [], list(resource_manifest.get("cross_manifest_references", []))
    for row in resource_manifest.get("exclusions", []):
        if row["requested_url"] in seen_urls or row.get("category") in reference_categories:
            references.append(row)
        else:
            exclusions.append(row)
    expected = {
        "sitemap_routes": {r["requested_url"] for r in readj("audit/routes/route-inventory.json")["routes"] if r["path"] != "/audit-nonexistent-route-20261229"},
        "modules": {n["url"] for n in readj("audit/runtime/module-graph.json")["nodes"]},
        "static_cms": {n["url"] for n in readj("audit/runtime/extra-resource-fetches.json") if n["kind"] == "cms"},
    }
    assets = readj("audit/assets/asset-inventory.json")["assets"]
    for kind in ["image", "font"]:
        expected[kind] = {v["source_url"] for a in assets if a["kind"] == kind for v in a["variants"]}
    missing = {key: sorted(urls - seen_urls) for key, urls in expected.items()}
    assert not any(missing.values()), missing
    now = datetime.datetime.now(datetime.timezone.utc).isoformat()
    payload = {
        "schema_version": 1, "stage": "2-frozen-originals-only", "source_site": "https://morrowoptometry.framer.website/",
        "assembled_at_utc": now, "component_manifests": components,
        "scope": "Original frontend response bytes; no localization, runtime patches, backend, analytics activation or appointment submission.",
        "resources": sorted(entries, key=lambda x: x["requested_url"]),
        "retrieval_exclusions": exclusions, "non_request_and_delegated_references": references,
        "preserved_inline_assets": resource_manifest.get("inline", []),
        "media_policy": {"blocked": ["protected music/audio", "unknown sound-bearing media", "audio/video response MIME"],
                         "concrete_audio_video_references_found": resource_manifest["coverage"]["actual_media_references_found"],
                         "audio_video_bodies_retrieved": resource_manifest["coverage"]["media_retrievals"],
                         "note": "No concrete audio/video resource URL was observed; therefore there are no individual media exclusions to enumerate."},
        "counts": {"captured_bodies": len(entries), "body_bytes": sum(r["bytes"] for r in entries),
                   "by_category": dict(Counter(r["category"] for r in entries)),
                   "by_http_status": dict(Counter(str(r["http_status"]) for r in entries)),
                   "by_capture_status": dict(Counter(r["capture_status"] for r in entries)),
                   "retrieval_exclusions": len(exclusions), "reference_classifications": len(references)},
        "stage1_coverage": {key: {"expected_urls": len(urls), "missing": missing[key]} for key, urls in expected.items()},
        "integrity": {"algorithm": "sha256", "tree_checksum_file": "frozen-reference/SHA256SUMS",
                      "external_seal": "stage2/freeze-seal.json", "runtime_parity_tested": False},
    }
    writej("frozen-reference/manifest.json", payload)
    files = sorted(p for p in REF.rglob("*") if p.is_file() and p.name != "SHA256SUMS")
    lines = [f"{digest(p.read_bytes())}  {p.relative_to(REF).as_posix()}\n" for p in files]
    sums = REF / "SHA256SUMS"
    sums.write_text("".join(lines))
    writej("stage2/freeze-seal.json", {
        "sealed_at_utc": now, "algorithm": "sha256", "checksum_file": "frozen-reference/SHA256SUMS",
        "checksum_file_sha256": digest(sums.read_bytes()), "listed_files": len(files),
        "all_reference_files_including_checksum": len(files) + 1,
        "combined_manifest_sha256": digest((REF / "manifest.json").read_bytes()),
        "local_file_mode": "0444", "local_directory_mode": "0555",
        "note": "Original file bytes are unmodified. Read-only modes prevent casual local changes; the hash ledger supplies portable integrity.",
    })
    for p in REF.rglob("*"):
        if p.is_file():
            p.chmod(0o444)
    for p in sorted((p for p in REF.rglob("*") if p.is_dir()), key=lambda p: len(p.parts), reverse=True):
        p.chmod(0o555)
    REF.chmod(0o555)
    print(json.dumps(payload["counts"], indent=2))

if __name__ == "__main__":
    main()
