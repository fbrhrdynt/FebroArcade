# GhaffiLand v0.11.0: instant narrator, Skyhop levels and bees

**Narrator without delay**
- Every sentence the narrator says (611, for both Kak Ceria and Teddy Twinkle) is made in advance on the server.
- The app downloads them in the background in about 40 seconds after opening. Speech then starts within 6–12 ms, also offline, and Ghaffi's mouth moves in time.
- A new sentence that is not in the pack is made on first use and cached.

**Skyhop**
- Smoother: no real-time shadow pass, shared models (about 40 draw calls per frame), no MSAA on high-density screens, and the resolution lowers itself on slow tablets. Physics runs at a fixed 120 Hz, so a slow frame no longer slows the game.
- Bees are enemies. Landing on a bee beats it and Ghaffi bounces up. Touching one from the side pushes Ghaffi back and he blinks for a moment.
- Eight levels with a level map, open one after another, with the best stars saved:
  1. Kebun Apel
  2. Padang Bunga (mushroom springs)
  3. Pantai Ceria (moving rafts)
  4. Negeri Awan
  5. Hutan Lebah (lots of bees, beehive at the end)
  6. Jembatan Pelangi (lifts)
  7. Kota Bis (the yellow bus drives off at the end)
  8. Istana Senja (castle)
- Three big stars per level to collect, plus fruit.
- Android app v0.11.0 (versionCode 12).
- Backup before deploy: /opt/play/backups/pre-skyhop-levels-20261211-094009
