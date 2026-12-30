import React from 'react';
import { BarChart3, CheckSquare, Flower2, Timer } from 'lucide-react';
import { AppTab } from '../types';

interface BottomNavigationProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  pendingTaskCount: number;
}

const NAV_ITEMS: {
  id: AppTab;
  label: string;
  Icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'focus', label: 'Focus', Icon: Timer },
  { id: 'tasks', label: 'Tasks', Icon: CheckSquare },
  { id: 'garden', label: 'Garden', Icon: Flower2 },
  { id: 'statistics', label: 'Stats', Icon: BarChart3 },
];

export const BottomNavigation: React.FC<BottomNavigationProps> = ({
  activeTab,
  onSelectTab,
  pendingTaskCount,
}) => {
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-blush/70 shadow-nav pb-safe"
    >
      <div className="max-w-md mx-auto px-2 pt-2 grid grid-cols-4 gap-1">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center py-2 px-1 rounded-2xl transition min-h-[54px] ${
                isActive
                  ? 'bg-blush/75 text-ink font-bold'
                  : 'text-ink-muted hover:bg-blush/30 active:scale-95'
              }`}
            >
              <div className="relative">
                <Icon
                  className={`w-5 h-5 transition-transform ${
                    isActive ? 'text-rose-deep scale-105' : 'text-ink-muted'
                  }`}
                />
                {id === 'tasks' && pendingTaskCount > 0 && (
                  <span
                    className="absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full bg-rose text-white text-[10px] font-bold flex items-center justify-center tabular-nums"
                    aria-label={`${pendingTaskCount} pending tasks`}
                  >
                    {pendingTaskCount > 99 ? '99+' : pendingTaskCount}
                  </span>
                )}
              </div>
              <span className="text-[11px] mt-1 leading-none">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
