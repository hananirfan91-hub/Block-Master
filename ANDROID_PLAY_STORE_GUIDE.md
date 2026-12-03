# BLOCK MASTER — Android Build & Google Play Store Guide

- **App Name:** BLOCK MASTER
- **Tagline:** Fit the Blocks. Clear the Board. Beat Your Best!
- **Application ID / Package Name:** `com.hananirfan.blockmaster`
- **Category:** Game > Puzzle
- **Orientation:** Portrait

---

## 1. Prerequisites for Android Packaging

- **Node.js:** `>= 24.0.0` (required by `@capacitor/cli` v9)
- **Java JDK:** JDK 17 or JDK 21
- **Android Studio:** Latest stable release with Android SDK Platform 34/35 and Android SDK Build-Tools installed

---

## 2. Build & Sync Commands

Run these commands locally in the project root:

```bash
npm install
npm run build
npx cap add android
npx cap sync android
npx cap open android
```

> **Note:** In this hosted build sandbox, Node.js is v22.23.5 so the `@capacitor/cli` v9 binary cannot execute `npx cap add android` here; the web bundle (`npm run build`), TypeScript check (`npm run lint`), engine tests, and all 6,000-level validations pass cleanly. Run the `npx cap` commands on your local machine with Node 24+ and Android Studio installed.

---

## 3. Android Studio Configuration Checklist

1. **Lock Portrait Orientation** in `android/app/src/main/AndroidManifest.xml`:
   Add `android:screenOrientation="portrait"` to the `<activity>` tag for `MainActivity`.
2. **Permissions (`AndroidManifest.xml`)**:
   - Keep only minimal permissions (`VIBRATE` if used by haptics).
   - Remove `INTERNET` permission if building a strictly air-gapped offline release (Capacitor serves local bundled assets from `assets/public` via `WebViewAssetLoader`).
   - Do **not** add location, camera, microphone, storage, contacts, or advertising ID permissions.
3. **Adaptive Launcher Icon & Splash**:
   - Use `public/icon.svg` (or export 1024×1024 / 512×512 PNG from it) in Android Studio's **Image Asset Studio** (`res/mipmap-*`) with background `#0b0e2e`.
   - Keep splash background `#0b0e2e` matching `capacitor.config.ts`.
4. **Target SDK**:
   - Set `compileSdkVersion` and `targetSdkVersion` to `35` (or current Google Play requirement) in `android/variables.gradle`.

---

## 4. Generating Debug APK, Release APK, and Signed Release AAB

### A. Debug APK (Local Device Testing)
In Android Studio: **Build > Build Bundle(s) / APK(s) > Build APK(s)**
Or via Gradle:
```bash
cd android
./gradlew assembleDebug
```
Output: `android/app/build/outputs/apk/debug/app-debug.apk`

### B. Signed Release APK & Release AAB (Google Play Console)
Never store keystore passwords or private keys in source code or git.
1. In Android Studio: **Build > Generate Signed Bundle / APK...**
2. Select **Android App Bundle** (for Google Play Console) or **APK** (for direct sideload testing).
3. Create or select a secure `.jks` release keystore stored outside the repository.
4. Select the `release` build variant and finish.
   - Signed AAB output: `android/app/build/outputs/bundle/release/app-release.aab`
   - Signed APK output: `android/app/build/outputs/apk/release/app-release.apk`

---

## 5. Google Play Store Listing & Compliance

- **App Title:** `BLOCK MASTER`
- **Short Description (<= 80 chars):**
  `Fit the blocks, clear lines, and conquer 6,000 offline puzzle levels!`
- **Full Description:**
  Train your brain with **BLOCK MASTER** — the crisp, tactile 10×10 block placement puzzle designed for smooth one-handed play anywhere, completely offline.

  **Features:**
  - **Classic Mode:** Endless 10×10 strategy. Clear rows and columns simultaneously for combo multipliers and beat your personal best.
  - **6,000-Level Campaign:** Progress across 60 themed chapters with handcrafted objectives, move-limit challenges, and 3-star ratings.
  - **Daily Challenge:** A fresh date-seeded puzzle every calendar day, generated 100% locally.
  - **Smart Hint & Undo:** Stuck on a tight board? Use the analytical hint engine or undo your last move.
  - **Theme Shop:** Earn coins purely through gameplay to unlock vibrant block palettes and cosmic board themes.
  - **100% Offline & Private:** No account required, no internet needed, no ads, and all progress stays safely on your device.

- **Graphics Checklist:**
  - App Icon: `512 × 512` PNG (32-bit, generated from `public/icon.svg`)
  - Feature Graphic: `1024 × 500` PNG showcasing the 10×10 board, glowing blocks, and `BLOCK MASTER` logo
  - Screenshots: At least 4 portrait phone screenshots (`1080 × 1920` or `1080 × 2400`) covering Home, Classic Gameplay, Campaign Chapters, and Theme Shop

- **Content Rating:** Everyone / PEGI 3 (pure abstract puzzle, no violence, no gambling, no user-generated content).
- **Data Safety Declaration:**
  - Because no analytics, advertising, crash reporting, login, or networking SDKs are included, this build collects **no user data** and shares **no data with third parties**. All game state is persisted locally via IndexedDB / localStorage on the user's device.
- **Privacy Policy:**
  Host a simple static privacy policy page stating clearly that BLOCK MASTER operates completely offline, does not collect personal data, does not use third-party tracking SDKs, and stores game progress solely on the user's device.
