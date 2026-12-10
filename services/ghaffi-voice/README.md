# ghaffi-voice

Ghaffi's child narrator voice for GhaffiLand. `GET /GhaffiLand/voice/?l=id|en&t=<text>` returns an MP3 file.

- Speech comes from Piper TTS (`id_ID-news_tts-medium`, `en_US-kristin-medium`). WORLD then raises the pitch, widens the intonation and shifts the formants slightly, so it sounds like a child.
- Every clip is cached forever in `/opt/play/storage/ghaffi-voice`, and the GhaffiLand service worker keeps clips it has played for offline use.
- `server.py` is a small front process (about 20 MB). The worker, which holds the models (about 320 MB), starts on demand and exits after 3 minutes idle.
- Runs under pm2 as `ghaffi-voice` on 127.0.0.1:3495. nginx proxies `/GhaffiLand/voice/` with a rate limit of 40 requests/min per IP.
- Setup: `python3 -m venv venv && venv/bin/pip install piper-tts pyworld numpy soundfile "setuptools<81"`. Put the voice `.onnx` and `.onnx.json` files in `models/`.

The sung vocals for "Lagu Animasi Ghaffi" are rendered once, offline, with `source/ghaffiland/tools/singer/sing.py`. That script maps each syllable onto the melody's notes and times, and the results are stored in `public/assets/sing/*.mp3`.
