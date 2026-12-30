import { CreateTaskInput, Task, UpdateTaskInput } from '../types';
import { isValidDateKey } from '../utils/date';
import { generateId } from '../utils/timer';
import { deleteItem, getAll, getByKey, putItem } from './database';
import { syncGardenProgress } from './gardenService';

export async function getAllTasks(): Promise<Task[]> {
  const tasks = await getAll<Task>('tasks');
  return tasks.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createTask(input: CreateTaskInput): Promise<Task> {
  const title = input.title.trim();
  if (!title) {
    throw new Error('Task title is required.');
  }
  const nowIso = new Date().toISOString();
  const task: Task = {
    id: generateId('task'),
    title,
    priority: input.priority,
    completed: false,
    createdAt: nowIso,
    updatedAt: nowIso,
    ...(input.description?.trim() ? { description: input.description.trim() } : {}),
    ...(input.deadline && isValidDateKey(input.deadline)
      ? { deadline: input.deadline }
      : {}),
  };
  await putItem('tasks', task);
  return task;
}

export async function updateTask(
  id: string,
  patch: UpdateTaskInput
): Promise<Task> {
  const existing = await getByKey<Task>('tasks', id);
  if (!existing) {
    throw new Error('Task not found.');
  }
  const nextTitle =
    patch.title !== undefined ? patch.title.trim() : existing.title;
  if (!nextTitle) {
    throw new Error('Task title cannot be empty.');
  }

  const nextTask: Task = {
    ...existing,
    title: nextTitle,
    priority: patch.priority ?? existing.priority,
    updatedAt: new Date().toISOString(),
  };

  if ('description' in patch) {
    const trimmed = patch.description?.trim();
    if (trimmed) {
      nextTask.description = trimmed;
    } else {
      delete nextTask.description;
    }
  }

  if ('deadline' in patch) {
    if (patch.deadline && isValidDateKey(patch.deadline)) {
      nextTask.deadline = patch.deadline;
    } else {
      delete nextTask.deadline;
    }
  }

  await putItem('tasks', nextTask);
  return nextTask;
}

export async function deleteTask(id: string): Promise<void> {
  await deleteItem('tasks', id);
}

export async function toggleTaskCompletion(id: string): Promise<{
  task: Task;
  newAchievementsUnlocked: boolean;
}> {
  const existing = await getByKey<Task>('tasks', id);
  if (!existing) {
    throw new Error('Task not found.');
  }
  const nowIso = new Date().toISOString();
  const nextCompleted = !existing.completed;
  const nextTask: Task = {
    ...existing,
    completed: nextCompleted,
    updatedAt: nowIso,
  };
  if (nextCompleted) {
    nextTask.completedAt = nowIso;
  } else {
    delete nextTask.completedAt;
  }

  await putItem('tasks', nextTask);
  const evaluation = await syncGardenProgress();
  return {
    task: nextTask,
    newAchievementsUnlocked: evaluation.newAchievements.length > 0,
  };
}
