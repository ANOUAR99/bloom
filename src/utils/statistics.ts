import { PomodoroSession, Task } from '../types';
import {
  getLastNDaysKeys,
  getStartOfWeekMondayKey,
  getWeekdayShort,
  getShortMonthDay,
  isoToLocalDateKey,
  toLocalDateKey,
} from './date';
import { computeLongestAndCurrentStreak } from './garden';

export interface DailyActivityPoint {
  dateKey: string;
  weekdayLabel: string;
  shortDate: string;
  focusMinutes: number;
  sessionsCount: number;
  tasksCompleted: number;
  isToday: boolean;
}

export interface ProductivityStatistics {
  todayKey: string;
  focusMinutesToday: number;
  completedSessionsToday: number;
  tasksCompletedToday: number;
  focusMinutesThisWeek: number;
  weekStartKey: string;
  last7Days: DailyActivityPoint[];
  currentStreakDays: number;
  longestStreakDays: number;
  totalFocusMinutesAllTime: number;
  totalFocusSessionsAllTime: number;
  hasAnyActivity: boolean;
}

export function calculateStatistics(
  sessions: readonly PomodoroSession[],
  tasks: readonly Task[],
  now: Date = new Date()
): ProductivityStatistics {
  const todayKey = toLocalDateKey(now);
  const weekStartKey = getStartOfWeekMondayKey(now);
  const last7Keys = getLastNDaysKeys(7, now);

  // Only completed focus sessions count toward focus stats
  const focusSessions = sessions.filter(
    (s) => s.type === 'focus' && Number.isFinite(s.durationMinutes) && s.durationMinutes > 0
  );

  const sessionsByDay = new Map<string, { minutes: number; count: number }>();
  const focusDateKeys = new Set<string>();
  let focusMinutesToday = 0;
  let completedSessionsToday = 0;
  let focusMinutesThisWeek = 0;
  let totalFocusMinutesAllTime = 0;

  for (const session of focusSessions) {
    const dateKey = session.dateKey || isoToLocalDateKey(session.completedAt);
    focusDateKeys.add(dateKey);

    const bucket = sessionsByDay.get(dateKey) ?? { minutes: 0, count: 0 };
    bucket.minutes += session.durationMinutes;
    bucket.count += 1;
    sessionsByDay.set(dateKey, bucket);

    totalFocusMinutesAllTime += session.durationMinutes;
    if (dateKey === todayKey) {
      focusMinutesToday += session.durationMinutes;
      completedSessionsToday += 1;
    }
    if (dateKey >= weekStartKey && dateKey <= todayKey) {
      focusMinutesThisWeek += session.durationMinutes;
    }
  }

  const tasksByDay = new Map<string, number>();
  let tasksCompletedToday = 0;
  let anyCompletedTasks = false;

  for (const task of tasks) {
    if (!task.completed || !task.completedAt) continue;
    anyCompletedTasks = true;
    const completedDateKey = isoToLocalDateKey(task.completedAt);
    tasksByDay.set(completedDateKey, (tasksByDay.get(completedDateKey) ?? 0) + 1);
    if (completedDateKey === todayKey) {
      tasksCompletedToday += 1;
    }
  }

  const last7Days: DailyActivityPoint[] = last7Keys.map((dateKey) => {
    const bucket = sessionsByDay.get(dateKey);
    return {
      dateKey,
      weekdayLabel: getWeekdayShort(dateKey),
      shortDate: getShortMonthDay(dateKey),
      focusMinutes: bucket?.minutes ?? 0,
      sessionsCount: bucket?.count ?? 0,
      tasksCompleted: tasksByDay.get(dateKey) ?? 0,
      isToday: dateKey === todayKey,
    };
  });

  const { currentStreak, longestStreak } = computeLongestAndCurrentStreak(
    focusDateKeys,
    now
  );

  return {
    todayKey,
    focusMinutesToday,
    completedSessionsToday,
    tasksCompletedToday,
    focusMinutesThisWeek,
    weekStartKey,
    last7Days,
    currentStreakDays: currentStreak,
    longestStreakDays: longestStreak,
    totalFocusMinutesAllTime,
    totalFocusSessionsAllTime: focusSessions.length,
    hasAnyActivity: focusSessions.length > 0 || anyCompletedTasks,
  };
}
