#!/usr/bin/env python3
"""Download the chosen candidates at higher resolution, square-crop to 640px WebP
(public/photos/<key>.webp) and write public/photos/credits.json."""
import json, os, subprocess, tempfile, time, urllib.request
UA = "GhaffiLand-asset-fetch/1.0 (family learning app; contact via site owner)"
# key -> (candidate subject folder, candidate file, crop focus x,y in 0..1)
CHOSEN = {
 "cat":("cat","4.jpg"),"dog":("dog","2.jpg"),"bird":("bird","0.jpg"),"fish":("fish","3.jpg"),"cow":("cow","0.jpg"),
 "lion":("lion","0.jpg"),"rabbit":("rabbit","0.jpg"),"duck":("duck","1.jpg"),"elephant":("elephant","2.jpg"),
 "turtle":("turtle","3.jpg"),"butterfly":("butterfly","2.jpg"),"horse":("horse","2.jpg"),"monkey":("monkey","1.jpg"),
 "panda":("panda","1.jpg"),"chicken":("chicken","2.jpg"),
 "apple":("apple","0.jpg"),"car":("car","3.jpg"),"bag":("bag","2.jpg"),"clock":("clock","2.jpg"),"house":("house","1.jpg"),
 "flower":("flower","0.jpg"),"moon":("moon","3.jpg"),"bread":("bread","3.jpg"),"tree":("tree","0.jpg"),"eye":("eye","5.jpg"),
 "banana":("banana","1.jpg"),"ball":("ball","t0.jpg"),"book":("book","o0.jpg"),"hat":("hat","r1.jpg"),"table":("table","1.jpg"),
 "chair":("chair","o0.jpg"),"cup":("cup","u7.jpg"),"woodpecker":("woodpecker","u1.jpg"),
 "carrot":("carrot","1.jpg"),"bamboo":("bamboo","1.jpg"),"insect":("insect","2.jpg"),"leaves":("leaves","1.jpg"),
 "caterpillar":("caterpillar","4.jpg"),"grass":("grass","o3.jpg"),"seeds":("seeds","3.jpg"),"meat":("meat","t3.jpg"),
 "vegetable":("vegetable","o1.jpg"),"worm":("worm","o7.jpg"),
}
FOCUS = json.load(open("scripts/photo-focus.json")) if os.path.exists("scripts/photo-focus.json") else {}
os.makedirs("public/photos", exist_ok=True)
credits = {}
for key, (folder, file) in CHOSEN.items():
    meta = next(m for m in json.load(open(f"photo-candidates/{folder}/meta.json")) if m["file"] == file)
    url = meta["thumb"].replace("/520px-", "/900px-") if "/520px-" in meta["thumb"] else meta["thumb"]
    src = tempfile.mktemp(suffix=".jpg")
    try:
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=60) as r: open(src, "wb").write(r.read())
    except Exception as e:  # fall back to the reviewed 520px thumbnail
        print(key, "hi-res failed, using thumb:", e); src = f"photo-candidates/{folder}/{file}"
    fx, fy, zoom = (FOCUS.get(key, []) + [0.5, 0.5, 1][len(FOCUS.get(key, [])):])[:3]
    side = round(640 * zoom)  # zoom > 1 crops tighter around the focus point
    vf = (f"scale='if(gt(iw,ih),-2,{side})':'if(gt(iw,ih),{side},-2)',"
          f"crop=640:640:'(iw-640)*{fx}':'(ih-640)*{fy}'")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", src, "-vf", vf, "-c:v", "libwebp", "-quality", "78",
                    f"public/photos/{key}.webp"], check=True)
    credits[key] = {k: meta.get(k, "") for k in ("title", "artist", "license", "licenseUrl", "page")}
    time.sleep(1.5)
json.dump(credits, open("public/photos/credits.json", "w"), indent=1, ensure_ascii=False)
print(len(credits), "photos")

# Human-readable attribution page, linked from the app footer (required by CC BY / BY-SA).
import html as _h
rows = "".join(
    f'<li><img src="{k}.webp" alt="" width="64" height="64" loading="lazy"><div><b>{_h.escape(k)}</b> — '
    f'<a href="{_h.escape(c["page"])}" rel="noopener">{_h.escape(c["title"].removeprefix("File:"))}</a><br>'
    f'{_h.escape(c["artist"] or "Tanpa nama")} · <a href="{_h.escape(c["licenseUrl"] or c["page"])}" rel="noopener">{_h.escape(c["license"])}</a></div></li>'
    for k, c in sorted(credits.items()))
open("public/photos/credits.html", "w").write(f"""<!doctype html><html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Kredit foto · GhaffiLand</title>
<style>body{{font:15px/1.5 system-ui,sans-serif;background:#fff9ed;color:#202020;max-width:760px;margin:0 auto;padding:24px}}
ul{{list-style:none;padding:0;display:grid;gap:10px}}li{{display:flex;gap:12px;align-items:center;background:#fff;border:2px solid #202020;border-radius:14px;padding:8px}}
img{{border-radius:10px;object-fit:cover;flex-shrink:0}}a{{color:#1c5f8a}}</style></head><body>
<h1>Kredit foto</h1><p>Foto di GhaffiLand berasal dari Wikimedia Commons dan Openverse dengan lisensi bebas
(domain publik, CC0, CC BY, CC BY-SA). Foto dipotong persegi dan diperkecil. Terima kasih kepada para fotografer.</p>
<ul>{rows}</ul><p><a href="../">← Kembali ke GhaffiLand</a></p></body></html>""")
