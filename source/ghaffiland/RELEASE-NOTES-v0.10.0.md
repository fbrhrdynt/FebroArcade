# GhaffiLand v0.10.0: Android app and parental controls

**Android app (APK)**
- Everything in GhaffiLand is inside the app, not loaded from the website: the same design and the same content as the web version, the same build, all 28 games, Skyhop, sing-along songs with vocals, photos and videos. It plays offline.
- Full screen. The hardware back button goes to the previous screen.
- Kid lock: uses Android screen pinning, so the child cannot leave GhaffiLand. Turn it on and off from the parent room.
- The narrator uses Ghaffi's child voice. Clips are kept inside the app once heard; when offline, the tablet's own voice is used.
- Download it from the parent room ("Aplikasi Android GhaffiLand"). The app checks app.json for updates.
- Package: id.febro.ghaffiland, minimum Android 8.0. Signed with the GhaffiLand key in /opt/play/storage/android, which is not in git.
- Build with `./build-apk.sh`.

**Parental controls (web and app)**
- A 4-digit parent PIN replaces the fixed "7 + 8" gate. Creating or resetting the PIN needs a typed answer to a random multiplication.
- Daily play limit (15 to 120 minutes, or no limit). When it is reached, GhaffiLand shows a friendly lock screen, and a parent can add 10, 20 or 30 minutes with the PIN.
- Bedtime (for example 20:00–06:00): the app is locked, and the parent can unlock it for a while with the PIN.
- Content: show or hide each world, Skyhop and the 17 YouTube songs.
- Play report: minutes today, a 7-day chart, the average per day and what was played today.
- Backup before deploy: /opt/play/backups/pre-android-app-20261210-224545
