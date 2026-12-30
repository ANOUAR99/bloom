import React, { useRef, useState } from 'react';
import {
  Bell,
  Download,
  Upload,
  Vibrate,
  Volume2,
  X,
} from 'lucide-react';
import { BloomBackupV1, UserSettings } from '../types';
import {
  downloadBackupFile,
  exportBackupData,
  validateBackupPayload,
} from '../services/backupService';
import {
  getNotificationStatus,
  playGentleChime,
  requestNotificationPermission,
} from '../utils/alerts';

interface SettingsModalProps {
  open: boolean;
  settings: UserSettings;
  onClose: () => void;
  onSaveSettings: (partial: Partial<UserSettings>) => Promise<void>;
  onRestoreBackup: (backup: BloomBackupV1) => Promise<void>;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  onClose,
  onSaveSettings,
  onRestoreBackup,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [nameInput, setNameInput] = useState(settings.userName);
  const [focusMin, setFocusMin] = useState(String(settings.focusMinutes));
  const [shortBreakMin, setShortBreakMin] = useState(
    String(settings.shortBreakMinutes)
  );
  const [longBreakMin, setLongBreakMin] = useState(
    String(settings.longBreakMinutes)
  );
  const [cycleCount, setCycleCount] = useState(
    String(settings.sessionsBeforeLongBreak)
  );
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingRestore, setPendingRestore] = useState<BloomBackupV1 | null>(
    null
  );
  const [notifPermission, setNotifPermission] = useState(getNotificationStatus);

  // Sync local inputs whenever modal opens
  React.useEffect(() => {
    if (open) {
      setNameInput(settings.userName);
      setFocusMin(String(settings.focusMinutes));
      setShortBreakMin(String(settings.shortBreakMinutes));
      setLongBreakMin(String(settings.longBreakMinutes));
      setCycleCount(String(settings.sessionsBeforeLongBreak));
      setStatusMsg(null);
      setErrorMsg(null);
      setPendingRestore(null);
      setNotifPermission(getNotificationStatus());
    }
  }, [open, settings]);

  if (!open) return null;

  const handleSaveGeneral = async () => {
    setSaving(true);
    setErrorMsg(null);
    try {
      await onSaveSettings({
        userName: nameInput.trim(),
        focusMinutes: Number(focusMin) || 25,
        shortBreakMinutes: Number(shortBreakMin) || 5,
        longBreakMinutes: Number(longBreakMin) || 15,
        sessionsBeforeLongBreak: Number(cycleCount) || 4,
      });
      setStatusMsg('Settings saved! Changes apply to new/idle timers.');
    } catch {
      setErrorMsg('Could not save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleNotifications = async () => {
    setErrorMsg(null);
    if (settings.notificationsEnabled) {
      await onSaveSettings({ notificationsEnabled: false });
      return;
    }
    const status = await requestNotificationPermission();
    setNotifPermission(status);
    if (status === 'granted') {
      await onSaveSettings({ notificationsEnabled: true });
      setStatusMsg('Browser notifications enabled.');
    } else if (status === 'denied') {
      await onSaveSettings({ notificationsEnabled: false });
      setErrorMsg(
        'Notifications are blocked in browser settings. You can still use sound and vibration.'
      );
    } else if (status === 'unsupported') {
      setErrorMsg('Notifications are not supported in this browser.');
    }
  };

  const handleExport = async () => {
    setErrorMsg(null);
    try {
      const backup = await exportBackupData();
      const filename = downloadBackupFile(backup);
      setStatusMsg(`Backup downloaded as ${filename}.`);
    } catch {
      setErrorMsg('Could not create backup file.');
    }
  };

  const handlePickImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    setStatusMsg(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const result = validateBackupPayload(parsed);
      if (!result.valid) {
        setErrorMsg(result.error);
        return;
      }
      setPendingRestore(result.backup);
    } catch {
      setErrorMsg('Could not read that file. Make sure it is a valid JSON backup.');
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingRestore) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      await onRestoreBackup(pendingRestore);
      setPendingRestore(null);
      setStatusMsg('Backup restored successfully! All data is up to date.');
    } catch {
      setErrorMsg('Failed to restore backup. Existing data may be unchanged.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink/35 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-canvas rounded-t-[2rem] sm:rounded-[2rem] border border-blush p-5 pb-safe shadow-xl animate-fade-up">
        <div className="flex items-center justify-between mb-4">
          <h2 id="settings-title" className="font-display font-bold text-xl text-ink">
            Settings & Backup
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-10 h-10 rounded-full bg-blush/50 flex items-center justify-center text-ink hover:bg-blush transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {statusMsg && (
          <div className="mb-3 rounded-2xl bg-sage-soft border border-sage/30 px-3.5 py-2.5 text-xs font-semibold text-ink">
            {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div className="mb-3 rounded-2xl bg-blush/70 border border-rose/40 px-3.5 py-2.5 text-xs font-semibold text-rose-deep">
            {errorMsg}
          </div>
        )}

        {/* Personalization & Timer durations */}
        <section className="bloom-surface rounded-3xl p-4 space-y-3 mb-4">
          <h3 className="font-display font-bold text-sm text-ink">Personalize</h3>
          <div>
            <label htmlFor="setting-name" className="block text-xs font-semibold text-ink-muted mb-1">
              Your name (optional, for greetings)
            </label>
            <input
              id="setting-name"
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="e.g., Sofia"
              maxLength={40}
              className="w-full rounded-2xl border border-blush bg-white px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-rose/60"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <div>
              <label htmlFor="setting-focus" className="block text-xs font-semibold text-ink-muted mb-1">
                Focus (min)
              </label>
              <input
                id="setting-focus"
                type="number"
                min={1}
                max={120}
                value={focusMin}
                onChange={(e) => setFocusMin(e.target.value)}
                className="w-full rounded-2xl border border-blush bg-white px-3 py-2 text-sm text-ink tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="setting-short" className="block text-xs font-semibold text-ink-muted mb-1">
                Short break (min)
              </label>
              <input
                id="setting-short"
                type="number"
                min={1}
                max={60}
                value={shortBreakMin}
                onChange={(e) => setShortBreakMin(e.target.value)}
                className="w-full rounded-2xl border border-blush bg-white px-3 py-2 text-sm text-ink tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="setting-long" className="block text-xs font-semibold text-ink-muted mb-1">
                Long break (min)
              </label>
              <input
                id="setting-long"
                type="number"
                min={1}
                max={60}
                value={longBreakMin}
                onChange={(e) => setLongBreakMin(e.target.value)}
                className="w-full rounded-2xl border border-blush bg-white px-3 py-2 text-sm text-ink tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="setting-cycle" className="block text-xs font-semibold text-ink-muted mb-1">
                Sessions / long break
              </label>
              <input
                id="setting-cycle"
                type="number"
                min={2}
                max={8}
                value={cycleCount}
                onChange={(e) => setCycleCount(e.target.value)}
                className="w-full rounded-2xl border border-blush bg-white px-3 py-2 text-sm text-ink tabular-nums"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleSaveGeneral}
            disabled={saving}
            className="w-full py-2.5 rounded-full bg-rose text-white text-xs font-bold shadow-sm hover:bg-rose-deep transition disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save name & durations'}
          </button>
        </section>

        {/* Toggles & alerts */}
        <section className="bloom-surface rounded-3xl p-4 space-y-3 mb-4">
          <h3 className="font-display font-bold text-sm text-ink">Timer & Alerts</h3>

          <ToggleRow
            label="Auto-start next session"
            description="Begin breaks/focus automatically when in the app"
            checked={settings.autoStartNextSession}
            onToggle={() =>
              void onSaveSettings({
                autoStartNextSession: !settings.autoStartNextSession,
              })
            }
          />

          <ToggleRow
            icon={<Volume2 className="w-4 h-4 text-rose" />}
            label="Soft chime sound"
            description="Play a gentle chord when a timer finishes"
            checked={settings.soundEnabled}
            onToggle={() =>
              void onSaveSettings({ soundEnabled: !settings.soundEnabled })
            }
            extra={
              <button
                type="button"
                onClick={playGentleChime}
                className="text-[11px] font-bold text-rose-deep underline"
              >
                Test chime
              </button>
            }
          />

          <ToggleRow
            icon={<Vibrate className="w-4 h-4 text-rose" />}
            label="Gentle vibration"
            description="Short buzz on supported Android phones"
            checked={settings.vibrationEnabled}
            onToggle={() =>
              void onSaveSettings({
                vibrationEnabled: !settings.vibrationEnabled,
              })
            }
          />

          <ToggleRow
            icon={<Bell className="w-4 h-4 text-rose" />}
            label="Browser notifications"
            description={`Optional (${
              notifPermission === 'unsupported'
                ? 'not supported'
                : notifPermission
            })`}
            checked={settings.notificationsEnabled}
            onToggle={() => void handleToggleNotifications()}
          />
          <p className="text-[11px] text-ink-muted leading-snug">
            Note: Mobile browsers may delay background alerts while the screen is locked.
            Bloom always calculates your exact elapsed time using timestamps when you return.
          </p>
        </section>

        {/* Backup & Restore */}
        <section className="bloom-surface rounded-3xl p-4 space-y-3">
          <h3 className="font-display font-bold text-sm text-ink">
            Backup & Restore
          </h3>
          <p className="text-xs text-ink-muted leading-relaxed">
            Your data lives privately on this phone. Export a JSON backup occasionally so you
            never lose your garden.
          </p>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => void handleExport()}
              className="py-3 px-3 rounded-2xl bg-cream border border-blush text-xs font-bold text-ink hover:bg-blush/40 transition inline-flex items-center justify-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="py-3 px-3 rounded-2xl bg-lavender/70 border border-lavender text-xs font-bold text-ink hover:bg-lavender transition inline-flex items-center justify-center gap-1.5"
            >
              <Upload className="w-4 h-4" />
              Restore JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={(e) => void handlePickImportFile(e)}
              className="hidden"
            />
          </div>

          {pendingRestore && (
            <div className="rounded-2xl bg-blush/50 border border-rose/40 p-3 space-y-2">
              <p className="text-xs font-bold text-ink">
                Replace local data with this backup?
              </p>
              <p className="text-[11px] text-ink-muted">
                Contains {pendingRestore.data.tasks.length} tasks,{' '}
                {pendingRestore.data.sessions.length} sessions, and{' '}
                {pendingRestore.data.flowers.length} flowers (exported{' '}
                {new Date(pendingRestore.exportedAt).toLocaleDateString()}).
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPendingRestore(null)}
                  className="flex-1 py-2 rounded-full bg-white text-xs font-bold text-ink border border-blush"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleConfirmRestore()}
                  disabled={saving}
                  className="flex-1 py-2 rounded-full bg-rose text-xs font-bold text-white"
                >
                  Yes, restore
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

interface ToggleRowProps {
  icon?: React.ReactNode;
  label: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
  extra?: React.ReactNode;
}

const ToggleRow: React.FC<ToggleRowProps> = ({
  icon,
  label,
  description,
  checked,
  onToggle,
  extra,
}) => (
  <div className="flex items-center justify-between gap-3">
    <div className="min-w-0">
      <div className="flex items-center gap-1.5 text-xs font-bold text-ink">
        {icon}
        <span>{label}</span>
        {extra}
      </div>
      <p className="text-[11px] text-ink-muted leading-snug">{description}</p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={`w-12 h-7 rounded-full p-0.5 transition shrink-0 ${
        checked ? 'bg-rose' : 'bg-blush'
      }`}
    >
      <span
        className={`block w-6 h-6 rounded-full bg-white shadow-sm transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  </div>
);
