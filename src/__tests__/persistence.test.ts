import { beforeEach, describe, expect, it } from 'vitest';
import {
  closeDatabase,
  deleteDatabaseForTests,
} from '../services/database';
import {
  createTask,
  deleteTask,
  getAllTasks,
  toggleTaskCompletion,
  updateTask,
} from '../services/taskService';
import {
  completeSessionIdempotently,
  getAllSessions,
} from '../services/sessionService';
import { getSettings, saveSettings } from '../services/settingsService';
import {
  exportBackupData,
  restoreBackupData,
  validateBackupPayload,
} from '../services/backupService';
import { PomodoroSession } from '../types';

describe('IndexedDB persistence, idempotency, and backup/restore', () => {
  beforeEach(async () => {
    await deleteDatabaseForTests();
  });

  it('persists task CRUD and completion across DB reopen', async () => {
    const created = await createTask({
      title: 'Study calculus',
      description: 'Derivatives practice',
      priority: 'high',
      deadline: '2026-12-31',
    });

    await updateTask(created.id, { title: 'Study calculus ch. 3', priority: 'medium' });
    await toggleTaskCompletion(created.id);

    // Simulate closing and reopening the app
    await closeDatabase();
    const tasks = await getAllTasks();
    expect(tasks).toHaveLength(1);
    expect(tasks[0].title).toBe('Study calculus ch. 3');
    expect(tasks[0].priority).toBe('medium');
    expect(tasks[0].completed).toBe(true);
    expect(tasks[0].completedAt).toBeDefined();

    await deleteTask(created.id);
    expect(await getAllTasks()).toHaveLength(0);
  });

  it('prevents duplicate session completion and duplicate rewards', async () => {
    const session: PomodoroSession = {
      id: 'dup-check-1',
      type: 'focus',
      durationMinutes: 25,
      startedAt: new Date(2026, 11, 30, 10, 0).toISOString(),
      completedAt: new Date(2026, 11, 30, 10, 25).toISOString(),
      dateKey: '2026-12-30',
      pointsAwarded: 10,
    };

    const first = await completeSessionIdempotently(session);
    expect(first.alreadyCompleted).toBe(false);
    expect(first.pointsAwarded).toBe(10);
    expect(first.totalPoints).toBe(10);

    const second = await completeSessionIdempotently(session);
    expect(second.alreadyCompleted).toBe(true);
    expect(second.pointsAwarded).toBe(0);
    expect(second.totalPoints).toBe(10);

    expect(await getAllSessions()).toHaveLength(1);
  });

  it('exports, validates, and atomically restores JSON backups', async () => {
    await saveSettings({ userName: 'Sofia', focusMinutes: 30 });
    await createTask({ title: 'Keep me', priority: 'high' });
    await completeSessionIdempotently({
      id: 'backup-sess-1',
      type: 'focus',
      durationMinutes: 30,
      startedAt: new Date(2026, 11, 30, 9, 0).toISOString(),
      completedAt: new Date(2026, 11, 30, 9, 30).toISOString(),
      dateKey: '2026-12-30',
      pointsAwarded: 10,
    });

    const exported = await exportBackupData();
    const validation = validateBackupPayload(JSON.parse(JSON.stringify(exported)));
    expect(validation.valid).toBe(true);

    // Reject corrupted/foreign payloads
    expect(validateBackupPayload({ app: 'OtherApp', schemaVersion: 1 }).valid).toBe(false);
    expect(validateBackupPayload({ app: 'Bloom', schemaVersion: 99 }).valid).toBe(false);
    expect(validateBackupPayload('not an object').valid).toBe(false);

    // Wipe DB and add unrelated task, then restore backup
    await deleteDatabaseForTests();
    await createTask({ title: 'Should be replaced', priority: 'low' });

    if (validation.valid) {
      await restoreBackupData(validation.backup);
    }

    const restoredTasks = await getAllTasks();
    expect(restoredTasks.map((t) => t.title)).toEqual(['Keep me']);
    expect((await getSettings()).userName).toBe('Sofia');
    expect((await getSettings()).focusMinutes).toBe(30);
    expect(await getAllSessions()).toHaveLength(1);
  });
});
