import { describe, expect, it } from 'vitest';
import { PomodoroSession, Task } from '../types';
import { evaluateGardenState, getDailyFlowerView } from '../utils/garden';

function makeFocusSession(id: string, dateKey: string, hour = 10): PomodoroSession {
  const [y, m, d] = dateKey.split('-').map(Number);
  const completedAt = new Date(y, m - 1, d, hour, 0, 0).toISOString();
  const startedAt = new Date(y, m - 1, d, hour, -25, 0).toISOString();
  return {
    id,
    type: 'focus',
    durationMinutes: 25,
    startedAt,
    completedAt,
    dateKey,
    pointsAwarded: 10,
  };
}

function makeCompletedTask(id: string): Task {
  const now = new Date(2026, 11, 30, 12, 0, 0).toISOString();
  return {
    id,
    title: `Task ${id}`,
    priority: 'low',
    completed: true,
    completedAt: now,
    createdAt: now,
    updatedAt: now,
  };
}

describe('Virtual garden growth and achievements', () => {
  it('maps daily flower stages across 0..5 focus sessions cleanly', () => {
    expect(getDailyFlowerView(0, 0)).toMatchObject({
      stage: 'seedling',
      progressInFlower: 0,
      variety: 'tulip',
    });
    expect(getDailyFlowerView(1, 0)).toMatchObject({
      stage: 'seedling',
      progressInFlower: 1,
      variety: 'tulip',
    });
    expect(getDailyFlowerView(2, 0)).toMatchObject({
      stage: 'growing',
      progressInFlower: 2,
      variety: 'tulip',
    });
    expect(getDailyFlowerView(3, 0)).toMatchObject({
      stage: 'growing',
      progressInFlower: 3,
      variety: 'tulip',
    });
    // Right after 4th session blooms, show bloomed tulip in celebration
    expect(getDailyFlowerView(4, 1)).toMatchObject({
      stage: 'bloomed',
      progressInFlower: 4,
      variety: 'tulip',
      justBloomed: true,
    });
    // 5th session in the same day starts next variety (daisy) as seedling
    expect(getDailyFlowerView(5, 1)).toMatchObject({
      stage: 'seedling',
      progressInFlower: 1,
      variety: 'daisy',
      justBloomed: false,
    });
  });

  it('plants multiple flowers per day cycling varieties and unlocks daily_bloom + first_bloom', () => {
    const sessions = Array.from({ length: 8 }, (_, idx) =>
      makeFocusSession(`s-${idx}`, '2026-12-30', 9 + idx)
    );
    const eval1 = evaluateGardenState(sessions, [], [], [], new Date(2026, 11, 30, 20));
    expect(eval1.totalPoints).toBe(80);
    expect(eval1.allFlowers).toHaveLength(2);
    expect(eval1.allFlowers[0].variety).toBe('tulip');
    expect(eval1.allFlowers[0].id).toBe('flower:2026-12-30:0');
    expect(eval1.allFlowers[1].variety).toBe('daisy');
    expect(eval1.allFlowers[1].id).toBe('flower:2026-12-30:1');

    const keys = eval1.allAchievements.map((a) => a.key);
    expect(keys).toContain('daily_bloom');
    expect(keys).toContain('first_bloom');

    // Re-evaluating with existing records must produce ZERO duplicates
    const eval2 = evaluateGardenState(
      sessions,
      [],
      eval1.allFlowers,
      eval1.allAchievements,
      new Date(2026, 11, 30, 20)
    );
    expect(eval2.newFlowers).toHaveLength(0);
    expect(eval2.newAchievements).toHaveLength(0);
    expect(eval2.totalPoints).toBe(80);
  });

  it('unlocks streak_3, streak_7, tasks_10, flowers_5, and points_100 milestones', () => {
    const sessions: PomodoroSession[] = [];
    // 7 consecutive days: Dec 24..30, with 4 sessions on first 5 days (20 sessions = 5 flowers, 200 pts)
    for (let day = 24; day <= 30; day += 1) {
      const dateKey = `2026-12-${String(day).padStart(2, '0')}`;
      const count = day <= 28 ? 4 : 1;
      for (let i = 0; i < count; i += 1) {
        sessions.push(makeFocusSession(`d${day}-s${i}`, dateKey, 9 + i));
      }
    }
    const tasks = Array.from({ length: 10 }, (_, idx) => makeCompletedTask(`t-${idx}`));

    const result = evaluateGardenState(
      sessions,
      tasks,
      [],
      [],
      new Date(2026, 11, 30, 18)
    );

    const unlockedKeys = new Set(result.allAchievements.map((a) => a.key));
    expect(unlockedKeys.has('first_bloom')).toBe(true);
    expect(unlockedKeys.has('daily_bloom')).toBe(true);
    expect(unlockedKeys.has('streak_3')).toBe(true);
    expect(unlockedKeys.has('streak_7')).toBe(true);
    expect(unlockedKeys.has('tasks_10')).toBe(true);
    expect(unlockedKeys.has('flowers_5')).toBe(true);
    expect(unlockedKeys.has('points_100')).toBe(true);
    expect(result.allFlowers.map((f) => f.variety)).toEqual([
      'tulip',
      'daisy',
      'sakura',
      'lavender',
      'rose',
    ]);
  });
});
