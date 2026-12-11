#!/usr/bin/env bash
# Publish a GhaffiLand release on the Febro VPS.
#   ./publish-update.sh "note 1" "note 2"         web release: the site, plus an in-app update for the Android app (no reinstall)
#   ./publish-update.sh --apk "note 1" "note 2"   also build and publish a new APK (only when the Android part changed)
# Before running: raise WEB_VERSION in src/version.ts (and versionCode/versionName in android/app/build.gradle for --apk).
set -euo pipefail
cd "$(dirname "$0")"
export PATH=/opt/febro-one/runtime/node/bin:$PATH
APK=0; [ "${1:-}" = "--apk" ] && { APK=1; shift; }
L=/opt/play/public/GhaffiLand; TMP=/opt/play/workspace/tmp/release; mkdir -p "$TMP"
WEB=$(grep -oP "WEB_VERSION = '\K[0-9.]+" src/version.ts); MIN=$(grep -oP "MIN_NATIVE = \K[0-9]+" src/version.ts)
CODE=$(grep -oP "versionCode \K[0-9]+" android/app/build.gradle); NAME=$(grep -oP 'versionName "\K[0-9.]+' android/app/build.gradle)
echo "web $WEB (needs app $MIN) · app $NAME ($CODE) · apk=$APK"
npx tsc --noEmit -p . && npx vitest run >/dev/null
if [ $APK = 1 ]; then ./build-apk.sh; fi
rm -rf dist && npx vite build >/dev/null
TS=$(date +%Y%m%d-%H%M%S); sudo mkdir -p /opt/play/backups/pre-release-$WEB-$TS && sudo cp -a $L/index.html $L/sw.js $L/app.json $L/assets /opt/play/backups/pre-release-$WEB-$TS/
# 1) the web site
OLD=$(ls $L/assets | grep -E "^(index-[A-Za-z0-9_-]{8}\.(js|css)|SkyhopGame-.*\.js)$" | grep -v -E "index-(DwKxGPHT|QZjOKTMI)" || true)
for f in dist/assets/index-*.js dist/assets/index-*.css dist/assets/SkyhopGame-*.js dist/assets/classic-songs-v04.*; do sudo install -o root -g root -m 644 "$f" $L/assets/; done
sudo install -o root -g root -m 644 dist/sw.js $L/sw.js
sed 's#</body>#<script src="/assets/player-name.js?v=16" defer></script></body>#' dist/index.html > $TMP/index.html && sudo install -o root -g root -m 644 $TMP/index.html $L/index.html
NEW=$(ls dist/assets | grep -E '^(index|Skyhop)'); for f in $OLD; do echo "$NEW" | grep -qx "$f" || sudo rm -f "$L/assets/$f"; done
# 2) the in-app update: the same build as a zip (no service worker inside the app)
sudo mkdir -p $L/download
python3 - "$TMP/web-$WEB.zip" <<'PY'
import os, sys, zipfile
out = sys.argv[1]
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    for root, _, files in os.walk('dist'):
        for f in files:
            p = os.path.join(root, f); rel = os.path.relpath(p, 'dist')
            if rel != 'sw.js': z.write(p, rel)
PY
sudo install -o root -g root -m 644 $TMP/web-$WEB.zip $L/download/web-$WEB.zip
if [ $APK = 1 ]; then sudo install -o root -g root -m 644 android/app/build/outputs/apk/release/app-release.apk $L/download/GhaffiLand-$NAME.apk; fi
# 3) app.json, read by the app's "Cek update" button
python3 - "$L" "$WEB" "$MIN" "$CODE" "$NAME" "$TMP/app.json" "$@" <<'PY'
import hashlib, json, os, sys, datetime
L, web, minn, code, name, out, *notes = sys.argv[1:]
sha = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()
old = json.load(open(os.path.join(L, 'app.json')))
apk = f'download/GhaffiLand-{name}.apk'
if not os.path.exists(os.path.join(L, apk)): apk, name, code = old['apk'], old['version'], old['versionCode']
z = f'download/web-{web}.zip'
d = {'version': name, 'versionCode': int(code), 'apk': apk, 'size': os.path.getsize(os.path.join(L, apk)), 'sha256': sha(os.path.join(L, apk)),
     'date': datetime.date.today().isoformat(), 'minAndroid': '8.0', 'notes': notes or old.get('notes', []),
     'web': {'version': web, 'zip': z, 'sha256': sha(os.path.join(L, z)), 'size': os.path.getsize(os.path.join(L, z)), 'minNative': int(minn)}}
json.dump(d, open(out, 'w'), ensure_ascii=False, indent=1)
PY
sudo install -o root -g root -m 644 $TMP/app.json $L/app.json
# keep the current APK and the newest three web bundles
cd $L/download && ls -t web-*.zip 2>/dev/null | tail -n +4 | xargs -r sudo rm -f; CUR=$(python3 -c "import json;print(json.load(open('$L/app.json'))['apk'].split('/')[-1])"); ls GhaffiLand-*.apk | grep -vx "$CUR" | xargs -r sudo rm -f
echo "published: web $WEB$( [ $APK = 1 ] && echo " + APK $NAME")"; cat $L/app.json | head -c 400; echo
