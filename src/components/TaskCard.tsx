import React from 'react';
import { Calendar, Check, Pencil, Play, Trash2 } from 'lucide-react';
import { Task, TaskPriority } from '../types';
import { formatDeadlineLabel } from '../utils/date';

interface TaskCardProps {
  task: Task;
  completedSessionCount: number;
  isSelectedForFocus: boolean;
  onToggleComplete: (id: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  onFocus: (id: string) => void;
}

const PRIORITY_STYLES: Record<TaskPriority, { label: string; className: string }> = {
  low: {
    label: 'Low',
    className: 'bg-lavender/80 text-ink border-lavender',
  },
  medium: {
    label: 'Medium',
    className: 'bg-cream text-ink border-blush',
  },
  high: {
    label: 'High',
    className: 'bg-blush text-rose-deep border-rose/40',
  },
};

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  completedSessionCount,
  isSelectedForFocus,
  onToggleComplete,
  onEdit,
  onDelete,
  onFocus,
}) => {
  const priority = PRIORITY_STYLES[task.priority];
  const deadlineInfo = task.deadline ? formatDeadlineLabel(task.deadline) : null;

  return (
    <article
      className={`bloom-surface rounded-3xl p-4 transition animate-fade-up ${
        isSelectedForFocus && !task.completed
          ? 'ring-2 ring-rose/50 bg-white'
          : ''
      } ${task.completed ? 'opacity-80' : ''}`}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => onToggleComplete(task.id)}
          aria-label={task.completed ? `Reopen "${task.title}"` : `Mark "${task.title}" as completed`}
          className={`mt-0.5 w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0 transition active:scale-90 ${
            task.completed
              ? 'bg-rose border-rose text-white'
              : 'border-rose/60 bg-canvas hover:bg-blush/50'
          }`}
        >
          {task.completed && <Check className="w-4 h-4 stroke-[3]" />}
        </button>

        <div className="flex-1 min-w-0">
          <h3
            className={`font-display font-bold text-[15px] leading-snug break-words ${
              task.completed ? 'line-through text-ink-muted' : 'text-ink'
            }`}
          >
            {task.title}
          </h3>

          {task.description && (
            <p className="mt-1 text-xs text-ink-muted leading-relaxed break-words">
              {task.description}
            </p>
          )}

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${priority.className}`}
            >
              {priority.label}
            </span>

            {deadlineInfo && !task.completed && (
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                  deadlineInfo.status === 'overdue'
                    ? 'bg-rose/15 text-rose-deep border-rose/40'
                    : deadlineInfo.status === 'today'
                      ? 'bg-cream text-ink border-rose/30'
                      : 'bg-canvas text-ink-muted border-blush'
                }`}
              >
                <Calendar className="w-3 h-3" aria-hidden="true" />
                {deadlineInfo.label}
              </span>
            )}

            {completedSessionCount > 0 && (
              <span
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sage-soft text-ink border border-sage/30 tabular-nums"
                aria-label={`${completedSessionCount} completed focus sessions`}
              >
                🌷 {completedSessionCount}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Action bar */}
      <div className="mt-3 pt-2.5 border-t border-blush/50 flex items-center justify-between gap-2">
        {!task.completed ? (
          <button
            type="button"
            onClick={() => onFocus(task.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition active:scale-95 ${
              isSelectedForFocus
                ? 'bg-rose text-white shadow-sm'
                : 'bg-blush/70 text-ink hover:bg-blush'
            }`}
          >
            <Play className="w-3 h-3 fill-current" />
            {isSelectedForFocus ? 'Active Focus' : 'Focus'}
          </button>
        ) : (
          <span className="text-[11px] font-semibold text-ink-muted">Completed</span>
        )}

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onEdit(task)}
            aria-label={`Edit "${task.title}"`}
            className="w-9 h-9 rounded-full flex items-center justify-center text-ink-muted hover:bg-blush/40 hover:text-ink transition"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(task.id)}
            aria-label={`Delete "${task.title}"`}
            className="w-9 h-9 rounded-full flex items-center justify-center text-ink-muted hover:bg-rose/20 hover:text-rose-deep transition"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </article>
  );
};
