import React, { useMemo } from 'react';
import { CalendarDays, CheckCircle2, Clock, Flame, Timer } from 'lucide-react';
import { useBloom } from '../context/BloomContext';
import { ProgressCard } from '../components/ProgressCard';
import { ActivityChart } from '../components/ActivityChart';
import { Flower } from '../components/Flower';
import { formatDurationCompact, getShortMonthDay } from '../utils/date';
import { calculateStatistics } from '../utils/statistics';

export const Statistics: React.FC = () => {
  const { sessions, tasks, setActiveTab } = useBloom();

  const stats = useMemo(
    () => calculateStatistics(sessions, tasks),
    [sessions, tasks]
  );

  return (
    <div className="space-y-4 animate-fade-up">
      <div>
        <h2 className="font-display font-bold text-xl text-ink">Statistics</h2>
        <p className="text-xs text-ink-muted">
          Your real focus sessions and completed tasks, saved locally.
        </p>
      </div>

      {/* Primary KPI grid */}
      <div className="grid grid-cols-2 gap-3">
        <ProgressCard
          label="Focus today"
          value={formatDurationCompact(stats.focusMinutesToday)}
          icon={<Clock className="w-5 h-5 text-rose-deep" />}
          tint="blush"
        />
        <ProgressCard
          label="Sessions today"
          value={stats.completedSessionsToday}
          icon={<Timer className="w-5 h-5 text-ink" />}
          tint="lavender"
        />
        <ProgressCard
          label="Tasks done today"
          value={stats.tasksCompletedToday}
          icon={<CheckCircle2 className="w-5 h-5 text-sage" />}
          tint="sage"
        />
        <ProgressCard
          label="This week"
          value={formatDurationCompact(stats.focusMinutesThisWeek)}
          sublabel={`Since Mon, ${getShortMonthDay(stats.weekStartKey)}`}
          icon={<CalendarDays className="w-5 h-5 text-ink" />}
          tint="cream"
        />
      </div>

      {/* Last 7 days interactive bar chart */}
      <ActivityChart days={stats.last7Days} />

      {/* Empty state hint or cozy streak summary */}
      {!stats.hasAnyActivity ? (
        <div className="bloom-surface rounded-[2rem] p-6 flex flex-col items-center text-center">
          <Flower variety="sakura" stage="seedling" size="md" />
          <h3 className="mt-2 font-display font-bold text-base text-ink">
            No stats recorded yet
          </h3>
          <p className="mt-1 text-xs text-ink-muted max-w-[240px] leading-relaxed">
            Finish your first focus session or check off a task to watch your
            charts come alive.
          </p>
          <button
            type="button"
            onClick={() => setActiveTab('focus')}
            className="mt-4 px-5 py-2.5 rounded-full bg-rose text-white text-xs font-bold shadow-soft hover:bg-rose-deep transition"
          >
            Start focusing
          </button>
        </div>
      ) : (
        <section className="bloom-surface rounded-3xl p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-cream border border-blush flex items-center justify-center">
              <Flame className="w-6 h-6 text-rose-deep" />
            </div>
            <div>
              <div className="font-display font-bold text-lg text-ink tabular-nums leading-tight">
                {stats.currentStreakDays}{' '}
                {stats.currentStreakDays === 1 ? 'day' : 'days'} streak
              </div>
              <div className="text-xs text-ink-muted">
                Best: {stats.longestStreakDays}{' '}
                {stats.longestStreakDays === 1 ? 'day' : 'days'}
              </div>
            </div>
          </div>

          <div className="text-right">
            <div className="font-display font-bold text-base text-ink tabular-nums">
              {formatDurationCompact(stats.totalFocusMinutesAllTime)}
            </div>
            <div className="text-[11px] text-ink-muted tabular-nums">
              {stats.totalFocusSessionsAllTime} all-time
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
