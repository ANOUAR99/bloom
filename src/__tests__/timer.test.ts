import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../services/settingsService';
import {
  computeRemainingSeconds,
  createInitialTimerState,
  formatCountdown,
  getNextPhase,
  pauseTimer,
  reconcileTimerState,
  resetTimer,
  resumeTimer,
  startTimer,
} from '../utils/timer';

describe('Pomodoro timer state machine', () => {
  it('starts, pauses, resumes, and formats countdown accurately', () => {
    const t0 = new Date(2026, 11, 30, 10, 0, 0).getTime();
    let state = createInitialTimerState(DEFAULT_SETTINGS, { sessionId: 's1' });
    expect(state.durationSeconds).toBe(25 * 60);
    expect(formatCountdown(state.remainingSeconds)).toBe('25:00');

    state = startTimer(state, t0);
    expect(state.status).toBe('running');
    expect(state.expectedEndTime).toBe(t0 + 25 * 60 * 1000);

    // Simulate 10 minutes passing while screen is locked
    const t1 = t0 + 10 * 60 * 1000;
    expect(computeRemainingSeconds(state, t1)).toBe(15 * 60);
    expect(formatCountdown(computeRemainingSeconds(state, t1))).toBe('15:00');

    // Pause preserves remaining seconds
    state = pauseTimer(state, t1);
    expect(state.status).toBe('paused');
    expect(state.remainingSeconds).toBe(15 * 60);
    expect(state.expectedEndTime).toBeNull();

    // Even after 2 hours paused, remaining seconds stays 15:00
    const t2 = t1 + 2 * 60 * 60 * 1000;
    expect(computeRemainingSeconds(state, t2)).toBe(15 * 60);

    // Resume recalculates expectedEndTime from remainingSeconds
    state = resumeTimer(state, t2);
    expect(state.status).toBe('running');
    expect(state.expectedEndTime).toBe(t2 + 15 * 60 * 1000);
  });

  it('reset discards progress and assigns a fresh sessionId', () => {
    const t0 = new Date(2026, 11, 30, 10, 0, 0).getTime();
    let state = createInitialTimerState(DEFAULT_SETTINGS, { sessionId: 'old-session' });
    state = startTimer(state, t0);
    state = pauseTimer(state, t0 + 5 * 60 * 1000);

    const reset = resetTimer(state, DEFAULT_SETTINGS, t0 + 6 * 60 * 1000);
    expect(reset.status).toBe('idle');
    expect(reset.remainingSeconds).toBe(25 * 60);
    expect(reset.expectedEndTime).toBeNull();
    expect(reset.startedAt).toBeNull();
    expect(reset.sessionId).not.toBe('old-session');
  });

  it('completes ONLY the expired session when returning long after expiry and lands paused', () => {
    const t0 = new Date(2026, 11, 30, 10, 0, 0).getTime();
    let state = createInitialTimerState(DEFAULT_SETTINGS, {
      sessionId: 'focus-1',
      selectedTaskId: 'task-abc',
    });
    state = startTimer(state, t0);

    // User locks phone for 4 hours
    const returnMs = t0 + 4 * 60 * 60 * 1000;
    const { nextState, completedSession } = reconcileTimerState(
      state,
      { ...DEFAULT_SETTINGS, autoStartNextSession: true },
      returnMs,
      false, // background recovery never auto-starts
      [
        {
          id: 'task-abc',
          title: 'Read chapter 4',
          priority: 'high',
          completed: false,
          createdAt: new Date(t0).toISOString(),
          updatedAt: new Date(t0).toISOString(),
        },
      ]
    );

    expect(completedSession).not.toBeNull();
    expect(completedSession?.id).toBe('focus-1');
    expect(completedSession?.type).toBe('focus');
    expect(completedSession?.pointsAwarded).toBe(10);
    expect(completedSession?.taskId).toBe('task-abc');
    expect(completedSession?.taskTitleSnapshot).toBe('Read chapter 4');
    // Logged at expectedEndTime, not 4 hours later
    expect(completedSession?.completedAt).toBe(
      new Date(t0 + 25 * 60 * 1000).toISOString()
    );

    // Next phase is shortBreak, landed idle/paused with a new sessionId
    expect(nextState.sessionType).toBe('shortBreak');
    expect(nextState.status).toBe('idle');
    expect(nextState.remainingSeconds).toBe(5 * 60);
    expect(nextState.completedFocusInCycle).toBe(1);
    expect(nextState.sessionId).not.toBe('focus-1');
  });

  it('auto-starts next session in foreground when autoStartNextSession is enabled', () => {
    const t0 = new Date(2026, 11, 30, 10, 0, 0).getTime();
    const state = startTimer(
      createInitialTimerState(DEFAULT_SETTINGS, { sessionId: 'focus-fg' }),
      t0
    );
    const expiryMs = t0 + 25 * 60 * 1000;
    const { nextState, completedSession } = reconcileTimerState(
      state,
      { ...DEFAULT_SETTINGS, autoStartNextSession: true },
      expiryMs + 100,
      true
    );

    expect(completedSession?.id).toBe('focus-fg');
    expect(nextState.sessionType).toBe('shortBreak');
    expect(nextState.status).toBe('running');
    expect(nextState.expectedEndTime).toBe(expiryMs + 100 + 5 * 60 * 1000);
  });

  it('triggers long break after every 4 completed focus sessions', () => {
    expect(getNextPhase('focus', 0, 4)).toEqual({
      nextType: 'shortBreak',
      nextCompletedFocusInCycle: 1,
    });
    expect(getNextPhase('focus', 1, 4)).toEqual({
      nextType: 'shortBreak',
      nextCompletedFocusInCycle: 2,
    });
    expect(getNextPhase('focus', 2, 4)).toEqual({
      nextType: 'shortBreak',
      nextCompletedFocusInCycle: 3,
    });
    expect(getNextPhase('focus', 3, 4)).toEqual({
      nextType: 'longBreak',
      nextCompletedFocusInCycle: 0,
    });
    expect(getNextPhase('longBreak', 0, 4)).toEqual({
      nextType: 'focus',
      nextCompletedFocusInCycle: 0,
    });
  });
});
