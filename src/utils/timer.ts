import {
  ActiveTimerState,
  PomodoroSession,
  SessionType,
  Task,
  UserSettings,
} from '../types';
import { toLocalDateKey } from './date';

export function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function getDurationSeconds(
  sessionType: SessionType,
  settings: Pick<
    UserSettings,
    'focusMinutes' | 'shortBreakMinutes' | 'longBreakMinutes'
  >
): number {
  switch (sessionType) {
    case 'focus':
      return Math.max(1, settings.focusMinutes) * 60;
    case 'shortBreak':
      return Math.max(1, settings.shortBreakMinutes) * 60;
    case 'longBreak':
      return Math.max(1, settings.longBreakMinutes) * 60;
  }
}

export function getSessionLabel(sessionType: SessionType): string {
  switch (sessionType) {
    case 'focus':
      return 'Focus Session';
    case 'shortBreak':
      return 'Short Break';
    case 'longBreak':
      return 'Long Break';
  }
}

export function createInitialTimerState(
  settings: UserSettings,
  overrides: Partial<ActiveTimerState> = {}
): ActiveTimerState {
  const sessionType = overrides.sessionType ?? 'focus';
  const durationSeconds =
    overrides.durationSeconds ?? getDurationSeconds(sessionType, settings);
  return {
    id: 'active',
    sessionId: overrides.sessionId ?? generateId('session'),
    sessionType,
    status: overrides.status ?? 'idle',
    durationSeconds,
    remainingSeconds: overrides.remainingSeconds ?? durationSeconds,
    startedAt: overrides.startedAt ?? null,
    expectedEndTime: overrides.expectedEndTime ?? null,
    completedFocusInCycle: overrides.completedFocusInCycle ?? 0,
    selectedTaskId: overrides.selectedTaskId ?? null,
    updatedAt: overrides.updatedAt ?? new Date().toISOString(),
  };
}

export function getNextPhase(
  currentType: SessionType,
  completedFocusInCycle: number,
  sessionsBeforeLongBreak: number
): { nextType: SessionType; nextCompletedFocusInCycle: number } {
  const cycleTarget = Math.max(2, sessionsBeforeLongBreak);
  if (currentType === 'focus') {
    const incremented = completedFocusInCycle + 1;
    if (incremented >= cycleTarget) {
      return { nextType: 'longBreak', nextCompletedFocusInCycle: 0 };
    }
    return { nextType: 'shortBreak', nextCompletedFocusInCycle: incremented };
  }
  return {
    nextType: 'focus',
    nextCompletedFocusInCycle:
      currentType === 'longBreak' ? 0 : completedFocusInCycle,
  };
}

export function computeRemainingSeconds(
  state: ActiveTimerState,
  nowMs: number = Date.now()
): number {
  if (state.status === 'running' && state.expectedEndTime !== null) {
    const diffMs = state.expectedEndTime - nowMs;
    if (diffMs <= 0) return 0;
    return Math.ceil(diffMs / 1000);
  }
  return Math.max(0, Math.min(state.durationSeconds, state.remainingSeconds));
}

export function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function startTimer(
  state: ActiveTimerState,
  nowMs: number = Date.now()
): ActiveTimerState {
  if (state.status === 'running') return state;
  const remaining =
    state.status === 'paused'
      ? Math.max(1, state.remainingSeconds)
      : state.durationSeconds;
  const nowIso = new Date(nowMs).toISOString();
  return {
    ...state,
    status: 'running',
    remainingSeconds: remaining,
    startedAt: state.startedAt ?? nowIso,
    expectedEndTime: nowMs + remaining * 1000,
    updatedAt: nowIso,
  };
}

export function pauseTimer(
  state: ActiveTimerState,
  nowMs: number = Date.now()
): ActiveTimerState {
  if (state.status !== 'running') return state;
  const remaining = computeRemainingSeconds(state, nowMs);
  return {
    ...state,
    status: 'paused',
    remainingSeconds: remaining,
    expectedEndTime: null,
    updatedAt: new Date(nowMs).toISOString(),
  };
}

export function resumeTimer(
  state: ActiveTimerState,
  nowMs: number = Date.now()
): ActiveTimerState {
  if (state.status !== 'paused') return state;
  const remaining = Math.max(1, state.remainingSeconds);
  return {
    ...state,
    status: 'running',
    remainingSeconds: remaining,
    expectedEndTime: nowMs + remaining * 1000,
    updatedAt: new Date(nowMs).toISOString(),
  };
}

/**
 * Reset discards the in-progress session without awarding points and assigns a fresh sessionId.
 */
export function resetTimer(
  state: ActiveTimerState,
  settings: UserSettings,
  nowMs: number = Date.now()
): ActiveTimerState {
  const durationSeconds = getDurationSeconds(state.sessionType, settings);
  return {
    ...state,
    sessionId: generateId('session'),
    status: 'idle',
    durationSeconds,
    remainingSeconds: durationSeconds,
    startedAt: null,
    expectedEndTime: null,
    updatedAt: new Date(nowMs).toISOString(),
  };
}

export function syncIdleDurationWithSettings(
  state: ActiveTimerState,
  settings: UserSettings,
  nowMs: number = Date.now()
): ActiveTimerState {
  if (state.status !== 'idle') return state;
  const durationSeconds = getDurationSeconds(state.sessionType, settings);
  if (state.durationSeconds === durationSeconds && state.remainingSeconds === durationSeconds) {
    return state;
  }
  return {
    ...state,
    durationSeconds,
    remainingSeconds: durationSeconds,
    updatedAt: new Date(nowMs).toISOString(),
  };
}

export interface ReconciliationResult {
  nextState: ActiveTimerState;
  completedSession: PomodoroSession | null;
}

/**
 * Resolves a running timer against `nowMs`.
 * If `nowMs >= expectedEndTime`, completes ONLY that single expired session (no phantom sessions),
 * logs it at `expectedEndTime` with local `dateKey`, and advances to the next phase.
 * Auto-start is only honored when `allowAutoStart` is true (e.g. foreground tick with setting enabled).
 */
export function reconcileTimerState(
  state: ActiveTimerState,
  settings: UserSettings,
  nowMs: number,
  allowAutoStart: boolean,
  tasks: readonly Task[] = []
): ReconciliationResult {
  if (state.status !== 'running' || state.expectedEndTime === null) {
    return { nextState: state, completedSession: null };
  }

  if (nowMs < state.expectedEndTime) {
    const remaining = computeRemainingSeconds(state, nowMs);
    if (remaining === state.remainingSeconds) {
      return { nextState: state, completedSession: null };
    }
    return {
      nextState: {
        ...state,
        remainingSeconds: remaining,
      },
      completedSession: null,
    };
  }

  const completedAtDate = new Date(state.expectedEndTime);
  const completedAtIso = completedAtDate.toISOString();
  const startedAtIso =
    state.startedAt ??
    new Date(state.expectedEndTime - state.durationSeconds * 1000).toISOString();

  const linkedTask = state.selectedTaskId
    ? tasks.find((task) => task.id === state.selectedTaskId)
    : undefined;

  const completedSession: PomodoroSession = {
    id: state.sessionId,
    type: state.sessionType,
    durationMinutes: Math.max(1, Math.round(state.durationSeconds / 60)),
    startedAt: startedAtIso,
    completedAt: completedAtIso,
    dateKey: toLocalDateKey(completedAtDate),
    ...(state.sessionType === 'focus' && linkedTask
      ? { taskId: linkedTask.id, taskTitleSnapshot: linkedTask.title }
      : state.sessionType === 'focus' && state.selectedTaskId
        ? { taskId: state.selectedTaskId }
        : {}),
    pointsAwarded: state.sessionType === 'focus' ? 10 : 0,
  };

  const { nextType, nextCompletedFocusInCycle } = getNextPhase(
    state.sessionType,
    state.completedFocusInCycle,
    settings.sessionsBeforeLongBreak
  );

  const nextDurationSeconds = getDurationSeconds(nextType, settings);
  const shouldAutoStart = allowAutoStart && settings.autoStartNextSession;
  const nowIso = new Date(nowMs).toISOString();

  const nextState: ActiveTimerState = {
    id: 'active',
    sessionId: generateId('session'),
    sessionType: nextType,
    status: shouldAutoStart ? 'running' : 'idle',
    durationSeconds: nextDurationSeconds,
    remainingSeconds: nextDurationSeconds,
    startedAt: shouldAutoStart ? nowIso : null,
    expectedEndTime: shouldAutoStart ? nowMs + nextDurationSeconds * 1000 : null,
    completedFocusInCycle: nextCompletedFocusInCycle,
    selectedTaskId: state.selectedTaskId,
    updatedAt: nowIso,
  };

  return { nextState, completedSession };
}
