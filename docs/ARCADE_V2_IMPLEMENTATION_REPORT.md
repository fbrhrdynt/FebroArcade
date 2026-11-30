# Febro Arcade 2.0 implementation report

Production: https://play.febro.id  
Root: `/opt/play`  
Implementation date: 2026-10-25 (UTC)

## 1. Architecture audit

The existing application is a static HTML/CSS/JavaScript arcade served by the Nginx vhost `/etc/nginx/conf.d/play.febro.id.conf`, rooted at `/opt/play/public`. It has no frontend compilation framework. The existing PM2 process `febro-arcade-api` runs `services/leaderboard/server.mjs` on **127.0.0.1:3488**; Nginx proxies `/api/leaderboard/` to it. The separate `tribeworld-save` process runs on **127.0.0.1:3491** behind `/api/tribeworld/`.

The production databases are `/opt/play/storage/leaderboard/arcade.sqlite` and `/opt/play/storage/tribeworld/tribeworld.sqlite`, using SQLite WAL. The initial consistent snapshots contain 14 arcade players, 29 legacy round sessions, 12 runs, and 11 personal records. TribeWorld has a separate account/session/cloud-save contract and initially contains zero accounts or saves. Arcade identities originally use the secure, HttpOnly `fa_player` guest cookie. No Febro Space SSO contract, OAuth client configuration, or identity-provider integration was present in the audited application; none was invented.

Existing games discovered: SKYHOP, Neon Snake, Orbit Run, TribeWorld, Hoof Hustle/Clip-Clop, Octo Ascent/Octopus Climb, and GhaffiLand. Existing uncommitted changes were included in the backup and retained. `/opt/febro-one` was not modified.

## 2. Design changes

Added a shared neo-brutalist design system: vibrant pink, yellow, green, blue, and purple; thick dark borders; hard offset shadows; bold system typography; chunky buttons; accessible focus states; and reduced-motion handling. The catalog uses a regular, homogeneous wrapping card layout, with no bento grid. New games have distinct original SVG illustrations implemented in code, with existing artwork retained for existing games.

The homepage, rankings, profiles, achievements, challenges, tournaments, multiplayer, passport, and admin screens share the new navigation and styles. Existing game pages gain arcade navigation and progression feedback; their gameplay scripts and original assets are preserved. GhaffiLand's original homepage card markup, artwork, link, original second position, and family discovery remain available, with no tracking or game SDK added to GhaffiLand.

## 3. Features implemented

- Catalog backed by real game metadata, visibility/order/category configuration, and verified run counts. Search, category filtering, favorites, recent verified rounds, saved-round continuation, daily spotlight, unplayed-game recommendations, most-played sorting, and new-release filtering.
- Guest play plus username/password accounts using asynchronous scrypt, hashed random authentication tokens, secure HttpOnly cookies in production, registration that preserves the current guest identity, and login that switches identities without merging them. Signing out restores any prior unrelated guest cookie; a registered identity still requires its authenticated session. A promoted guest cookie alone cannot authenticate a registered account. TribeWorld authentication stays separate.
- Editable nickname, avatar, biography, and passport privacy; server statistics, run history with pagination, favorites, records, streaks, XP, levels, and global ranking.
- Global XP board and per-game/mode score boards with search, pagination, personal position, public passport links, all-time and rolling 24-hour/7-day/30-day periods. Daily snapshots support XP rank movement after a previous-day snapshot exists; no fabricated changes are displayed before then. Legacy best-only rows are included even if a matching run is absent.
- Transactional progression: 10 XP per verified round, 50 for a personal best, definition-based achievements with 200 XP rewards, daily/weekly challenge rewards, an append-only XP ledger, unique reward keys, a 3,000 XP daily ceiling, and a 200 scored-round daily submission limit. Level = `1 + floor(sqrt(totalXP / 100))`. Existing scores are preserved; historical XP is not fabricated or retroactively awarded.
- Daily rotating per-game challenges and weekly aggregate challenges; event-derived progress, deadlines, completion history, configurable goals/rewards/visibility, and duplicate prevention.
- Weekly rotating tournaments, score standings, retained history, scheduled rollover, and top-three rewards of 500/300/100 XP, subject to the daily XP ceiling. Administrators can schedule next week and choose its eligible game before it begins. Expired tournament reward settlement is idempotent and tested using an isolated expired fixture.
- Protected administration for visibility, ordering, categories, player suspension, score review/moderation, achievement availability, challenge configuration, future tournament scheduling, usage counts by game/day, memory/uptime/database diagnostics, and audit review. Original scores are retained when excluded from ranking.

All production counts and scores come from the database. Tests use private database copies and do not publish test scores to production.

## 4. Eight new games

| Game | Gameplay and controls |
| --- | --- |
| Tower Stack | Moving blocks retain only their overlap; misses end the round. Tap/Space to drop. |
| 2048 Remix | Directional movement, equal-tile merging, seeded spawning, blocked-board detection, continuing beyond 2048. Arrow keys, swipe, or buttons. |
| Fruit Merge | Four-column fruit dropping, adjacent equal-fruit merges, column gravity, and a full-orchard end condition. Touch or keys 1–4. This is a grid-based merge game. |
| Pixel Runner | Time-stepped jumping, gravity, obstacle generation/collision, and survival scoring. Tap/Space to jump. |
| Memory Flip | Sixteen shuffled cards, eight pairs, mismatch delay, matched-card locking, and time-sensitive scoring. Touch or native keyboard button navigation. |
| Color Rush | Thirty-second ink-color recognition with positive/negative scoring. Touch or keys 1–4. |
| Typing Sprint | Sixty-second word entry with exact-match checking and character scoring. Desktop or mobile keyboard with Enter/submit. |
| Reaction Test | Five randomized-delay trials, early-tap loss, minimum reaction plausibility, and average-response scoring. Touch/Space. |

Each has start, pause/resume, restart, game over, voluntary finish/save, local and verified personal records, sound controls, fullscreen fallback, visibility auto-pause, round persistence, server score integration, progression, and challenge eligibility. Local practice works offline without inventing online rewards. The shared deterministic engine is replayed independently by the API; a submitted numeric score is ignored for these games.

## 5. Multiplayer

Four functional room games: Tic Tac Toe, Connect Four, Multiplayer Snake, and Trivia Battle. Eight-character random room codes and links create/join two-player rooms. Existing authenticated or guest identity owns a seat. Rejoining with that identity reconnects to the same seat; unrelated identities cannot read a room without joining and cannot overwrite a full room.

Transport is HTTPS polling through the existing API proxy: approximately 350 ms for Snake and 1.2 s for turn games. Snake simulation runs on the server at approximately 180 ms per tick. Moves, turn order, collisions, winning lines, quiz answers, match results, and rewards are calculated on the server. Trivia has an authored eight-question bank, server-held correct answers, and timed rounds. A 45-second disconnect forfeits an active match; rooms expire after inactivity. Room creation, request budgets, and a 100-room active capacity limit constrain abuse.

Asynchronous Beat My Score links are created from verified personal records. Friends accept a link; their next verified round in that game records a comparison result. Entries and results persist in SQLite.

No new public listening port or Nginx proxy was introduced.

## 6. Arcade Passport

Registered players receive a stable public UUID, distinct from all authentication credentials. Guests can preview a passport and register the same identity. Passports display avatar, nickname, level, XP, rank, round count, favorite/most-played game, personal records, unlocked badges, streak, and join date.

Profiles default to private. Public links resolve only when privacy allows; missing/private passports return 404. Public responses omit username, favorites, and recent history. PNG export uses a canvas rendered at 1200 × 1500 with player statistics, badges, and up to four personal records; the page shows the full record collection. Download works without an external image service. Sharing uses the native share API where available and clipboard/link fallback otherwise.

## 7. Anti-cheat and abuse protection

New single-player games use server-issued session IDs and seeds, bounded timestamped action replays, deterministic server scoring, elapsed-time limits, one-use round consumption, per-game rules, typing/reaction plausibility checks, submission limits, and audit records. Invalid/future timing, wrong owners, reused sessions, and arbitrary submitted numeric scores are tested.

Legacy games retain their existing session and score contract, including duration/mechanic plausibility checks, with audit recording and progression added. A one-time historical pass flags implausible legacy runs for review rather than deleting them. Administrative exclusions are recorded separately and reversible; underlying runs and records remain intact. Administrative authorization is checked on the server. Mutations require JSON and reject cross-origin browser origins.

Replay validation prevents arbitrary score injection; it is not proof of human play. A determined bot can generate valid inputs, particularly for puzzles or a known quiz bank. Legacy games still use plausibility validation rather than full replay verification. These practical boundaries remain explicit.

## 8. Database migrations

Additive, idempotent `CREATE TABLE IF NOT EXISTS` migrations introduce:

`v2_profiles`, `v2_accounts`, `v2_auth`, `v2_xp`, `v2_achievements`, `v2_unlocks`, `v2_favorites`, `v2_game_config`, `v2_sessions`, `v2_audit`, `v2_challenge_completions`, `v2_challenge_config`, `v2_tournaments`, `v2_tournament_scores`, `v2_duels`, `v2_duel_entries`, `v2_rooms`, `v2_player_controls`, `v2_rank_snapshots`, `v2_moderation`, and `v2_migrations`.

No production table was dropped, reset, or destructively altered. Startup migrations were exercised repeatedly against consistent private copies of the production database. Integrity and foreign-key checks pass.

## 9. Files changed

The deployment manifest below is relative to `/opt/play`. It records whether each file existed before this upgrade for rollback. Original GhaffiLand paths are excluded.

| File | Change |
| --- | --- |
| `public/2048-remix/index.html` | Added |
| `public/achievements/index.html` | Added |
| `public/admin/index.html` | Added |
| `public/arcade-manifest.json` | Added |
| `public/arcade-sw.js` | Added |
| `public/assets/arcade-achievements.js` | Added |
| `public/assets/arcade-admin.js` | Added |
| `public/assets/arcade-api.js` | Added |
| `public/assets/arcade-art.js` | Added |
| `public/assets/arcade-challenges.js` | Added |
| `public/assets/arcade-engine.js` | Added |
| `public/assets/arcade-game.js` | Added |
| `public/assets/arcade-home.js` | Added |
| `public/assets/arcade-icon-180.png` | Added |
| `public/assets/arcade-icon-192.png` | Added |
| `public/assets/arcade-icon-512.png` | Added |
| `public/assets/arcade-icon.svg` | Added |
| `public/assets/arcade-legacy.js` | Added |
| `public/assets/arcade-multiplayer.js` | Added |
| `public/assets/arcade-passport.js` | Added |
| `public/assets/arcade-profile.js` | Added |
| `public/assets/arcade-ranking.js` | Added |
| `public/assets/arcade-v2.css` | Added |
| `public/challenges/index.html` | Added |
| `public/color-rush/index.html` | Added |
| `public/fruit-merge/index.html` | Added |
| `public/hoof-hustle/index.html` | Updated |
| `public/index.html` | Updated |
| `public/leaderboard/index.html` | Updated |
| `public/memory-flip/index.html` | Added |
| `public/multiplayer/index.html` | Added |
| `public/octo-ascent/index.html` | Updated |
| `public/offline.html` | Added |
| `public/orbit-run/index.html` | Updated |
| `public/passport/index.html` | Added |
| `public/pixel-runner/index.html` | Added |
| `public/profile/index.html` | Added |
| `public/reaction-test/index.html` | Added |
| `public/skyhop/index.html` | Updated |
| `public/snake/index.html` | Updated |
| `public/tower-stack/index.html` | Added |
| `public/tribeworld/index.html` | Updated |
| `public/typing-sprint/index.html` | Added |
| `services/leaderboard/server.mjs` | Updated |
| `services/leaderboard/v2.mjs` | Added |

Additional tooling/documentation: root `package.json` and `package-lock.json`; the `.gitignore` staging exclusion; `scripts/build-v2.mjs`, `scripts/test-v2.mjs`, `scripts/rollback-v2.py`; tests under `tests/arcade-v2/`; this report and `docs/ARCADE_V2_BACKUP_PATH.txt`. Existing unrelated uncommitted edits were not reverted.

## 10. Tests passed and failed

- `npm run typecheck`: TypeScript `checkJs` verifies the shared deterministic engine. This is the explicit type-checking scope; the complete existing application has not been converted to TypeScript.
- `npm run build`: syntax-checks production JavaScript/backend modules, validates the manifest JSON, and creates a SHA-256 static build manifest. Static hosting requires no frontend bundler. GhaffiLand is excluded from this build.
- `npm test`: native Node unit/API tests plus Playwright browser suites against a **private online SQLite backup**, using loopback-only test services. The harness restarts between suites, exercising migration idempotence while preserving pre-existing score rows.
- Unit/API coverage includes all eight engines and score submissions; account registration/login/logout, guest promotion and separation; profile privacy; favorites; all ranking periods; legacy scoring and XP; replay ownership/duplication/future timestamps; administrative authorization and suspensions; reversible moderation; matching passport/global rank tie-breaks; daily challenge event completion; daily XP ceiling; per-IP limiting; expired tournament rewards and duplicate prevention; asynchronous challenges; and all four room games.
- Browser coverage: all eight games render, start, pause, resume, and accept gameplay input; search/favorites; PNG download; two-browser touch multiplayer; reconnection and turn synchronization; admin rejection/authorization; six existing game canvases; and overflow checks at 375, 390, 430, 768, 1024, and 1440 px.
- Public HTTPS verification covers all 23 page routes, JavaScript MIME types, arcade/TribeWorld health, mobile rendering, all 28 public GhaffiLand content hashes, service-worker control, offline landing, and offline Memory Flip gameplay.

Earlier QA findings were corrected: the initial room-creation budget was adjusted for rapid game switching; the combined test harness exhausted a shared IP request budget, so suites now isolate rate state and simulated users use separate reserved test IPs; and browser caching initially prevented the offline landing fallback, corrected by a network-only home request in the service worker. Final pass counts and captures are recorded in the verification appendix. No failed check is presented as a pass.

## 11. Deployment verification

Backend modules/assets were installed before entry pages; files were replaced atomically. Only the existing `febro-arcade-api` PM2 service was restarted. Nginx configuration, environment variables, TribeWorld service, and unrelated processes were not changed. A readiness probe immediately following PM2 restart briefly preceded listener readiness; retry confirmed service health before frontend installation.

Local API HTTP and public HTTPS checks pass. Nginx continues redirecting plain HTTP to HTTPS. New frontend modules use `.js`, compatible with the existing JavaScript MIME mapping. Production logs contain the existing Node SQLite experimental warning, with no new application error observed during final verification. Test listeners are bound to localhost and stopped after the suite.

The PWA caches only the eight new compatible games and their shared assets, plus a privacy-safe offline landing page. It bypasses GhaffiLand, existing games, all APIs, and profile/account pages. The production test verifies actual offline gameplay without writing a fake score.

Administrator access: `/admin/`. The bearer credential is stored only in `/opt/play/storage/leaderboard/admin-token`, mode 0600; an operator with server access can read it locally. It is not embedded in frontend code, committed, printed in this report, or sent to a third party. `ARCADE_ADMIN_TOKEN`, if explicitly configured, takes precedence. Token rotation requires restarting the arcade API.

## 12. Existing data preservation

Post-deployment comparison checks **every column of every original player, session, run, and personal-record row** against the initial consistent snapshot. All original 14 players, 29 sessions, 12 runs, and 11 records are intact. Production still has exactly 12 scored runs and 11 personal records after verification; QA did not create leaderboard scores. New guest visits from public verification can increase the player count. TribeWorld account/session/save rows are unchanged. SQLite integrity is `ok` and foreign-key checks return no errors.

The six original game scripts are byte-identical to the source backup, preserving all existing gameplay implementations, including the owner's pre-existing changes.

## 13. GhaffiLand preservation

All **93** recorded source/deployed/preview file hashes match the baseline. Every one of the **28 public files** also matches when fetched over public HTTPS. The existing homepage card markup and `/GhaffiLand/` link are retained; no GhaffiLand source, route, asset, database, gameplay, authentication, build, or tracking integration was changed. Its source is not rebuilt. The existing preview artwork is unchanged. The service worker does not intercept GhaffiLand requests.

## 14. Backup and rollback

The exact backup directory is recorded in `docs/ARCADE_V2_BACKUP_PATH.txt`. It contains the timestamped source archive (including uncommitted work), consistent backups of both SQLite databases, the pre-deployment arcade database snapshot, baseline counts/GhaffiLand hashes, and the deployment manifest. An additional copy of the original Nginx vhost is held in the private staging directory; Nginx was not changed.

To roll back application code while preserving **all current player data**:

```bash
cd /opt/play
sudo python3 scripts/rollback-v2.py
curl --retry 10 --retry-connrefused --retry-delay 1 --fail http://127.0.0.1:3488/api/leaderboard/health
curl --fail --head https://play.febro.id/
```

The script restores only changed, previously existing application files from the archive; moves newly introduced files into a timestamped quarantine under the backup; restarts only the arcade API as its existing Ubuntu PM2 owner; and leaves every database and every GhaffiLand path untouched. Additive tables can remain when running the old backend. Do **not** restore an old SQLite snapshot as routine rollback: that would discard newer player data. Database restoration is reserved for a separately assessed integrity incident, with a fresh current backup and explicit reconciliation. Production database restoration was not performed or tested destructively.

The rollback script was syntax-checked and its archive/manifest inputs verified; an actual production rollback was not triggered because final health verification succeeded.

## 15. Remaining limitations and operating boundaries

- Febro Space SSO is unavailable until an actual provider contract and credentials are supplied; no speculative integration is exposed. TribeWorld accounts are intentionally not auto-linked.
- Username/password accounts have no email/password recovery workflow. Passwords are hashed securely; recovery would require an explicit, verified ownership workflow.
- The XP ceiling can prevent additional reward credit on a heavily played day, including achievement/challenge/tournament rewards. Progress/completion remains recorded; skipped reward amounts are not deferred to a later day.
- Fruit Merge is the fully playable column/grid merge variant described above, rather than a physics-circle simulation. Trivia currently contains eight authored questions.
- Daily and weekly boundaries/rotation use UTC. Ranking period filters are rolling windows. Rank movement needs a prior daily snapshot and therefore starts without historical movement values.
- The whole legacy application is not statically typed. Shared-engine type checking, syntax/build checks, targeted unit/integration tests, and browser regressions provide the recorded coverage.
- Physical iPhone/Safari installation, hardware sound/fullscreen/native-share behavior, long-duration soak testing, large concurrent-load testing, and a real calendar-week rollover were not exercised on physical devices or elapsed production time. Browser/device-width emulation and isolated expired-tournament settlement were tested. Existing-game verification covers routes/rendering and unchanged mechanics scripts, not exhaustive playthroughs of every world or sandbox interaction.
- Replay validation and basic legacy plausibility checks do not eliminate automation. No claim of bot-proof competitive integrity or exhaustive production certification is made.

## Verification appendix

Final public verification: **2026-10-25T10:17:30.072Z**.

| Check | Final result |
| --- | --- |
| Production static build | 75 public files validated; protected GhaffiLand tree excluded |
| Shared-engine type check | Pass |
| Native unit/API tests | 32 passed, 0 failed |
| New-game browser controls | 8/8 passed |
| Two-browser touch multiplayer | 4/4 passed |
| Responsive checks | 96 new-page and 36 existing-game viewport checks passed |
| Browser JavaScript exceptions | 0 in recorded suites |
| Public page routes | 23/23 HTTP 200 |
| Local API / local Nginx HTTPS | HTTP 200 / HTTP 200 |
| Local HTTP redirect | HTTP 301 to HTTPS |
| Offline PWA menu and Memory Flip | Pass on public HTTPS |
| Public GhaffiLand content hashes | 28 matched |
| Protected source/deployed/preview hashes | 93 matched |
| Original data | 14 players, 29 sessions, 12 runs, 11 records retained unchanged |
| Current scored production runs / bests | 12 / 11 |
| Database integrity / foreign keys | ok / zero errors |
| Nginx configuration comparison | Byte-identical to pre-upgrade copy |
| Temporary test ports after suite | Stopped; production APIs remain loopback-only |

Verification artifacts are retained in `docs/arcade-v2-qa/`: `final-test.log`, `browser-results.json`, `multiplayer-browser-results.json`, `production-results.json`, `preservation-results.json`, `production-home-mobile.png`, and `static-build-manifest.json`.

Re-run checks with `npm run build`, `npm run typecheck`, `npm test`, `npm run verify:production`, and `npm run verify:preservation`. The preservation check compares original rows; after real players legitimately update an original nickname or personal best, those differences require interpretation rather than treating them automatically as data loss.

