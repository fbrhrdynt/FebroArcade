#!/usr/bin/env python3
"""Second-pass search for subjects whose first candidates were unsuitable.
Polite pacing (Wikimedia rate limits); appends rN.jpg candidates to meta.json."""
import importlib.util, json, sys, time, urllib.error, urllib.request

spec = importlib.util.spec_from_file_location("f", "scripts/fetch-photo-candidates.py")
f = importlib.util.module_from_spec(spec); spec.loader.exec_module(f)

RETRY = {
    "ball": ["soccer ball isolated", "beach ball"], "book": ["open book", "stack of books"],
    "hat": ["straw hat", "sun hat isolated"], "table": ["wooden table furniture isolated", "dining table"],
    "chair": ["wooden chair isolated", "chair furniture white background"],
    "cup": ["glass of water", "drinking glass water isolated"], "grass": ["lawn grass close-up", "green grass meadow"],
    "seeds": ["bird seed", "millet grains"], "meat": ["raw beef meat", "raw meat steak"],
    "vegetable": ["assorted vegetables", "fresh vegetables"], "worm": ["Lumbricus terrestris", "earthworm soil"],
}

def get(params, tries=5):
    for n in range(tries):
        try:
            return f.get(params)
        except urllib.error.HTTPError as e:
            if e.code != 429: raise
            time.sleep(10 * (n + 1))
    raise RuntimeError("rate limited")

def search(term, cat):
    q = f"{term} incategory:Quality_images" if cat else term
    found = get({"action": "query", "generator": "search", "gsrsearch": q, "gsrnamespace": 6, "gsrlimit": 30,
                 "prop": "imageinfo", "iiprop": "url|extmetadata|mime|size", "iiurlwidth": 520})
    out = []
    for p in sorted(found.get("query", {}).get("pages", {}).values(), key=lambda p: p.get("index", 99)):
        ii = (p.get("imageinfo") or [{}])[0]; meta = ii.get("extmetadata", {})
        lic = f.strip(meta.get("LicenseShortName", {}).get("value"))
        if ii.get("mime") != "image/jpeg" or not f.OK.match(lic) or ii.get("width", 0) < 600: continue
        out.append({"title": p["title"], "thumb": ii.get("thumburl"), "page": ii.get("descriptionurl"), "license": lic,
                    "licenseUrl": meta.get("LicenseUrl", {}).get("value", ""), "artist": f.strip(meta.get("Artist", {}).get("value"))[:120]})
    return out

for key in sys.argv[1:]:
    folder = f"photo-candidates/{key}"
    meta = json.load(open(folder + "/meta.json"))
    if any(m["file"].startswith("r") for m in meta):
        print(key, "already retried"); continue
    picked = []
    for term in RETRY[key]:
        for cat in (True, False):
            for it in search(term, cat)[:3]:
                if all(it["title"] != o["title"] for o in meta + picked): picked.append(it)
            time.sleep(2)
    picked = picked[:8]
    for n, it in enumerate(picked):
        it["file"] = f"r{n}.jpg"
        req = urllib.request.Request(it["thumb"], headers={"User-Agent": f.UA})
        with urllib.request.urlopen(req, timeout=60) as r, open(f"{folder}/{it['file']}", "wb") as fh: fh.write(r.read())
        time.sleep(1)
    json.dump(meta + picked, open(folder + "/meta.json", "w"), indent=1)
    print(key, len(picked))
