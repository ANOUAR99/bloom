import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { CreateTaskInput, Task, TaskPriority } from '../types';

interface TaskFormModalProps {
  open: boolean;
  editingTask: Task | null;
  onClose: () => void;
  onSubmit: (input: CreateTaskInput) => Promise<void>;
}

const PRIORITIES: { value: TaskPriority; label: string; style: string }[] = [
  { value: 'low', label: 'Low', style: 'bg-lavender text-ink border-lavender' },
  { value: 'medium', label: 'Medium', style: 'bg-cream text-ink border-blush' },
  { value: 'high', label: 'High', style: 'bg-blush text-rose-deep border-rose/40' },
];

export const TaskFormModal: React.FC<TaskFormModalProps> = ({
  open,
  editingTask,
  onClose,
  onSubmit,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [deadline, setDeadline] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setTitle(editingTask?.title ?? '');
      setDescription(editingTask?.description ?? '');
      setPriority(editingTask?.priority ?? 'medium');
      setDeadline(editingTask?.deadline ?? '');
      setFormError(null);
    }
  }, [open, editingTask]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Please give your task a title.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim() || undefined,
        priority,
        deadline: deadline || undefined,
      });
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save task.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink/30 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
    >
      <div className="w-full max-w-md bg-canvas rounded-t-[2rem] sm:rounded-[2rem] border border-blush p-5 pb-safe shadow-xl animate-fade-up">
        <div className="flex items-center justify-between mb-4">
          <h2 id="task-modal-title" className="font-display font-bold text-lg text-ink">
            {editingTask ? 'Edit task' : 'New task'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close task form"
            className="w-10 h-10 rounded-full bg-blush/50 flex items-center justify-center text-ink hover:bg-blush transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="task-title" className="block text-xs font-bold text-ink mb-1.5">
              Title
            </label>
            <input
              id="task-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Review biology notes"
              maxLength={120}
              autoFocus
              className="w-full rounded-2xl border border-blush bg-white px-4 py-3 text-sm text-ink placeholder:text-ink-muted/60 focus:outline-none focus:ring-2 focus:ring-rose/60"
            />
          </div>

          <div>
            <label htmlFor="task-desc" className="block text-xs font-bold text-ink mb-1.5">
              Notes <span className="text-ink-muted font-normal">(optional)</span>
            </label>
            <textarea
              id="task-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add any cozy details or page numbers..."
              maxLength={300}
              className="w-full rounded-2xl border border-blush bg-white px-4 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus:outline-none focus:ring-2 focus:ring-rose/60 resize-none"
            />
          </div>

          <div>
            <span className="block text-xs font-bold text-ink mb-1.5">Priority</span>
            <div className="grid grid-cols-3 gap-2">
              {PRIORITIES.map((item) => {
                const active = priority === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setPriority(item.value)}
                    className={`py-2.5 rounded-2xl border text-xs font-bold transition ${
                      active
                        ? `${item.style} ring-2 ring-rose/70 shadow-sm`
                        : 'bg-white border-blush/70 text-ink-muted hover:bg-blush/20'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="task-deadline" className="block text-xs font-bold text-ink mb-1.5">
              Deadline <span className="text-ink-muted font-normal">(optional)</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                id="task-deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="flex-1 rounded-2xl border border-blush bg-white px-4 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-rose/60"
              />
              {deadline && (
                <button
                  type="button"
                  onClick={() => setDeadline('')}
                  className="px-3 py-2.5 rounded-2xl border border-blush bg-cream text-xs font-bold text-ink hover:bg-blush/40"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {formError && (
            <p className="text-xs font-semibold text-rose-deep bg-blush/50 rounded-xl px-3 py-2">
              {formError}
            </p>
          )}

          <div className="pt-1 flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3.5 rounded-full bg-cream border border-blush text-sm font-bold text-ink hover:bg-blush/40 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-3.5 rounded-full bg-rose text-white text-sm font-bold shadow-soft hover:bg-rose-deep transition disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingTask ? 'Save changes' : 'Add task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
