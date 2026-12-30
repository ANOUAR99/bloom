import React, { useMemo } from 'react';
import { Award, CheckCircle2, Lock, Sparkles } from 'lucide-react';
import { useBloom } from '../context/BloomContext';
import { Flower } from '../components/Flower';
import { getShortMonthDay, toLocalDateKey } from '../utils/date';
import {
  FLOWER_VARIETY_LABELS,
  getDailyFlowerView,
  MILESTONE_DEFINITIONS,
} from '../utils/garden';
import { calculateStatistics } from '../utils/statistics';

export const Garden: React.FC = () => {
  const { sessions, tasks, flowers, achievements, totalPoints } = useBloom();

  const todayKey = toLocalDateKey();
  const todayFocusCount = useMemo(
    () =>
      sessions.filter((s) => s.type === 'focus' && s.dateKey === todayKey)
        .length,
    [sessions, todayKey]
  );

  const flowerView = useMemo(
    () => getDailyFlowerView(todayFocusCount, flowers.length),
    [todayFocusCount, flowers.length]
  );

  const stats = useMemo(
    () => calculateStatistics(sessions, tasks),
    [sessions, tasks]
  );

  const completedTasksCount = useMemo(
    () => tasks.filter((t) => t.completed).length,
    [tasks]
  );

  const dailyBloomRecords = useMemo(
    () => achievements.filter((a) => a.key === 'daily_bloom'),
    [achievements]
  );

  const unlockedKeys = useMemo(
    () => new Set(achievements.map((a) => a.key)),
    [achievements]
  );

  const sortedFlowers = useMemo(
    () => [...flowers].sort((a, b) => b.bloomedAt.localeCompare(a.bloomedAt)),
    [flowers]
  );

  const getMilestoneProgress = (key: string): number => {
    switch (key) {
      case 'daily_bloom':
        return Math.min(4, todayFocusCount);
      case 'first_bloom':
        return Math.min(1, flowers.length);
      case 'streak_3':
        return Math.min(3, stats.longestStreakDays);
      case 'streak_7':
        return Math.min(7, stats.longestStreakDays);
      case 'tasks_10':
        return Math.min(10, completedTasksCount);
      case 'flowers_5':
        return Math.min(5, flowers.length);
      case 'points_100':
        return Math.min(100, totalPoints);
      default:
        return 0;
    }
  };

  const stageLabel =
    flowerView.stage === 'seedling'
      ? 'Seedling'
      : flowerView.stage === 'growing'
        ? 'Growing Flower'
        : 'Fully Bloomed';

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Hero Garden Stage */}
      <section className="bloom-surface rounded-[2rem] p-5 bg-gradient-to-b from-white via-canvas to-cream/70 flex flex-col items-center text-center">
        <div className="w-full flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blush/80 text-xs font-bold text-ink">
            {stageLabel}
          </span>
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-cream border border-blush text-xs font-bold text-ink tabular-nums">
            <Sparkles className="w-3.5 h-3.5 text-rose" />
            {totalPoints} pts
          </span>
        </div>

        <div className="my-2">
          <Flower
            variety={flowerView.variety}
            stage={flowerView.stage}
            size="lg"
          />
        </div>

        <h2 className="font-display font-bold text-xl text-ink">
          {flowerView.varietyLabel}
        </h2>
        <p className="mt-1 text-xs text-ink-muted max-w-[260px] leading-relaxed">
          {flowerView.message}
        </p>

        {/* Progress toward blooming this flower */}
        <div className="mt-4 w-full">
          <div className="flex items-center justify-between text-[11px] font-bold text-ink-muted mb-1.5">
            <span>Progress to bloom</span>
            <span className="text-rose-deep tabular-nums">
              {flowerView.progressInFlower}/{flowerView.sessionsNeeded} sessions
            </span>
          </div>
          <div className="h-3 w-full rounded-full bg-blush/60 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-rose to-rose-deep transition-all duration-500"
              style={{
                width: `${(flowerView.progressInFlower / flowerView.sessionsNeeded) * 100}%`,
              }}
            />
          </div>
          <p className="mt-2 text-[11px] text-ink-muted">
            Every completed focus session = <strong className="text-ink">+10 pts</strong> ·
            4 sessions = 1 bloomed flower
          </p>
        </div>
      </section>

      {/* Garden Bed collection */}
      <section className="bloom-surface rounded-3xl p-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="font-display font-bold text-base text-ink">
              Garden Bed
            </h3>
            <p className="text-xs text-ink-muted">
              {sortedFlowers.length === 0
                ? 'Your bloomed flowers will rest here'
                : `${sortedFlowers.length} ${sortedFlowers.length === 1 ? 'flower' : 'flowers'} collected`}
            </p>
          </div>
        </div>

        {sortedFlowers.length === 0 ? (
          <div className="rounded-2xl bg-cream/60 border border-dashed border-rose/40 p-6 text-center">
            <p className="text-xs text-ink-muted leading-relaxed">
              Complete 4 focus sessions in a day to plant your first Tulip! 🌸
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2.5">
            {sortedFlowers.map((flower) => (
              <div
                key={flower.id}
                className="rounded-2xl bg-cream/65 border border-blush/80 p-2.5 flex flex-col items-center text-center"
              >
                <Flower
                  variety={flower.variety}
                  stage="bloomed"
                  size="sm"
                  animate={false}
                />
                <span className="mt-1 text-xs font-bold text-ink">
                  {FLOWER_VARIETY_LABELS[flower.variety]}
                </span>
                <span className="text-[10px] text-ink-muted">
                  {getShortMonthDay(flower.dateKey)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Achievements */}
      <section className="bloom-surface rounded-3xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-rose" />
            <h3 className="font-display font-bold text-base text-ink">
              Achievements
            </h3>
          </div>
          <span className="text-[11px] font-bold text-ink-muted tabular-nums">
            {unlockedKeys.size}/{MILESTONE_DEFINITIONS.length}
          </span>
        </div>

        <div className="space-y-2.5">
          {MILESTONE_DEFINITIONS.map((item) => {
            const isDaily = item.key === 'daily_bloom';
            const unlocked = isDaily
              ? todayFocusCount >= 4
              : unlockedKeys.has(item.key);
            const current = getMilestoneProgress(item.key);

            return (
              <div
                key={item.key}
                className={`rounded-2xl p-3 border flex items-center gap-3 transition ${
                  unlocked
                    ? 'bg-cream/85 border-rose/40'
                    : 'bg-canvas/70 border-blush/70 opacity-85'
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center text-xl shrink-0 ${
                    unlocked ? 'bg-blush/80' : 'bg-lavender/50 grayscale opacity-70'
                  }`}
                  aria-hidden="true"
                >
                  {item.emoji}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h4 className="font-display font-bold text-sm text-ink truncate">
                      {item.title}
                    </h4>
                    {isDaily && dailyBloomRecords.length > 0 && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blush text-rose-deep tabular-nums">
                        ×{dailyBloomRecords.length} {dailyBloomRecords.length === 1 ? 'day' : 'days'}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-ink-muted leading-snug">
                    {item.description}
                  </p>
                  {!unlocked && (
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="flex-1 h-1.5 rounded-full bg-blush/60 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-rose/70"
                          style={{
                            width: `${Math.min(100, (current / item.target) * 100)}%`,
                          }}
                        />
                      </div>
                      <span className="text-[10px] font-bold text-ink-muted tabular-nums">
                        {current}/{item.target}
                      </span>
                    </div>
                  )}
                </div>
                <div className="shrink-0">
                  {unlocked ? (
                    <CheckCircle2 className="w-5 h-5 text-sage" aria-label="Unlocked" />
                  ) : (
                    <Lock className="w-4 h-4 text-ink-muted/60" aria-label="Locked" />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
