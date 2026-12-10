"""GhaffiLand child narrator voice: GET /GhaffiLand/voice/?l=id&t=Halo  ->  audio/mpeg (cached on disk forever).
Small front process; the TTS worker (models in memory) starts on demand and exits after IDLE seconds."""
import hashlib, json, os, re, subprocess, threading, time, unicodedata
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs
HERE = os.path.dirname(os.path.abspath(__file__)); CACHE = '/opt/play/storage/ghaffi-voice'; VERSION = 'v1'
PORT = int(os.environ.get('PORT', '3495')); IDLE = 180; MAXLEN = 240
os.makedirs(CACHE, exist_ok=True)
lock = threading.Lock(); worker = None; last_used = 0.0
def clean(t):
    t = unicodedata.normalize('NFC', t)
    t = ''.join(ch for ch in t if unicodedata.category(ch)[0] in 'LNPZ' or ch in "'")  # drop emoji/symbols
    t = re.sub(r'[→←↻★✓•…]+', ' ', t); t = re.sub(r'\s+', ' ', t).strip()
    return t[:MAXLEN]
def ensure_worker():
    global worker
    if worker is None or worker.poll() is not None:
        worker = subprocess.Popen([os.path.join(HERE, 'venv/bin/python'), os.path.join(HERE, 'worker.py')], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, bufsize=1,
                                  env={**os.environ, 'OMP_NUM_THREADS': '1', 'ORT_NUM_THREADS': '1'})
    return worker
def reaper():
    global worker
    while True:
        time.sleep(20)
        with lock:
            if worker is not None and worker.poll() is None and time.time() - last_used > IDLE:
                worker.stdin.close(); worker.wait(10); worker = None
threading.Thread(target=reaper, daemon=True).start()
def generate(lang, text, path):
    global last_used
    with lock:
        if os.path.exists(path): return True
        w = ensure_worker(); last_used = time.time()
        w.stdin.write(json.dumps({'lang': lang, 'text': text, 'out': path}) + '\n'); w.stdin.flush()
        res = w.stdout.readline(); last_used = time.time()
        return bool(res) and json.loads(res).get('ok') and os.path.exists(path)
class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        q = parse_qs(urlparse(self.path).query); lang = (q.get('l') or ['id'])[0]; text = clean((q.get('t') or [''])[0])
        if lang not in ('id', 'en') or not text: return self.send_error(400)
        key = hashlib.sha1(f'{VERSION}|{lang}|{text}'.encode()).hexdigest(); path = os.path.join(CACHE, key + '.mp3')
        if not os.path.exists(path) and not generate(lang, text, path): return self.send_error(503)
        data = open(path, 'rb').read()
        self.send_response(200); self.send_header('Content-Type', 'audio/mpeg'); self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'public, max-age=31536000, immutable'); self.send_header('Access-Control-Allow-Origin', '*'); self.end_headers(); self.wfile.write(data)
ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()
