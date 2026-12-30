import React, { useState } from 'react';
import { DailyActivityPoint } from '../utils/statistics';

interface ActivityChartProps {
  days: DailyActivityPoint[];
}

export const ActivityChart: React.FC<ActivityChartProps> = ({ days }) => {
  const defaultSelected = days.length - 1;
  const [selectedIndex, setSelectedIndex] = useState<number>(defaultSelected);

  const maxMinutes = Math.max(25, ...days.map((d) => d.focusMinutes));
  const selectedDay = days[selectedIndex] ?? days[days.length - 1];

  return (
    <div className="bloom-surface rounded-3xl p-5">
      <div className="flex items-start justify-between gap-2 mb-4">
        <div>
          <h3 className="font-display font-bold text-base text-ink">
            Last 7 days
          </h3>
          <p className="text-xs text-ink-muted">Tap a day to view details</p>
        </div>
        {selectedDay && (
          <div className="text-right">
            <div className="text-xs font-bold text-rose-deep">
              {selectedDay.isToday ? 'Today' : selectedDay.shortDate}
            </div>
            <div className="text-[11px] text-ink-muted tabular-nums">
              {selectedDay.focusMinutes}m · {selectedDay.sessionsCount} sess ·{' '}
              {selectedDay.tasksCompleted} tasks
            </div>
          </div>
        )}
      </div>

      {/* Bar chart */}
      <div
        className="grid grid-cols-7 gap-2 items-end h-40 pt-4"
        role="group"
        aria-label="Daily focus minutes for the last 7 days"
      >
        {days.map((day, idx) => {
          const heightPct =
            day.focusMinutes > 0
              ? Math.max(12, Math.round((day.focusMinutes / maxMinutes) * 100))
              : 6;
          const isSelected = idx === selectedIndex;

          return (
            <button
              key={day.dateKey}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              aria-label={`${day.weekdayLabel} ${day.shortDate}: ${day.focusMinutes} focus minutes, ${day.sessionsCount} sessions, ${day.tasksCompleted} tasks completed`}
              className="flex flex-col items-center justify-end h-full group focus:outline-none"
            >
              <span
                className={`text-[10px] font-bold tabular-nums mb-1 transition ${
                  isSelected
                    ? 'text-rose-deep opacity-100'
                    : day.focusMinutes > 0
                      ? 'text-ink-muted opacity-80'
                      : 'opacity-0'
                }`}
              >
                {day.focusMinutes > 0 ? `${day.focusMinutes}m` : '0'}
              </span>
              <div className="w-full flex-1 flex items-end justify-center">
                <div
                  className={`w-full max-w-[28px] rounded-full transition-all duration-300 ${
                    day.focusMinutes === 0
                      ? 'bg-blush/50'
                      : isSelected
                        ? 'bg-rose shadow-sm'
                        : day.isToday
                          ? 'bg-rose/80'
                          : 'bg-lavender group-hover:bg-rose/60'
                  } ${isSelected ? 'ring-2 ring-blush ring-offset-1' : ''}`}
                  style={{ height: `${heightPct}%` }}
                />
              </div>
              <span
                className={`mt-2 text-[11px] leading-none ${
                  isSelected || day.isToday
                    ? 'font-bold text-ink'
                    : 'font-medium text-ink-muted'
                }`}
              >
                {day.weekdayLabel}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
