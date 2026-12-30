import { describe, expect, it } from 'vitest';
import { PomodoroSession, Task } from '../types';
import { calculateStatistics } from '../utils/statistics';
import { getStartOfWeekMondayKey, toLocalDateKey } from '../utils/date';

describe('Statistics and local date boundaries', () => {
  it('handles empty data cleanly', () => {
    const now = new Date(2026, 11, 30, 14, 0, 0); // Wednesday Dec 30, 2026
    const stats = calculateStatistics([], [], now);
    expect(stats.focusMinutesToday).toBe(0);
    expect(stats.completedSessionsToday).toBe(0);
    expect(stats.tasksCompletedToday).toBe(0);
    expect(stats.focusMinutesThisWeek).toBe(0);
    expect(stats.last7Days).toHaveLength(7);
    expect(stats.hasAnyActivity).toBe(false);
    expect(stats.currentStreakDays).toBe(0);
  });

  it('computes Monday-Sunday weekly total, ignores breaks, and counts completed tasks today', () => {
    // Wednesday, Dec 30, 2026 -> Monday is Dec 28, 2026
    const now = new Date(2026, 11, 30, 15, 0, 0);
    expect(getStartOfWeekMondayKey(now)).toBe('2026-12-28');

    const sessions: PomodoroSession[] = [
      // Sunday Dec 27 (PREVIOUS week, must NOT count in thisWeek, MUST count in last7Days)
      {
        id: 'sun-prev',
        type: 'focus',
        durationMinutes: 25,
        startedAt: new Date(2026, 11, 27, 10, 0).toISOString(),
        completedAt: new Date(2026, 11, 27, 10, 25).toISOString(),
        dateKey: '2026-12-27',
        pointsAwarded: 10,
      },
      // Monday Dec 28 (THIS week)
      {
        id: 'mon-1',
        type: 'focus',
        durationMinutes: 30,
        startedAt: new Date(2026, 11, 28, 9, 0).toISOString(),
        completedAt: new Date(2026, 11, 28, 9, 30).toISOString(),
        dateKey: '2026-12-28',
        pointsAwarded: 10,
      },
      // Wednesday Dec 30 (TODAY)
      {
        id: 'wed-1',
        type: 'focus',
        durationMinutes: 25,
        startedAt: new Date(2026, 11, 30, 10, 0).toISOString(),
        completedAt: new Date(2026, 11, 30, 10, 25).toISOString(),
        dateKey: '2026-12-30',
        pointsAwarded: 10,
      },
      // Break session today (must be excluded from focus stats)
      {
        id: 'wed-break',
        type: 'shortBreak',
        durationMinutes: 5,
        startedAt: new Date(2026, 11, 30, 10, 25).toISOString(),
        completedAt: new Date(2026, 11, 30, 10, 30).toISOString(),
        dateKey: '2026-12-30',
        pointsAwarded: 0,
      },
    ];

    const tasks: Task[] = [
      {
        id: 't1',
        title: 'Done today',
        priority: 'medium',
        completed: true,
        completedAt: new Date(2026, 11, 30, 11, 0).toISOString(),
        createdAt: new Date(2026, 11, 29, 9, 0).toISOString(),
        updatedAt: new Date(2026, 11, 30, 11, 0).toISOString(),
      },
      {
        id: 't2',
        title: 'Done yesterday',
        priority: 'low',
        completed: true,
        completedAt: new Date(2026, 11, 29, 11, 0).toISOString(),
        createdAt: new Date(2026, 11, 29, 9, 0).toISOString(),
        updatedAt: new Date(2026, 11, 29, 11, 0).toISOString(),
      },
      {
        id: 't3',
        title: 'Still pending',
        priority: 'high',
        completed: false,
        createdAt: new Date(2026, 11, 30, 8, 0).toISOString(),
        updatedAt: new Date(2026, 11, 30, 8, 0).toISOString(),
      },
    ];

    const stats = calculateStatistics(sessions, tasks, now);
    expect(stats.focusMinutesToday).toBe(25);
    expect(stats.completedSessionsToday).toBe(1);
    expect(stats.tasksCompletedToday).toBe(1);
    // Mon (30) + Wed (25) = 55; Sunday Dec 27 excluded
    expect(stats.focusMinutesThisWeek).toBe(55);
    // All 3 focus sessions in last 7 days
    expect(stats.totalFocusMinutesAllTime).toBe(80);
    expect(stats.totalFocusSessionsAllTime).toBe(3);

    const sunPoint = stats.last7Days.find((d) => d.dateKey === '2026-12-27');
    expect(sunPoint?.focusMinutes).toBe(25);
    expect(stats.last7Days[6].isToday).toBe(true);
    expect(stats.last7Days[6].dateKey).toBe(toLocalDateKey(now));
  });
});
