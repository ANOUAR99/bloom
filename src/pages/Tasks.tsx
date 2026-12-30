import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useBloom } from '../context/BloomContext';
import { CreateTaskInput, Task, TaskPriority } from '../types';
import { TaskCard } from '../components/TaskCard';
import { TaskFormModal } from '../components/TaskFormModal';
import { Flower } from '../components/Flower';
import { toLocalDateKey } from '../utils/date';

type StatusTab = 'pending' | 'completed';
type PriorityFilter = 'all' | TaskPriority;
type DueFilter = 'all' | 'todayOrOverdue';

const PRIORITY_RANK: Record<TaskPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export const Tasks: React.FC = () => {
  const {
    tasks,
    sessions,
    pomodoro,
    addTask,
    editTask,
    removeTask,
    toggleTask,
    focusOnTask,
  } = useBloom();

  const [statusTab, setStatusTab] = useState<StatusTab>('pending');
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all');
  const [dueFilter, setDueFilter] = useState<DueFilter>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const todayKey = toLocalDateKey();

  const sessionCountByTask = useMemo(() => {
    const map = new Map<string, number>();
    for (const session of sessions) {
      if (session.type === 'focus' && session.taskId) {
        map.set(session.taskId, (map.get(session.taskId) ?? 0) + 1);
      }
    }
    return map;
  }, [sessions]);

  const counts = useMemo(() => {
    const pending = tasks.filter((t) => !t.completed).length;
    const completed = tasks.length - pending;
    return { pending, completed };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const list = tasks.filter((task) => {
      if (statusTab === 'pending' && task.completed) return false;
      if (statusTab === 'completed' && !task.completed) return false;
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) {
        return false;
      }
      if (dueFilter === 'todayOrOverdue' && statusTab === 'pending') {
        if (!task.deadline || task.deadline > todayKey) return false;
      }
      return true;
    });

    if (statusTab === 'pending') {
      return [...list].sort((a, b) => {
        const pDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
        if (pDiff !== 0) return pDiff;
        if (a.deadline && b.deadline) return a.deadline.localeCompare(b.deadline);
        if (a.deadline) return -1;
        if (b.deadline) return 1;
        return b.createdAt.localeCompare(a.createdAt);
      });
    }

    return [...list].sort((a, b) =>
      (b.completedAt ?? b.updatedAt).localeCompare(a.completedAt ?? a.updatedAt)
    );
  }, [tasks, statusTab, priorityFilter, dueFilter, todayKey]);

  const openCreateModal = () => {
    setEditingTask(null);
    setModalOpen(true);
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setModalOpen(true);
  };

  const handleSubmitModal = async (input: CreateTaskInput) => {
    if (editingTask) {
      await editTask(editingTask.id, input);
    } else {
      await addTask(input);
    }
  };

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Header row + New task button */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-xl text-ink">To-Do List</h2>
          <p className="text-xs text-ink-muted">
            {counts.pending === 0
              ? 'All caught up!'
              : `${counts.pending} gentle ${counts.pending === 1 ? 'task' : 'tasks'} waiting`}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="h-11 px-4 rounded-full bg-rose text-white text-xs font-bold shadow-soft hover:bg-rose-deep active:scale-95 transition inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          New task
        </button>
      </div>

      {/* Pending / Completed segmented control */}
      <div
        className="grid grid-cols-2 p-1 rounded-full bg-blush/50 border border-blush"
        role="tablist"
        aria-label="Task status"
      >
        <button
          type="button"
          role="tab"
          aria-selected={statusTab === 'pending'}
          onClick={() => setStatusTab('pending')}
          className={`py-2.5 rounded-full text-xs font-bold transition tabular-nums ${
            statusTab === 'pending'
              ? 'bg-white text-ink shadow-sm'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          Pending ({counts.pending})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={statusTab === 'completed'}
          onClick={() => setStatusTab('completed')}
          className={`py-2.5 rounded-full text-xs font-bold transition tabular-nums ${
            statusTab === 'completed'
              ? 'bg-white text-ink shadow-sm'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          Completed ({counts.completed})
        </button>
      </div>

      {/* Filter pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(['all', 'high', 'medium', 'low'] as PriorityFilter[]).map((p) => {
          const active = priorityFilter === p;
          const label =
            p === 'all'
              ? 'All priorities'
              : p.charAt(0).toUpperCase() + p.slice(1);
          return (
            <button
              key={p}
              type="button"
              onClick={() => setPriorityFilter(p)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition ${
                active
                  ? 'bg-ink text-white border-ink'
                  : 'bg-white/85 text-ink-muted border-blush hover:bg-blush/30'
              }`}
            >
              {label}
            </button>
          );
        })}

        {statusTab === 'pending' && (
          <button
            type="button"
            onClick={() =>
              setDueFilter((prev) =>
                prev === 'todayOrOverdue' ? 'all' : 'todayOrOverdue'
              )
            }
            className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition ${
              dueFilter === 'todayOrOverdue'
                ? 'bg-rose text-white border-rose'
                : 'bg-cream text-ink border-blush hover:bg-blush/30'
            }`}
          >
            Due today
          </button>
        )}
      </div>

      {/* Task list or friendly empty state */}
      {filteredTasks.length === 0 ? (
        <div className="bloom-surface rounded-[2rem] py-10 px-6 flex flex-col items-center text-center">
          <Flower variety="daisy" stage="bloomed" size="md" />
          <h3 className="mt-3 font-display font-bold text-base text-ink">
            {statusTab === 'pending'
              ? tasks.length === 0
                ? 'A peaceful blank garden'
                : 'No tasks match your filters'
              : 'No completed tasks yet'}
          </h3>
          <p className="mt-1 text-xs text-ink-muted max-w-[240px] leading-relaxed">
            {statusTab === 'pending'
              ? tasks.length === 0
                ? 'Add a tiny study goal or errand to get started today.'
                : 'Try switching priority or deadline filters to see more tasks.'
              : 'When you check off a task, it will bloom right here.'}
          </p>
          {statusTab === 'pending' && tasks.length === 0 && (
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-4 px-5 py-2.5 rounded-full bg-rose text-white text-xs font-bold shadow-soft hover:bg-rose-deep transition"
            >
              Create your first task
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              completedSessionCount={sessionCountByTask.get(task.id) ?? 0}
              isSelectedForFocus={pomodoro.timerState.selectedTaskId === task.id}
              onToggleComplete={(id) => void toggleTask(id)}
              onEdit={openEditModal}
              onDelete={(id) => void removeTask(id)}
              onFocus={(id) => void focusOnTask(id)}
            />
          ))}
        </div>
      )}

      <TaskFormModal
        open={modalOpen}
        editingTask={editingTask}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmitModal}
      />
    </div>
  );
};
