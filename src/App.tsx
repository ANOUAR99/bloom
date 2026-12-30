import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { BloomProvider, useBloom } from './context/BloomContext';
import { Header } from './components/Header';
import { BottomNavigation } from './components/BottomNavigation';
import { SettingsModal } from './components/SettingsModal';
import { Focus } from './pages/Focus';
import { Tasks } from './pages/Tasks';
import { Garden } from './pages/Garden';
import { Statistics } from './pages/Statistics';
import { Flower } from './components/Flower';

const BloomShell: React.FC = () => {
  const {
    loading,
    error,
    clearError,
    activeTab,
    setActiveTab,
    tasks,
    settings,
    totalPoints,
    updateSettings,
    importBackup,
  } = useBloom();

  const [settingsOpen, setSettingsOpen] = useState(false);

  const pendingTaskCount = useMemo(
    () => tasks.filter((t) => !t.completed).length,
    [tasks]
  );

  if (loading) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center p-6 text-center">
        <Flower variety="tulip" stage="bloomed" size="md" />
        <h1 className="mt-2 font-display font-bold text-2xl text-ink">Bloom</h1>
        <p className="mt-1 text-xs text-ink-muted">Opening your cozy garden...</p>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] flex flex-col">
      <Header
        userName={settings.userName}
        totalPoints={totalPoints}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="flex-1 w-full max-w-md mx-auto px-4 pt-4 pb-28">
        {error && (
          <div
            role="alert"
            className="mb-4 rounded-2xl bg-blush border border-rose/50 px-4 py-3 text-xs font-semibold text-rose-deep flex items-start justify-between gap-2"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={clearError}
              aria-label="Dismiss error"
              className="shrink-0 p-0.5 hover:bg-white/40 rounded-full"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {activeTab === 'focus' && <Focus />}
        {activeTab === 'tasks' && <Tasks />}
        {activeTab === 'garden' && <Garden />}
        {activeTab === 'statistics' && <Statistics />}
      </main>

      <BottomNavigation
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        pendingTaskCount={pendingTaskCount}
      />

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onSaveSettings={updateSettings}
        onRestoreBackup={importBackup}
      />
    </div>
  );
};

export const App: React.FC = () => (
  <BloomProvider>
    <BloomShell />
  </BloomProvider>
);

export default App;
