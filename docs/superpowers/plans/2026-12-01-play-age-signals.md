# Play Age Signals Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The Android wrapper asks Google Play for an age signal at launch only where a law makes sharing mandatory, drops the answer, and opens the web app within a 1.5-second foreground budget.

**Architecture:** One plain Java class, `AgeSignalsCheck`, holds the whole flow and takes its manager, executor, timer and "done" callback as arguments, so JUnit can drive it. A Node script, `patch.mjs`, copies that class (and its JUnit test) into the Bubblewrap project and adds the Gradle lines and the `LauncherActivity` hooks after every `bubblewrap update`, with `--check` before upload. The privacy page, Play form notes and runbook change in the same PR; the web change deploys before bundle 3 is uploaded.

**Tech Stack:** Java 8 source level (AGP 8.9.1, minSdk 24, target 36), `com.google.android.play:age-signals:0.0.6`, android-browser-helper 2.7.4, JUnit 4.13.2, Node ESM script, Vitest, Astro (privacy page).

**Spec:** `docs/superpowers/specs/2026-12-01-play-age-signals-design.md` (merged in #163). Read it before any task.

**Shipped code supersedes the code blocks below.** Review fixes after Task 5 changed `AgeSignalsCheck.java`, its tests and the `LauncherActivity` lines in `patch.mjs` (an `onUserLeave()` check behind `onUserLeaveHint` with three tests, the splash only as task root, two more status tests). The files in `docs/android/age-signals/` are the source of truth.

## Global Constraints

- Request access only when `getApplicableAgeFeatures()` contains `ApplicableAgeFeature.MANDATORY_SHARING`. Never call `requestAgeSignalsAccess()` otherwise (spec Decision 1).
- The answer is never stored, logged, sent, passed to the web app or shown (spec Decision 2). No `Log.*` call anywhere in the new Java.
- The launch never waits more than 1500 ms of foreground time (`BUDGET_MILLIS = 1500`).
- "Done" runs exactly once, or never if the activity is destroyed first.
- Library line, verbatim: `implementation 'com.google.android.play:age-signals:0.0.6'`. AAR SHA-256: `d4cd5e5db6b53f3c51b784bd9ae648b1a2b4eb51b5d9b5dee276809bf0a8e36d` (re-verified 01.12.2026 from Google Maven).
- Anchors are exact lines from Bubblewrap 1.27.0's template. The patch finds every anchor before it writes anything.
- `twa-manifest.json`: `appVersion` `1.2.0`, `appVersionCode` `3`.
- Privacy sentence, English, verbatim (widened from the spec's "your age range" by my call of 01.12.2026, stress test; Task 4 updates the spec line to match): "Each time it starts, the Android app asks Google Play whether a law where you live requires an age check. Only where it does, it asks Google Play for an age signal (your age range and related details, such as whether a parent approved a change), and it never stores or sends the answer."
- The US and Brazil stay off the Play country list (decision of 20.11, spec "Out of scope").
- Work happens in `../rookdex-lf` on branch `feat/age-signals` (already created from `origin/main` at `384667c`). `npm run lint` there is `biome ci .`.
- Never read, copy or print `signing-key-info.txt`, any `*.keystore` or `*.jks`. Signed builds are my step, in Windows Terminal.
- US spelling, no em dashes, commits without any AI attribution, staged by explicit path.

## Plan-level additions to the spec

- **JUnit setup in the patch.** The spec runs the Java tests "in the generated project". That needs `testImplementation 'junit:junit:4.13.2'` and `testOptions { unitTests.returnDefaultValues = true }` (so `new Activity()` works on the plain JVM), and the test file under `app/src/test/`. The patch adds all three. They don't ship in the release build.
- **"Three Bubblewrap files."** The spec's patch test speaks of three fixture files, but the patch edits two Bubblewrap files (`app/build.gradle`, `LauncherActivity.java`) and copies two of its own. The "missing anchor in the third file" test removes an anchor from `LauncherActivity.java`, the last file processed, and asserts that `app/build.gradle` stays byte-identical and no class is copied.
- **Every Task callback is `addOnCompleteListener`.** A canceled Task fires neither success nor failure listeners, so a failure-only listener would leave the launch to the timer. The complete listener covers success, failure and cancellation.
- **The next step waits for resume.** A Play answer that arrives while the activity is paused is held and run on the next `onResume`. That covers both cases the spec names: no launch over Play's UI or from the background, and no `requestAgeSignalsAccess()` from the background.
- **Scratch Android project.** Java is compiled and tested in `.superpowers/age-signals-android/`, a copy of `../rookdex-android` without build output or key material. `../rookdex-android` itself is never written to by this plan.

## Review Focus

1. **An answer arrives while the activity is paused** (the user pressed Home, or Play's UI is on top): no launch and no next Play call until `onResume`, then exactly one launch. Pinned in Task 1 (`answerWhilePausedLaunchesOnResume`, `mandatoryAnswerWhilePausedRequestsAccessOnlyOnResume`, `accessAnswerWhilePausedWaitsForResume`).
2. **A Play Task is canceled instead of failing:** the launch must not hang until the timer. Pinned in Task 1 (`canceledTaskLaunchesAtOnce`).
3. **A project with Windows line endings** (a Bubblewrap run on a machine with `core.autocrlf`): the patch keeps CRLF and a second run changes nothing. Pinned in Task 2 (`keeps Windows line endings`).
4. **A partly patched or hand-edited project** (one hook deleted by hand, or an older patch run): the patch refuses instead of adding a second copy. Pinned in Task 2 (`refuses a partly patched file`).
5. **A run in another app's Bubblewrap folder:** nothing is written. Pinned in Task 2 (`refuses another app's project`).

---

### Task 1: `AgeSignalsCheck` and its JUnit tests

**Files:**
- Create: `docs/android/age-signals/AgeSignalsCheckTest.java`
- Create: `docs/android/age-signals/AgeSignalsCheck.java`
- Scratch (gitignored): `.superpowers/age-signals-android/`

**Interfaces:**
- Consumes: the age-signals 0.0.6 API (`AgeSignalsManager`, `AgeSignalsManagerFactory.create(Context)`, `ApplicableAgeFeaturesRequest.builder().build()`, `ApplicableAgeFeaturesResult.features(): Set<Integer>`, `AgeSignalsAccessRequest.builder().setActivity(Activity).build()`, `AgeSignalsAccessResult.ageSignalsStatus(): Integer`, `AgeSignalsRequest.builder().build()`, `ApplicableAgeFeature.MANDATORY_SHARING`, `AgeSignalsStatus.SHARED`, `testing.FakeAgeSignalsManager`), and `com.google.android.gms.tasks` (`Task`, `TaskCompletionSource`, `TaskExecutors.MAIN_THREAD`, `Tasks.forCanceled()`).
- Produces (package `app.rookdex`, package-private):
  - `final class AgeSignalsCheck`
  - `static final long BUDGET_MILLIS = 1500`
  - `interface Scheduler { long uptimeMillis(); void postDelayed(Runnable task, long delayMillis); void remove(Runnable task); }`
  - `AgeSignalsCheck(AgeSignalsManager manager, Activity activity, Executor executor, Scheduler scheduler, Runnable onDone)`
  - `static AgeSignalsCheck forActivity(Activity activity, Runnable onDone)` (main-thread `Handler` and `TaskExecutors.MAIN_THREAD`)
  - `void start()`, `void onResume()`, `void onPause()`, `void cancel()`

- [ ] **Step 1: Build the scratch project**

Copy the generated project without build output or key material, and point it at the SDK:

```bash
cd ../rookdex-lf
rm -rf .superpowers/age-signals-android
mkdir -p .superpowers/age-signals-android
tar -C ../rookdex-android \
  --exclude=./build --exclude=./app/build --exclude=./.gradle \
  --exclude='*.aab' --exclude='*.apk' --exclude='*.idsig' \
  --exclude='*.keystore' --exclude='*.jks' --exclude=signing-key-info.txt \
  -cf - . | tar -C .superpowers/age-signals-android -xf -
printf 'sdk.dir=%s\n' "$(cygpath -m ~/.bubblewrap/android_sdk)" > .superpowers/age-signals-android/local.properties
ls .superpowers/age-signals-android
git check-ignore -v .superpowers/age-signals-android/app/build.gradle
```

Expected: the listing shows `app`, `build.gradle`, `gradlew`, `settings.gradle` and no `.aab`, `.apk` or keystore. `check-ignore` prints the `.gitignore:11:.superpowers/` rule.

For this task only, add the test setup to the scratch `app/build.gradle` by hand (Task 2's patch takes over later, on a fresh copy). With the Edit tool, after the line `        implementation 'com.google.androidbrowserhelper:androidbrowserhelper:2.7.4'` add:

```groovy
        implementation 'com.google.android.play:age-signals:0.0.6'
        testImplementation 'junit:junit:4.13.2'
```

and right before the line `    buildTypes {` add:

```groovy
    testOptions {
        unitTests.returnDefaultValues = true
    }
```

- [ ] **Step 2: Write the failing tests**

Create `docs/android/age-signals/AgeSignalsCheckTest.java`:

```java
package app.rookdex;

import static org.junit.Assert.assertEquals;

import android.app.Activity;

import com.google.android.gms.tasks.Task;
import com.google.android.gms.tasks.TaskCompletionSource;
import com.google.android.gms.tasks.Tasks;
import com.google.android.play.agesignals.AgeSignalsAccessRequest;
import com.google.android.play.agesignals.AgeSignalsAccessResult;
import com.google.android.play.agesignals.AgeSignalsException;
import com.google.android.play.agesignals.AgeSignalsManager;
import com.google.android.play.agesignals.AgeSignalsRequest;
import com.google.android.play.agesignals.AgeSignalsResult;
import com.google.android.play.agesignals.ApplicableAgeFeaturesRequest;
import com.google.android.play.agesignals.ApplicableAgeFeaturesResult;
import com.google.android.play.agesignals.model.AgeSignalsErrorCode;
import com.google.android.play.agesignals.model.AgeSignalsStatus;
import com.google.android.play.agesignals.model.ApplicableAgeFeature;
import com.google.android.play.agesignals.testing.FakeAgeSignalsManager;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;

import org.junit.Test;

/**
 * Spec "Testing": FakeAgeSignalsManager covers the four answers Play can give; ScriptedManager
 * covers what the fake can't (a Task that never finishes, a throwing method, late and paused
 * answers). In every case "done" runs exactly once, or never after cancel.
 */
public class AgeSignalsCheckTest {
    private final FakeScheduler clock = new FakeScheduler();
    private int done;

    private AgeSignalsCheck check(AgeSignalsManager manager) {
        return new AgeSignalsCheck(manager, new Activity(), Runnable::run, clock, () -> done++);
    }

    private static ApplicableAgeFeaturesResult features(Integer... values) {
        return ApplicableAgeFeaturesResult.builder()
                .setFeatures(new HashSet<>(Arrays.asList(values)))
                .build();
    }

    private static AgeSignalsAccessResult access(int status) {
        return AgeSignalsAccessResult.builder().setAgeSignalsStatus(status).build();
    }

    // FakeAgeSignalsManager: the four answers.

    @Test
    public void fakeNoMandatorySharingLaunchesOnce() {
        FakeAgeSignalsManager fake = new FakeAgeSignalsManager();
        fake.setNextApplicableAgeFeaturesResult(features());
        AgeSignalsCheck check = check(fake);
        check.start();
        check.onResume();
        assertEquals(1, done);
        clock.advance(5000);
        assertEquals(1, done);
    }

    @Test
    public void fakeMandatoryAndSharedLaunchesOnce() {
        FakeAgeSignalsManager fake = new FakeAgeSignalsManager();
        fake.setNextApplicableAgeFeaturesResult(features(ApplicableAgeFeature.MANDATORY_SHARING));
        fake.setNextAgeSignalsAccessResult(access(AgeSignalsStatus.SHARED));
        AgeSignalsCheck check = check(fake);
        check.start();
        check.onResume();
        assertEquals(1, done);
        clock.advance(5000);
        assertEquals(1, done);
    }

    @Test
    public void fakeMandatoryAndNotSharedLaunchesOnce() {
        FakeAgeSignalsManager fake = new FakeAgeSignalsManager();
        fake.setNextApplicableAgeFeaturesResult(features(ApplicableAgeFeature.MANDATORY_SHARING));
        fake.setNextAgeSignalsAccessResult(access(AgeSignalsStatus.NOT_SHARED));
        AgeSignalsCheck check = check(fake);
        check.start();
        check.onResume();
        assertEquals(1, done);
        clock.advance(5000);
        assertEquals(1, done);
    }

    @Test
    public void fakeFailedTaskLaunchesOnce() {
        FakeAgeSignalsManager fake = new FakeAgeSignalsManager();
        fake.setNextApplicableAgeFeaturesException(
                new AgeSignalsException(AgeSignalsErrorCode.NETWORK_ERROR));
        AgeSignalsCheck check = check(fake);
        check.start();
        check.onResume();
        assertEquals(1, done);
        clock.advance(5000);
        assertEquals(1, done);
    }

    // ScriptedManager: what the fake can't do.

    @Test
    public void noMandatorySharingNeverRequestsAccess() {
        ScriptedManager play = new ScriptedManager();
        AgeSignalsCheck check = check(play);
        check.start();
        check.onResume();
        play.features.setResult(features());
        assertEquals(1, done);
        assertEquals(0, play.accessCalls);
    }

    @Test
    public void mandatoryAndSharedChecksOnceThenLaunches() {
        ScriptedManager play = new ScriptedManager();
        AgeSignalsCheck check = check(play);
        check.start();
        check.onResume();
        play.features.setResult(features(ApplicableAgeFeature.MANDATORY_SHARING));
        assertEquals(1, play.accessCalls);
        play.access.setResult(access(AgeSignalsStatus.SHARED));
        assertEquals(1, play.signalCalls);
        assertEquals(0, done);
        play.signals.setException(new Exception("dropped either way"));
        assertEquals(1, done);
    }

    @Test
    public void taskThatNeverFinishesLaunchesAtTheBudget() {
        ScriptedManager play = new ScriptedManager();
        AgeSignalsCheck check = check(play);
        check.start();
        check.onResume();
        clock.advance(AgeSignalsCheck.BUDGET_MILLIS - 1);
        assertEquals(0, done);
        clock.advance(1);
        assertEquals(1, done);
        clock.advance(5000);
        assertEquals(1, done);
    }

    @Test
    public void throwingManagerLaunchesOnce() {
        ScriptedManager play = new ScriptedManager();
        play.throwOnFeatures = new IllegalStateException("no Play Store");
        AgeSignalsCheck check = check(play);
        check.start();
        assertEquals(0, done);
        check.onResume();
        assertEquals(1, done);
        assertEquals(0, clock.pending.size());
    }

    @Test
    public void canceledTaskLaunchesAtOnce() {
        // Tasks.forCanceled(), not a CancellationToken: a token delivers its cancel through
        // the main-thread Handler, which never runs on the plain JVM.
        ScriptedManager play = new ScriptedManager();
        play.featuresTask = Tasks.forCanceled();
        AgeSignalsCheck check = check(play);
        check.start();
        assertEquals(0, done);
        check.onResume();
        assertEquals(1, done);
        assertEquals(0, clock.pending.size());
    }

    @Test
    public void mandatoryAnswerWhilePausedRequestsAccessOnlyOnResume() {
        ScriptedManager play = new ScriptedManager();
        AgeSignalsCheck check = check(play);
        check.start();
        check.onResume();
        check.onPause();
        play.features.setResult(features(ApplicableAgeFeature.MANDATORY_SHARING));
        assertEquals(0, play.accessCalls);
        check.onResume();
        assertEquals(1, play.accessCalls);
    }

    @Test
    public void cancelBeforeTheAnswerNeverLaunches() {
        ScriptedManager play = new ScriptedManager();
        AgeSignalsCheck check = check(play);
        check.start();
        check.onResume();
        check.cancel();
        play.features.setResult(features());
        clock.advance(5000);
        assertEquals(0, done);
        assertEquals(0, clock.pending.size());
    }

    @Test
    public void pausedTimeDoesNotCountTowardTheBudget() {
        ScriptedManager play = new ScriptedManager();
        AgeSignalsCheck check = check(play);
        check.start();
        check.onResume();
        clock.advance(1000);
        check.onPause();
        clock.advance(5000);
        assertEquals(0, done);
        check.onResume();
        clock.advance(499);
        assertEquals(0, done);
        clock.advance(1);
        assertEquals(1, done);
    }

    @Test
    public void lateAnswerAfterTheTimerNeverRequestsAccess() {
        ScriptedManager play = new ScriptedManager();
        AgeSignalsCheck check = check(play);
        check.start();
        check.onResume();
        clock.advance(AgeSignalsCheck.BUDGET_MILLIS);
        assertEquals(1, done);
        play.features.setResult(features(ApplicableAgeFeature.MANDATORY_SHARING));
        assertEquals(0, play.accessCalls);
        assertEquals(1, done);
    }

    @Test
    public void answerWhilePausedLaunchesOnResume() {
        ScriptedManager play = new ScriptedManager();
        AgeSignalsCheck check = check(play);
        check.start();
        check.onResume();
        check.onPause();
        play.features.setResult(features());
        assertEquals(0, done);
        check.onResume();
        assertEquals(1, done);
    }

    @Test
    public void answerBeforeTheFirstResumeWaitsForIt() {
        ScriptedManager play = new ScriptedManager();
        AgeSignalsCheck check = check(play);
        check.start();
        play.features.setResult(features());
        assertEquals(0, done);
        check.onResume();
        assertEquals(1, done);
    }

    @Test
    public void accessAnswerWhilePausedWaitsForResume() {
        ScriptedManager play = new ScriptedManager();
        AgeSignalsCheck check = check(play);
        check.start();
        check.onResume();
        play.features.setResult(features(ApplicableAgeFeature.MANDATORY_SHARING));
        check.onPause();
        play.access.setResult(access(AgeSignalsStatus.SHARED));
        assertEquals(0, play.signalCalls);
        check.onResume();
        assertEquals(1, play.signalCalls);
        play.signals.setResult(null);
        assertEquals(1, done);
    }

    /** A Play stand-in whose Tasks finish only when the test says so. */
    private static final class ScriptedManager implements AgeSignalsManager {
        final TaskCompletionSource<ApplicableAgeFeaturesResult> features = new TaskCompletionSource<>();
        /** When set, returned instead of the features source (for a ready-made Task). */
        Task<ApplicableAgeFeaturesResult> featuresTask;
        final TaskCompletionSource<AgeSignalsAccessResult> access = new TaskCompletionSource<>();
        final TaskCompletionSource<AgeSignalsResult> signals = new TaskCompletionSource<>();
        RuntimeException throwOnFeatures;
        int accessCalls;
        int signalCalls;

        @Override
        public Task<ApplicableAgeFeaturesResult> getApplicableAgeFeatures(
                ApplicableAgeFeaturesRequest request) {
            if (throwOnFeatures != null) throw throwOnFeatures;
            return featuresTask != null ? featuresTask : features.getTask();
        }

        @Override
        public Task<AgeSignalsAccessResult> requestAgeSignalsAccess(AgeSignalsAccessRequest request) {
            accessCalls++;
            return access.getTask();
        }

        @Override
        public Task<AgeSignalsResult> checkAgeSignals(AgeSignalsRequest request) {
            signalCalls++;
            return signals.getTask();
        }
    }

    /** A clock the test moves by hand. Due tasks run in time order. */
    private static final class FakeScheduler implements AgeSignalsCheck.Scheduler {
        final List<Object[]> pending = new ArrayList<>();
        long now;

        @Override
        public long uptimeMillis() {
            return now;
        }

        @Override
        public void postDelayed(Runnable task, long delayMillis) {
            pending.add(new Object[] {now + delayMillis, task});
        }

        @Override
        public void remove(Runnable task) {
            pending.removeIf(entry -> entry[1] == task);
        }

        void advance(long millis) {
            long target = now + millis;
            while (true) {
                Object[] next = null;
                for (Object[] entry : pending) {
                    if ((long) entry[0] <= target && (next == null || (long) entry[0] < (long) next[0])) {
                        next = entry;
                    }
                }
                if (next == null) break;
                pending.remove(next);
                now = (long) next[0];
                ((Runnable) next[1]).run();
            }
            now = target;
        }
    }
}
```

- [ ] **Step 3: Run the tests to see them fail**

```bash
cd ../rookdex-lf/.superpowers/age-signals-android
mkdir -p app/src/test/java/app/rookdex
cp ../../docs/android/age-signals/AgeSignalsCheckTest.java app/src/test/java/app/rookdex/
JAVA_HOME="$(cygpath -w ~/.bubblewrap/jdk/jdk-17.0.21+9)" ./gradlew --no-daemon testDebugUnitTest
```

Expected: FAIL at compile time with `cannot find symbol: class AgeSignalsCheck`. If Gradle can't resolve `junit:junit:4.13.2` or `age-signals:0.0.6`, stop and report the error: don't add repositories.

- [ ] **Step 4: Write `AgeSignalsCheck`**

Create `docs/android/age-signals/AgeSignalsCheck.java`:

```java
package app.rookdex;

import android.app.Activity;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;

import com.google.android.gms.tasks.Task;
import com.google.android.gms.tasks.TaskExecutors;
import com.google.android.play.agesignals.AgeSignalsAccessRequest;
import com.google.android.play.agesignals.AgeSignalsAccessResult;
import com.google.android.play.agesignals.AgeSignalsManager;
import com.google.android.play.agesignals.AgeSignalsManagerFactory;
import com.google.android.play.agesignals.AgeSignalsRequest;
import com.google.android.play.agesignals.ApplicableAgeFeaturesRequest;
import com.google.android.play.agesignals.ApplicableAgeFeaturesResult;
import com.google.android.play.agesignals.model.AgeSignalsStatus;
import com.google.android.play.agesignals.model.ApplicableAgeFeature;

import java.util.Set;
import java.util.concurrent.Executor;

/**
 * Asks Google Play for an age signal at launch, only where a law makes sharing mandatory, and
 * drops the answer (docs/superpowers/specs/2026-12-01-play-age-signals-design.md). Every path
 * ends in onDone exactly once, unless cancel() comes first. Main thread only.
 *
 * Copied into the Bubblewrap project by docs/android/age-signals/patch.mjs. Edit it here.
 */
final class AgeSignalsCheck {
    /** The most foreground time the launch waits for Play. */
    static final long BUDGET_MILLIS = 1500;

    /** The launch timer, behind an interface so tests control time. */
    interface Scheduler {
        long uptimeMillis();

        void postDelayed(Runnable task, long delayMillis);

        void remove(Runnable task);
    }

    private final AgeSignalsManager manager;
    private final Activity activity;
    private final Executor executor;
    private final Scheduler scheduler;
    private final Runnable onDone;
    private final Runnable timeout = new Runnable() {
        @Override
        public void run() {
            timerPosted = false;
            finish();
        }
    };

    private boolean started;
    private boolean resumed;
    private boolean done;
    private boolean canceled;
    private boolean timerPosted;
    private long remainingMillis = BUDGET_MILLIS;
    private long resumedAt;
    /** The next step, held while the activity is paused so nothing runs from the background. */
    private Runnable pending;

    AgeSignalsCheck(
            AgeSignalsManager manager,
            Activity activity,
            Executor executor,
            Scheduler scheduler,
            Runnable onDone) {
        this.manager = manager;
        this.activity = activity;
        this.executor = executor;
        this.scheduler = scheduler;
        this.onDone = onDone;
    }

    /** The production wiring: Play's manager, the main thread and its clock. */
    static AgeSignalsCheck forActivity(Activity activity, Runnable onDone) {
        final Handler handler = new Handler(Looper.getMainLooper());
        Scheduler scheduler = new Scheduler() {
            @Override
            public long uptimeMillis() {
                return SystemClock.uptimeMillis();
            }

            @Override
            public void postDelayed(Runnable task, long delayMillis) {
                handler.postDelayed(task, delayMillis);
            }

            @Override
            public void remove(Runnable task) {
                handler.removeCallbacks(task);
            }
        };
        return new AgeSignalsCheck(
                AgeSignalsManagerFactory.create(activity),
                activity,
                TaskExecutors.MAIN_THREAD,
                scheduler,
                onDone);
    }

    void start() {
        if (started) return;
        started = true;
        try {
            manager.getApplicableAgeFeatures(ApplicableAgeFeaturesRequest.builder().build())
                    .addOnCompleteListener(executor, task -> step(() -> onFeatures(task)));
        } catch (RuntimeException e) {
            finish();
        }
    }

    void onResume() {
        resumed = true;
        if (done || canceled) return;
        resumedAt = scheduler.uptimeMillis();
        scheduler.postDelayed(timeout, remainingMillis);
        timerPosted = true;
        Runnable next = pending;
        pending = null;
        if (next != null) next.run();
    }

    void onPause() {
        resumed = false;
        if (!timerPosted) return;
        scheduler.remove(timeout);
        timerPosted = false;
        remainingMillis = Math.max(0, remainingMillis - (scheduler.uptimeMillis() - resumedAt));
    }

    /** The activity is going away (rotation, Back, process end): never launch from it. */
    void cancel() {
        canceled = true;
        pending = null;
        stopTimer();
    }

    private void onFeatures(Task<ApplicableAgeFeaturesResult> task) {
        Set<Integer> features =
                task.isSuccessful() && task.getResult() != null ? task.getResult().features() : null;
        if (features == null || !features.contains(ApplicableAgeFeature.MANDATORY_SHARING)) {
            finish();
            return;
        }
        try {
            manager.requestAgeSignalsAccess(
                            AgeSignalsAccessRequest.builder().setActivity(activity).build())
                    .addOnCompleteListener(executor, next -> step(() -> onAccess(next)));
        } catch (RuntimeException e) {
            finish();
        }
    }

    private void onAccess(Task<AgeSignalsAccessResult> task) {
        Integer status =
                task.isSuccessful() && task.getResult() != null
                        ? task.getResult().ageSignalsStatus()
                        : null;
        if (status == null || status != AgeSignalsStatus.SHARED) {
            finish();
            return;
        }
        try {
            // The result is dropped on purpose: Rookdex keeps nothing (spec decision 2).
            manager.checkAgeSignals(AgeSignalsRequest.builder().build())
                    .addOnCompleteListener(executor, ignored -> step(this::finish));
        } catch (RuntimeException e) {
            finish();
        }
    }

    /** Runs a step now if the activity is in front, else on the next onResume. */
    private void step(Runnable action) {
        if (done || canceled) return;
        if (resumed) {
            action.run();
        } else {
            pending = action;
        }
    }

    private void finish() {
        if (done || canceled) return;
        if (!resumed) {
            pending = this::finish;
            return;
        }
        done = true;
        pending = null;
        stopTimer();
        onDone.run();
    }

    private void stopTimer() {
        if (!timerPosted) return;
        scheduler.remove(timeout);
        timerPosted = false;
    }
}
```

- [ ] **Step 5: Run the tests to see them pass**

```bash
cd ../rookdex-lf/.superpowers/age-signals-android
cp ../../docs/android/age-signals/AgeSignalsCheck.java app/src/main/java/app/rookdex/
cp ../../docs/android/age-signals/AgeSignalsCheckTest.java app/src/test/java/app/rookdex/
JAVA_HOME="$(cygpath -w ~/.bubblewrap/jdk/jdk-17.0.21+9)" ./gradlew --no-daemon testDebugUnitTest
grep -o 'tests="[0-9]*" skipped="[0-9]*" failures="[0-9]*" errors="[0-9]*"' app/build/test-results/testDebugUnitTest/TEST-app.rookdex.AgeSignalsCheckTest.xml
```

Expected: `BUILD SUCCESSFUL`, and the report line reads `tests="16" skipped="0" failures="0" errors="0"`.

If a test fails because a library callback never runs on the plain JVM, fix the test's stand-in (`ScriptedManager`, `FakeScheduler`), never `AgeSignalsCheck`.

If `fakeFailedTaskLaunchesOnce` errors while building `new AgeSignalsException(...)` (its `Status` is Android code that the stub jar can't run), don't weaken the assertion: report the stack trace, and replace only that setup line with `fake.setNextApplicableAgeFeaturesException(new AgeSignalsException(new com.google.android.gms.common.api.Status(AgeSignalsErrorCode.NETWORK_ERROR)))`. If that also fails, move the case to `ScriptedManager` with `play.features.setException(new Exception("network"))` and say so in the PR's `## Review`.

- [ ] **Step 6: Prove the timer test can go red**

Comment out the line `scheduler.postDelayed(timeout, remainingMillis);` in the scratch copy only (`app/src/main/java/app/rookdex/AgeSignalsCheck.java`), run `./gradlew --no-daemon testDebugUnitTest` as above, and expect `taskThatNeverFinishesLaunchesAtTheBudget` and `pausedTimeDoesNotCountTowardTheBudget` to fail. Copy the real file back over it.

- [ ] **Step 7: Commit**

```bash
cd ../rookdex-lf
git add docs/android/age-signals/AgeSignalsCheck.java docs/android/age-signals/AgeSignalsCheckTest.java docs/superpowers/plans/2026-12-01-play-age-signals.md
git commit -m "Add the age signals check for the Android wrapper with JUnit tests for every answer, pause and timeout"
```

---

### Task 2: `patch.mjs` and its Vitest suite

**Files:**
- Create: `src/test/fixtures/bubblewrap-1.27.0/app/build.gradle` (verbatim copy of `../rookdex-android/app/build.gradle`)
- Create: `src/test/fixtures/bubblewrap-1.27.0/app/src/main/java/app/rookdex/LauncherActivity.java` (verbatim copy)
- Create: `src/test/android-age-signals-patch.test.ts`
- Create: `docs/android/age-signals/patch.mjs`

**Interfaces:**
- Consumes: `docs/android/age-signals/AgeSignalsCheck.java` and `AgeSignalsCheckTest.java` from Task 1; `AgeSignalsCheck.forActivity(Activity, Runnable)`, `start()`, `onResume()`, `onPause()`, `cancel()`.
- Produces: CLI `node <path>/patch.mjs [--check]`, run from a Bubblewrap project folder. Exit code 0 on success (or "already patched", or a passing check), 1 on any refusal, with a one-line reason on stderr that starts with `patch.mjs:`. Marker string in every inserted block: `rookdex:age-signals`.

- [ ] **Step 1: Copy the fixtures**

```bash
cd ../rookdex-lf
mkdir -p src/test/fixtures/bubblewrap-1.27.0/app/src/main/java/app/rookdex
cp ../rookdex-android/app/build.gradle src/test/fixtures/bubblewrap-1.27.0/app/build.gradle
cp ../rookdex-android/app/src/main/java/app/rookdex/LauncherActivity.java src/test/fixtures/bubblewrap-1.27.0/app/src/main/java/app/rookdex/
git check-ignore -v src/test/fixtures/bubblewrap-1.27.0/app/build.gradle src/test/fixtures/bubblewrap-1.27.0/app/src/main/java/app/rookdex/LauncherActivity.java; echo "exit $?"
grep -c 'applicationId "app.rookdex"' src/test/fixtures/bubblewrap-1.27.0/app/build.gradle
```

Expected: `check-ignore` prints nothing and `exit 1` (neither file is ignored); `grep -c` prints `1`. Both files are Bubblewrap 1.27.0 output from 19.11 (bundle 2) and hold no secrets: the signing values only ever come in as build flags.

- [ ] **Step 2: Write the failing tests**

Create `src/test/android-age-signals-patch.test.ts` with the Write tool (not a heredoc: it holds backslashes):

```ts
import { spawnSync } from "node:child_process"
import {
	cpSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { afterEach, describe, expect, it } from "vitest"

// Age signals spec, Testing: the patch runs against fixture copies of Bubblewrap 1.27.0's files.
const script = fileURLToPath(new URL("../../docs/android/age-signals/patch.mjs", import.meta.url))
const sources = fileURLToPath(new URL("../../docs/android/age-signals/", import.meta.url))
const fixture = fileURLToPath(new URL("./fixtures/bubblewrap-1.27.0/", import.meta.url))
const gradle = "app/build.gradle"
const launcher = "app/src/main/java/app/rookdex/LauncherActivity.java"
const copies = {
	"AgeSignalsCheck.java": "app/src/main/java/app/rookdex/AgeSignalsCheck.java",
	"AgeSignalsCheckTest.java": "app/src/test/java/app/rookdex/AgeSignalsCheckTest.java",
}

const made: string[] = []
afterEach(() => {
	for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true })
})

/** A temp copy of the fixture project, or an empty folder. */
function project(withFiles = true): string {
	const dir = mkdtempSync(join(tmpdir(), "age-signals-"))
	made.push(dir)
	if (withFiles) cpSync(fixture, dir, { recursive: true })
	return dir
}

function run(dir: string, ...args: string[]) {
	return spawnSync(process.execPath, [script, ...args], { cwd: dir, encoding: "utf8" })
}

const read = (dir: string, file: string) => readFileSync(join(dir, file), "utf8")

/** Every file under `dir` with its bytes, so a test can prove nothing changed. */
function snapshot(dir: string): Record<string, string> {
	const files: Record<string, string> = {}
	for (const name of readdirSync(dir, { recursive: true }) as string[]) {
		const path = join(dir, name)
		if (statSync(path).isFile()) files[name.replaceAll("\\", "/")] = readFileSync(path, "latin1")
	}
	return files
}

describe("age signals patch (age signals spec, Files)", () => {
	it("adds the library, the test setup, the launcher hooks and both classes", () => {
		const dir = project()
		const result = run(dir)
		expect(result.status, result.stderr).toBe(0)

		const build = read(dir, gradle)
		expect(build).toContain(
			"        implementation 'com.google.androidbrowserhelper:androidbrowserhelper:2.7.4'\n" +
				"        implementation 'com.google.android.play:age-signals:0.0.6' // rookdex:age-signals\n" +
				"        testImplementation 'junit:junit:4.13.2' // rookdex:age-signals\n"
		)
		expect(build).toContain(
			"    testOptions { // rookdex:age-signals\n" +
				"        unitTests.returnDefaultValues = true\n" +
				"    }\n" +
				"    buildTypes {\n"
		)

		const java = read(dir, launcher)
		expect(java).toContain(
			"        super.onCreate(savedInstanceState);\n" +
				"        startAgeSignalsCheck(); // rookdex:age-signals\n"
		)
		expect(java).toContain("    protected boolean shouldLaunchImmediately() {\n        return false;\n")
		expect(java).toContain("AgeSignalsCheck.forActivity(this, this::launchTwa)")
		expect(java).toContain("        if (ageSignalsCheck != null) ageSignalsCheck.onResume();\n")
		expect(java).toContain("        if (ageSignalsCheck != null) ageSignalsCheck.onPause();\n")
		expect(java).toContain("        if (ageSignalsCheck != null) ageSignalsCheck.cancel();\n")
		expect(java).toContain(
			"import com.google.androidbrowserhelper.trusted.LauncherActivityMetadata; // rookdex:age-signals\n"
		)

		for (const [source, target] of Object.entries(copies)) {
			expect(read(dir, target)).toBe(readFileSync(join(sources, source), "utf8"))
		}
	})

	it("changes nothing on a second run", () => {
		const dir = project()
		expect(run(dir).status).toBe(0)
		const once = snapshot(dir)
		const again = run(dir)
		expect(again.status, again.stderr).toBe(0)
		expect(snapshot(dir)).toEqual(once)
	})

	it("stops on a missing anchor in the last file and writes nothing", () => {
		const dir = project()
		const path = join(dir, launcher)
		writeFileSync(
			path,
			readFileSync(path, "utf8").replace("        super.onCreate(savedInstanceState);\n", "")
		)
		const before = snapshot(dir)
		const result = run(dir)
		expect(result.status).toBe(1)
		expect(result.stderr).toContain("LauncherActivity.java")
		expect(result.stderr).toContain("super.onCreate(savedInstanceState);")
		expect(snapshot(dir)).toEqual(before)
	})

	it("creates nothing in an empty folder", () => {
		const dir = project(false)
		const result = run(dir)
		expect(result.status).toBe(1)
		expect(result.stderr).toContain("rookdex-android")
		expect(readdirSync(dir)).toEqual([])
	})

	it("refuses another app's project", () => {
		const dir = project()
		const path = join(dir, gradle)
		writeFileSync(
			path,
			readFileSync(path, "utf8").replace('applicationId "app.rookdex"', 'applicationId "com.example"')
		)
		const before = snapshot(dir)
		const result = run(dir)
		expect(result.status).toBe(1)
		expect(result.stderr).toContain('applicationId "app.rookdex"')
		expect(snapshot(dir)).toEqual(before)
	})

	it("refuses a partly patched file", () => {
		const dir = project()
		expect(run(dir).status).toBe(0)
		const path = join(dir, launcher)
		writeFileSync(
			path,
			readFileSync(path, "utf8").replace("        startAgeSignalsCheck(); // rookdex:age-signals\n", "")
		)
		const before = snapshot(dir)
		const result = run(dir)
		expect(result.status).toBe(1)
		expect(result.stderr).toContain("partly patched")
		expect(snapshot(dir)).toEqual(before)
	})

	it("keeps Windows line endings", () => {
		const dir = project()
		for (const file of [gradle, launcher]) {
			const path = join(dir, file)
			writeFileSync(path, readFileSync(path, "utf8").replaceAll("\n", "\r\n"))
		}
		expect(run(dir).status).toBe(0)
		for (const file of [gradle, launcher]) {
			const text = read(dir, file)
			expect(text).toContain("rookdex:age-signals\r\n")
			expect(text).not.toMatch(/[^\r]\n/)
		}
		const once = snapshot(dir)
		expect(run(dir).status).toBe(0)
		expect(snapshot(dir)).toEqual(once)
	})

	describe("--check", () => {
		it("fails on an unpatched project and writes nothing", () => {
			const dir = project()
			const before = snapshot(dir)
			const result = run(dir, "--check")
			expect(result.status).toBe(1)
			expect(result.stderr).toContain(launcher)
			expect(snapshot(dir)).toEqual(before)
		})

		it("passes on a patched project", () => {
			const dir = project()
			expect(run(dir).status).toBe(0)
			const result = run(dir, "--check")
			expect(result.status, result.stderr).toBe(0)
		})

		it("fails when a copied class is out of date", () => {
			const dir = project()
			expect(run(dir).status).toBe(0)
			const path = join(dir, copies["AgeSignalsCheck.java"])
			writeFileSync(path, `${readFileSync(path, "utf8")}// edited\n`)
			const result = run(dir, "--check")
			expect(result.status).toBe(1)
			expect(result.stderr).toContain(copies["AgeSignalsCheck.java"])
		})
	})
})
```

- [ ] **Step 3: Run the tests to see them fail**

Run: `cd ../rookdex-lf && npx vitest run src/test/android-age-signals-patch.test.ts`
Expected: FAIL in every test (the script doesn't exist, so `status` is 1 with "Cannot find module" where 0 was expected).

- [ ] **Step 4: Write `patch.mjs`**

Create `docs/android/age-signals/patch.mjs` with the Write tool:

```js
// Adds the Play age signals check to the Bubblewrap project in the current folder
// (docs/superpowers/specs/2026-12-01-play-age-signals-design.md). `bubblewrap update` wipes
// these edits, so this runs after every update, from `rookdex-android`:
//   node ..\rookdex\docs\android\age-signals\patch.mjs           apply (twice changes nothing)
//   node ..\rookdex\docs\android\age-signals\patch.mjs --check   write nothing, exit 1 if anything is missing
// Every anchor is found before anything is written, so a changed Bubblewrap template fails
// loudly instead of half-patching. Dev-only: never deployed.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const MARKER = "rookdex:age-signals"
const here = dirname(fileURLToPath(import.meta.url))
const gradle = "app/build.gradle"
const launcher = "app/src/main/java/app/rookdex/LauncherActivity.java"

const copies = [
	{ from: "AgeSignalsCheck.java", to: "app/src/main/java/app/rookdex/AgeSignalsCheck.java" },
	{ from: "AgeSignalsCheckTest.java", to: "app/src/test/java/app/rookdex/AgeSignalsCheckTest.java" },
]

// Anchors are exact lines from Bubblewrap 1.27.0's template. Files are processed in this order.
const edits = [
	{
		file: gradle,
		blocks: [
			{
				anchor: "        implementation 'com.google.androidbrowserhelper:androidbrowserhelper:2.7.4'",
				where: "after",
				lines: [
					`        implementation 'com.google.android.play:age-signals:0.0.6' // ${MARKER}`,
					`        testImplementation 'junit:junit:4.13.2' // ${MARKER}`,
				],
			},
			{
				anchor: "    buildTypes {",
				where: "before",
				lines: [
					`    testOptions { // ${MARKER}`,
					"        unitTests.returnDefaultValues = true",
					"    }",
				],
			},
		],
	},
	{
		file: launcher,
		blocks: [
			{
				anchor: "import android.os.Bundle;",
				where: "after",
				lines: [
					`import android.widget.ImageView; // ${MARKER}`,
					`import com.google.androidbrowserhelper.trusted.LauncherActivityMetadata; // ${MARKER}`,
				],
			},
			{
				anchor: "        extends com.google.androidbrowserhelper.trusted.LauncherActivity {",
				where: "after",
				lines: [
					`    // ${MARKER} start: added by docs/android/age-signals/patch.mjs`,
					"    private AgeSignalsCheck ageSignalsCheck;",
					"",
					"    @Override",
					"    protected boolean shouldLaunchImmediately() {",
					"        return false;",
					"    }",
					"",
					"    // Draws the splash at once, then asks Play. Done (or any failure) launches the web app.",
					"    private void startAgeSignalsCheck() {",
					"        if (isFinishing()) return;",
					"        try {",
					"            showAgeCheckSplash();",
					"            ageSignalsCheck = AgeSignalsCheck.forActivity(this, this::launchTwa);",
					"            ageSignalsCheck.start();",
					"        } catch (RuntimeException e) {",
					"            ageSignalsCheck = null;",
					"            launchTwa();",
					"        }",
					"    }",
					"",
					"    // The base class only draws its splash inside launchTwa(); until then the window is see-through.",
					"    private void showAgeCheckSplash() {",
					"        LauncherActivityMetadata metadata = LauncherActivityMetadata.parse(this);",
					"        ImageView splash = new ImageView(this);",
					"        splash.setBackgroundColor(getColor(metadata.splashScreenBackgroundColorId));",
					"        if (metadata.splashImageDrawableId != 0) {",
					"            splash.setImageResource(metadata.splashImageDrawableId);",
					"        }",
					"        splash.setScaleType(getSplashImageScaleType());",
					"        setContentView(splash);",
					"    }",
					"",
					"    @Override",
					"    protected void onResume() {",
					"        super.onResume();",
					"        if (ageSignalsCheck != null) ageSignalsCheck.onResume();",
					"    }",
					"",
					"    @Override",
					"    protected void onPause() {",
					"        if (ageSignalsCheck != null) ageSignalsCheck.onPause();",
					"        super.onPause();",
					"    }",
					"",
					"    @Override",
					"    protected void onDestroy() {",
					"        if (ageSignalsCheck != null) ageSignalsCheck.cancel();",
					"        super.onDestroy();",
					"    }",
					`    // ${MARKER} end`,
				],
			},
			{
				anchor: "        super.onCreate(savedInstanceState);",
				where: "after",
				lines: [`        startAgeSignalsCheck(); // ${MARKER}`],
			},
		],
	},
]

class Refusal extends Error {}

/** Line indexes where `line` sits, compared without a trailing carriage return. */
function find(lines, line) {
	return lines.flatMap((text, index) => (text === line ? [index] : []))
}

/** True when the block sits right next to its anchor. */
function hasBlock(lines, block) {
	const [at] = find(lines, block.anchor)
	if (at === undefined) return false
	const start = block.where === "after" ? at + 1 : at - block.lines.length
	return block.lines.every((line, offset) => lines[start + offset] === line)
}

/** The writes this run needs, in order, without touching the disk. */
function plan(target) {
	const gradlePath = join(target, gradle)
	if (!existsSync(gradlePath)) {
		throw new Refusal(`${gradle} not found. Run this from rookdex-android after bubblewrap update.`)
	}
	if (!readFileSync(gradlePath, "utf8").includes('applicationId "app.rookdex"')) {
		throw new Refusal(`${gradle} has no applicationId "app.rookdex". Wrong folder?`)
	}

	const writes = []
	for (const edit of edits) {
		const path = join(target, edit.file)
		if (!existsSync(path)) throw new Refusal(`${edit.file} not found.`)
		const original = readFileSync(path, "utf8")
		const eol = original.includes("\r\n") ? "\r\n" : "\n"
		const lines = original.split(/\r?\n/)
		const present = edit.blocks.filter((block) => hasBlock(lines, block)).length
		if (present === edit.blocks.length) continue
		if (present > 0 || original.includes(MARKER)) {
			throw new Refusal(
				`${edit.file} is partly patched. Run bubblewrap update again, then this script.`
			)
		}
		for (const block of edit.blocks) {
			const found = find(lines, block.anchor)
			if (found.length !== 1) {
				throw new Refusal(
					`${edit.file}: expected the line "${block.anchor.trim()}" once, found it ${found.length} times. ` +
						"Bubblewrap's template changed: update the anchors in patch.mjs. Nothing was written."
				)
			}
			lines.splice(block.where === "after" ? found[0] + 1 : found[0], 0, ...block.lines)
		}
		writes.push({ path, label: edit.file, data: lines.join(eol) })
	}

	for (const copy of copies) {
		const source = readFileSync(join(here, copy.from))
		const path = join(target, copy.to)
		if (existsSync(path) && readFileSync(path).equals(source)) continue
		writes.push({ path, label: copy.to, data: source })
	}
	return writes
}

function main(args) {
	const check = args.includes("--check")
	let writes
	try {
		writes = plan(process.cwd())
	} catch (error) {
		if (!(error instanceof Refusal)) throw error
		console.error(`patch.mjs: ${error.message}`)
		return 1
	}
	if (check) {
		for (const write of writes) console.error(`patch.mjs: missing or out of date: ${write.label}`)
		if (writes.length > 0) return 1
		console.log("patch.mjs: every age signals edit is in place.")
		return 0
	}
	for (const write of writes) {
		mkdirSync(dirname(write.path), { recursive: true })
		writeFileSync(write.path, write.data)
	}
	console.log(
		writes.length > 0
			? `patch.mjs: patched ${writes.map((write) => write.label).join(", ")}`
			: "patch.mjs: already patched, nothing to do."
	)
	return 0
}

process.exitCode = main(process.argv.slice(2))
```

- [ ] **Step 5: Run the tests to see them pass**

Run: `cd ../rookdex-lf && npx vitest run src/test/android-age-signals-patch.test.ts`
Expected: PASS, 10 tests.

- [ ] **Step 6: Prove the anchor test can go red**

Temporarily add `writeFileSync(path, lines.join(eol))` right after the line `writes.push({ path, label: edit.file, data: lines.join(eol) })` in `plan()`, so each file is written as soon as it is planned. Run the test file again and expect "stops on a missing anchor in the last file and writes nothing" to fail because `app/build.gradle` changed. Remove the added line and rerun to green.

- [ ] **Step 7: Lint**

Run: `cd ../rookdex-lf && npm run lint`
Expected: no new diagnostics against `main` (compare with `npx biome ci --colors=off --max-diagnostics=500 . 2>&1 | tail -3` on `origin/main` if the counts differ). Fix any finding in the two new files.

- [ ] **Step 8: Commit**

```bash
cd ../rookdex-lf
git add docs/android/age-signals/patch.mjs src/test/android-age-signals-patch.test.ts src/test/fixtures/bubblewrap-1.27.0/app/build.gradle src/test/fixtures/bubblewrap-1.27.0/app/src/main/java/app/rookdex/LauncherActivity.java
git commit -m "Add the patch script that puts the age check back into the Bubblewrap project after every update, with a check mode for uploads"
```

---

### Task 3: Build the patched project end to end

No new repo files. This proves the patch output compiles, the tests pass inside it, and the release build carries the library.

**Interfaces:**
- Consumes: `patch.mjs` (Task 2), both Java files (Task 1).
- Produces: numbers for the PR body: test count, `aapt2` version line, the merged manifest line, unsigned release APK size.

- [ ] **Step 1: Fresh scratch copy, patch, check**

```bash
cd ../rookdex-lf
rm -rf .superpowers/age-signals-android
mkdir -p .superpowers/age-signals-android
tar -C ../rookdex-android \
  --exclude=./build --exclude=./app/build --exclude=./.gradle \
  --exclude='*.aab' --exclude='*.apk' --exclude='*.idsig' \
  --exclude='*.keystore' --exclude='*.jks' --exclude=signing-key-info.txt \
  -cf - . | tar -C .superpowers/age-signals-android -xf -
printf 'sdk.dir=%s\n' "$(cygpath -m ~/.bubblewrap/android_sdk)" > .superpowers/age-signals-android/local.properties
cd .superpowers/age-signals-android
node ../../docs/android/age-signals/patch.mjs --check; echo "check before: $?"
node ../../docs/android/age-signals/patch.mjs
node ../../docs/android/age-signals/patch.mjs
node ../../docs/android/age-signals/patch.mjs --check; echo "check after: $?"
```

Expected: `check before: 1`, then a `patched` line naming all four files (`app/build.gradle`, `LauncherActivity.java`, `AgeSignalsCheck.java`, `AgeSignalsCheckTest.java`), then `already patched, nothing to do.`, then `check after: 0`.

- [ ] **Step 2: Unit tests and an unsigned release build**

```bash
cd ../rookdex-lf/.superpowers/age-signals-android
JAVA_HOME="$(cygpath -w ~/.bubblewrap/jdk/jdk-17.0.21+9)" ./gradlew --no-daemon testDebugUnitTest assembleRelease
grep -o 'tests="[0-9]*" skipped="[0-9]*" failures="[0-9]*" errors="[0-9]*"' app/build/test-results/testDebugUnitTest/TEST-app.rookdex.AgeSignalsCheckTest.xml
```

Expected: `BUILD SUCCESSFUL` (R8 runs, since release has `minifyEnabled true`) and `tests="16" skipped="0" failures="0" errors="0"`. A compile error in `LauncherActivity.java` means a block in `patch.mjs` is wrong: fix it there, rerun Task 2's Vitest file, then redo this task from Step 1.

- [ ] **Step 3: Read the package**

This build still has version code 2 (Task 4 raises it in `twa-manifest.json`, which only reaches `app/build.gradle` through `bubblewrap update`, my step). Check the library, not the version:

```bash
cd ../rookdex-lf/.superpowers/age-signals-android
APK=$(find app/build/outputs/apk/release -name '*.apk' | head -1); echo "$APK"
~/.bubblewrap/android_sdk/build-tools/36.1.0/aapt2 dump badging "$APK" | head -1
find app/build/intermediates -path '*release*' -name AndroidManifest.xml -path '*merged_manifest*' | head -1 | xargs grep -c 'com.google.android.play.agesignals.AgeSharingConsentWrapperActivity'
```

Expected: `package: name='app.rookdex' versionCode='2' versionName='1.1.0' ...` and a count of `1`. Note both lines for the PR body.

- [ ] **Step 4: Read the library's license**

```bash
find ~/.gradle/caches/modules-2/files-2.1/com.google.android.play/age-signals/0.0.6 -name '*.pom' | head -1 | xargs sed -n '/<licenses>/,/<\/licenses>/p'
```

Expected: a `<licenses>` block. Copy its name and URL into the runbook bullet in Task 5 Step 2 and into the PR body. If there is no block, say so in the PR's `## Review` and link Google's Play Core SDK terms page instead, marked "confirm".

- [ ] **Step 5: No commit** (nothing in the repo changed). Leave `.superpowers/age-signals-android/` in place for review; it is gitignored.

---

### Task 4: Version, privacy page and Play form notes

**Files:**
- Modify: `docs/android/twa-manifest.json` (`appVersion`, `appVersionCode`)
- Modify: `src/locales/en.json:339` (`privacy.androidBody`) and add `privacy.androidAgeCheck` after it
- Modify: `src/locales/nb.json:339` (same keys)
- Modify: `src/pages/[locale]/privacy.astro:17` (`UPDATED`) and `:79-80` (new paragraph)
- Modify: `src/test/privacy-page.test.ts` (new test)
- Modify: `docs/android/data-safety.md:9`
- Modify: `docs/android/content-rating.md:12`
- Modify: `docs/superpowers/specs/2026-12-01-play-age-signals-design.md` (the privacy sentence, to the wording in Global Constraints)

**Interfaces:**
- Consumes: nothing from earlier tasks.
- Produces: translation key `privacy.androidAgeCheck` (en, nb).

- [ ] **Step 1: Write the failing privacy test**

In `src/test/privacy-page.test.ts`, add after the "does not claim the Android app always opens in Chrome" test:

```ts
	it.each(["en", "nb"] as const)(
		"says what the Android app asks Google Play at launch in %s (age signals spec)",
		async (locale) => {
			const { t } = translator(locale)
			const doc = await page(locale)
			const paragraphs = [
				...doc.querySelectorAll('section[aria-labelledby="privacy-android"] p'),
			].map((p) => text(p))
			expect(paragraphs[1]).toBe(t("privacy.androidAgeCheck"))
			if (locale === "en") {
				expect(paragraphs[1]).toBe(
					"Each time it starts, the Android app asks Google Play whether a law where you live requires an age check. Only where it does, it asks Google Play for an age signal (your age range and related details, such as whether a parent approved a change), and it never stores or sends the answer."
				)
			}
		}
	)
```

Run: `cd ../rookdex-lf && npx vitest run src/test/privacy-page.test.ts`
Expected: FAIL (`paragraphs[1]` is the Chrome link text, and the key is missing).

- [ ] **Step 2: Add the copy**

`src/locales/en.json`, replace the `privacy.androidBody` line and add the new key after it:

```json
	"privacy.androidBody": "The Rookdex app on Google Play is this website, opened in a browser on your phone, plus the age check described below. The browser is usually Chrome, but it can be another browser you have set as your default. Everything on this page applies to the app, and the browser's own privacy policy applies to the browser.",
	"privacy.androidAgeCheck": "Each time it starts, the Android app asks Google Play whether a law where you live requires an age check. Only where it does, it asks Google Play for an age signal (your age range and related details, such as whether a parent approved a change), and it never stores or sends the answer.",
```

`src/locales/nb.json`, the same two keys:

```json
	"privacy.androidBody": "Rookdex-appen på Google Play er dette nettstedet, åpnet i en nettleser på telefonen, pluss alderssjekken som er beskrevet under. Som regel er nettleseren Chrome, men det kan være en annen nettleser du har valgt som standard. Alt på denne siden gjelder for appen, og nettleserens egen personvernerklæring gjelder for nettleseren.",
	"privacy.androidAgeCheck": "Hver gang Android-appen starter, spør den Google Play om en lov der du bor krever en alderssjekk. Bare der det gjør det, ber den Google Play om et alderssignal (aldersgruppen din og tilhørende detaljer, for eksempel om en forelder har godkjent en endring), og den verken lagrer eller sender svaret.",
```

The Norwegian text is a draft: I approve it in the PR (flag it in the body).

`src/pages/[locale]/privacy.astro`, in the `privacy-android` section, between `<p>{t("privacy.androidBody")}</p>` and the link paragraph:

```astro
			<p>{t("privacy.androidAgeCheck")}</p>
```

and move `UPDATED` to the commit day. Run `date +"%Y-%m-%d %A"` first and use its date:

```ts
const UPDATED = new Date("<the date printed above>T00:00:00Z")
```

- [ ] **Step 3: Run the privacy tests**

Run: `cd ../rookdex-lf && npx vitest run src/test/privacy-page.test.ts`
Expected: PASS, every test (the Chrome test still reads the first paragraph, and the link test still finds two links).

- [ ] **Step 4: Version and form notes**

`docs/android/twa-manifest.json`:

```json
	"appVersion": "1.2.0",
	"appVersionCode": 3,
```

`docs/android/data-safety.md` line 9, replace the last sentence of the answer cell, "No account, no cookies, no analytics, no ads, no SDKs.", with:

```
No account, no cookies, no analytics, no ads. The wrapper uses two Google libraries: android-browser-helper, which opens rookdex.app, and the Play Age Signals library, which at launch asks Google Play whether a law requires an age check and only then asks for an age signal. Neither collects data, and Rookdex never stores or sends the answer.
```

`docs/android/content-rating.md` line 12, replace "No. The package holds only the icon, the splash screen and the wrapper that opens rookdex.app." with:

```
No. The package holds only the icon, the splash screen, the wrapper that opens rookdex.app and an age check that asks Google Play for an age signal where a law requires it. The answer is never shown or kept.
```

- [ ] **Step 5: Full suite, lint, astro check**

```bash
cd ../rookdex-lf
npx vitest run
npm run lint
npx astro check 2>&1 | tail -3
```

Expected: every test passes, and the total is the baseline plus 12 (10 patch tests, 2 privacy cases). Take the baseline from `npx vitest run` on the branch before Task 2 starts, not from memory, lint shows no new diagnostics, `astro check` 0 errors.

- [ ] **Step 6: Commit**

```bash
cd ../rookdex-lf
git add docs/superpowers/specs/2026-12-01-play-age-signals-design.md docs/android/twa-manifest.json src/locales/en.json src/locales/nb.json "src/pages/[locale]/privacy.astro" src/test/privacy-page.test.ts docs/android/data-safety.md docs/android/content-rating.md
git commit -m "Say on the privacy page and in the Play form notes what the Android app asks Google Play at launch, and raise the wrapper to 1.2.0 (3)"
```

---

### Task 5: Runbook, review and PR

**Files:**
- Modify: `docs/android/runbook.md` (sections New bundles and Build a bundle)

- [ ] **Step 1: New bundles section**

After the bullet that starts "- [ ] What a tester sees in bundle 2 is the shortcuts", add:

```markdown
- [ ] Bundle 3 (`1.2.0`, version code `3`) carries the wrapper change for the age check (`docs/superpowers/specs/2026-12-01-play-age-signals-design.md`). The privacy page change deploys first: check that rookdex.app/en/privacy/ names the age check before the upload.
- [ ] Bundle 3 checks before the upload, on a release build signed with the upload key and sideloaded after uninstalling the Play copy: the app opens with no prompt and without a URL bar, the shortcuts still work, it still opens in flight mode, and after rotating and pressing Home during the launch `adb shell dumpsys activity activities` shows one web app and no leftover `LauncherActivity`.
- [ ] Bundle 3 startup budget: a 60 fps screen recording of 5 cold launches each of bundle 2 and bundle 3, after `adb shell am force-stop com.android.vending` and `adb shell am force-stop app.rookdex`. Frames from the tap to the first frame that isn't the home screen go in the PR. The median may grow by 150 ms at most on the slowest tester phone.
- The US and Brazil stay off the Play country list until I decide in issue #154 what each law asks beyond the request (decision of 20 November).
```

- [ ] **Step 2: Build a bundle section**

Change "Steps 2 and 3 run in `rookdex-android`" to "Steps 2 to 7 run in `rookdex-android`".

Replace the numbered steps 3 and 4 (build and upload) so the list reads 1 to 7. Steps 1 and 2 stay as they are. The new steps 3 and 4, then the old step 3 as step 5 (text unchanged), then:

```markdown
3. Put the age check back in (`bubblewrap update` wipes it):

   ```powershell
   node ..\rookdex\docs\android\age-signals\patch.mjs
   ```

4. Run the age check's unit tests:

   ```powershell
   $env:JAVA_HOME = "$HOME\.bubblewrap\jdk\jdk-17.0.21+9"; $env:ANDROID_HOME = "$HOME\.bubblewrap\android_sdk"; .\gradlew.bat testDebugUnitTest
   ```
```

and after the old step 3 (now 5):

```markdown
6. Check that the age check is still in place and the library is the one I checked:

   ```powershell
   node ..\rookdex\docs\android\age-signals\patch.mjs --check
   Get-ChildItem -Recurse "$HOME\.gradle\caches\modules-2\files-2.1\com.google.android.play\age-signals\0.0.6" -Filter *.aar | Get-FileHash
   ```

   The hash must be `D4CD5E5DB6B53F3C51B784BD9AE648B1A2B4EB51B5D9B5DEE276809BF0A8E36D`. Anything else: stop, don't upload.

7. Upload `app-release-bundle.aab` from `rookdex-android` to Play.
```

In the bullet that starts "If `build` says "There are changes in twa-manifest.json"", change its end from "and run step 2 first." to "and run step 2 first, then the patch again (step 3)."

Add one bullet at the end of the Build a bundle bullets:

```markdown
- [ ] Every bundle: the age signals [release notes](https://developer.android.com/google/play/age-signals/release-notes) show no newer version and no deprecation. Dependabot can't see this version: it lives in `patch.mjs`. License: <the POM's license name and URL from Task 3 Step 4>, checked <that day's date>.
```

Read the whole Build a bundle section back once and check that every step number referenced in the text matches the new 1 to 7 list.

- [ ] **Step 3: Commit**

```bash
cd ../rookdex-lf
git add docs/android/runbook.md
git commit -m "Add the patch, unit test and check steps to the bundle runbook, and bundle 3's checks before upload"
```

- [ ] **Step 4: Verify the branch**

```bash
cd ../rookdex-lf
npx vitest run 2>&1 | tail -4
npm run lint 2>&1 | tail -3
npx astro check 2>&1 | tail -3
git status -sb
grep -rn "—" docs/android/age-signals docs/android/runbook.md docs/android/data-safety.md docs/android/content-rating.md src/test/android-age-signals-patch.test.ts; echo "em dashes: $?"
grep -rn "Log\.\|println" docs/android/age-signals/AgeSignalsCheck.java; echo "logging: $?"
```

Expected: all tests pass, lint and `astro check` clean, the branch clean, `em dashes: 1`, `logging: 1`.

- [ ] **Step 5: Review gate**

Run `/code-review xhigh` on the branch diff against `origin/main`. Level xhigh because the change requests a personal data signal and changes the privacy policy text. Fix each bug or security finding, or show it is a false positive, and list every finding in the PR body's `## Review`. After the review, run `git status -sb` before committing anything (a review run can leave the worktree detached).

- [ ] **Step 6: Push and open the PR**

From `../rookdex-lf` (the T3 tool would push the main checkout's branch):

```bash
cd ../rookdex-lf
git push -u origin feat/age-signals
gh pr create --base main --head feat/age-signals --title "Ask Google Play for an age signal at launch in mandatory regions" --body-file .superpowers/pr-age-signals-body.md
```

The body (written to `.superpowers/pr-age-signals-body.md` first) holds: what changed and why (spec link, issue #154), the verified numbers from Tasks 1 to 4 (JUnit count, Vitest count, `aapt2` line, merged manifest count), the Norwegian privacy sentence flagged for my approval, `## Review`, and my steps after merge (below). Then `link_pull_request` with the PR URL.

---

## After merge (my steps, in this order)

1. The web deploy lands: rookdex.app/en/privacy/ and rookdex.app/nb/privacy/ show the new paragraph.
2. In Windows Terminal, from `rookdex-android`: runbook Build a bundle steps 2 to 6. Expected from `aapt2 dump badging` on the signed bundle's APK: `versionCode='3' versionName='1.2.0'`.
3. Bundle 3 checks and the startup budget from New bundles, with the numbers added to the PR as a comment.
4. Upload to the closed track with release notes in English and Norwegian.
5. Then the tester update email (Norwegian, sent once bundle 3's contents are fixed), then the production reapplication.

> Stress-tested 2026-12-01 (skill 264e9f0): 5 applied, 1 adapted, 1 decided by me. Rejected with cites: the timer racing Play's consent prompt (no prompt in mandatory US states, memory `play-age-signals` 01.12; mandatory regions are off the country list), and the fully qualified `AgeSharingConsentWrapperActivity` grep (read from the 0.0.6 AAR's own manifest on 01.12).
