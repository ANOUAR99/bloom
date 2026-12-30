import {
  AchievementKey,
  AchievementRecord,
  FlowerStage,
  FlowerVariety,
  PlantedFlower,
  PomodoroSession,
  Task,
} from '../types';
import { addDays, parseLocalDateKey, toLocalDateKey } from './date';

export const POINTS_PER_FOCUS_SESSION = 10;
export const SESSIONS_PER_FLOWER = 4;

export const FLOWER_VARIETIES: readonly FlowerVariety[] = [
  'tulip',
  'daisy',
  'sakura',
  'lavender',
  'rose',
] as const;

export const FLOWER_VARIETY_LABELS: Record<FlowerVariety, string> = {
  tulip: 'Tulip',
  daisy: 'Daisy',
  sakura: 'Sakura',
  lavender: 'Lavender',
  rose: 'Rose',
};

export interface MilestoneDefinition {
  key: AchievementKey;
  title: string;
  description: string;
  target: number;
  emoji: string;
}

export const MILESTONE_DEFINITIONS: readonly MilestoneDefinition[] = [
  {
    key: 'daily_bloom',
    title: 'Daily Bloom',
    description: 'Complete 4 focus sessions in one day',
    target: 4,
    emoji: '🌸',
  },
  {
    key: 'first_bloom',
    title: 'First Bloom',
    description: 'Grow your very first flower',
    target: 1,
    emoji: '🌷',
  },
  {
    key: 'streak_3',
    title: '3-Day Streak',
    description: 'Focus 3 days in a row',
    target: 3,
    emoji: '✨',
  },
  {
    key: 'streak_7',
    title: '7-Day Streak',
    description: 'Focus 7 days in a row',
    target: 7,
    emoji: '🌼',
  },
  {
    key: 'tasks_10',
    title: '10 Tasks Done',
    description: 'Check off 10 tasks from your list',
    target: 10,
    emoji: '📝',
  },
  {
    key: 'flowers_5',
    title: 'Bouquet Builder',
    description: 'Plant 5 flowers in your garden bed',
    target: 5,
    emoji: '💐',
  },
  {
    key: 'points_100',
    title: '100 Points',
    description: 'Earn 100 Bloom points',
    target: 100,
    emoji: '🌟',
  },
] as const;

export function getVarietyByIndex(index: number): FlowerVariety {
  return FLOWER_VARIETIES[((index % FLOWER_VARIETIES.length) + FLOWER_VARIETIES.length) % FLOWER_VARIETIES.length];
}

export interface DailyFlowerView {
  variety: FlowerVariety;
  varietyLabel: string;
  stage: FlowerStage;
  progressInFlower: number; // 0..4
  sessionsNeeded: number;
  flowersBloomedToday: number;
  message: string;
  justBloomed: boolean;
}

/**
 * Computes today's flower view:
 * - 0 or 1 sessions in current batch -> seedling
 * - 2 or 3 sessions in current batch -> growing
 * - 4 (or exact multiple of 4 > 0) -> bloomed (celebrate full flower until session 5 starts!)
 * - 5 sessions -> starts the 2nd flower of the day as seedling (1/4)
 */
export function getDailyFlowerView(
  todayFocusCount: number,
  totalPlantedCount: number
): DailyFlowerView {
  const safeCount = Math.max(0, todayFocusCount);
  const flowersBloomedToday = Math.floor(safeCount / SESSIONS_PER_FLOWER);
  const remainder = safeCount % SESSIONS_PER_FLOWER;

  const justBloomed = safeCount > 0 && remainder === 0;
  const progressInFlower = justBloomed ? SESSIONS_PER_FLOWER : remainder;

  // If a flower just bloomed, show that bloomed flower's variety; otherwise show the next variety to grow
  const varietyIndex = justBloomed
    ? Math.max(0, totalPlantedCount - 1)
    : totalPlantedCount;
  const variety = getVarietyByIndex(varietyIndex);
  const varietyLabel = FLOWER_VARIETY_LABELS[variety];

  let stage: FlowerStage;
  let message: string;
  if (justBloomed) {
    stage = 'bloomed';
    message = `Your ${varietyLabel.toLowerCase()} is in full bloom! Start another session to grow a new one.`;
  } else if (progressInFlower >= 2) {
    stage = 'growing';
    const left = SESSIONS_PER_FLOWER - progressInFlower;
    message = `Growing strong! ${left} more session${left === 1 ? '' : 's'} until your ${varietyLabel.toLowerCase()} blooms.`;
  } else if (progressInFlower === 1) {
    stage = 'seedling';
    message = `A cute ${varietyLabel.toLowerCase()} seedling has sprouted! 3 more sessions to bloom.`;
  } else {
    stage = 'seedling';
    message = `Finish a focus session to water today's ${varietyLabel.toLowerCase()} seedling.`;
  }

  return {
    variety,
    varietyLabel,
    stage,
    progressInFlower,
    sessionsNeeded: SESSIONS_PER_FLOWER,
    flowersBloomedToday,
    message,
    justBloomed,
  };
}

export function computeLongestAndCurrentStreak(
  focusDateKeys: ReadonlySet<string>,
  today: Date = new Date()
): { currentStreak: number; longestStreak: number } {
  if (focusDateKeys.size === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  const sorted = [...focusDateKeys].sort();
  let longest = 1;
  let run = 1;

  for (let i = 1; i < sorted.length; i += 1) {
    const prevDate = parseLocalDateKey(sorted[i - 1]);
    const nextExpected = toLocalDateKey(addDays(prevDate, 1));
    if (sorted[i] === nextExpected) {
      run += 1;
      if (run > longest) longest = run;
    } else {
      run = 1;
    }
  }

  // Current streak counts backwards from today, or yesterday if today has no session yet
  const todayKey = toLocalDateKey(today);
  const yesterdayKey = toLocalDateKey(addDays(today, -1));
  let cursorKey: string | null = focusDateKeys.has(todayKey)
    ? todayKey
    : focusDateKeys.has(yesterdayKey)
      ? yesterdayKey
      : null;

  let current = 0;
  while (cursorKey && focusDateKeys.has(cursorKey)) {
    current += 1;
    cursorKey = toLocalDateKey(addDays(parseLocalDateKey(cursorKey), -1));
  }

  return { currentStreak: current, longestStreak: longest };
}

export interface GardenEvaluation {
  totalPoints: number;
  allFlowers: PlantedFlower[];
  newFlowers: PlantedFlower[];
  allAchievements: AchievementRecord[];
  newAchievements: AchievementRecord[];
}

export function evaluateGardenState(
  sessions: readonly PomodoroSession[],
  tasks: readonly Task[],
  existingFlowers: readonly PlantedFlower[],
  existingAchievements: readonly AchievementRecord[],
  now: Date = new Date()
): GardenEvaluation {
  const focusSessions = sessions
    .filter((s) => s.type === 'focus')
    .sort((a, b) => a.completedAt.localeCompare(b.completedAt));

  const totalPoints = focusSessions.length * POINTS_PER_FOCUS_SESSION;

  // Group focus sessions by local dateKey
  const byDate = new Map<string, PomodoroSession[]>();
  for (const session of focusSessions) {
    const list = byDate.get(session.dateKey) ?? [];
    list.push(session);
    byDate.set(session.dateKey, list);
  }

  const sortedDateKeys = [...byDate.keys()].sort();
  const flowerById = new Map<string, PlantedFlower>();
  for (const flower of existingFlowers) {
    flowerById.set(flower.id, flower);
  }

  const newFlowers: PlantedFlower[] = [];
  let runningFlowerIndex = 0;

  for (const dateKey of sortedDateKeys) {
    const daySessions = byDate.get(dateKey) ?? [];
    const batchCount = Math.floor(daySessions.length / SESSIONS_PER_FLOWER);
    for (let batchIndex = 0; batchIndex < batchCount; batchIndex += 1) {
      const id = `flower:${dateKey}:${batchIndex}`;
      const existing = flowerById.get(id);
      if (existing) {
        runningFlowerIndex += 1;
        continue;
      }
      const chunk = daySessions.slice(
        batchIndex * SESSIONS_PER_FLOWER,
        (batchIndex + 1) * SESSIONS_PER_FLOWER
      );
      const lastSession = chunk[chunk.length - 1];
      const planted: PlantedFlower = {
        id,
        variety: getVarietyByIndex(runningFlowerIndex),
        bloomedAt: lastSession.completedAt,
        dateKey,
        sessionIds: chunk.map((s) => s.id),
      };
      flowerById.set(id, planted);
      newFlowers.push(planted);
      runningFlowerIndex += 1;
    }
  }

  const allFlowers = [...flowerById.values()].sort((a, b) =>
    a.bloomedAt.localeCompare(b.bloomedAt)
  );

  const achById = new Map<string, AchievementRecord>();
  for (const ach of existingAchievements) {
    achById.set(ach.id, ach);
  }
  const newAchievements: AchievementRecord[] = [];
  const unlock = (id: string, key: AchievementKey, unlockedAt: string, dateKey?: string) => {
    if (achById.has(id)) return;
    const record: AchievementRecord = {
      id,
      key,
      unlockedAt,
      ...(dateKey ? { dateKey } : {}),
    };
    achById.set(id, record);
    newAchievements.push(record);
  };

  // Daily 4-session achievements
  for (const dateKey of sortedDateKeys) {
    const daySessions = byDate.get(dateKey) ?? [];
    if (daySessions.length >= SESSIONS_PER_FLOWER) {
      unlock(
        `daily_bloom:${dateKey}`,
        'daily_bloom',
        daySessions[SESSIONS_PER_FLOWER - 1].completedAt,
        dateKey
      );
    }
  }

  const nowIso = now.toISOString();
  const focusDateSet = new Set(sortedDateKeys);
  const { longestStreak } = computeLongestAndCurrentStreak(focusDateSet, now);
  const completedTasksCount = tasks.filter((t) => t.completed).length;

  if (allFlowers.length >= 1) {
    unlock('first_bloom', 'first_bloom', allFlowers[0].bloomedAt);
  }
  if (longestStreak >= 3) {
    unlock('streak_3', 'streak_3', nowIso);
  }
  if (longestStreak >= 7) {
    unlock('streak_7', 'streak_7', nowIso);
  }
  if (completedTasksCount >= 10) {
    unlock('tasks_10', 'tasks_10', nowIso);
  }
  if (allFlowers.length >= 5) {
    unlock('flowers_5', 'flowers_5', allFlowers[4].bloomedAt);
  }
  if (totalPoints >= 100) {
    const tenth = focusSessions[9];
    unlock('points_100', 'points_100', tenth ? tenth.completedAt : nowIso);
  }

  return {
    totalPoints,
    allFlowers,
    newFlowers,
    allAchievements: [...achById.values()].sort((a, b) =>
      a.unlockedAt.localeCompare(b.unlockedAt)
    ),
    newAchievements,
  };
}
