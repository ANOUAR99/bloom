export type TaskPriority = 'low' | 'medium' | 'high';

export interface Task {
  id: string;
  title: string;
  description?: string;
  priority: TaskPriority;
  /** Local date-only deadline in YYYY-MM-DD format */
  deadline?: string;
  completed: boolean;
  /** ISO timestamp when the task was marked completed */
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskInput {
  title: string;
  description?: string;
  priority: TaskPriority;
  deadline?: string;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  priority?: TaskPriority;
  deadline?: string | undefined;
}

export type SessionType = 'focus' | 'shortBreak' | 'longBreak';

export interface PomodoroSession {
  /** Unique idempotency key for this session instance */
  id: string;
  type: SessionType;
  durationMinutes: number;
  startedAt: string;
  completedAt: string;
  /** Local date key in YYYY-MM-DD format derived from completedAt */
  dateKey: string;
  taskId?: string;
  taskTitleSnapshot?: string;
  /** 10 points for completed focus sessions, 0 for breaks */
  pointsAwarded: number;
}

export type FlowerVariety = 'tulip' | 'daisy' | 'sakura' | 'lavender' | 'rose';

export type FlowerStage = 'seedling' | 'growing' | 'bloomed';

export interface PlantedFlower {
  /** Deterministic id: flower:${dateKey}:${batchIndex} */
  id: string;
  variety: FlowerVariety;
  bloomedAt: string;
  dateKey: string;
  sessionIds: string[];
}

export type AchievementKey =
  | 'daily_bloom'
  | 'first_bloom'
  | 'streak_3'
  | 'streak_7'
  | 'tasks_10'
  | 'flowers_5'
  | 'points_100';

export interface AchievementRecord {
  /** `daily_bloom:${dateKey}` for daily achievements, or milestone key */
  id: string;
  key: AchievementKey;
  unlockedAt: string;
  dateKey?: string;
}

export interface UserSettings {
  id: 'default';
  userName: string;
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  sessionsBeforeLongBreak: number;
  autoStartNextSession: boolean;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  notificationsEnabled: boolean;
}

export type TimerStatus = 'idle' | 'running' | 'paused';

export interface ActiveTimerState {
  id: 'active';
  sessionId: string;
  sessionType: SessionType;
  status: TimerStatus;
  durationSeconds: number;
  remainingSeconds: number;
  startedAt: string | null;
  /** Epoch milliseconds when the running session is expected to end */
  expectedEndTime: number | null;
  completedFocusInCycle: number;
  selectedTaskId: string | null;
  updatedAt: string;
}

export interface GardenProgressRecord {
  id: 'progress';
  totalPoints: number;
  updatedAt: string;
}

export interface BloomBackupData {
  tasks: Task[];
  sessions: PomodoroSession[];
  settings: UserSettings;
  achievements: AchievementRecord[];
  flowers: PlantedFlower[];
  progress: GardenProgressRecord;
  timerState: ActiveTimerState | null;
}

export interface BloomBackupV1 {
  schemaVersion: 1;
  app: 'Bloom';
  exportedAt: string;
  data: BloomBackupData;
}

export type AppTab = 'focus' | 'tasks' | 'garden' | 'statistics';

export interface CompletionNotice {
  id: string;
  sessionType: SessionType;
  pointsAwarded: number;
  newFlowers: PlantedFlower[];
  newAchievements: AchievementRecord[];
  returnedFromBackground: boolean;
}
