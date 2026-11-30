# Febro Arcade 3.0 — final implementation report

Production: https://play.febro.id  
Workspace: `/opt/play`  
Release date: 2026-10-25 UTC  
Release manifest: **101 application files**, SHA-256 verified after installation.

## 1. Architecture audit

The existing application is buildless HTML/CSS/native JavaScript modules, served by the existing Nginx HTTPS vhost `/etc/nginx/conf.d/play.febro.id.conf`, document root `/opt/play/public`. The active configuration was read directly; the old repository deployment template was not substituted for it. Production has no React frontend or frontend compilation server outside the independently maintained GhaffiLand application.

The PM2 service `febro-arcade-api` runs `services/leaderboard/server.mjs` on loopback `127.0.0.1:3488`. Its existing `/api/leaderboard/` proxy and `v2.mjs` account/progression/multiplayer subsystem were retained. Separate PM2 service `tribeworld-save` runs on `127.0.0.1:3491`, proxied through `/api/tribeworld/`. Both use SQLite WAL: `storage/leaderboard/arcade.sqlite` and `storage/tribeworld/tribeworld.sqlite`.

Authentication is the established HttpOnly guest cookie plus username/password accounts, asynchronous scrypt and hashed authentication tokens. There was no configured external SSO provider. Guest promotion, separate registered identities, privacy controls, and TribeWorld's independent authentication remain in place.

Before changes, the catalog contained 14 scored games plus separately linked GhaffiLand. Existing engines were native Canvas/JavaScript, including a shared deterministic replay engine for eight games. Existing progression included XP, achievements, daily/weekly challenges, tournaments, score moderation, audit logs, global/per-game rankings, and four server-authoritative room games using HTTPS polling. Those systems were extended rather than replaced. No unrelated application's code or service was changed.

## 2. Verified backups

Private backup directory:

`/opt/play/backups/arcade-v3-20261025-104041`

Contents include:

- `application.tar.gz`: readable archive of original public/source/service/tooling/documentation files, including all pre-existing uncommitted changes.
- `leaderboard.sqlite`, `tribeworld.sqlite`: consistent online SQLite backups, both integrity checked.
- `pre-deploy-latest.sqlite`: additional online Arcade database snapshot immediately before release.
- `storage-private/`: existing private non-database storage, including credentials, preserving file metadata.
- `process-environments.json`: private PM2 configuration/environment backup for the two Arcade services; credential values were not printed or put into frontend code.
- `nginx.conf`, `protected.json`, `baseline.json`, `checksums.json`, and `deployment-manifest.json`.

The path is also recorded in `docs/ARCADE_V3_BACKUP_PATH.txt`. Backups are outside the web root. No production database snapshot was restored over current data.

## 3. Design changes

Replaced the Arcade portal's neo-brutalist presentation with deep navy/purple, restrained neon accents, soft lighting, refined cards, an original F identity, desktop sidebar, compact header and real player summary. Mobile uses a compact header and safe-area-aware bottom navigation. Catalog features include search, categories, favorites, recent verified rounds, new releases, popular games, seven-day trending from actual runs, unplayed recommendations, featured Cyber Runner banner, quest summaries, weekly tournament information, and live leaderboard preview.

Empty personalized rails are omitted until real history/favorites exist. No fabricated online population, play count, rank movement, or challenge progress was added.

Created **30 original optimized WebP assets**: portrait covers and landscape banners for all 15 catalog games. Eight original SVG robot avatars accompany the player identity redesign. These are actual rendered files, not external URLs or promised future artwork. Game cards use lazy decoding/loading, fixed image dimensions and existing HTTP caching; the Arcade service worker caches only explicitly permitted Arcade assets. GhaffiLand's original artwork and homepage card markup are preserved.

Artwork source and MIT notices: `docs/ARCADE_V3_ART_AND_LICENSES.md`. No Nintendo, Sega, Pokémon, or other commercial game artwork was copied.

## 4. Game improvements

### Hoof Hustle

Added a genuine Three.js horse model with hierarchical hip/knee joints, independently driven by the existing four leg controls. All four colored controls remain visible on mobile; pointer capture, hold/release, cancellation and simultaneous touches are supported. Walking applies impulses, support and balance affect pitch, vertical gravity/support springs affect body height, and loss of support leads to stumbling/falling. Recovery, distance, local best, and the existing verified score contract remain available. This is a walking sandbox, not racing. The older Canvas renderer remains a fallback for unavailable/lost WebGL.

The horse model uses a simplified support/spring simulation, not a general-purpose rigid-body animal solver. This boundary is deliberate and is not represented as full biomechanical simulation.

### Octo Ascent

Added an expressive 3D octopus, eight reusable segmented curved tentacles and suction cups, a scrolling climbing wall, independent grips and height-following camera. Eight touch pads support simultaneous holds and release, with dragging to adjust target reach. Tentacle tips in the 3D scene can also be picked and dragged. Grip count, anchor height, gravity and slip conditions drive climbing/falling; controls are not decorative. Camera height, best height and existing verified score integration are retained. Original Canvas gameplay remains the WebGL fallback.

The tentacles are procedurally curved segments driven by a grip/support model, rather than an expensive soft-body solver. Mobile quality uses reduced geometry/pixel ratio and avoids shadows by default; sustained slow rendering reduces quality further.

### Other games

- Tower Stack: actual Three.js blocks and depth, synchronized with the original overlap rules; isometric Canvas fallback.
- Pixel Runner: layered parallax city, shaded original character and obstacles, while retaining collision and jump rules.
- Orbit Run: shaded planet/asteroids, darker atmospheric depth and distance-dependent asteroid scale; lane collision rules retained.
- SkyHop: original companion character with shaded body/visor and animated stride; platform, world and collision rules retained.
- Neon Snake: improved backdrop, head glow and pulsing fruit effect; movement, collision and score rules retained.
- Memory Flip: original geometric symbols, perspective reveal animation and matched-card styling.
- Color Rush: premium color choices and responsive button motion.
- 2048 Remix: refined dark tile surfaces and legible puzzle treatment.
- Reaction Test: clean high-contrast precision states, preserving reaction timing rules.
- Typing Sprint: larger responsive typing field, readable target and existing timed input rules.

Game entry hides dashboard navigation. Compact back links and controls replace oversized navigation, and short landscape layouts place controls beside the board. Touch stages prevent accidental page scrolling. The original games' existing safe-area/fullscreen/pause mechanisms remain available.

## 5. Fruit Merge implementation

Replaced the four-column grid landing page with a genuine Matter.js 0.20.0 circle-physics game. It has horizontal pointer aiming, release-to-drop and accessible slider/drop controls, arrow/Space input, gravity, round collision bodies, restitution, friction, rolling/stacking, matching-contact merging, eleven fruit sizes, score, next-fruit preview, overflow line, delayed overflow game over, restart, pause and finish/save.

Fruit artwork is rendered from original Canvas paths and gradients with highlights, stems/leaves, expressions, stripes/seeds and fruit-specific shapes. Merges emit particles. A fixed 60 Hz simulation is replayed independently by the server; client-submitted numeric scores are ignored.

New physical fruit records use the **`physics` mode** and a separate local-best key; older grid records remain intact locally as well as on the server. Original `standard` grid scores remain intact and selectable in rankings. Existing grid sessions retain frozen legacy rules via `legacy-engine.mjs`; new clients explicitly request v3 rules. Existing loaded clients can finish under their original rules. No old Fruit Merge score was reinterpreted as a physical score or deleted.

## 6. Cyber Runner implementation

Added `/cyber-runner/` as a playable original 3D action runner, with neon buildings, original signs, atmospheric fog, locally lit original character, third-person camera, movement, jumping, obstacles, enemy drones, directional projectiles, health, invulnerability windows, dash cooldown, distance and kill scoring, increasingly difficult waves, game over, restart and pause. Rounds bank after five minutes rather than accumulating unbounded replay work.

Desktop: WASD, mouse aim, click attack, Space jump, Shift dash. Touch: independent movement/aim joysticks, aim-stick firing, and Jump/Attack/Dash buttons, with capture/cancel/release handling. Movement, jumping and firing affect the simulation. A playable Canvas renderer uses the same rules when WebGL is unavailable.

The server replays seeded fixed-step input, computes score and awards normal XP/records/achievements. Added the Neon Initiate achievement and a server-validated featured Cyber quest. No production QA scores were inserted.

## 7. Arcade Passport and player profiles

The Passport preview **is the same 1600 × 1000 Canvas used for PNG download and native image sharing**. It includes original selected-color robot avatar, nickname, level progress, XP, rank, verified rounds, games explored, streak, join date, favorite/most-played game and achievement summary. A reversible back view displays personal records and badges. Long text is measured and fitted; raw public UUIDs are not painted onto the card. Full records remain readable below the responsive preview.

The browser suite compares the downloaded PNG bytes against the preview canvas data, not merely against a separately rendered approximation. Native file sharing is offered where supported; public profile links are only exposed when privacy permits. Profile screens now show the companion avatar, real progression, record list, badges, favorite games and existing account/history editing. Privacy is still enforced by the server.

## 8. Quests, multiplayer and anti-cheat

Retained existing event-derived daily/weekly quests and automatic rewards, completion history and weekly tournaments. Added two featured daily/weekly quests with explicit claim actions. Their progress is calculated from verified, non-excluded run records; the claim endpoint checks objective completion, period, prior claim and the daily XP ceiling inside a transaction. Duplicate/unearned claims are tested. Existing challenge rotation was kept stable despite adding Cyber Runner to the catalog.

Multiplayer retains Tic Tac Toe, Connect Four, Multiplayer Snake and Trivia Battle. Refined lobby/boards/result states; added real heartbeat-derived connected/reconnecting presence and bounded reconnection backoff. Disconnect forfeits are also enforced when room state is read. Existing room identity, server-side turn rules, board validation, server Snake simulation, trivia timing and result rewards remain intact. Transport remains polling, not an invented WebSocket system or fake player count.

Preserved session ownership checks, one-use replay consumption, timestamp/rate limits, score plausibility, duplicate XP protection, daily ceilings, suspicious-score audit logs, protected administration and reversible moderation. The new games use server-computed simulation scores. Valid-input automation is still possible; this is not represented as bot-proof anti-cheat.

## 9. Files modified

Application release manifest (101 files):

| File | Change |
| --- | --- |
| `public/arcade-manifest.json` | Updated |
| `public/index.html` | Updated |
| `public/offline.html` | Updated |
| `public/arcade-sw.js` | Updated |
| `public/admin/index.html` | Updated |
| `public/snake/index.html` | Updated |
| `public/snake/game.js` | Updated |
| `public/multiplayer/index.html` | Updated |
| `public/challenges/index.html` | Updated |
| `public/color-rush/index.html` | Updated |
| `public/hoof-hustle/index.html` | Updated |
| `public/hoof-hustle/game.js` | Updated |
| `public/orbit-run/index.html` | Updated |
| `public/orbit-run/game.js` | Updated |
| `public/pixel-runner/index.html` | Updated |
| `public/assets/tower-view.js` | Added |
| `public/assets/arcade-ranking.js` | Updated |
| `public/assets/cyber-physics.js` | Added |
| `public/assets/physical-games.js` | Added |
| `public/assets/cyber-view.js` | Added |
| `public/assets/arcade-home.js` | Updated |
| `public/assets/sandbox-3d.js` | Added |
| `public/assets/arcade-passport.js` | Updated |
| `public/assets/sandbox-v3.css` | Added |
| `public/assets/legacy-v3.css` | Added |
| `public/assets/fruit-painter.js` | Added |
| `public/assets/cyber-fallback.js` | Added |
| `public/assets/arcade-legacy.js` | Updated |
| `public/assets/arcade-profile.js` | Updated |
| `public/assets/arcade-achievements.js` | Updated |
| `public/assets/arcade-multiplayer.js` | Updated |
| `public/assets/physical-games.css` | Added |
| `public/assets/arcade-game.js` | Updated |
| `public/assets/fruit-physics.js` | Added |
| `public/assets/arcade-models.js` | Added |
| `public/assets/arcade-engine.js` | Updated |
| `public/assets/arcade-api.js` | Updated |
| `public/assets/arcade-v3.css` | Added |
| `public/assets/arcade-challenges.js` | Updated |
| `public/assets/arcade-admin.js` | Updated |
| `public/typing-sprint/index.html` | Updated |
| `public/reaction-test/index.html` | Updated |
| `public/fruit-merge/index.html` | Updated |
| `public/tribeworld/index.html` | Updated |
| `public/passport/index.html` | Updated |
| `public/cyber-runner/index.html` | Added |
| `public/memory-flip/index.html` | Updated |
| `public/tower-stack/index.html` | Updated |
| `public/skyhop/index.html` | Updated |
| `public/skyhop/game.js` | Updated |
| `public/2048-remix/index.html` | Updated |
| `public/leaderboard/index.html` | Updated |
| `public/octo-ascent/index.html` | Updated |
| `public/octo-ascent/game.js` | Updated |
| `public/profile/index.html` | Updated |
| `public/achievements/index.html` | Updated |
| `public/assets/avatars/avatar-4.svg` | Added |
| `public/assets/avatars/avatar-2.svg` | Added |
| `public/assets/avatars/avatar-7.svg` | Added |
| `public/assets/avatars/avatar-5.svg` | Added |
| `public/assets/avatars/avatar-0.svg` | Added |
| `public/assets/avatars/avatar-6.svg` | Added |
| `public/assets/avatars/avatar-1.svg` | Added |
| `public/assets/avatars/avatar-3.svg` | Added |
| `public/assets/vendor/three.js` | Added |
| `public/assets/vendor/THREE-LICENSE.txt` | Added |
| `public/assets/vendor/matter.js` | Added |
| `public/assets/vendor/MATTER-LICENSE.txt` | Added |
| `public/assets/vendor/three.core.min.js` | Added |
| `public/assets/covers/orbit.webp` | Added |
| `public/assets/covers/color-rush-banner.webp` | Added |
| `public/assets/covers/color-rush.webp` | Added |
| `public/assets/covers/skyhop-banner.webp` | Added |
| `public/assets/covers/typing-sprint.webp` | Added |
| `public/assets/covers/tower-stack-banner.webp` | Added |
| `public/assets/covers/fruit-merge.webp` | Added |
| `public/assets/covers/hoof-banner.webp` | Added |
| `public/assets/covers/fruit-merge-banner.webp` | Added |
| `public/assets/covers/octopus-banner.webp` | Added |
| `public/assets/covers/reaction-test.webp` | Added |
| `public/assets/covers/tower-stack.webp` | Added |
| `public/assets/covers/memory-flip.webp` | Added |
| `public/assets/covers/typing-sprint-banner.webp` | Added |
| `public/assets/covers/memory-flip-banner.webp` | Added |
| `public/assets/covers/2048-remix-banner.webp` | Added |
| `public/assets/covers/skyhop.webp` | Added |
| `public/assets/covers/octopus.webp` | Added |
| `public/assets/covers/reaction-test-banner.webp` | Added |
| `public/assets/covers/pixel-runner.webp` | Added |
| `public/assets/covers/tribeworld-banner.webp` | Added |
| `public/assets/covers/cyber-runner-banner.webp` | Added |
| `public/assets/covers/tribeworld.webp` | Added |
| `public/assets/covers/snake.webp` | Added |
| `public/assets/covers/hoof.webp` | Added |
| `public/assets/covers/cyber-runner.webp` | Added |
| `public/assets/covers/2048-remix.webp` | Added |
| `public/assets/covers/orbit-banner.webp` | Added |
| `public/assets/covers/snake-banner.webp` | Added |
| `public/assets/covers/pixel-runner-banner.webp` | Added |
| `services/leaderboard/legacy-engine.mjs` | Added |
| `services/leaderboard/v2.mjs` | Updated |

Additional tooling/documentation: `package.json`, `package-lock.json`, `.gitignore`; `scripts/build-v3.mjs`, `scripts/test-v3.mjs`, `scripts/deploy-v3.py`, `scripts/rollback-v3.py`, `scripts/arcade-art-studio.html`, `scripts/render-arcade-art.mjs`; the `tests/arcade-v3/` suites; this report, artwork/license notices and backup-path document. Pre-existing uncommitted files were not reverted.

## 10. Database changes and preservation

Added only two idempotent tables: `v3_session_rules` (per-session rules version) and `v3_quest_claims` (unique player/quest/period claims). Added Cyber Runner catalog configuration and one achievement definition through existing tables. Existing score/session/player/account/progression tables were not dropped, reset or destructively altered.

The initial snapshot contained **17 players, 39 legacy sessions, 21 scored runs and 17 personal records**. All original player/run/record rows are preserved. A real player completed one existing 2048 Remix session during this work: its previously null finish timestamp became non-null and its corresponding new score exists. The preservation script explicitly verifies that legitimate transition rather than calling it data loss. It checks every pre-existing table, not just aggregate counts. Original XP entries, profiles, challenges, authentication and game history are retained. TribeWorld accounts/sessions/saves match the initial snapshot. Both databases pass integrity and foreign-key checks.

## 11. Tests passed and failed

- Build: **132 public Arcade files** validated; all 30 cover/banner assets present; JavaScript syntax valid. Protected GhaffiLand tree excluded.
- Type checking: authored shared deterministic game rules and imported fruit/cyber physics pass `checkJs`. The complete legacy UI is not statically typed.
- Unit/API: **45 passed, 0 failed** in the successful full native run. Covers existing puzzle rules, physical gravity/contact/merging/overflow, client/server simulation equivalence, movement/jump/dash, attack hits, health/game over, seeded replay, accounts/privacy, score ownership/replay/duplicate checks, XP caps, quest claims, original fruit sessions, rankings, moderation and four multiplayer rule sets.
- Browser: actual Chromium touch events for simultaneous horse legs and octopus grips; pad cancellation; direct touchscreen tentacle-tip dragging; fruit aiming/gravity/pause/server score; both Cyber joysticks, jump/release/server score; seven other game start/pause/resume/input checks; Passport preview/export byte equality and back export; search/favorites/all covers.
- Responsive regression: 23 routes at **375, 390, 430, 768, 1024 and 1440** px, plus original-game canvas/overflow checks across those widths.
- Compact game layout: seven games across those six widths plus **844 × 390 landscape**. Navigation hidden, controls reachable, no horizontal overflow.
- Multiplayer: all four games pass two-browser touch synchronization; reconnection and authoritative results checked. Admin rejection/authorization remains tested.
- WebGL-disabled checks: playable Cyber Runner Canvas rendering and horse Canvas fallback pass.
- Offline checks: cold offline Memory Flip and physical Fruit Merge play, plus offline landing, pass; versioned modules resolve from the owned Arcade cache.
- Runtime checks: no browser JavaScript exceptions in the successful recorded suites. Logs contain the existing Node SQLite experimental warning.

Earlier failures were investigated and corrected: old catalog-size/rate assumptions in fixtures, a disconnect-timer test timing issue, a game-start bootstrap race, a shared back link affecting the new game width, oversized suction-cup geometry, and versioned offline-cache matching. The first deployment used an incorrect PM2 executable path; code rollback restored the previous application while its API stayed healthy. The path was corrected to `/usr/bin/pm2`, then release succeeded. A final frontend-only patch separated physical/local fruit records and updated its cache version; it required no additional service restart. These failed intermediate attempts are not presented as passing runs.

**Unavailable verification:** WebKit downloaded but could not launch because required host shared libraries are absent. Physical iPhone/Safari, native-share/fullscreen hardware behavior, sustained iPhone 13 frame rate, large concurrent load and long-duration soak behavior were not tested. No claim of physical-device certification is made.

## 12. Production verification

Verified at **2026-10-25T11:24:37.790Z** over public HTTPS:

- **24 routes return HTTP 200**, including all game routes and GhaffiLand.
- All **30 original covers/banners** return image/WebP with cache headers; JavaScript MIME is correct.
- HTTP redirects to HTTPS with 301; TLS certificate verification succeeds.
- Arcade and TribeWorld API health succeed.
- Production dashboard renders 15 catalog cards plus the preserved family game, with no recorded browser exception.
- Production Passport PNG matches its preview bytes; multiplayer lobby renders.
- **28 protected public assets/pages** match their original hashes fetched over HTTPS.
- All **93** source/deployed/preview protected local hashes match; active Nginx config is byte-identical.
- Both PM2 application environments compare unchanged. Only `febro-arcade-api` restarted; `tribeworld-save` retained its original process.

Public verification visits can create a guest identity through the existing player system. Production QA did not register test accounts, submit scores or create multiplayer rooms. All gameplay scoring/account/room fixtures ran against private online database copies on loopback-only test ports.

## 13. GhaffiLand preservation

No GhaffiLand source, deployed file, route, configuration, database or gameplay was edited. Its build was not run. All 93 protected hashes match; its homepage card markup and preview asset match byte for byte. The shared `player-name.js` used by GhaffiLand also matches its original bytes. Its HTTP files match the initial snapshot over public HTTPS. The Arcade service worker explicitly bypasses GhaffiLand, and no shared Nginx configuration was modified.

## 14. Rollback instructions

To restore pre-v3 application code while retaining **all current player data**:

```bash
cd /opt/play
sudo python3 scripts/rollback-v3.py --dry-run
sudo python3 scripts/rollback-v3.py
curl --retry 10 --retry-connrefused --retry-delay 1 --fail http://127.0.0.1:3488/api/leaderboard/health
curl --fail --head https://play.febro.id/
```

The manifest constrains restoration to reviewed Arcade public/backend paths. Existing files come from the archive; newly introduced files move to a private timestamped quarantine. GhaffiLand and all databases/credentials are excluded. The dry run verifies archive entries without writes. The failed initial release exercised code restoration before the corrected successful deployment; the final rollback manifest also passes dry-run validation.

Do **not** copy old SQLite snapshots over current production as routine rollback: that discards newer player activity. Additive v3 tables can remain when running old code. Database recovery would require a fresh current snapshot and reconciliation. Repository-level v3 QA scripts remain available for audit; old application code will not satisfy v3-specific feature tests after rollback.

## 15. Remaining limitations

- The release is an original procedural browser arcade, not a photorealistic commercial AAA asset production. Horse support and octopus grip mechanics use the simplified interactive physics models described above.
- Physical Safari/iPhone performance/native actions and large-scale concurrency remain unverified. Chromium touchscreen emulation is documented separately from hardware testing.
- Anti-cheat verifies plausible/rule-valid inputs and server score computation; it cannot establish that inputs came from a human. Historical legitimate scores were retained.
- Existing account recovery/external SSO capabilities were not invented. Username/password recovery still requires a verified ownership workflow.
- Leaderboard rank movement needs a prior daily snapshot. Quests/tournaments retain UTC boundaries and the existing XP ceiling. Optional empty rails show only after real data exists.
- Replay simulation is capped and Cyber rounds bank at five minutes. The largest fruit is the final progression level. No cross-engine floating-point or hardware performance guarantee is claimed.
- Multiplayer remains the established two-player polling architecture; no unsupported matchmaking scale or online population is advertised.

QA artifacts are in `.arcade-v3/qa/`; native/full logs are `.arcade-v3/final-test.log`, `.arcade-v3/production.log`, `.arcade-v3/drag-final.log`, and related diagnostic logs. These directories are ignored by Git and outside the web root. Repeat with `npm run build`, `npm run typecheck`, `npm test`, `npm run verify:production` and `npm run verify:preservation`.

## Final release evidence

The deployed-source run of `npm test` completed successfully: native checks, browser controls/responsiveness/export, two-browser multiplayer, compact landscape layouts, WebGL fallbacks and offline gameplay all passed. The targeted tentacle-drag/local-record regression also passed using its own private test service. Production route/asset/PNG checks were rerun after the final static patch. Build, type checking, preservation and rollback dry run passed again.
