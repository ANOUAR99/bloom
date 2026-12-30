import {
  AchievementRecord,
  ActiveTimerState,
  BloomBackupV1,
  GardenProgressRecord,
  PlantedFlower,
  PomodoroSession,
  Task,
  UserSettings,
} from '../types';
import { toLocalDateKey } from '../utils/date';
import { evaluateGardenState } from '../utils/garden';
import { ALL_STORES, getAll, runTransaction } from './database';
import { getGardenProgress } from './gardenService';
import { getSettings, normalizeSettings } from './settingsService';
import { getTimerState } from './sessionService';

export async function exportBackupData(): Promise<BloomBackupV1> {
  const [tasks, sessions, settings, achievements, flowers, progress, timerState] =
    await Promise.all([
      getAll<Task>('tasks'),
      getAll<PomodoroSession>('sessions'),
      getSettings(),
      getAll<AchievementRecord>('achievements'),
      getAll<PlantedFlower>('flowers'),
      getGardenProgress(),
      getTimerState(),
    ]);

  return {
    schemaVersion: 1,
    app: 'Bloom',
    exportedAt: new Date().toISOString(),
    data: {
      tasks,
      sessions,
      settings,
      achievements,
      flowers,
      progress,
      timerState: timerState ?? null,
    },
  };
}

export function downloadBackupFile(backup: BloomBackupV1): string {
  const datePart = toLocalDateKey(new Date());
  const filename = `bloom-backup-${datePart}.json`;
  const json = JSON.stringify(backup, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidTask(item: unknown): item is Task {
  if (!isObject(item)) return false;
  return (
    typeof item.id === 'string' &&
    typeof item.title === 'string' &&
    (item.priority === 'low' || item.priority === 'medium' || item.priority === 'high') &&
    typeof item.completed === 'boolean' &&
    typeof item.createdAt === 'string' &&
    typeof item.updatedAt === 'string'
  );
}

function isValidSession(item: unknown): item is PomodoroSession {
  if (!isObject(item)) return false;
  return (
    typeof item.id === 'string' &&
    (item.type === 'focus' || item.type === 'shortBreak' || item.type === 'longBreak') &&
    typeof item.durationMinutes === 'number' &&
    Number.isFinite(item.durationMinutes) &&
    typeof item.startedAt === 'string' &&
    typeof item.completedAt === 'string' &&
    typeof item.dateKey === 'string' &&
    typeof item.pointsAwarded === 'number'
  );
}

function isValidFlower(item: unknown): item is PlantedFlower {
  if (!isObject(item)) return false;
  return (
    typeof item.id === 'string' &&
    typeof item.variety === 'string' &&
    typeof item.bloomedAt === 'string' &&
    typeof item.dateKey === 'string' &&
    Array.isArray(item.sessionIds)
  );
}

function isValidAchievement(item: unknown): item is AchievementRecord {
  if (!isObject(item)) return false;
  return (
    typeof item.id === 'string' &&
    typeof item.key === 'string' &&
    typeof item.unlockedAt === 'string'
  );
}

function isValidTimerState(item: unknown): item is ActiveTimerState {
  if (!isObject(item)) return false;
  return (
    item.id === 'active' &&
    typeof item.sessionId === 'string' &&
    (item.sessionType === 'focus' ||
      item.sessionType === 'shortBreak' ||
      item.sessionType === 'longBreak') &&
    (item.status === 'idle' || item.status === 'running' || item.status === 'paused') &&
    typeof item.durationSeconds === 'number' &&
    typeof item.remainingSeconds === 'number' &&
    typeof item.completedFocusInCycle === 'number'
  );
}

export function validateBackupPayload(
  raw: unknown
): { valid: true; backup: BloomBackupV1 } | { valid: false; error: string } {
  if (!isObject(raw)) {
    return { valid: false, error: 'Backup file must be a JSON object.' };
  }
  if (raw.app !== 'Bloom') {
    return { valid: false, error: 'This file is not a Bloom backup.' };
  }
  if (raw.schemaVersion !== 1) {
    return {
      valid: false,
      error: `Unsupported backup schema version: ${String(raw.schemaVersion)}.`,
    };
  }
  if (typeof raw.exportedAt !== 'string' || !isObject(raw.data)) {
    return { valid: false, error: 'Backup metadata or data section is missing.' };
  }

  const data = raw.data;
  if (!Array.isArray(data.tasks) || !data.tasks.every(isValidTask)) {
    return { valid: false, error: 'Backup tasks list is invalid or corrupted.' };
  }
  if (!Array.isArray(data.sessions) || !data.sessions.every(isValidSession)) {
    return { valid: false, error: 'Backup sessions list is invalid or corrupted.' };
  }
  if (!Array.isArray(data.flowers) || !data.flowers.every(isValidFlower)) {
    return { valid: false, error: 'Backup flowers list is invalid or corrupted.' };
  }
  if (
    !Array.isArray(data.achievements) ||
    !data.achievements.every(isValidAchievement)
  ) {
    return { valid: false, error: 'Backup achievements list is invalid or corrupted.' };
  }
  if (!isObject(data.settings)) {
    return { valid: false, error: 'Backup settings are missing or invalid.' };
  }
  if (data.timerState !== null && data.timerState !== undefined && !isValidTimerState(data.timerState)) {
    return { valid: false, error: 'Backup timer state is invalid.' };
  }

  const normalizedSettings: UserSettings = normalizeSettings(
    data.settings as Partial<UserSettings>
  );

  const progress: GardenProgressRecord = isObject(data.progress) && typeof data.progress.totalPoints === 'number'
    ? {
        id: 'progress',
        totalPoints: data.progress.totalPoints,
        updatedAt:
          typeof data.progress.updatedAt === 'string'
            ? data.progress.updatedAt
            : new Date().toISOString(),
      }
    : {
        id: 'progress',
        totalPoints: data.sessions.filter((s) => s.type === 'focus').length * 10,
        updatedAt: new Date().toISOString(),
      };

  return {
    valid: true,
    backup: {
      schemaVersion: 1,
      app: 'Bloom',
      exportedAt: raw.exportedAt,
      data: {
        tasks: data.tasks,
        sessions: data.sessions,
        settings: normalizedSettings,
        achievements: data.achievements,
        flowers: data.flowers,
        progress,
        timerState: (data.timerState as ActiveTimerState | null | undefined) ?? null,
      },
    },
  };
}

/**
 * Atomically replaces all local IndexedDB stores with the validated backup data.
 * Re-evaluates garden points/flowers/achievements to guarantee consistency.
 */
export async function restoreBackupData(backup: BloomBackupV1): Promise<void> {
  const evaluated = evaluateGardenState(
    backup.data.sessions,
    backup.data.tasks,
    backup.data.flowers,
    backup.data.achievements
  );
  const progressRecord: GardenProgressRecord = {
    id: 'progress',
    totalPoints: evaluated.totalPoints,
    updatedAt: new Date().toISOString(),
  };

  await runTransaction(ALL_STORES, 'readwrite', (tx) => {
    for (const storeName of ALL_STORES) {
      tx.objectStore(storeName).clear();
    }

    const taskStore = tx.objectStore('tasks');
    for (const task of backup.data.tasks) taskStore.put(task);

    const sessionStore = tx.objectStore('sessions');
    for (const session of backup.data.sessions) sessionStore.put(session);

    tx.objectStore('settings').put(normalizeSettings(backup.data.settings));

    const flowerStore = tx.objectStore('flowers');
    for (const flower of evaluated.allFlowers) flowerStore.put(flower);

    const achStore = tx.objectStore('achievements');
    for (const ach of evaluated.allAchievements) achStore.put(ach);

    tx.objectStore('progress').put(progressRecord);

    if (backup.data.timerState) {
      tx.objectStore('timerState').put(backup.data.timerState);
    }
  });
}
