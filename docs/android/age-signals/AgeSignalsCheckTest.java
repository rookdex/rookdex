package app.rookdex;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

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
        check.start(false);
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
        check.start(false);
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
        check.start(false);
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
        check.start(false);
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
        check.start(false);
        check.onResume();
        play.features.setResult(features());
        assertEquals(1, done);
        assertEquals(0, play.accessCalls);
    }

    @Test
    public void mandatoryAndSharedChecksOnceThenLaunches() {
        ScriptedManager play = new ScriptedManager();
        AgeSignalsCheck check = check(play);
        check.start(false);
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
        check.start(false);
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
        check.start(false);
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
        check.start(false);
        assertEquals(0, done);
        check.onResume();
        assertEquals(1, done);
        assertEquals(0, clock.pending.size());
    }

    @Test
    public void mandatoryAnswerWhilePausedRequestsAccessOnlyOnResume() {
        ScriptedManager play = new ScriptedManager();
        AgeSignalsCheck check = check(play);
        check.start(false);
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
        check.start(false);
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
        check.start(false);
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
        check.start(false);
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
        check.start(false);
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
        check.start(false);
        play.features.setResult(features());
        assertEquals(0, done);
        check.onResume();
        assertEquals(1, done);
    }

    @Test
    public void accessAnswerWhilePausedWaitsForResume() {
        ScriptedManager play = new ScriptedManager();
        AgeSignalsCheck check = check(play);
        check.start(false);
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

    @Test
    public void notSharedNeverChecksTheSignal() {
        ScriptedManager play = new ScriptedManager();
        AgeSignalsCheck check = check(play);
        check.start(false);
        check.onResume();
        play.features.setResult(features(ApplicableAgeFeature.MANDATORY_SHARING));
        play.access.setResult(access(AgeSignalsStatus.NOT_SHARED));
        assertEquals(0, play.signalCalls);
        assertEquals(1, done);
    }

    @Test
    public void verificationRequiredNeverChecksTheSignal() {
        ScriptedManager play = new ScriptedManager();
        AgeSignalsCheck check = check(play);
        check.start(false);
        check.onResume();
        play.features.setResult(features(ApplicableAgeFeature.MANDATORY_SHARING));
        play.access.setResult(access(AgeSignalsStatus.VERIFICATION_REQUIRED));
        assertEquals(0, play.signalCalls);
        assertEquals(1, done);
    }

    // Asking Play for access stops the budget: Play's consent screen may take a moment to open,
    // and the web app must not open over or under it. A backup limit ends a hung request.

    @Test
    public void accessRequestStopsTheBudgetUntilPlaysScreenHasComeAndGone() {
        ScriptedManager play = new ScriptedManager();
        AgeSignalsCheck check = check(play);
        check.start(false);
        check.onResume();
        clock.advance(1000);
        play.features.setResult(features(ApplicableAgeFeature.MANDATORY_SHARING));
        clock.advance(AgeSignalsCheck.BUDGET_MILLIS);
        assertEquals(0, done);
        check.onPause();
        clock.advance(10000);
        check.onResume();
        clock.advance(499);
        assertEquals(0, done);
        clock.advance(1);
        assertEquals(1, done);
    }

    @Test
    public void accessRequestThatNeverAnswersLaunchesAtTheBackupLimit() {
        ScriptedManager play = new ScriptedManager();
        AgeSignalsCheck check = check(play);
        check.start(false);
        check.onResume();
        play.features.setResult(features(ApplicableAgeFeature.MANDATORY_SHARING));
        clock.advance(AgeSignalsCheck.ACCESS_WAIT_MILLIS - 1);
        assertEquals(0, done);
        clock.advance(1);
        assertEquals(1, done);
        clock.advance(5000);
        assertEquals(1, done);
    }

    @Test
    public void accessAnswerWithoutAScreenRestartsTheBudget() {
        ScriptedManager play = new ScriptedManager();
        AgeSignalsCheck check = check(play);
        check.start(false);
        check.onResume();
        clock.advance(1000);
        play.features.setResult(features(ApplicableAgeFeature.MANDATORY_SHARING));
        clock.advance(2000);
        play.access.setResult(access(AgeSignalsStatus.SHARED));
        assertEquals(1, play.signalCalls);
        clock.advance(499);
        assertEquals(0, done);
        clock.advance(1);
        assertEquals(1, done);
    }

    // A rotation while Play's consent screen is up recreates the launcher. The new one must not
    // ask a second time: the old answer is lost, so it launches once Play's screen has gone.

    @Test
    public void accessRequestedIsReportedOnceAsked() {
        ScriptedManager play = new ScriptedManager();
        AgeSignalsCheck check = check(play);
        check.start(false);
        check.onResume();
        assertFalse(check.accessRequested());
        play.features.setResult(features(ApplicableAgeFeature.MANDATORY_SHARING));
        assertTrue(check.accessRequested());
    }

    @Test
    public void restoredAfterAnAccessRequestLaunchesWithoutAskingAgain() {
        ScriptedManager play = new ScriptedManager();
        AgeSignalsCheck check = check(play);
        check.start(true);
        assertEquals(0, done);
        check.onResume();
        assertEquals(1, done);
        assertEquals(0, play.featureCalls);
        assertEquals(0, play.accessCalls);
        assertTrue(check.accessRequested());
    }

    // Home keeps the launcher and its check: a fast re-tap resumes it instead of starting a second
    // launcher, which the base class would close at once. If another launcher opened the web app
    // meanwhile, the launch count stops this one (tests below).

    @Test
    public void homeThenReturnCarriesOnWithTheSameCheck() {
        ScriptedManager play = new ScriptedManager();
        AgeSignalsCheck check = check(play);
        check.start(false);
        check.onResume();
        check.onPause();
        play.features.setResult(features());
        assertEquals(0, done);
        assertFalse(check.onResume());
        assertEquals(1, done);
        assertEquals(1, play.featureCalls);
    }

    // Back on Android 12+ parks a root launcher instead of finishing it. If a link then opens the
    // web app through a second launcher, the parked one must close on resume, not launch again.

    @Test
    public void resumeAfterAnotherLaunchFinishesWithoutLaunching() {
        ScriptedManager parkedPlay = new ScriptedManager();
        AgeSignalsCheck parked = check(parkedPlay);
        parked.start(false);
        parked.onResume();
        parked.onPause();

        ScriptedManager linkPlay = new ScriptedManager();
        AgeSignalsCheck link = check(linkPlay);
        link.start(false);
        assertFalse(link.onResume());
        linkPlay.features.setResult(features());
        assertEquals(1, done);

        assertTrue(parked.onResume());
        parkedPlay.features.setResult(features());
        clock.advance(5000);
        assertEquals(1, done);
        assertEquals(0, clock.pending.size());
    }

    @Test
    public void resumeAfterAFallbackLaunchFinishesWithoutLaunching() {
        ScriptedManager play = new ScriptedManager();
        AgeSignalsCheck parked = check(play);
        parked.start(false);
        parked.onResume();
        parked.onPause();
        AgeSignalsCheck.recordLaunch();
        assertTrue(parked.onResume());
        play.features.setResult(features());
        assertEquals(0, done);
    }

    @Test
    public void resumeWithNoOtherLaunchCarriesOn() {
        ScriptedManager play = new ScriptedManager();
        AgeSignalsCheck check = check(play);
        check.start(false);
        assertFalse(check.onResume());
        check.onPause();
        assertFalse(check.onResume());
        play.features.setResult(features());
        assertEquals(1, done);
        assertFalse(check.onResume());
    }

    // Back calls finish() before onPause, so an answer or the timer can land in between. The
    // base launchTwa() returns early then, so the check must neither count a launch nor ask Play.

    @Test
    public void answerWhileFinishingNeverLaunchesOrCounts() {
        FinishingActivity activity = new FinishingActivity();
        ScriptedManager play = new ScriptedManager();
        AgeSignalsCheck dying =
                new AgeSignalsCheck(play, activity, Runnable::run, clock, () -> done++);
        ScriptedManager laterPlay = new ScriptedManager();
        AgeSignalsCheck later = check(laterPlay);
        dying.start(false);
        dying.onResume();
        activity.finishing = true;
        play.features.setResult(features());
        assertEquals(0, done);
        assertEquals(0, clock.pending.size());
        assertFalse(later.onResume());
    }

    @Test
    public void timerWhileFinishingNeverLaunches() {
        FinishingActivity activity = new FinishingActivity();
        AgeSignalsCheck dying =
                new AgeSignalsCheck(
                        new ScriptedManager(), activity, Runnable::run, clock, () -> done++);
        dying.start(false);
        dying.onResume();
        activity.finishing = true;
        clock.advance(AgeSignalsCheck.BUDGET_MILLIS);
        assertEquals(0, done);
    }

    @Test
    public void mandatoryAnswerWhileFinishingNeverRequestsAccess() {
        FinishingActivity activity = new FinishingActivity();
        ScriptedManager play = new ScriptedManager();
        AgeSignalsCheck dying =
                new AgeSignalsCheck(play, activity, Runnable::run, clock, () -> done++);
        dying.start(false);
        dying.onResume();
        activity.finishing = true;
        play.features.setResult(features(ApplicableAgeFeature.MANDATORY_SHARING));
        assertEquals(0, play.accessCalls);
        assertEquals(0, done);
    }

    /** An activity the test can mark as finishing (the stub jar's isFinishing() returns false). */
    private static final class FinishingActivity extends Activity {
        boolean finishing;

        @Override
        public boolean isFinishing() {
            return finishing;
        }
    }

    /** A Play stand-in whose Tasks finish only when the test says so. */
    private static final class ScriptedManager implements AgeSignalsManager {
        final TaskCompletionSource<ApplicableAgeFeaturesResult> features = new TaskCompletionSource<>();
        /** When set, returned instead of the features source (for a ready-made Task). */
        Task<ApplicableAgeFeaturesResult> featuresTask;
        final TaskCompletionSource<AgeSignalsAccessResult> access = new TaskCompletionSource<>();
        final TaskCompletionSource<AgeSignalsResult> signals = new TaskCompletionSource<>();
        RuntimeException throwOnFeatures;
        int featureCalls;
        int accessCalls;
        int signalCalls;

        @Override
        public Task<ApplicableAgeFeaturesResult> getApplicableAgeFeatures(
                ApplicableAgeFeaturesRequest request) {
            featureCalls++;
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
