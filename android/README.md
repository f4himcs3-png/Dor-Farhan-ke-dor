# দৌড় ফারহান দৌড় (Dor farhan ke dor) — Capacitor Android Release Guide

This web app is pre-configured with `base: './'` in `vite.config.ts` and `webDir: "dist"` in `capacitor.config.json` so all JS, CSS, procedural textures, optional models, and the 6 offline Bangla voice clips (`./assets/aistudio/*.wav`) load offline inside the Android WebView.

## 1. Build & Sync Web Assets

First time only (if the `android/` native Gradle project has not been generated yet):

```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
```

Every time you update the game before building a release:

```bash
npm run build && npx cap sync android
```

Confirm after `npm run build` that `dist/index.html` uses `./assets/...` relative paths and that `dist/assets/aistudio/` contains all 6 voice clips:
- `ammu_start.mp3_be5faab0.wav`
- `ammu_close.mp3_b292f5a3.wav`
- `ammu_caught.mp3_452bfc18.wav`
- `farhan_start.mp3_8035c31c.wav`
- `farhan_stumble.mp3_3b333fb0.wav`
- `farhan_caught.mp3_012fec45.wav`

## 2. Build Signed APK / AAB in Android Studio

Open the Android project:

```bash
npx cap open android
```

1. In Android Studio, choose **Build → Generate Signed App Bundle / APK...**
2. Select either:
   - **Android App Bundle** (for Google Play upload) → outputs `android/app/release/app-release.aab`
   - **APK** (for direct sideloading/testing) → outputs `android/app/release/app-release.apk`
3. Select your existing upload keystore or create a new one, pick your key alias, and choose the `release` build variant.
4. Click **Create** and wait for Gradle to finish.

## 3. Keep Signing Secrets Out of Git & Exports

- **Never commit or share** `*.jks`, `*.keystore`, or `key.properties` files (they are already listed in `.gitignore`).
- Store a secure offline backup of your upload keystore and passwords; losing them prevents updating an existing Play Store listing.
- Before exporting or archiving the project folder, double-check that `android/key.properties` and any `*.jks` / `*.keystore` files are excluded.

## 4. Offline & Runtime Verification Notes

- **Offline audio & assets**: All 6 voice clips are fetched via relative `./assets/aistudio/...` URLs from `dist/assets/aistudio/` with synthesized Web Audio fallbacks if decoding fails.
- **AudioContext resume**: `sound.unlock()` runs on the first touch/tap, button press, or key press; `sound.resumeIfNeeded()` recovers cleanly from `suspended`/`interrupted` states when returning from the background.
- **Persistence**: Best Score (`ghat_runner_best_score_v1`) and Sound On/Off (`ghat_runner_muted_v1`) persist in `localStorage` across app restarts.
