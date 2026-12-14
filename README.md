# DayPilot — Personal & Office Management Dashboard

DayPilot is an offline-first Android-ready dashboard for home chores, Postal Division office work, meals, groceries, important tasks, reminders, a daily timetable and weekly performance review.

## Data and privacy
- All tasks, meal plans and groceries are stored locally in IndexedDB on the device.
- The Android build uses a Capacitor WebView. Its IndexedDB is local to the installed app; it does not sync to GitHub or a cloud database.
- GitHub is used only to store source code and run the Android build workflow. Your task records are not uploaded to GitHub.
- Export JSON backups regularly. Clearing app storage or uninstalling the Android app may erase local records. The APK is not a backup service.

## Dashboard modules
- Task lists for home, office, food and important work.
- Ready-made templates for common personal tasks and Postal Division administration.
- Estimated task duration, due date/time, priority and reminders.
- Daily timetable with a priority-based automatic suggested schedule.
- Weekly report showing tasks created, completed, pending and completion rate, plus category totals.
- Meal planning, grocery list and JSON backup/restore.

## Build an Android APK using GitHub
1. Create a new GitHub repository, for example `daypilot-manager`.
2. Upload the complete contents of this project to the repository root. Keep the `.github/workflows/android-apk.yml` file and its folders; enable viewing hidden files when uploading, or use GitHub's web editor to create the workflow file.
3. Open the repository's **Actions** tab and select **Build DayPilot Android APK**.
4. Select **Run workflow**. A push to `main` that changes app files also starts a build automatically.
5. When the workflow finishes successfully, open the run and download the **DayPilot-Android-APK** artifact.
6. Extract the downloaded ZIP and install `app-debug.apk` on your Android phone. Android may ask you to allow installation from that source.

## GitHub Pages (optional web version)
Publish `index.html`, `manifest.json` and `sw.js` from the repository root using Settings → Pages → Deploy from a branch → `main` → `/ (root)`.

## Important limitations
- Automatic scheduling is a suggested timetable, not a calendar integration. It orders eligible tasks by priority and due date and uses each task's estimated duration.
- The current reminder engine is best-effort while the app is open or resumed. Android may suspend WebView timers when the app is closed or in the background. Exact-time background alarms require adding a native Android alarm/notification integration.
- The weekly report uses task creation and completion timestamps recorded by the app. Imported legacy tasks without timestamps are assigned a fallback creation timestamp during import.

## Local development
Requires Node.js 20 and Java 17 for Android builds.

```bash
npm install
npm run build:android
cd android
./gradlew assembleDebug
```

The debug APK is generated at `android/app/build/outputs/apk/debug/app-debug.apk`.


## Native Android alarms (APK)

The Android build uses `@capacitor/local-notifications` to schedule reminders with Android's native notification/alarm service. The web/PWA build continues to use browser notifications while the page is active.

### Android permissions

- Allow DayPilot notifications when Android prompts (Android 13+).
- Allow **Alarms & reminders / exact alarms** when prompted. On Android 12+ this allows scheduled reminders to be delivered at the selected time.
- DayPilot creates a `daypilot-reminders` notification channel with the system's default notification sound and vibration. You can adjust channel sound/vibration in Android App info > Notifications.
- The build script adds `SCHEDULE_EXACT_ALARM` to the generated Android manifest. The Capacitor Local Notifications plugin supplies its native receivers, including reboot handling, when synced.

### Reminder behavior

- A task reminder is scheduled when the task is saved. Editing, completing, deleting, or importing tasks refreshes the native schedule.
- Future reminders are restored from the phone's IndexedDB when DayPilot starts. The plugin's Android boot receiver restores scheduled alarms after device restart.
- The **Test alert** control schedules a native test notification about 15 seconds later.
- `allowWhileIdle` is enabled to improve delivery during Doze. Android limits these alarms to roughly one per 9 minutes per app while idle, and OEM battery controls may still delay them.
- These are native scheduled notifications with the phone's notification-channel sound and vibration, not a full-screen alarm-clock interface or a continuously looping ringtone.
- If the user revokes exact-alarm access, Android can remove exact scheduled alarms. Re-enable it in Android settings and reopen DayPilot to reschedule.

### Build

The GitHub Actions workflow builds the APK from the repository. `npm run build:android` installs the Capacitor Android platform, patches the manifest, and syncs the native plugin. Do not commit generated `android/` or `node_modules/` folders; the workflow creates them during CI.

Native alarms are device-local. No cloud service or server is used.
