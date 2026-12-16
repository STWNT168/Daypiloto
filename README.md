# DayPilot

DayPilot is an offline-first personal and office task dashboard that can be packaged as an Android app with Capacitor. It extends the existing web application: tasks, meals, groceries and their IndexedDB records remain local to the browser or installed app. There is no account, cloud database or task-data upload.

## Current features

- Home, office, food and important task lists; task priority, due date/time, estimated duration, notes, repeat label and completion state.
- Live clock, day greeting, overdue/pending summaries, daily completion progress, theme toggle and responsive layout.
- Daily timetable suggestions with editable planning date/hours, priority ordering, fixed/time-locked tasks, overlap warnings, unscheduled-task reporting and confirmation before saving suggestions. Split tasks are preview-only because a task stores one scheduled start time.
- Meal planner and grocery checklist.
- Weekly and monthly reports calculated from task timestamps, category totals, daily completion chart and CSV export.
- JSON backup and restore, task CSV export and confirmed local-data reset.
- Capacitor Local Notifications for Android reminders, with notification/exact-alarm permission prompts and a test alert.

The timetable engine is deterministic and local (`scheduler.js`). It never edits existing commitments while generating a preview. Applying suggestions writes only the proposed task time/date after confirmation.

## Architecture and local data

- `index.html` contains the existing user interface and app logic.
- `scheduler.js` is the pure scheduling engine, also exercised by Node's built-in test runner.
- IndexedDB database `DayPilotDB` uses schema version 2 and stores `tasks`, `meals`, `groceries` and `settings`. New task properties are additive; existing records are read without a destructive migration.
- Capacitor packages the web assets from `www/`. Native notification settings and scheduled alarms are handled by `@capacitor/local-notifications`; task records remain in the WebView's local IndexedDB.
- `sw.js` caches the web app for offline PWA use. No remote API is required by the app.

Export a JSON backup before reinstalling, clearing Android app storage, or changing devices. Android app data can be removed by uninstalling the app or clearing its storage. Restores replace current tasks, meals and groceries only after a confirmation prompt. Imports are size-limited and validate task records before writing.

## Development

Requirements: Node.js 22, Java 17 and Android SDK/command-line tools for APK builds.

```sh
npm ci
npm test
npm run build:web
```

Serve the repository root with a local static HTTP server to run the PWA; IndexedDB and service-worker behavior are not available from every `file://` context.

## Build Android locally

```sh
npm ci
npm test
npm run build:android
cd android
./gradlew assembleDebug
```

`build:android` prepares web assets, creates the Capacitor Android platform if it does not exist, applies the exact-alarm/boot permissions and syncs plugins. The debug APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`. Generated `www/`, `android/` and Gradle outputs are ignored by Git.

If you already have a generated Android project, use `npm run build:web`, `npx cap sync android`, and `node scripts/patch-android.js` rather than running `cap add` again.

## GitHub Actions APK

`.github/workflows/android-apk.yml` runs tests, prepares and syncs Capacitor, builds `assembleDebug`, and uploads `app-debug.apk` as the `DayPilot-Android-APK` artifact. Trigger it with **Actions → Build DayPilot Android APK → Run workflow**, or push matching source changes to `main`. Download the artifact ZIP from the completed workflow run, extract it, and install the APK. Android may require enabling “Install unknown apps” for the app used to open it.

### Optional release signing

The checked-in workflow intentionally builds an unsigned-for-release debug APK; do not commit a keystore or signing credentials. For a signed release build:

1. Generate a private Android upload keystore locally and keep a protected backup. Base64-encode the keystore and add repository Actions secrets named `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD`.
2. In a release workflow job, decode the keystore to a temporary runner path (for example `$RUNNER_TEMP/daypilot-upload.jks`), pass the path and passwords to Gradle as environment variables, and configure the generated Android app's `signingConfigs.release` from those environment variables. Never print secret values or upload the keystore as an artifact.
3. Build `assembleRelease` only after confirming the signing configuration and secret access in a protected branch/environment. Remove the temporary keystore in an `if: always()` cleanup step.

Secret names and values are not configured in this repository, and the workflow does not currently produce a signed release APK.

## Android reminders and limitations

- Allow DayPilot notifications on Android 13+ and allow **Alarms & reminders** / exact alarms on Android versions that expose this setting. The app can request these permissions and shows native reminder status.
- Android notification channel sound and vibration are controlled in Android's app-notification settings. Exact alarms may be restricted by Android/OEM policy and battery optimization.
- The app uses Capacitor Local Notifications. Scheduled notifications are device-local; opening the app synchronizes pending task reminders from IndexedDB. Do not rely on delivery if the user force-stops the app, disables notifications, revokes exact-alarm access, clears app storage or the OS/OEM restricts background execution. Reopen DayPilot after permission or timezone changes to refresh its schedule.
- The current task repeat field is a descriptive label, not a recurrence generator. Reminders use a single configured date/time per task. Browser/PWA alerts are best-effort while the page is active.

## Known scope

This repository is a small, single-page offline dashboard, not yet the complete personal operating system described in the product brief. It does not currently include custom office workflows, native file attachments, dependency-aware/recurring task generation, a full calendar with drag-and-drop, habit/goal tracking, nutrition estimates, multiple reminders per task, a full Android alarm/receiver implementation maintained by this app, or comprehensive historical analytics. The reports can only calculate from task records and timestamps currently stored locally; they do not infer missing history or planned-versus-actual time.
