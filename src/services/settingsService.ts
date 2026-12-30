import { UserSettings } from '../types';
import { getByKey, putItem } from './database';

export const DEFAULT_SETTINGS: UserSettings = {
  id: 'default',
  userName: '',
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  sessionsBeforeLongBreak: 4,
  autoStartNextSession: false,
  soundEnabled: true,
  vibrationEnabled: true,
  notificationsEnabled: false,
};

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

export function normalizeSettings(input: Partial<UserSettings> | undefined): UserSettings {
  return {
    id: 'default',
    userName:
      typeof input?.userName === 'string'
        ? input.userName.trim().slice(0, 40)
        : DEFAULT_SETTINGS.userName,
    focusMinutes: clampInt(input?.focusMinutes, 1, 120, DEFAULT_SETTINGS.focusMinutes),
    shortBreakMinutes: clampInt(
      input?.shortBreakMinutes,
      1,
      60,
      DEFAULT_SETTINGS.shortBreakMinutes
    ),
    longBreakMinutes: clampInt(
      input?.longBreakMinutes,
      1,
      60,
      DEFAULT_SETTINGS.longBreakMinutes
    ),
    sessionsBeforeLongBreak: clampInt(
      input?.sessionsBeforeLongBreak,
      2,
      8,
      DEFAULT_SETTINGS.sessionsBeforeLongBreak
    ),
    autoStartNextSession:
      typeof input?.autoStartNextSession === 'boolean'
        ? input.autoStartNextSession
        : DEFAULT_SETTINGS.autoStartNextSession,
    soundEnabled:
      typeof input?.soundEnabled === 'boolean'
        ? input.soundEnabled
        : DEFAULT_SETTINGS.soundEnabled,
    vibrationEnabled:
      typeof input?.vibrationEnabled === 'boolean'
        ? input.vibrationEnabled
        : DEFAULT_SETTINGS.vibrationEnabled,
    notificationsEnabled:
      typeof input?.notificationsEnabled === 'boolean'
        ? input.notificationsEnabled
        : DEFAULT_SETTINGS.notificationsEnabled,
  };
}

export async function getSettings(): Promise<UserSettings> {
  const stored = await getByKey<UserSettings>('settings', 'default');
  if (!stored) return { ...DEFAULT_SETTINGS };
  return normalizeSettings(stored);
}

export async function saveSettings(
  partial: Partial<UserSettings>
): Promise<UserSettings> {
  const current = await getSettings();
  const next = normalizeSettings({ ...current, ...partial });
  await putItem('settings', next);
  return next;
}
