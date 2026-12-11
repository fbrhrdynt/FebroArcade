# GhaffiLand v0.12.0: updates inside the app

- **Install this APK once more.** From here on, new versions come through **Menu Orang Tua → Update GhaffiLand → Cek update → Update sekarang**. The app downloads a small package (about 6 MB), checks its SHA-256, installs it into its own storage and reloads, with no reinstall. Progress, PIN and the voice pack are kept.
- The app also checks quietly about 12 seconds after start. A red dot on the parent button means an update is waiting.
- Only when the Android part itself changes (rare) does the same button download the new APK and open Android's installer from inside the app. Android asks once for permission to install.
- Safety: only files from play.febro.id/GhaffiLand are accepted, each is checked against the SHA-256 in app.json, the zip cannot write outside its folder, and installing a newer APK always starts again from the copy inside the APK.
- Release command: `./publish-update.sh "note" …` for a web plus in-app update, or `./publish-update.sh --apk "note" …` when native code changed. Raise `WEB_VERSION` in src/version.ts first. Raise `MIN_NATIVE` only when the web code needs a new native plugin.
- Android app v0.12.0 (versionCode 13).
