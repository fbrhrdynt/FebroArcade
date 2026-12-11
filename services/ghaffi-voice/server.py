"""GhaffiLand narrator voice: GET /GhaffiLand/voice/?v=ceria|teddy&l=id|en&t=Halo  ->  audio/mpeg.
Clips come from ElevenLabs text-to-speech and are cached on disk forever (each sentence is paid for once).
A monthly character budget protects the ElevenLabs credits; past it the app falls back to the device voice."""
import hashlib, json, os, re, threading, time, unicodedata, urllib.request, urllib.error
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs
CACHE = '/opt/play/storage/ghaffi-voice'; KEYFILE = '/opt/play/storage/elevenlabs.key'; USAGE = os.path.join(CACHE, 'usage.json')
PORT = int(os.environ.get('PORT', '3495')); MAXLEN = 240
BUDGET = int(os.environ.get('MONTHLY_CREDITS', '15000'))  # ElevenLabs credits per month for new clips (live requests)
PHRASES = os.path.join(CACHE, 'phrases.json')  # sentences made in advance; the app downloads them for instant, offline speech
VOICES = {'ceria': 'd15jrIAARvF899pDoC6T',   # Kak Ceria - Cute Kids Storyteller (id)
          'teddy': 'XjGYkUkzth8BPs29fmcV'}   # Teddy Twinkle - Cute Cartoon (en)
MODEL = 'eleven_v3'; VERSION = 'el1'
os.makedirs(CACHE, exist_ok=True)
lock = threading.Lock()
NEW_PER_IP = int(os.environ.get('NEW_PER_IP', '30'))  # new (paid) clips one device may ask for per 10 minutes; cached clips are unlimited
recent = {}
def clean(t):
    t = unicodedata.normalize('NFC', t)
    t = ''.join(ch for ch in t if unicodedata.category(ch)[0] in 'LNPZ' or ch in "'")
    t = re.sub(r'[→←↻★✓•…]+', ' ', t); t = re.sub(r'\s+', ' ', t).strip()
    return t[:MAXLEN]
def month(): return time.strftime('%Y-%m')
def used():
    try: return json.load(open(USAGE)).get(month(), 0)
    except Exception: return 0
def add_used(n):
    try: d = json.load(open(USAGE))
    except Exception: d = {}
    d[month()] = d.get(month(), 0) + n
    json.dump(d, open(USAGE, 'w'))
def clip_path(voice, lang, text):
    return os.path.join(CACHE, hashlib.sha1(f'{VERSION}|{voice}|{lang}|{text}'.encode()).hexdigest() + '.mp3')
def generate(voice, lang, text, path, budget=True):
    with lock:
        if os.path.exists(path): return True
        if budget and used() + len(text) // 2 > BUDGET: return False
        key = open(KEYFILE).read().strip()
        body = json.dumps({'text': text, 'model_id': MODEL, 'language_code': lang}).encode()
        req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{VOICES[voice]}?output_format=mp3_44100_64', data=body,
                                     headers={'xi-api-key': key, 'Content-Type': 'application/json', 'Accept': 'audio/mpeg'})
        try:
            with urllib.request.urlopen(req, timeout=30) as r: data = r.read(); cost = int(r.headers.get('character-cost') or len(text))
        except urllib.error.HTTPError as e:
            print('elevenlabs', e.code, e.read()[:200], flush=True); return False
        except Exception as e:
            print('elevenlabs error', e, flush=True); return False
        if len(data) < 1000: return False
        tmp = path + '.tmp'; open(tmp, 'wb').write(data); os.replace(tmp, path)
        if budget: add_used(cost)
        return True
class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        u = urlparse(self.path); q = parse_qs(u.query)
        if u.path.rstrip('/').endswith('/manifest'):
            try: items = json.load(open(PHRASES))
            except Exception: items = []
            data = json.dumps({'version': VERSION, 'phrases': items}, ensure_ascii=False).encode()
            self.send_response(200); self.send_header('Content-Type', 'application/json; charset=utf-8'); self.send_header('Cache-Control', 'no-cache')
            self.send_header('Access-Control-Allow-Origin', '*'); self.send_header('Content-Length', str(len(data))); self.end_headers(); self.wfile.write(data); return
        voice = (q.get('v') or ['ceria'])[0]; lang = (q.get('l') or ['id'])[0]; text = clean((q.get('t') or [''])[0])
        if voice not in VOICES or lang not in ('id', 'en') or not text: return self.send_error(400)
        path = clip_path(voice, lang, text)
        if not os.path.exists(path):
            ip = self.headers.get('X-Real-IP') or self.client_address[0]; now = time.time()
            hits = [t for t in recent.get(ip, []) if now - t < 600]
            if len(hits) >= NEW_PER_IP: return self.send_error(429)
            recent[ip] = hits + [now]
            if len(recent) > 5000: recent.clear()
            if not generate(voice, lang, text, path): return self.send_error(503)
        data = open(path, 'rb').read()
        self.send_response(200); self.send_header('Content-Type', 'audio/mpeg'); self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'public, max-age=31536000, immutable'); self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers(); self.wfile.write(data)
if __name__ == '__main__':
    ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()
