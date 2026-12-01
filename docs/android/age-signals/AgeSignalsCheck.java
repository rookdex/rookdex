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
    /** The most foreground time the launch waits for Play, outside an access request. */
    static final long BUDGET_MILLIS = 1500;

    /**
     * Asking Play for access stops the budget until Play's consent screen has come and gone, or
     * Play answers without one. This backup limit, in foreground time, ends a request that does
     * neither, so a hung Play call can't hold the launch forever.
     */
    static final long ACCESS_WAIT_MILLIS = 3000;

    /** The launch timer, behind an interface so tests control time. */
    interface Scheduler {
        long uptimeMillis();

        void postDelayed(Runnable task, long delayMillis);

        void remove(Runnable task);
    }

    /**
     * Web app launches from any launcher in this process. Back on Android 12+ parks a root
     * launcher instead of finishing it, so a link can open the web app through a second one; the
     * parked one sees the count move and closes instead of launching a second time.
     */
    private static int launches;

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
    /** Set once Play has been asked for access: its own screen may be on top from then on. */
    private boolean accessRequested;
    /** Access was requested and nothing has paused the activity or answered yet. */
    private boolean awaitingAccess;
    private boolean timerPosted;
    private long remainingMillis = BUDGET_MILLIS;
    private long resumedAt;
    /** The next step, held while the activity is paused so nothing runs from the background. */
    private Runnable pending;
    private final int launchesAtCreate = launches;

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

    /** Counts a launch that skipped the check (the launcher's fallback when wiring fails). */
    static void recordLaunch() {
        launches++;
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

    /**
     * Starts the check. A launcher recreated after it asked Play for access (a rotation under
     * Play's consent screen) passes true: the answer went to the old instance, so this one asks
     * nothing again and launches on its first resume.
     */
    void start(boolean accessRequestedBefore) {
        if (started) return;
        started = true;
        if (accessRequestedBefore) {
            accessRequested = true;
            finish();
            return;
        }
        try {
            manager.getApplicableAgeFeatures(ApplicableAgeFeaturesRequest.builder().build())
                    .addOnCompleteListener(executor, task -> step(() -> onFeatures(task)));
        } catch (RuntimeException e) {
            finish();
        }
    }

    /**
     * Returns true when another launcher opened the web app since this check was made: the check
     * stops and the activity should finish without launching.
     */
    boolean onResume() {
        resumed = true;
        if (done || canceled) return false;
        if (launches != launchesAtCreate) {
            cancel();
            return true;
        }
        startTimer(remainingMillis);
        Runnable next = pending;
        pending = null;
        if (next != null) next.run();
        return false;
    }

    /** Play's screen, Home or anything else on top: the budget resumes on the next onResume. */
    void onPause() {
        resumed = false;
        pauseTimer();
        awaitingAccess = false;
    }

    /** For onSaveInstanceState: a recreated launcher passes it to start(). */
    boolean accessRequested() {
        return accessRequested;
    }

    /** The activity is going away (rotation, Back, process end): never launch from it. */
    void cancel() {
        canceled = true;
        pending = null;
        stopTimer();
    }

    private void onFeatures(Task<ApplicableAgeFeaturesResult> task) {
        ApplicableAgeFeaturesResult result = result(task);
        Set<Integer> features = result != null ? result.features() : null;
        if (features == null || !features.contains(ApplicableAgeFeature.MANDATORY_SHARING)) {
            finish();
            return;
        }
        try {
            accessRequested = true;
            pauseTimer();
            awaitingAccess = true;
            startTimer(ACCESS_WAIT_MILLIS);
            manager.requestAgeSignalsAccess(
                            AgeSignalsAccessRequest.builder().setActivity(activity).build())
                    .addOnCompleteListener(executor, next -> step(() -> onAccess(next)));
        } catch (RuntimeException e) {
            finish();
        }
    }

    private void onAccess(Task<AgeSignalsAccessResult> task) {
        if (awaitingAccess) {
            // Play answered without its screen pausing the activity: back to the budget.
            stopTimer();
            awaitingAccess = false;
            startTimer(remainingMillis);
        }
        AgeSignalsAccessResult result = result(task);
        Integer status = result != null ? result.ageSignalsStatus() : null;
        if (status == null || status != AgeSignalsStatus.SHARED) {
            finish();
            return;
        }
        try {
            // The result is dropped on purpose: Rookdex keeps nothing (spec decision 2).
            manager.checkAgeSignals(AgeSignalsRequest.builder().build())
                    .addOnCompleteListener(executor, ignored -> finish());
        } catch (RuntimeException e) {
            finish();
        }
    }

    /** A failed or canceled Task has no result: treated like any other failure. */
    private static <T> T result(Task<T> task) {
        return task.isSuccessful() ? task.getResult() : null;
    }

    /** Runs a step now if the activity is in front, else on the next onResume. */
    private void step(Runnable action) {
        if (stopIfFinishing()) return;
        if (resumed) {
            action.run();
        } else {
            pending = action;
        }
    }

    /**
     * True when the check is over or the activity is finishing. Back calls finish() before
     * onPause, so an answer or the timer can land in between: launchTwa() would return early,
     * so nothing may be asked of Play and no launch may be counted.
     */
    private boolean stopIfFinishing() {
        if (done || canceled) return true;
        if (!activity.isFinishing()) return false;
        cancel();
        return true;
    }

    private void finish() {
        if (stopIfFinishing()) return;
        if (!resumed) {
            pending = this::finish;
            return;
        }
        done = true;
        stopTimer();
        launches++;
        onDone.run();
    }

    private void startTimer(long delayMillis) {
        resumedAt = scheduler.uptimeMillis();
        scheduler.postDelayed(timeout, delayMillis);
        timerPosted = true;
    }

    /** Stops the timer. Time spent on the budget comes off it; the backup limit is never resumed. */
    private void pauseTimer() {
        if (!timerPosted) return;
        stopTimer();
        if (!awaitingAccess) {
            remainingMillis = Math.max(0, remainingMillis - (scheduler.uptimeMillis() - resumedAt));
        }
    }

    private void stopTimer() {
        if (!timerPosted) return;
        scheduler.remove(timeout);
        timerPosted = false;
    }
}
