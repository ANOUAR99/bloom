import React, { useMemo } from 'react';
import { Check, Sparkles, Target, X } from 'lucide-react';
import { useBloom } from '../context/BloomContext';
import { Timer } from '../components/Timer';
import { Flower } from '../components/Flower';
import { toLocalDateKey } from '../utils/date';
import { getDailyFlowerView, MILESTONE_DEFINITIONS } from '../utils/garden';

export const Focus: React.FC = () => {
  const {
    tasks,
    sessions,
    settings,
    flowers,
    pomodoro,
    toggleTask,
    setActiveTab,
  } = useBloom();

  const {
    timerState,
    remainingSeconds,
    progressRatio,
    start,
    pause,
    resume,
    reset,
    selectTask,
    recentCompletionNotice,
    dismissNotice,
  } = pomodoro;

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

  const pendingTasks = useMemo(
    () => tasks.filter((t) => !t.completed),
    [tasks]
  );

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === timerState.selectedTaskId) ?? null,
    [tasks, timerState.selectedTaskId]
  );

  const selectedTaskSessions = useMemo(() => {
    if (!selectedTask) return 0;
    return sessions.filter(
      (s) => s.type === 'focus' && s.taskId === selectedTask.id
    ).length;
  }, [sessions, selectedTask]);

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Reward / completion banner */}
      {recentCompletionNotice && (
        <div
          role="status"
          className="rounded-3xl bg-cream border border-rose/40 p-4 shadow-soft flex items-start gap-3 animate-bloom-pop"
        >
          <div className="w-10 h-10 rounded-2xl bg-blush flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-rose-deep" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-display font-bold text-sm text-ink">
              {recentCompletionNotice.sessionType === 'focus'
                ? `Focus complete! +${recentCompletionNotice.pointsAwarded} pts 🌷`
                : 'Break finished! Ready when you are ✨'}
            </h3>
            <p className="text-xs text-ink-muted mt-0.5 leading-snug">
              {recentCompletionNotice.returnedFromBackground
                ? 'Welcome back! Your timer finished while you were away.'
                : recentCompletionNotice.sessionType === 'focus'
                  ? 'Wonderful consistency! Take a gentle break.'
                  : 'Your next focus session is queued and waiting.'}
            </p>
            {recentCompletionNotice.newFlowers.length > 0 && (
              <p className="text-xs font-bold text-rose-deep mt-1">
                A new flower bloomed in your garden!
              </p>
            )}
            {recentCompletionNotice.newAchievements.length > 0 && (
              <p className="text-xs font-bold text-ink mt-1">
                Unlocked:{' '}
                {recentCompletionNotice.newAchievements
                  .map(
                    (a) =>
                      MILESTONE_DEFINITIONS.find((m) => m.key === a.key)
                        ?.title ?? a.key
                  )
                  .join(', ')}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={dismissNotice}
            aria-label="Dismiss completion notice"
            className="w-8 h-8 rounded-full hover:bg-blush/50 flex items-center justify-center text-ink-muted shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Pomodoro timer card */}
      <Timer
        timerState={timerState}
        remainingSeconds={remainingSeconds}
        progressRatio={progressRatio}
        sessionsBeforeLongBreak={settings.sessionsBeforeLongBreak}
        onStart={() => void start()}
        onPause={() => void pause()}
        onResume={() => void resume()}
        onReset={() => void reset()}
      />

      {/* Linked Task selector card */}
      <section className="bloom-surface rounded-3xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-lavender/80 flex items-center justify-center">
              <Target className="w-4 h-4 text-ink" />
            </div>
            <h2 className="font-display font-bold text-sm text-ink">
              Focusing on
            </h2>
          </div>
          {pendingTasks.length === 0 && !selectedTask && (
            <button
              type="button"
              onClick={() => setActiveTab('tasks')}
              className="text-xs font-bold text-rose-deep underline"
            >
              Add a task
            </button>
          )}
        </div>

        {selectedTask ? (
          <div className="flex items-center gap-3 rounded-2xl bg-canvas border border-blush/80 p-3">
            <button
              type="button"
              onClick={() => void toggleTask(selectedTask.id)}
              aria-label={
                selectedTask.completed
                  ? `Reopen "${selectedTask.title}"`
                  : `Complete "${selectedTask.title}"`
              }
              className={`w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0 transition active:scale-90 ${
                selectedTask.completed
                  ? 'bg-rose border-rose text-white'
                  : 'border-rose/60 bg-white hover:bg-blush/50'
              }`}
            >
              {selectedTask.completed && <Check className="w-4 h-4 stroke-[3]" />}
            </button>
            <div className="flex-1 min-w-0">
              <p
                className={`text-sm font-bold truncate ${
                  selectedTask.completed
                    ? 'line-through text-ink-muted'
                    : 'text-ink'
                }`}
              >
                {selectedTask.title}
              </p>
              <p className="text-[11px] text-ink-muted tabular-nums">
                {selectedTaskSessions} focus{' '}
                {selectedTaskSessions === 1 ? 'session' : 'sessions'} logged
              </p>
            </div>
            <button
              type="button"
              onClick={() => void selectTask(null)}
              aria-label="Unlink task"
              className="w-8 h-8 rounded-full hover:bg-blush/50 flex items-center justify-center text-ink-muted shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <select
            aria-label="Choose a task to focus on"
            value={timerState.selectedTaskId ?? ''}
            onChange={(e) => void selectTask(e.target.value || null)}
            className="w-full rounded-2xl border border-blush bg-white px-4 py-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-rose/60"
          >
            <option value="">No task linked (free focus)</option>
            {pendingTasks.map((task) => (
              <option key={task.id} value={task.id}>
                {task.title}
              </option>
            ))}
          </select>
        )}
      </section>

      {/* Compact today's flower progress strip */}
      <button
        type="button"
        onClick={() => setActiveTab('garden')}
        className="w-full bloom-surface rounded-3xl p-4 flex items-center gap-3 text-left hover:bg-white transition active:scale-[0.99]"
      >
        <div className="w-14 h-14 rounded-2xl bg-cream border border-blush/80 flex items-center justify-center shrink-0">
          <Flower
            variety={flowerView.variety}
            stage={flowerView.stage}
            size="xs"
            animate={false}
          />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display font-bold text-sm text-ink">
              Today&apos;s {flowerView.varietyLabel}
            </span>
            <span className="text-xs font-bold text-rose-deep tabular-nums">
              {flowerView.progressInFlower}/{flowerView.sessionsNeeded}
            </span>
          </div>
          <div className="mt-1.5 h-2.5 w-full rounded-full bg-blush/60 overflow-hidden">
            <div
              className="h-full rounded-full bg-rose transition-all duration-500"
              style={{
                width: `${(flowerView.progressInFlower / flowerView.sessionsNeeded) * 100}%`,
              }}
            />
          </div>
          <p className="mt-1.5 text-[11px] text-ink-muted line-clamp-1">
            {flowerView.message}
          </p>
        </div>
      </button>
    </div>
  );
};
