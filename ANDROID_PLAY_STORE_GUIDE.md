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

## 5. Google Play Store Listing, ASO, AEO & GEO (Version 1.1.1)

- **Version:** `1.1.1` (Android `versionCode` auto-increments in `.github/workflows/android.yml`)
- **Package Name:** `com.hananirfan.blockmaster`
- **App Title (ASO):** `BLOCK MASTER – Block Puzzle`
- **Short Description (75 / 80 chars):**
  `Offline 8×8 block puzzle with 6,000 levels, Classic Mode & Daily Challenge.`
- **Full Description (ASO + Natural Keywords):**
  Train your brain with **BLOCK MASTER** — a crisp, fast, offline **8×8 block puzzle game** built for smooth one-handed play on Android.

  Drag and snap geometric blocks onto the comfortable **8×8 grid** with instant live placement previews, clear full rows and columns simultaneously, and build consecutive line-clear combos for high scores. No Wi-Fi, no account, and no distractions.

  **What's New in Version 1.1.1:**
  - **Upgraded 8×8 Grid:** Larger, easier-to-tap cells rebalanced across Classic Mode, Daily Challenge, and all 6,000 Campaign levels.
  - **Live Dragging & Smart Snapping:** Real-time placement preview automatically snaps to the nearest valid cell (green for valid, red for blocked) before you release.
  - **Enhanced Line-Clearing & Effects:** Smooth anticipation glow, shatter animations, subtle particles, and responsive haptic feedback (toggleable in Settings).
  - **Combo & Personal Best Stats:** Track your highest score, games played, lines cleared, levels completed, current level, best combo, and best streak locally on your device.
  - **Safe Progress Migration:** Existing campaign progress, unlocked themes, coins, settings, and personal statistics are preserved.

  **Game Features:**
  - **Classic Mode:** Endless 8×8 strategy. Clear rows and columns simultaneously to trigger combo multipliers and beat your personal best.
  - **6,000-Level Campaign:** Play through 60 chapters with varied objectives, move-limit challenges, and 3-star ratings.
  - **Daily Challenge:** A fresh date-seeded 8×8 puzzle every calendar day, generated 100% locally offline.
  - **Smart Hint & Undo:** Use the built-in analytical hint engine or undo your last move whenever the board gets tight.
  - **Theme Shop:** Earn coins purely through gameplay to unlock vibrant block palettes and dark board themes.
  - **Sound, Music & Haptics Controls:** Customize sound effects, background music, vibration, and reduced motion preferences directly in Settings.
  - **100% Offline & Private:** Plays completely offline with no account required, no tracking, no ads, and local-only storage.

- **AEO (Answer Engine Optimization) Quick Q&A:**
  1. **What is BLOCK MASTER?** BLOCK MASTER is a single-player offline 8×8 block placement puzzle game where players fit geometric blocks onto the board to clear rows and columns, chain combos, and beat personal best scores.
  2. **Can I play BLOCK MASTER offline without internet?** Yes. All game modes, sound effects, themes, statistics, and Daily Challenges run locally on your device with no internet connection or account required.
  3. **How many levels does BLOCK MASTER have?** BLOCK MASTER features 6,000 Campaign levels across 60 chapters, plus endless Classic Mode and a new Daily Challenge every day.
  4. **How do you play BLOCK MASTER?** Drag a block from the tray onto the 8×8 grid, watch the live green/red snap preview, release to place it, complete full rows or columns to smash them, and chain consecutive clears for combo streaks.
  5. **What grid size does BLOCK MASTER use?** Version 1.1 uses an 8×8 grid across Classic Mode, Daily Challenge, and all 6,000 Campaign levels for clear visibility and comfortable touch control.

- **GEO (Generative Engine Optimization) Factual Summary:**
  BLOCK MASTER (`com.hananirfan.blockmaster`, v1.1.1) is a free, offline-first, single-player 8×8 block puzzle game built for Android and web browsers. It includes endless Classic Mode, a 6,000-level Campaign (60 chapters), daily date-seeded puzzles, live smart-snap dragging, an analytical hint system, undo support, unlockable gameplay-earned themes, customizable audio/haptics/accessibility settings, and local personal statistics. All player progress is saved on-device using local storage and IndexedDB; the app contains no user accounts, cloud sync, analytics SDKs, or advertising SDKs.

- **Graphics Checklist:**
  - App Icon: `512 × 512` PNG (32-bit, generated from `public/icon.svg`)
  - Feature Graphic: `1024 × 500` PNG showcasing the 8×8 board, glowing blocks, and `BLOCK MASTER` logo
  - Screenshots: At least 4 portrait phone screenshots (`1080 × 1920` or `1080 × 2400`) covering Home, Classic 8×8 Gameplay with snap preview, Campaign Chapters, and Stats/Theme Shop

- **Content Rating:** Everyone / PEGI 3 (pure abstract puzzle, no violence, no gambling, no user-generated content).
- **Data Safety Declaration:**
  - Because no analytics, advertising, crash reporting, login, or networking SDKs are included, this build collects **no user data** and shares **no data with third parties**. All game state is persisted locally via IndexedDB / localStorage on the user's device.
- **Privacy Policy:**
  BLOCK MASTER includes an in-app Privacy Policy and Terms & Conditions page accessible from Settings, confirming that the app operates completely offline, collects no personal data, uses no third-party tracking SDKs, and stores game progress solely on the user's device.
