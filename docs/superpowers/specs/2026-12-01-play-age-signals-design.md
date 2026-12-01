# Play age signals in the Android wrapper

Issue #154. Written 01.12.2026.

## Goal

The Android app asks Google Play for an age signal at launch wherever the law makes sharing mandatory (California under AB 1043, Brazil under the Digital ECA). It throws the answer away. Nobody else sees a prompt or a change in the app, and the added startup time stays inside a measured budget.

This is also the real wrapper change bundle 3 needs before I apply for production access again.

## What the law and Play ask

- **AB 1043 (California):** from 01.01.2027, a developer must request the age signal when the app is downloaded and launched. Installs from before 2027 need a request by 01.07.2027.
- **Digital ECA (Brazil):** from January 2027, Play returns age information on a mandatory basis for users in Brazil.
- Both deadlines only apply where Play distributes the app. On 20.11 I decided to leave the US and Brazil out of the Play country list at the first production release. That decision stands.
- **This build covers the request duty only.** Play can't target single US states, so adding the US also switches on Texas, Alabama and any other state with an app store law. Some of those laws ask more of developers (parental approval, "significant change" handling), and Play says Brazil expects developers to use the age range. Before the US or Brazil goes on the country list, I decide in issue #154 what each law asks beyond the request, from the statute texts and Play's pages "Changes to Google Play for upcoming app store bills" and "Distributing your app in Brazil".
- Play's terms for the API: the answer may only be used for age-appropriate content and to comply with the law. It must never be used for ads, marketing, profiling or analytics. Rookdex uses it for nothing at all.

Sources: [Request age signals](https://developer.android.com/google/play/age-signals/request-age-signals), [Regional protections](https://developer.android.com/distribute/age-appropriate-experiences/regional-protections), [Overview and terms](https://developer.android.com/google/play/age-signals/overview), [Release notes](https://developer.android.com/google/play/age-signals/release-notes) (library 0.0.6, November 2026).

## Decisions

1. **Mandatory regions only (decided 01.12).** The app first calls `getApplicableAgeFeatures()`. It only goes on to `requestAgeSignalsAccess()` when the answer contains `MANDATORY_SHARING`, which Google returns "only for users in the regions with laws requiring app stores to share age information". Everywhere else, `requestAgeSignalsAccess()` would show Play's "share your age range" prompt to anyone on the default "Ask before sharing" setting. That would be a question asked for a value I throw away.
2. **The answer is never kept.** It is not stored, logged, sent, passed to the web app or shown. `VERIFICATION_REQUIRED` gets no prompt from Rookdex either: Play asks those users itself, in the Play Store.
3. **The launch never waits more than 1.5 seconds of foreground time, plus at most 3 seconds while Play's access request is open.** Amended 01.12: the budget stops while Play's consent screen may be opening, so the web app never opens over or under it, and a backup limit keeps a hung Play call from holding the launch forever. See Launch flow.
4. **A patch script, not a hand-edited project.** Bubblewrap has no supported way to add code, and `bubblewrap update` deletes or overwrites anything added by hand. A script in this repo adds the code back after every `update` and checks it before every upload.

## Launch flow

The wrapper's `LauncherActivity` (android-browser-helper 2.7.4) opens the web app, then calls `finish()` as soon as the Trusted Web Activity has launched. `requestAgeSignalsAccess()` needs a live Activity, so the check runs before the web app opens. The base class only draws its splash screen inside `launchTwa()`, and until then the activity is translucent, so the check shows the splash itself.

- `LauncherActivity` overrides `shouldLaunchImmediately()` to return `false`. The base class then waits for me to call `launchTwa()`.
- After `super.onCreate()`, if the activity isn't already finishing (the base class finishes early when the app is already open), it sets the splash drawable on the background color as its content view, so the tap gets an answer at once, and starts `AgeSignalsCheck`.
- `AgeSignalsCheck` runs:
  1. `getApplicableAgeFeatures()`. If the set doesn't contain `MANDATORY_SHARING`, it is done.
  2. `requestAgeSignalsAccess(activity)`. If the status isn't `SHARED`, it is done.
  3. `checkAgeSignals()`. The result is dropped. It is done.
- "Done" calls `launchTwa()` once. Every failure listener (a missing Play Store, `APP_NOT_OWNED`, `NETWORK_ERROR`, `DEVICE_NOT_SUPPORTED`, `SDK_VERSION_OUTDATED`, anything else) also counts as done. So does any exception thrown before a Task exists: the whole start sits in a `try/catch (RuntimeException)`.
- A 1.5-second timer also counts as done. Whichever comes first launches the app.
- `requestAgeSignalsAccess()` stops that timer: Play's consent screen can take a moment to open, and the web app must not open over or under it. A 3-second backup limit runs instead. The first pause (Play's screen, or the user leaving) or an answer without a screen ends the backup limit, and the rest of the 1.5 seconds runs from the next resume or from that answer. If neither comes within 3 seconds of foreground time, the backup limit counts as done.

### Lifecycle

- Everything runs on the main thread. The timer is `new Handler(Looper.getMainLooper()).postDelayed(...)`, and every Task listener is registered with the main-thread executor.
- A `done` flag makes "done" run once. A `canceled` flag is read first by every listener and by the timer.
- `onDestroy` cancels: it removes the timer callback and sets `canceled`. A rotation, theme switch or fold during the wait destroys the old instance without it ever launching, and the new instance runs its own check. Only one web app opens. Once access has been requested, `onSaveInstanceState` records that, and a recreated instance asks Play nothing again: the answer went to the old instance, so the new one launches on its first resume, after Play's screen has gone.
- After "done", no step that needs the activity starts. A late `getApplicableAgeFeatures` answer never leads to `requestAgeSignalsAccess`.
- While the activity is paused before "done" (Play's own UI on top, or the user pressed Home), the timer is suspended. The launch happens on the next `onResume`, or when the answer arrives while the activity is resumed. The web app never opens over Play's UI or from the background.
- Home or Recents keeps the activity and its check, paused. Tapping the icon again resumes it, and it carries on. Finishing it instead (the first build did) broke a fast re-tap: the base class closes a new launcher at once while the old one isn't destroyed yet (`sLauncherActivitiesAlive`), so the tap did nothing. A link or shortcut opened meanwhile starts a second launcher, which opens the web app; the launch count below then stops the first one from opening a second web app when it resumes.
- Back during the check finishes the activity, as it did before Android 12. Android 12 and newer would park a root `LauncherActivity` instead; a link would then open the web app through a second launcher, and Back from that web app would resume the parked one, which would launch again. Android 12 to 15 call `onBackPressed()`. Android 16 with target SDK 36 calls only a callback registered on `getOnBackInvokedDispatcher()` (API 33+), so the launcher has both.
- `AgeSignalsCheck` keeps a process-wide count of launches for any launcher left waiting (Home, or a parked one). A check that resumes after the count moved cancels, and the activity finishes without launching. The fallback launch in `startAgeSignalsCheck()` counts too. The count lives in memory, so it doesn't survive the process dying: Home during the launch, then a link, then the process dying, then Back from the web app can still open a second one.
- Back calls `finish()` before `onPause`, so an answer or the timer can land in between. The check then cancels: it asks Play nothing more and counts no launch (the base `launchTwa()` returns early for a finishing activity anyway).
- Process death during the wait: the base class restores through `BROWSER_WAS_LAUNCHED_KEY`, and a fresh check starts.

### Startup budget

Median added time from the tap to the first frame of the web app (the splash comes first in both bundles, so it doesn't count): at most 150 ms on the slowest tester phone, measured cold with the Play Store force-stopped. Measured before the upload (see Testing). The same wait also applies to shortcuts and links opened while the app is running. A link opened over the running web app shows no splash, the same as the base class.

## Files

All in `docs/android/age-signals/`:

- `AgeSignalsCheck.java`: the flow above. It takes the `AgeSignalsManager`, the activity, an `Executor`, a small scheduler interface for the timer and the "done" callback as arguments, so tests can control time and answers.
- `patch.mjs`: run from the `rookdex-android` folder after `bubblewrap update`.
  - Sources resolve from the script's own location (`import.meta.url`), targets from the current folder. It first confirms that `app/build.gradle` contains `applicationId "app.rookdex"`, so a run in the wrong folder writes nothing.
  - It finds every anchor (exact lines from Bubblewrap 1.27.0's template) before it writes anything. A missing anchor stops the script with the file and line it expected and leaves every file as it was, so a changed template after a Bubblewrap upgrade fails loudly instead of half-patching.
  - Then it copies `AgeSignalsCheck.java` into `app/src/main/java/app/rookdex/` and `verification-metadata.xml` into `gradle/` (amended 01.12), adds `implementation 'com.google.android.play:age-signals:0.0.6'` to the `dependencies` block in `app/build.gradle`, and adds the override, the splash, the start call and the lifecycle hooks to `LauncherActivity.java`.
  - Running it twice changes nothing.
  - `patch.mjs --check` writes nothing and exits non-zero unless all edits and every copied file are present and current.
- `verification-metadata.xml` (added 01.12): Gradle dependency verification. It holds the SHA-256 of every artifact the build resolves, the build plugins included, so Gradle checks each one before any of its code runs, unit tests included. A changed hash, or a library or version not in the file, stops the build. Generated with `gradlew --write-verification-metadata sha256 testDebugUnitTest assembleRelease bundleRelease`; the four age signals hashes in it match the ones below.

Other changes:

- `docs/android/twa-manifest.json`: `appVersion` `1.2.0`, `appVersionCode` `3`.
- `docs/android/runbook.md`, Build a bundle:
  - a new step between `update` and `build`: `node ..\rookdex\docs\android\age-signals\patch.mjs`;
  - a new step right before the upload: `node ..\rookdex\docs\android\age-signals\patch.mjs --check`;
  - the "There are changes in twa-manifest.json" bullet ends with "then run the patch again";
  - a per-bundle checkbox: the age-signals release notes show no newer version or deprecation (the hashes are Gradle's job since 01.12);
  - a line in New bundles naming this as bundle 3's wrapper change, and a line on the country list pointing to the #154 decision.
- Supply chain: `age-signals` 0.0.6 from Google Maven (`google()` is already the first repository). AAR SHA-256, fetched 01.12: `d4cd5e5db6b53f3c51b784bd9ae648b1a2b4eb51b5d9b5dee276809bf0a8e36d`. It pulls in `play-services-basement` 18.9.0, `play-services-tasks` 18.2.0 and `core-common` 2.0.4; `verification-metadata.xml` holds all four hashes. Dependabot can't see a version inside `patch.mjs`, which is why the runbook checks the release notes per bundle.
- `docs/android/data-safety.md`: the answer stays "No data collected". Google says the library collects nothing, and Rookdex keeps nothing. The "no SDKs" wording changes to name this one library and why it collects nothing.
- `docs/android/content-rating.md`: the line saying the wrapper "holds only the icon, the splash screen and the wrapper" gains the age check.
- Privacy page, English and Norwegian, with the `UPDATED` date moved. The sentence: "Each time it starts, the Android app asks Google Play whether a law where you live requires an age check. Only where it does, it asks Google Play for an age signal (your age range and related details, such as whether a parent approved a change), and it never stores or sends the answer." The line saying the app "is this website, opened in a browser" is adjusted to match. This web change deploys before bundle 3 is uploaded.

## Testing

- **Patch script (Vitest, in CI):** `src/test/android-age-signals-patch.test.ts`, the path Vitest already includes. It runs against fixture copies of the three Bubblewrap 1.27.0 files and checks:
  - each edit lands, and a second run changes nothing;
  - a missing anchor in the third file fails with a clear message and leaves the first two byte-identical;
  - a run in an empty folder creates nothing;
  - `--check` exits non-zero on an unpatched fixture and 0 on a patched one.
- **Java (JUnit in the generated project, run by hand before each bundle):** `FakeAgeSignalsManager` ships in the main 0.0.6 artifact. It covers no mandatory sharing, mandatory and shared, mandatory and not shared, and a failed Task. A hand-written `AgeSignalsManager` (it is an interface) covers what the fake can't: a Task that never finishes (the timeout case, which goes red if the timer line is removed) and a method that throws. The scheduler interface covers cancel before the answer ("done" never runs), pause then timer (no launch until resume), a late answer after "done" (no `requestAgeSignalsAccess`), the backup limit during an access request, and a recreated instance that never asks twice. In every case "done" runs exactly once.
- **Build:** `bubblewrap update`, the patch, `--check`, then a release build. Read the package with `aapt2` (version `1.2.0`, code `3`), and check that the merged manifest lists the library's `AgeSharingConsentWrapperActivity`. Release builds are minified, so class names prove nothing.
- **Phone, before the upload:** a release build signed with the upload key, which `assetlinks.json` already lists, sideloaded after uninstalling the Play copy. This also tests the minified build. The app opens with no prompt and without a URL bar, and the shortcuts still work. Flight mode on: the app still opens. Rotate, press Home, re-tap the icon at once after Home, each during the launch; after each, `adb shell dumpsys activity activities` lists no `app.rookdex/.LauncherActivity` and the Rookdex task holds a single web app activity. Back during the launch closes the app (no Rookdex task, Android 12 or newer too); a rookdex.app link opened after that gives one web app, and Back from it never shows a second one.
- **Startup budget:** a screen recording at 60 fps of 5 cold launches each of bundle 2 and bundle 3, after `adb shell am force-stop com.android.vending` and `am force-stop app.rookdex`. Frames from the tap to the first frame of the web app, logged in the PR. Once with flight mode off and once with it on.
- **Privacy page:** `privacy-page.test.ts` asserts the new sentence in `en` and `nb`.
- A real mandatory-region answer can't be tested from Norway, so the JUnit cases cover that path.

## Out of scope

- The Play country list (the 20.11 decision stands; the #154 decision comes first).
- Any use of the age range. Phase 2 accounts will need a design for an "under 13" signal (COPPA) before sign-up is built. Issue #154 notes it.
- Custom age ranges in Play Console.
- Retries inside one launch. The 1.5-second budget leaves no room, and every cold launch tries again.

> Stress-tested 2026-12-01 (skill 264e9f0): 10 applied, 0 adapted, 0 decided by me.
