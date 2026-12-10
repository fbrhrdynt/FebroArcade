# GhaffiLand v0.9.1: someone sings, and Ghaffi talks like a kid

- Lagu Animasi Ghaffi now has a sung vocal in a child's voice for all 10 songs (Indonesian and English), on the melody and in time with the karaoke lyrics. Toggle with "🎤 Ada yang nyanyi / Musik saja".
- The narrator is now Ghaffi's own child voice. Ghaffi greets the child on the home screen and answers taps out loud, and his mouth moves while he talks. Parents can switch it off ("Suara anak Ghaffi"). When it is off or cannot be reached, the device voice is used.
- Offline: the sung vocals and every narrator clip already heard are kept by the service worker.
- New server service: ghaffi-voice (pm2, 127.0.0.1:3495) and the nginx route /GhaffiLand/voice/.
- "Dayung Perahu" now sings "La la la" on the merrily line.
- Backup before deploy: /opt/play/backups/pre-singing-voice-20261210-222455
