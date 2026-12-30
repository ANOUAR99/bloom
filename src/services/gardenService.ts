import {
  AchievementRecord,
  GardenProgressRecord,
  PlantedFlower,
  PomodoroSession,
  Task,
} from '../types';
import { evaluateGardenState, GardenEvaluation } from '../utils/garden';
import { getAll, getByKey, putItem, runTransaction } from './database';

export async function getAllFlowers(): Promise<PlantedFlower[]> {
  const flowers = await getAll<PlantedFlower>('flowers');
  return flowers.sort((a, b) => a.bloomedAt.localeCompare(b.bloomedAt));
}

export async function getAllAchievements(): Promise<AchievementRecord[]> {
  const achievements = await getAll<AchievementRecord>('achievements');
  return achievements.sort((a, b) => a.unlockedAt.localeCompare(b.unlockedAt));
}

export async function getGardenProgress(): Promise<GardenProgressRecord> {
  const record = await getByKey<GardenProgressRecord>('progress', 'progress');
  return (
    record ?? {
      id: 'progress',
      totalPoints: 0,
      updatedAt: new Date().toISOString(),
    }
  );
}

export async function syncGardenProgress(): Promise<GardenEvaluation> {
  const [sessions, tasks, existingFlowers, existingAchievements] = await Promise.all([
    getAll<PomodoroSession>('sessions'),
    getAll<Task>('tasks'),
    getAll<PlantedFlower>('flowers'),
    getAll<AchievementRecord>('achievements'),
  ]);

  const evaluation = evaluateGardenState(
    sessions,
    tasks,
    existingFlowers,
    existingAchievements
  );

  const progressRecord: GardenProgressRecord = {
    id: 'progress',
    totalPoints: evaluation.totalPoints,
    updatedAt: new Date().toISOString(),
  };

  await runTransaction(['flowers', 'achievements', 'progress'], 'readwrite', (tx) => {
    const flowerStore = tx.objectStore('flowers');
    for (const flower of evaluation.newFlowers) {
      flowerStore.put(flower);
    }
    const achStore = tx.objectStore('achievements');
    for (const ach of evaluation.newAchievements) {
      achStore.put(ach);
    }
    tx.objectStore('progress').put(progressRecord);
  });

  return evaluation;
}

export async function saveGardenSnapshot(evaluation: GardenEvaluation): Promise<void> {
  const progressRecord: GardenProgressRecord = {
    id: 'progress',
    totalPoints: evaluation.totalPoints,
    updatedAt: new Date().toISOString(),
  };
  await runTransaction(['flowers', 'achievements', 'progress'], 'readwrite', (tx) => {
    const flowerStore = tx.objectStore('flowers');
    for (const f of evaluation.newFlowers) flowerStore.put(f);
    const achStore = tx.objectStore('achievements');
    for (const a of evaluation.newAchievements) achStore.put(a);
    tx.objectStore('progress').put(progressRecord);
  });
}

export { putItem };
