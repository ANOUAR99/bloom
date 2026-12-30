import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  AchievementRecord,
  AppTab,
  BloomBackupV1,
  CreateTaskInput,
  PlantedFlower,
  PomodoroSession,
  Task,
  UpdateTaskInput,
  UserSettings,
} from '../types';
import {
  getAllAchievements,
  getAllFlowers,
  getGardenProgress,
  syncGardenProgress,
} from '../services/gardenService';
import { DEFAULT_SETTINGS, getSettings, saveSettings } from '../services/settingsService';
import { getAllSessions } from '../services/sessionService';
import {
  createTask,
  deleteTask,
  getAllTasks,
  toggleTaskCompletion,
  updateTask,
} from '../services/taskService';
import { restoreBackupData } from '../services/backupService';
import { usePomodoro } from '../hooks/usePomodoro';

interface BloomContextValue {
  loading: boolean;
  error: string | null;
  clearError: () => void;
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  tasks: Task[];
  sessions: PomodoroSession[];
  settings: UserSettings;
  flowers: PlantedFlower[];
  achievements: AchievementRecord[];
  totalPoints: number;
  // Task actions
  addTask: (input: CreateTaskInput) => Promise<Task>;
  editTask: (id: string, patch: UpdateTaskInput) => Promise<Task>;
  removeTask: (id: string) => Promise<void>;
  toggleTask: (id: string) => Promise<void>;
  focusOnTask: (taskId: string) => Promise<void>;
  // Settings & backup
  updateSettings: (partial: Partial<UserSettings>) => Promise<void>;
  importBackup: (backup: BloomBackupV1) => Promise<void>;
  // Timer
  pomodoro: ReturnType<typeof usePomodoro>;
}

const BloomContext = createContext<BloomContextValue | null>(null);

export const BloomProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AppTab>('focus');

  const [tasks, setTasks] = useState<Task[]>([]);
  const [sessions, setSessions] = useState<PomodoroSession[]>([]);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [flowers, setFlowers] = useState<PlantedFlower[]>([]);
  const [achievements, setAchievements] = useState<AchievementRecord[]>([]);
  const [totalPoints, setTotalPoints] = useState(0);

  const reportError = useCallback((message: string) => {
    setError(message);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const refreshData = useCallback(async () => {
    const [nextTasks, nextSessions, nextSettings, nextFlowers, nextAchievements, progress] =
      await Promise.all([
        getAllTasks(),
        getAllSessions(),
        getSettings(),
        getAllFlowers(),
        getAllAchievements(),
        getGardenProgress(),
      ]);
    setTasks(nextTasks);
    setSessions(nextSessions);
    setSettings(nextSettings);
    setFlowers(nextFlowers);
    setAchievements(nextAchievements);
    setTotalPoints(progress.totalPoints);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await syncGardenProgress();
        if (!cancelled) {
          await refreshData();
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Could not load your local Bloom data.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshData]);

  const handleSessionCompleted = useCallback(async () => {
    await refreshData();
  }, [refreshData]);

  const pomodoro = usePomodoro({
    settings,
    tasks,
    hydrated: !loading,
    onSessionCompleted: handleSessionCompleted,
    onError: reportError,
  });

  const addTask = useCallback(
    async (input: CreateTaskInput) => {
      const created = await createTask(input);
      setTasks((prev) => [created, ...prev]);
      return created;
    },
    []
  );

  const editTask = useCallback(
    async (id: string, patch: UpdateTaskInput) => {
      const updated = await updateTask(id, patch);
      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
      return updated;
    },
    []
  );

  const removeTask = useCallback(
    async (id: string) => {
      await deleteTask(id);
      setTasks((prev) => prev.filter((t) => t.id !== id));
      if (pomodoro.timerState.selectedTaskId === id) {
        await pomodoro.selectTask(null);
      }
    },
    [pomodoro]
  );

  const toggleTask = useCallback(
    async (id: string) => {
      await toggleTaskCompletion(id);
      await refreshData();
    },
    [refreshData]
  );

  const focusOnTask = useCallback(
    async (taskId: string) => {
      await pomodoro.selectTask(taskId);
      setActiveTab('focus');
    },
    [pomodoro]
  );

  const updateSettings = useCallback(async (partial: Partial<UserSettings>) => {
    const next = await saveSettings(partial);
    setSettings(next);
  }, []);

  const importBackup = useCallback(
    async (backup: BloomBackupV1) => {
      await restoreBackupData(backup);
      await refreshData();
      await pomodoro.reloadTimerState();
    },
    [refreshData, pomodoro]
  );

  return (
    <BloomContext.Provider
      value={{
        loading,
        error,
        clearError,
        activeTab,
        setActiveTab,
        tasks,
        sessions,
        settings,
        flowers,
        achievements,
        totalPoints,
        addTask,
        editTask,
        removeTask,
        toggleTask,
        focusOnTask,
        updateSettings,
        importBackup,
        pomodoro,
      }}
    >
      {children}
    </BloomContext.Provider>
  );
};

export function useBloom(): BloomContextValue {
  const ctx = useContext(BloomContext);
  if (!ctx) {
    throw new Error('useBloom must be used within BloomProvider');
  }
  return ctx;
}
