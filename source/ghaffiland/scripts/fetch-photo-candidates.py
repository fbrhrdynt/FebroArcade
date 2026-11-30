#!/usr/bin/env python3
"""Collect candidate photos from Wikimedia Commons "Quality images" for each
GhaffiLand subject, with author and licence, for manual review.

Only freely reusable licences are kept (public domain, CC0, CC BY, CC BY-SA).
Output: photo-candidates/<key>/<n>.jpg plus meta.json per key.
"""
import json, os, re, sys, time, urllib.parse, urllib.request

UA = "GhaffiLand-asset-fetch/1.0 (family learning app; contact via site owner)"
API = "https://commons.wikimedia.org/w/api.php"
OK = re.compile(r"^(public domain|pd|cc0|cc by(-sa)? [0-9.]+|cc by(-sa)?)", re.I)

SUBJECTS = {
    # animals
    "cat": "domestic cat", "dog": "dog", "bird": "house sparrow", "fish": "goldfish", "cow": "cow",
    "lion": "lion", "rabbit": "domestic rabbit", "duck": "domestic duck", "elephant": "elephant",
    "turtle": "tortoise", "butterfly": "butterfly", "horse": "horse", "monkey": "macaque",
    "panda": "giant panda", "chicken": "chicken hen",
    # everyday words
    "ball": "football ball", "book": "book", "apple": "red apple", "hat": "hat", "table": "wooden table",
    "chair": "chair", "car": "car", "bag": "backpack", "clock": "wall clock", "house": "house",
    "flower": "flower", "moon": "full moon", "bread": "bread loaf", "cup": "drinking glass",
    "tree": "tree", "eye": "human eye", "banana": "bananas",
    # what animals eat
    "grass": "grass", "leaves": "green leaves", "seeds": "seeds", "meat": "raw meat",
    "carrot": "carrots", "bamboo": "bamboo", "insect": "grasshopper", "vegetable": "vegetables",
    "worm": "earthworm", "caterpillar": "caterpillar",
}

def get(params):
    url = API + "?" + urllib.parse.urlencode({**params, "format": "json"})
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)

def strip(html):
    return re.sub(r"<[^>]+>", "", html or "").strip()

def candidates(term, want=6):
    found = get({"action": "query", "generator": "search", "gsrsearch": f"{term} incategory:Quality_images",
                 "gsrnamespace": 6, "gsrlimit": 25, "prop": "imageinfo", "iiprop": "url|extmetadata|mime|size",
                 "iiurlwidth": 520})
    pages = sorted(found.get("query", {}).get("pages", {}).values(), key=lambda p: p.get("index", 99))
    out = []
    for p in pages:
        ii = (p.get("imageinfo") or [{}])[0]
        meta = ii.get("extmetadata", {})
        lic = strip(meta.get("LicenseShortName", {}).get("value"))
        if ii.get("mime") != "image/jpeg" or not OK.match(lic):
            continue
        out.append({"title": p["title"], "thumb": ii.get("thumburl"), "page": ii.get("descriptionurl"),
                    "license": lic, "licenseUrl": meta.get("LicenseUrl", {}).get("value", ""),
                    "artist": strip(meta.get("Artist", {}).get("value"))[:120]})
        if len(out) >= want:
            break
    return out

def main(root, only=None):
    for key, term in SUBJECTS.items():
        if only and key not in only:
            continue
        folder = os.path.join(root, key)
        os.makedirs(folder, exist_ok=True)
        try:
            items = candidates(term)
        except Exception as e:  # keep going; a missing subject is reported below
            print(f"{key}: search failed: {e}")
            continue
        for n, item in enumerate(items):
            dest = os.path.join(folder, f"{n}.jpg")
            req = urllib.request.Request(item["thumb"], headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as r, open(dest, "wb") as f:
                f.write(r.read())
            item["file"] = f"{n}.jpg"
            time.sleep(0.3)
        json.dump(items, open(os.path.join(folder, "meta.json"), "w"), indent=1)
        print(f"{key}: {len(items)} candidates")
        time.sleep(0.5)

if __name__ == "__main__":
    main(sys.argv[1], set(sys.argv[2:]) or None)
