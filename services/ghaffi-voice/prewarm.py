"""Make every listed sentence in advance for both voices (not counted in the live monthly budget).
Usage: python3 prewarm.py phrases.json [ceria teddy]  — phrases.json is a list of [lang, text]."""
import json, sys, os, threading
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import server
items = [(l, server.clean(t)) for l, t in json.load(open(sys.argv[1])) if server.clean(t)]
voices = sys.argv[2:] or ['ceria', 'teddy']
json.dump([[l, t] for l, t in items], open(server.PHRASES, 'w'), ensure_ascii=False)
todo = [(v, l, t) for v in voices for l, t in items if not os.path.exists(server.clip_path(v, l, t))]
print('to make', len(todo), 'of', len(items) * len(voices), flush=True)
ok = fail = 0
for i, (v, l, t) in enumerate(todo):
    if server.generate(v, l, t, server.clip_path(v, l, t), budget=False): ok += 1
    else: fail += 1
    if i % 50 == 0: print(i, ok, fail, flush=True)
print('done', ok, 'failed', fail)
