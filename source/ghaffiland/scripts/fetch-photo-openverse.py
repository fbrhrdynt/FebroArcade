#!/usr/bin/env python3
"""Fallback candidate search via Openverse (CC0 / public-domain only).
Appends oN.jpg candidates to photo-candidates/<key>/meta.json."""
import json, sys, time, urllib.parse, urllib.request

UA = "GhaffiLand-asset-fetch/1.0 (family learning app; contact via site owner)"
TERMS = {"book": ["stack of books", "open book"],
    "chair": ["wooden chair"], "cup": ["glass of water"], "grass": ["green grass"],
    "seeds": ["bird seed"], "meat": ["raw meat"], "vegetable": ["fresh vegetables"], "worm": ["earthworm"],
}

def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()

for key in sys.argv[1:]:
    folder = f"photo-candidates/{key}"
    meta = json.load(open(folder + "/meta.json"))
    meta = [m for m in meta if not m["file"].startswith("o")]
    picked = []
    for term in TERMS[key]:
        q = urllib.parse.urlencode({"q": term, "license": "cc0,pdm", "category": "photograph", "page_size": 20,
                                    "mature": "false"})
        data = json.loads(fetch("https://api.openverse.org/v1/images/?" + q))
        for it in data.get("results", []):
            if (it.get("width") or 0) < 600 or (it.get("filetype") or "jpg") not in ("jpg", "jpeg"):
                continue
            picked.append({"title": it.get("title") or "", "thumb": it["url"], "page": it.get("foreign_landing_url"),
                           "license": (it.get("license") or "").upper(), "licenseUrl": it.get("license_url", ""),
                           "artist": (it.get("creator") or "")[:120], "source": it.get("source")})
        time.sleep(2)
    saved = []
    for it in picked:
        if len(saved) >= 8: break
        try:
            body = fetch(it["thumb"])
        except Exception as e:
            print(key, "skip", e); continue
        if body[:3] != b"\xff\xd8\xff": continue
        it["file"] = f"o{len(saved)}.jpg"
        open(f"{folder}/{it['file']}", "wb").write(body)
        saved.append(it); time.sleep(0.5)
    json.dump(meta + saved, open(folder + "/meta.json", "w"), indent=1)
    print(key, len(saved))
