import React from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { ActiveTimerState } from '../types';
import { formatCountdown, getSessionLabel } from '../utils/timer';

interface TimerProps {
  timerState: ActiveTimerState;
  remainingSeconds: number;
  progressRatio: number;
  sessionsBeforeLongBreak: number;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onReset: () => void;
}

export const Timer: React.FC<TimerProps> = ({
  timerState,
  remainingSeconds,
  progressRatio,
  sessionsBeforeLongBreak,
  onStart,
  onPause,
  onResume,
  onReset,
}) => {
  const isFocus = timerState.sessionType === 'focus';
  const isLongBreak = timerState.sessionType === 'longBreak';

  const ringRadius = 112;
  const circumference = 2 * Math.PI * ringRadius;
  const dashOffset = circumference * (1 - progressRatio);

  const badgeClass = isFocus
    ? 'bg-blush/85 text-ink border-rose/40'
    : isLongBreak
      ? 'bg-lavender text-ink border-lavender'
      : 'bg-cream text-ink border-blush';

  const strokeColor = isFocus ? '#D88AB5' : isLongBreak ? '#A992E2' : '#E7BC70';
  const trackColor = isFocus ? '#F8D7E8' : isLongBreak ? '#EAE4FA' : '#F8EED9';

  const encouragement =
    timerState.status === 'running'
      ? isFocus
        ? 'Deep breath — one gentle step at a time.'
        : 'Stretch, sip water, and rest your eyes.'
      : timerState.status === 'paused'
        ? 'Paused whenever you need a moment.'
        : isFocus
          ? 'Ready to grow your flower?'
          : 'You earned a cozy break!';

  const filledDots =
    timerState.sessionType === 'longBreak'
      ? sessionsBeforeLongBreak
      : timerState.completedFocusInCycle;

  return (
    <div className="bloom-surface rounded-[2rem] p-6 flex flex-col items-center">
      {/* Session type pill */}
      <div
        className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs font-bold tracking-wide uppercase ${badgeClass}`}
      >
        <span
          className={`w-2 h-2 rounded-full ${
            timerState.status === 'running' ? 'animate-pulse' : ''
          }`}
          style={{ backgroundColor: strokeColor }}
          aria-hidden="true"
        />
        {getSessionLabel(timerState.sessionType)}
      </div>

      {/* Circular progress ring + countdown */}
      <div className="relative mt-5 w-[256px] h-[256px] flex items-center justify-center">
        <svg
          className="w-full h-full -rotate-90"
          viewBox="0 0 256 256"
          aria-hidden="true"
        >
          <circle
            cx="128"
            cy="128"
            r={ringRadius}
            fill="none"
            stroke={trackColor}
            strokeWidth="12"
          />
          <circle
            cx="128"
            cy="128"
            r={ringRadius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset] duration-300 ease-linear"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
          <div
            className="font-display font-bold text-6xl text-ink tabular-nums tracking-tight leading-none"
            aria-live="off"
          >
            {formatCountdown(remainingSeconds)}
          </div>
          <p className="mt-3 text-xs text-ink-muted max-w-[170px] leading-snug">
            {encouragement}
          </p>
        </div>
      </div>

      {/* Cycle progress dots */}
      <div
        className="mt-3 flex items-center gap-2"
        aria-label={`Cycle progress: ${filledDots} of ${sessionsBeforeLongBreak} focus sessions before long break`}
      >
        {Array.from({ length: sessionsBeforeLongBreak }).map((_, idx) => {
          const filled = idx < filledDots;
          return (
            <span
              key={idx}
              className={`w-3 h-3 rounded-full transition-all duration-300 ${
                filled
                  ? 'bg-rose scale-110 shadow-sm'
                  : 'bg-blush/80 border border-rose/30'
              }`}
            />
          );
        })}
      </div>
      <span className="mt-1.5 text-[11px] text-ink-muted">
        {filledDots}/{sessionsBeforeLongBreak} toward long break
      </span>

      {/* Controls: Start / Pause / Resume + Reset only (no Skip) */}
      <div className="mt-6 flex items-center gap-3 w-full max-w-[260px]">
        {timerState.status === 'idle' && (
          <button
            type="button"
            onClick={onStart}
            className="flex-1 h-14 rounded-full bg-rose text-white font-display font-bold text-base shadow-soft hover:bg-rose-deep active:scale-[0.98] transition inline-flex items-center justify-center gap-2"
          >
            <Play className="w-5 h-5 fill-current" />
            Start
          </button>
        )}
        {timerState.status === 'running' && (
          <button
            type="button"
            onClick={onPause}
            className="flex-1 h-14 rounded-full bg-rose text-white font-display font-bold text-base shadow-soft hover:bg-rose-deep active:scale-[0.98] transition inline-flex items-center justify-center gap-2"
          >
            <Pause className="w-5 h-5 fill-current" />
            Pause
          </button>
        )}
        {timerState.status === 'paused' && (
          <button
            type="button"
            onClick={onResume}
            className="flex-1 h-14 rounded-full bg-rose text-white font-display font-bold text-base shadow-soft hover:bg-rose-deep active:scale-[0.98] transition inline-flex items-center justify-center gap-2"
          >
            <Play className="w-5 h-5 fill-current" />
            Resume
          </button>
        )}

        <button
          type="button"
          onClick={onReset}
          disabled={timerState.status === 'idle'}
          aria-label="Reset timer"
          className="h-14 w-14 rounded-full bg-cream border border-blush text-ink flex items-center justify-center hover:bg-blush/50 active:scale-95 transition disabled:opacity-40 disabled:pointer-events-none"
        >
          <RotateCcw className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
