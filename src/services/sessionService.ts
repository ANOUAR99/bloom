import {
  AchievementRecord,
  ActiveTimerState,
  PlantedFlower,
  PomodoroSession,
} from '../types';
import { getAll, getByKey, putItem } from './database';
import { syncGardenProgress } from './gardenService';

export async function getAllSessions(): Promise<PomodoroSession[]> {
  const sessions = await getAll<PomodoroSession>('sessions');
  return sessions.sort((a, b) => a.completedAt.localeCompare(b.completedAt));
}

export async function getTimerState(): Promise<ActiveTimerState | undefined> {
  return getByKey<ActiveTimerState>('timerState', 'active');
}

export async function saveTimerState(state: ActiveTimerState): Promise<void> {
  await putItem('timerState', state);
}

export interface SessionCompletionResult {
  alreadyCompleted: boolean;
  session: PomodoroSession;
  pointsAwarded: number;
  totalPoints: number;
  newFlowers: PlantedFlower[];
  newAchievements: AchievementRecord[];
}

/**
 * Persists a completed session idempotently using `session.id`.
 * If `session.id` already exists in IndexedDB, returns `alreadyCompleted: true`
 * without awarding duplicate points, flowers, or achievements.
 */
export async function completeSessionIdempotently(
  session: PomodoroSession
): Promise<SessionCompletionResult> {
  const existing = await getByKey<PomodoroSession>('sessions', session.id);
  if (existing) {
    const evalResult = await syncGardenProgress();
    return {
      alreadyCompleted: true,
      session: existing,
      pointsAwarded: 0,
      totalPoints: evalResult.totalPoints,
      newFlowers: [],
      newAchievements: [],
    };
  }

  await putItem('sessions', session);
  const evaluation = await syncGardenProgress();

  return {
    alreadyCompleted: false,
    session,
    pointsAwarded: session.pointsAwarded,
    totalPoints: evaluation.totalPoints,
    newFlowers: evaluation.newFlowers,
    newAchievements: evaluation.newAchievements,
  };
}
