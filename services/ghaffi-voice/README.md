# ghaffi-voice

GhaffiLand narrator voice. `GET /GhaffiLand/voice/?v=ceria|teddy&l=id|en&t=<text>` returns an MP3 file.

- Clips come from ElevenLabs text-to-speech (model `eleven_v3`). The two voices are Kak Ceria (`d15jrIAARvF899pDoC6T`) and Teddy Twinkle (`XjGYkUkzth8BPs29fmcV`). Parents choose between them in the parent room.
- Every clip is cached forever in `/opt/play/storage/ghaffi-voice`, so each sentence is paid for only once. The app and the web service worker keep clips they have played for offline use.
- Ready-made voice pack: `prewarm.py phrases.json` makes every sentence the app says, for both voices, ahead of time. That pass is not counted in the monthly budget. `GET /GhaffiLand/voice/manifest` lists those sentences, and the app downloads them in the background (about 20 a second), so speech starts within milliseconds and works offline. `phrases.json` here was collected by running the app tests with a narration logger.
- Monthly budget: `MONTHLY_CHARS` (default 15000 characters, tracked in `usage.json`). Past it the service answers 503 and GhaffiLand uses the device voice.
- API key: `/opt/play/storage/elevenlabs.key` (chmod 600, never in git).
- Python standard library only. Runs under pm2 as `ghaffi-voice` on 127.0.0.1:3495. nginx proxies `/GhaffiLand/voice/` (1500 requests/min per IP, burst 200; cached clips are cheap). New, paid clips are limited to 30 per device per 10 minutes.
