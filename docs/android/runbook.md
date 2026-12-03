# Play session runbook

Android spec §6. The plan was 26 to 28 October, with the closed test live by Thursday 29 October. That would have left 14 days of testing to 12 November and up to 7 days of production review before launch on 19 November.

**Status 31 October:** steps 1 to 8 are done. The closed test went live on 29 October at 14:02. PR 2 (Digital Asset Links) merged on 30 October, and the same day the app passed the phone check: it opens without a URL bar.

The 12th tester opted in on the morning of 31 October, so the 14-day clock started that day. 17 testers are on the list and at least 12 have opted in. Play only shows "12 or more", so the exact count above 12 is unknown. Play Console counts the 14 days so that the earliest date to apply for production access is 15 November (Console on 9 and 12 November). Access review takes up to 7 days, and the first production release is reviewed after that, so the Play listing is unlikely to be live on launch day. The site launches on 19 November as a PWA either way, and the Play listing follows when Google approves it.

**Status 19 November:** I applied for production access on 16 November at 10:09. Google answered on 18 November at 22:56 with "More testing required": the closed test has to run for 14 more days before I can apply again. The site went live as a PWA at midnight on 19 November as planned. Round 2 is described below.

**Status 2 December:** bundle 2 (`1.1.0`, version code `2`) has been on the closed track since 19 November. Bundle 3 (`1.2.0`, version code `3`) was built, checked on a phone and sent for review on the closed track on 2 December (New bundles below). By the evening of 2 December Play Console let me apply for production again: 12 or more of the 17 testers had been opted in for 14 days without a break. The store text, the Data safety notes, the feature graphic and the screenshots now describe the released game instead of the countdown. The feedback reminder planned for 26 November never went out: a new tester message replaces it before I apply.

| Day | Steps |
|---|---|
| Monday 26 | Testers, 1, 2, 3 |
| Day Google approves | 4, 5 |
| The day after | 6 (send for review) |

## Testers (from Monday 26 October)

- [ ] Send the tester message and collect at least 14 testers' Google account emails, the ones they use in Play on an Android phone. iPhone users can't count.
- [ ] Keep that list private: in my password manager or my own notes, then in Play Console's tester list. Never in this repo, a doc, an issue or an AI chat. It is other people's personal data.
- [ ] Late replies are fine: testers can be added to the list after the track goes live. The clock only counts days with 12 or more opted in.

## 1. Account checks

- [ ] Identity verification approved.
- [ ] Device check (Play Console app on an Android phone with Google services), if Play still asks.
- [ ] Phone verification (unlocks after identity).
- [ ] Identity still in review? Steps 2 and 3 don't need it. Then try Create app (step 4): if Play Console allows it, the forms in step 5 can be filled in while I wait.

## 2. Build the bundle in PWABuilder

Open https://www.pwabuilder.com, enter `https://rookdex.app`, choose Android, Google Play.

| Option | Value |
|---|---|
| Package ID | `app.rookdex` |
| App name | Rookdex |
| Launcher name | Rookdex |
| Display mode | Standalone |
| Status bar color | `#000000` |
| Splash color | `#000000` |
| Notification delegation | Off |
| Location delegation | Off |
| Google Play Billing | Off |
| Fallback | Custom Tabs |
| Signing key | Create new |

## 3. Keep the key safe

- [ ] PWABuilder generates this key on its own servers. With Play App Signing on, it is only the **upload** key: Google holds the key that signs what users install. If I ever suspect the upload key leaked, reset it in Play Console (Protected with Play, Play Store protection, Manage Play app signing) the same way as a lost one.
- [ ] Unzip the download **outside** the repo.
- [ ] Keystore and its passwords go into my password manager, plus one offline copy.
- [ ] Never paste the key, its passwords or `signing-key-info.txt` into a chat or an AI tool. `.gitignore` refuses them if they land in the repo by mistake.
- [ ] If the key is lost: Play App Signing lets me reset the upload key. Slow, not fatal.

## 4. Create the app

- [ ] Play Console, Create app: default language English (United States), App, Free.
- [ ] Play App Signing on (the default).
- [ ] Automatic protection: leave it on. It blocks installs that don't come from Play, so testers install through the opt-in link. It lives under Protected with Play (the shield icon in the left rail).

## 5. Fill in the forms

- [ ] Store listing and graphics from `listing.md`.
- [ ] Data safety from `data-safety.md`.
- [ ] Content rating from `content-rating.md`.
- [ ] Everything else from `app-content.md`.
- [ ] Finished forms leave the dashboard. To reopen one: Policy and programs (the pulse icon), App content, Actioned, Manage.

## 6. Closed testing

- [ ] Test and release, Closed testing: create a track, upload the `.aab`.
- [ ] Testers: an email list with every collected address (aim for 14 or 15, so one dropping out doesn't reset the 14-day clock).
- [ ] Send for review. While it is in review, the Test and release overview can still show "Closed testing: Get started". That card is stale. Clicking it makes a second track.
- [ ] When approved, share the opt-in link with every tester: the track's Testers tab, Copy link (the web one), which is `https://play.google.com/apps/testing/app.rookdex`. Not "Copy shareable link" on the app bundle page: that is internal app sharing, and those installs don't count toward the 12.
- [ ] Check the count of opted-in testers daily on the Dashboard: the clock only counts days with 12 or more. Play shows the count only, never who opted in, so a reminder goes to everyone.

## 7. Fingerprints for PR 2

- [ ] Protected with Play (the shield icon), expand Play Store protection, Manage Play app signing. The old App integrity page is now only a pointer to it.
- [ ] Copy the SHA-256 of the **app signing key** and of the **upload key**. Both are public values. The page's own Digital Asset Links JSON lists the app signing key only. The upload key is added on top (Android spec §7). The certificate zip also holds two hybrid (post-quantum) certificates: they are not needed in `assetlinks.json`.
- [ ] Take them from Play Console only, never from `signing-key-info.txt` (it also holds the passwords).
- [ ] Build PR 2 (plan Part 2) with them. Done: merged on 30 October.

## 8. Device check on a tester phone (after PR 2 deploys)

- [ ] The app opens without a URL bar.
- [ ] The install prompt stays hidden.
- [ ] The in-app back and forward buttons behave next to Android's own back gesture.

## Round 2 (19 November to the second application)

Google's email gives two possible reasons and does not say which one applied: testers were not engaged during the closed test, or testing best practices were not followed, "which may include gathering and acting on user feedback through updates to your app". The [guidance page](https://support.google.com/googleplay/android-developer/answer/14151465) gives no thresholds, so nothing here guarantees a pass. The steps below close the gaps the email names.

What Play could see in round 1 (my reading, not Google's):

- One bundle, version code 1 from 29 October, for the whole test. Search, the Dex, backup and the redesigns all shipped as web deploys, and a web deploy is not a release in Play.
- Feedback came by email and in person, so nothing landed on the Testing feedback page.
- My answers said no tester asked for a change, so the changes I listed were not tied to feedback.

### Check first

- [ ] Test and release, Closed testing: count the releases on the track.
- [ ] Ratings and reviews, Testing feedback: count the entries.
- [x] Dashboard: note the earliest date to apply again. On 2 December it showed 13 of the 14 days, so about 3 December.

### Testers

- [x] Send the round 2 message (sent 19 November). Three things to try: tick finds in the tracker and use the search, look something up in the Dex, make a backup in Settings. Two places for feedback: the private feedback field on Rookdex's page in the Play Store, and the report button in the app.
- [ ] Keep everyone opted in until production access is granted.
- Around 26 November: one reminder with one concrete question. Skipped: the tester message before I apply replaces it.

### Feedback log

- [ ] Keep a log outside this repo: date, channel (Play, email, in person), theme, what I did about it and the release it shipped in. No names.
- [ ] Read the Testing feedback page every few days and answer what comes in.
- [ ] Read the pre-launch report for every new bundle and fix what it flags.

### Bubblewrap setup (done 19 November)

I build the bundles with Bubblewrap on my own machine, so the keystore and both passwords never leave it.

- [x] `npm install -g @bubblewrap/cli` (1.27.0).
- [x] JDK 17, 64-bit: the Temurin 17 zip from Adoptium, unpacked to `~/.bubblewrap/jdk`. Bubblewrap accepts version 17 only. Its own installer fetches a 32-bit build on Windows, and the Gradle project it generates asks for a 1536 MB heap, so I skipped it. The system Java is untouched.
- [x] Android SDK in `~/.bubblewrap/android_sdk`: command-line tools, platform-tools, platforms and build-tools 36.1.0 (`sdkmanager --install "build-tools;36.1.0"`). Bubblewrap only accepts an SDK folder that has `tools` or `bin` at its root, so I added an empty `tools` folder.
- The SDK must not live under `AppData\Local`. It was first installed there from a session inside the Claude desktop app, and Windows keeps folders created that way in the app's own private copy of `AppData\Local`. A normal terminal saw no SDK, and the build stopped with "The provided androidSdk isn't correct".
- [x] `~/.bubblewrap/config.json` holds `jdkPath` and `androidSdkPath`. With both filled in, Bubblewrap asks nothing on first run.
- [x] `bubblewrap doctor` confirms both paths. A test project generated from the live manifest built an unsigned `.apk` and `.aab`, with the three shortcuts in it.
- `minSdkVersion` in `twa-manifest.json` has to be `24` (Android 7.0). Bubblewrap 1.27.0 defaults to `21`, its own helper library needs `24`, and the build fails on the default.
- After a Bubblewrap upgrade: it looks for `sdkmanager` in `tools/bin` or `bin`, which this SDK layout doesn't have. If it asks for a newer build-tools version, I install that version by hand the same way.

### New bundles

At least two new releases on the closed track before I apply again, the first by 25 November. Each one carries a real change.

- [x] Decide how to sign before the first rebuild. Decided 19 November: Bubblewrap on my own machine (setup above). PWABuilder's update path (Signing key: Use mine) takes the keystore file, the key alias and both passwords on its site, where the key was generated in October. An unsigned package can't be uploaded to Play.
- [x] Rebuild with the existing key, following Build a bundle below (bundle 2, 19 November). The values from step 2 are in `docs/android/twa-manifest.json`, with App version `1.1.0` and App version code `2` (then `3`). I type the passwords myself, never into a chat or an AI tool.
- [x] Changes that live in the wrapper, manifest side (done 19 November): `public/manifest.webmanifest` has app shortcuts to Tracker, Dex and News and a monochrome icon (`/monochrome-icon-512x512.png`, `purpose: "monochrome"`). The shortcut URLs are `/?tab=tracker`, `/?tab=dex` and `/?tab=news`. The root page opens the tab in the reader's language, the same way it resolves `start_url`. Fixes testers ask for ship on the web and are named in the release notes.
- [x] Rebuild only after that manifest is deployed (done 19 November): `twa-manifest.json` was generated from the live `https://rookdex.app/manifest.webmanifest`. It lists the three `shortcuts` and has the monochrome icon URL, `https://rookdex.app/monochrome-icon-512x512.png`. When the web manifest changes again, `twa-manifest.json` has to follow before the next bundle: see Build a bundle below.
- [ ] What a tester sees in bundle 2 is the shortcuts (long-press the app icon). The monochrome icon doesn't show yet: Bubblewrap and PWABuilder use it only as the notification icon, and notification delegation is off. Neither builds an Android themed icon from it today, so bundle 3 needs a change of its own.
- [x] Bundle 3 (`1.2.0`, version code `3`) carries the wrapper change for the age check (`docs/superpowers/specs/2026-12-01-play-age-signals-design.md`). The privacy page change deploys first: check that rookdex.app/en/privacy/ names the age check before the upload. The version is already set in `twa-manifest.json`, so step 1 of Build a bundle is skipped for bundle 3.
- [x] Bundle 3 checks before the upload, on a release build signed with the upload key and sideloaded after uninstalling the Play copy: the app opens with no prompt and without a URL bar, the shortcuts still work, it still opens in flight mode. After each of these, `adb shell dumpsys activity activities` lists no `app.rookdex/.LauncherActivity` and the Rookdex task holds a single web app activity: rotating during the launch; pressing Home during the launch, then opening the app again from its icon; pressing Home during the launch, then tapping the icon again at once. Pressing Back during the launch closes the app: `dumpsys` then lists no Rookdex task at all, on Android 12 or newer too. After that, opening a rookdex.app link opens one web app, and Back from it goes to where I came from, not to a second web app or a splash.
  - Done on 2 December on a Nothing Phone (3) with Android 17 and Play services intact. Every check passed: no prompt and no URL bar, with flight mode off and on; Home during the launch, then the icon again (both after a pause and at once), left one web app activity and no `LauncherActivity`; Back during the launch left no Rookdex task; a rookdex.app link opened one web app and Back left the app; the long-press showed Tracker, Dex and News, and Tracker opened as one web app.
  - In Norway the age check answers in about 160 ms after the launch starts. Home and Back fired by `adb` from the computer arrive too late to land inside it. They have to be fired from the phone's own shell in one command, for example `adb shell "am start -n app.rookdex/.LauncherActivity & sleep 0.05; input keyevent BACK"`.
  - Rotating during the launch could not be tested: Android holds the rotation until the opening animation ends, so it never landed inside the age check (three tries). The final state was fine. That path is covered by the wrapper's unit tests only.
  - The bundle checked was the upload-key build, so its certificate's SHA-256 matches the upload key in `assetlinks.json`. `apksigner` read it as `app.rookdex`, `1.2.0`, version code `3`, minimum SDK 24, target SDK 36, with the age check's consent activity and three shortcuts in the manifest.
- [x] Bundle 3 startup budget: a screen recording of 5 cold launches each of bundle 2 and bundle 3, after `adb shell am force-stop com.android.vending` and `adb shell am force-stop app.rookdex`. Frames from the tap to the first frame of the web app go in the PR (the splash shows first in both bundles, so it doesn't count), once with flight mode off and once with it on. The median may grow by 150 ms at most on the slowest tester phone.
  - Measured on 2 December on the same phone, bundle 2 from Play before it was uninstalled. Start is the first frame that differs from the home screen, end is the first frame of the Rookdex header after the splash, timed by each frame's own timestamp (`screenrecord` doesn't record at a fixed rate). Within budget:

    | Flight mode | Bundle 2, median | Bundle 3, median | Growth |
    | --- | --- | --- | --- |
    | Off | 706 ms (673, 705, 706, 713, 731) | 748 ms (731, 747, 748, 772, 779) | +42 ms |
    | On | 648 ms (613, 622, 648, 655, 664) | 706 ms (681, 688, 706, 706, 739) | +58 ms |

  - The Phone (3) is likely not the slowest tester phone. I have no slower phone to measure on, and the growth leaves about 90 ms of room.
- The US and Brazil stay off the Play country list until I decide in issue #154 what each law asks beyond the request (decision of 20.11.2026).
- [x] Closed testing, Create new release: upload the `.aab`, write release notes in English and Norwegian that say which feedback the release answers, send for review.
  - Bundle 3: sent for review on 2 December, full rollout, bundle 2 not kept in the release. Play Console listed no lost devices and 781 KB for a new install (19.9 KB more than bundle 2). No tester has asked for a change since 16 November, so the notes list what changed and claim no request.
- [x] `assetlinks.json` stays as it is: same upload key, same app signing key.
- [ ] When the release is live: check on a tester phone that the app still opens without a URL bar, and that a long-press on the icon shows Tracker, Dex and News, each opening in the language the app already uses. A Site settings entry from the wrapper itself can sit beside them (`enableSiteSettingsShortcut`, on by default). A phone that hasn't opened the app since the manifest deploy still holds the old start page and lands on the home page once.

### Build a bundle

`docs/android/twa-manifest.json` holds what the wrapper is built from: the values from step 2, the version, `minSdkVersion` `24` and the shortcuts. Bubblewrap generates the Android project from it into `rookdex-android`, a folder beside this repo. That folder is build output and is not in git: I can delete it and generate it again.

Steps 2 to 7 run in `rookdex-android`, with this repo on an up-to-date `main`: the commands read the manifest from the checkout, whatever branch it is on. If the folder is gone, I create it empty first.

1. For a new version, raise `appVersionCode` by one in `twa-manifest.json`, and `appVersion` when the wrapper itself changed. I edit the file by hand: Bubblewrap's own version bump rewrites it with spaces, and Biome wants tabs.
2. Generate the project:

   ```powershell
   bubblewrap update --skipVersionUpgrade --manifest=..\rookdex\docs\android\twa-manifest.json
   ```

3. Put the age check back in (`bubblewrap update` wipes it):

   ```powershell
   node ..\rookdex\docs\android\age-signals\patch.mjs
   ```

4. Run the age check's unit tests:

   ```powershell
   $env:JAVA_HOME = "$HOME\.bubblewrap\jdk\jdk-17.0.21+9"; $env:ANDROID_HOME = "$HOME\.bubblewrap\android_sdk"; .\gradlew.bat testDebugUnitTest
   ```

5. Build and sign, with my keystore path and alias in place of the two example values (typed as they stand, they fail). I run this in Windows Terminal, not in a terminal tab inside the Claude desktop app: that app sets `NoDefaultCurrentDirectoryInExePath`, and the build then stops after the passwords with "'gradlew.bat' is not recognized". Bubblewrap asks for the keystore password and the key password:

   ```powershell
   bubblewrap build --manifest=..\rookdex\docs\android\twa-manifest.json --signingKeyPath=C:\path\to\keystore-file --signingKeyAlias=key-alias
   ```

6. Check that the age check and the checksum file are still in place:

   ```powershell
   node ..\rookdex\docs\android\age-signals\patch.mjs --check
   ```

   The library hashes need no step of their own. The patch puts `gradle/verification-metadata.xml` in place, and Gradle checks every library against it before any of its code runs, in step 4 and step 5 alike. The file pins `age-signals` 0.0.6 and the three libraries it pulls in (`play-services-basement` 18.9.0, `play-services-tasks` 18.2.0, `core-common` 2.0.4) to the hashes I checked on 01.12.2026.

   If Gradle stops with "Dependency verification failed", a library changed or a new one came in. A changed hash for the same version: stop, don't upload. A new version after a Bubblewrap upgrade: read what changed and why, then regenerate the file in `rookdex-android`, copy it to `..\rookdex\docs\android\age-signals\verification-metadata.xml` and commit it on a branch:

   ```powershell
   .\gradlew.bat --write-verification-metadata sha256 testDebugUnitTest assembleRelease bundleRelease
   ```

7. Upload `app-release-bundle.aab` from `rookdex-android` to Play.

- The keystore path and the alias come in as flags, so the repo says nothing about the key. `signingKey` in `twa-manifest.json` holds Bubblewrap's defaults (`./android.keystore`, `android`). The password prompt names those defaults even with the flags set. The signing tools get the flags.
- The keystore path can't contain a space: Bubblewrap hands the flag to the signing tools without quotes.
- A password with a double quote or a percent sign in it can break signing: Bubblewrap passes both passwords to the signing tools through `cmd.exe`, inside double quotes. If signing fails after a good build, I check that first.
- When signing fails, Bubblewrap prints the whole failed command in red, with both passwords in plain text. I never screenshot that screen or paste it anywhere, a chat or an AI tool included: I copy only the error line, or describe it in words. If the passwords were shared anyway, I change the keystore password with `keytool -storepasswd` (and the key password with `keytool -keypasswd`). The key and its fingerprint stay the same, so Play and `assetlinks.json` need no change.
- If `build` says "There are changes in twa-manifest.json" and offers to apply them, I stop it with Ctrl+C and run step 2 first, then the patch again (step 3). Yes raises the version code and rewrites the file. No builds the old project.
- When the web manifest changes (a new shortcut, a new icon): `bubblewrap merge --skipVersionUpgrade`, run in `docs/android`, because `merge` only reads the `twa-manifest.json` in the current folder. It rewrites the file with spaces and adds an `appVersionName` line. I delete that line (Bubblewrap reads `appVersion` only), run `npx biome format --write docs/android/twa-manifest.json` from the repo root and read the diff.
- Bundle 1 from PWABuilder was API 24+ and target SDK 36 as well (Play Console, 19 November), so `minSdkVersion` `24` drops no devices.
- Checked on 19 November on the signed build from this manifest: package `app.rookdex`, version `1.1.0`, version code `2`, minimum SDK 24, target SDK 36, three shortcuts. `jarsigner -verify` passes, and the certificate's SHA-256 is the upload key fingerprint in `assetlinks.json`. Play accepted the bundle as 2 (1.1.0), and it went to review on the closed track the same day.
- [ ] Every bundle: the age signals [release notes](https://developer.android.com/google/play/age-signals/release-notes) show no newer version and no deprecation. Dependabot can't see this version: it lives in `patch.mjs`. Bundle 3, 2 December: 0.0.6 was still the newest. Licenses, read from each POM on 01.12.2026: the Android Software Development Kit License (https://developer.android.com/studio/terms.html) for `age-signals`, `play-services-basement` and `play-services-tasks`, and the Play Core Software Development Kit Terms of Service (https://developer.android.com/guide/playcore/license) for `core-common`.

### Apply again

- [ ] Answers come from the log: the feedback, the change, the release it shipped in. Say plainly that most changes reach testers as web updates without a new bundle.
- [ ] Engagement: what testers did after launch on 19 November, and how that differs from the countdown weeks.

## Later

- [x] Applied for production access on 16 November. Rejected on 18 November: see Round 2.
- [x] After launch (19 November): the hub screenshots showed the countdown. Re-shot on 2 December with `node docs/android/screenshots.mjs` from the repo root: it builds the checkout, serves it, takes all ten shots and stops the server. The hub now shows the dashboard on its own, because the launch date has passed.
- [ ] Before applying: run the same command again on an up-to-date `main` once the content and edition work has merged, so the tracker and the Dex match what reviewers see, then replace all ten shots in Play Console (Store listings, Edit default listing, then the Norwegian translation).
