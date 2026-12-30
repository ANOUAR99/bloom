import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActiveTimerState,
  CompletionNotice,
  Task,
  UserSettings,
} from '../types';
import {
  playGentleChime,
  sendCompletionNotification,
  triggerGentleVibration,
} from '../utils/alerts';
import { generateId } from '../utils/timer';
import {
  computeRemainingSeconds,
  createInitialTimerState,
  pauseTimer,
  reconcileTimerState,
  resetTimer,
  resumeTimer,
  startTimer,
  syncIdleDurationWithSettings,
} from '../utils/timer';
import {
  completeSessionIdempotently,
  getTimerState,
  saveTimerState,
} from '../services/sessionService';

interface UsePomodoroOptions {
  settings: UserSettings;
  tasks: readonly Task[];
  hydrated: boolean;
  onSessionCompleted: () => Promise<void>;
  onError: (message: string) => void;
}

export function usePomodoro({
  settings,
  tasks,
  hydrated,
  onSessionCompleted,
  onError,
}: UsePomodoroOptions) {
  const [timerState, setTimerState] = useState<ActiveTimerState>(() =>
    createInitialTimerState(settings)
  );
  const [remainingSeconds, setRemainingSeconds] = useState<number>(
    () => timerState.remainingSeconds
  );
  const [recentCompletionNotice, setRecentCompletionNotice] =
    useState<CompletionNotice | null>(null);
  const [timerLoaded, setTimerLoaded] = useState(false);

  const stateRef = useRef(timerState);
  const settingsRef = useRef(settings);
  const tasksRef = useRef(tasks);
  const inFlightSessionIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    stateRef.current = timerState;
  }, [timerState]);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    tasksRef.current = tasks;
  }, [tasks]);

  const persistState = useCallback(async (next: ActiveTimerState) => {
    stateRef.current = next;
    setTimerState(next);
    setRemainingSeconds(computeRemainingSeconds(next, Date.now()));
    try {
      await saveTimerState(next);
    } catch {
      onError('Could not save timer state locally.');
    }
  }, [onError]);

  const triggerAlerts = useCallback(
    (sessionType: ActiveTimerState['sessionType'], pointsAwarded: number, returnedFromBackground: boolean) => {
      const s = settingsRef.current;
      if (s.soundEnabled) {
        playGentleChime();
      }
      if (s.vibrationEnabled) {
        triggerGentleVibration();
      }
      if (s.notificationsEnabled) {
        const title =
          sessionType === 'focus'
            ? 'Focus session complete! 🌷'
            : 'Break is over! ✨';
        const body =
          sessionType === 'focus'
            ? `Wonderful work! You earned +${pointsAwarded} points.${returnedFromBackground ? ' Ready for your break.' : ''}`
            : 'Whenever you are ready, start your next focus session.';
        sendCompletionNotification(title, body);
      }
    },
    []
  );

  const reconcile = useCallback(
    async (allowAutoStart: boolean, returnedFromBackground: boolean) => {
      const current = stateRef.current;
      if (current.status !== 'running' || current.expectedEndTime === null) {
        return;
      }

      const nowMs = Date.now();
      if (nowMs < current.expectedEndTime) {
        setRemainingSeconds(computeRemainingSeconds(current, nowMs));
        return;
      }

      // Guard against concurrent tick + visibilitychange finishing the same session twice
      if (inFlightSessionIdsRef.current.has(current.sessionId)) {
        return;
      }
      inFlightSessionIdsRef.current.add(current.sessionId);

      try {
        const { nextState, completedSession } = reconcileTimerState(
          current,
          settingsRef.current,
          nowMs,
          allowAutoStart,
          tasksRef.current
        );

        await persistState(nextState);

        if (completedSession) {
          const result = await completeSessionIdempotently(completedSession);
          await onSessionCompleted();

          if (!result.alreadyCompleted) {
            triggerAlerts(
              completedSession.type,
              result.pointsAwarded,
              returnedFromBackground
            );
            setRecentCompletionNotice({
              id: generateId('notice'),
              sessionType: completedSession.type,
              pointsAwarded: result.pointsAwarded,
              newFlowers: result.newFlowers,
              newAchievements: result.newAchievements,
              returnedFromBackground,
            });
          }
        }
      } catch {
        onError('Could not finish saving your completed session.');
      } finally {
        inFlightSessionIdsRef.current.delete(current.sessionId);
      }
    },
    [onError, onSessionCompleted, persistState, triggerAlerts]
  );

  // Load persisted timer state once app data is hydrated
  useEffect(() => {
    if (!hydrated || timerLoaded) return;
    let cancelled = false;
    (async () => {
      try {
        const stored = await getTimerState();
        if (cancelled) return;
        const initial = stored
          ? syncIdleDurationWithSettings(stored, settingsRef.current)
          : createInitialTimerState(settingsRef.current);

        stateRef.current = initial;
        setTimerState(initial);
        setRemainingSeconds(computeRemainingSeconds(initial, Date.now()));
        setTimerLoaded(true);

        if (initial.status === 'running' && initial.expectedEndTime !== null) {
          // Returning from closed/reopened app never auto-starts the next phase
          await reconcile(false, true);
        }
      } catch {
        if (!cancelled) {
          setTimerLoaded(true);
          onError('Could not restore saved timer state.');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrated, timerLoaded, reconcile, onError]);

  // Keep idle timer duration synced if user changes durations in Settings
  useEffect(() => {
    if (!timerLoaded) return;
    const synced = syncIdleDurationWithSettings(stateRef.current, settings);
    if (synced !== stateRef.current) {
      void persistState(synced);
    }
  }, [
    timerLoaded,
    settings,
    settings.focusMinutes,
    settings.shortBreakMinutes,
    settings.longBreakMinutes,
    persistState,
  ]);

  // High-precision foreground tick derived strictly from expectedEndTime
  useEffect(() => {
    if (!timerLoaded || timerState.status !== 'running') return;
    const interval = window.setInterval(() => {
      void reconcile(true, false);
    }, 250);
    return () => window.clearInterval(interval);
  }, [timerLoaded, timerState.status, reconcile]);

  // Instant reconciliation when returning from lock screen, app switch, or bfcache
  useEffect(() => {
    if (!timerLoaded) return;
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void reconcile(false, true);
      }
    };
    const handleFocus = () => {
      void reconcile(false, true);
    };
    const handlePageShow = () => {
      void reconcile(false, true);
    };

    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('pageshow', handlePageShow);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [timerLoaded, reconcile]);

  const reloadTimerState = useCallback(async () => {
    const stored = await getTimerState();
    const next = stored
      ? syncIdleDurationWithSettings(stored, settingsRef.current)
      : createInitialTimerState(settingsRef.current);
    stateRef.current = next;
    setTimerState(next);
    setRemainingSeconds(computeRemainingSeconds(next, Date.now()));
  }, []);

  const start = useCallback(async () => {
    await persistState(startTimer(stateRef.current, Date.now()));
  }, [persistState]);

  const pause = useCallback(async () => {
    await persistState(pauseTimer(stateRef.current, Date.now()));
  }, [persistState]);

  const resume = useCallback(async () => {
    await persistState(resumeTimer(stateRef.current, Date.now()));
  }, [persistState]);

  const reset = useCallback(async () => {
    await persistState(resetTimer(stateRef.current, settingsRef.current, Date.now()));
  }, [persistState]);

  const selectTask = useCallback(
    async (taskId: string | null) => {
      const next: ActiveTimerState = {
        ...stateRef.current,
        selectedTaskId: taskId,
        updatedAt: new Date().toISOString(),
      };
      await persistState(next);
    },
    [persistState]
  );

  const dismissNotice = useCallback(() => {
    setRecentCompletionNotice(null);
  }, []);

  const progressRatio =
    timerState.durationSeconds > 0
      ? Math.max(
          0,
          Math.min(1, 1 - remainingSeconds / timerState.durationSeconds)
        )
      : 0;

  return {
    timerState,
    timerLoaded,
    remainingSeconds,
    progressRatio,
    start,
    pause,
    resume,
    reset,
    selectTask,
    reloadTimerState,
    recentCompletionNotice,
    dismissNotice,
  };
}
