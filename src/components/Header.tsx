import React from 'react';
import { Settings, Sparkles } from 'lucide-react';
import { getGreeting } from '../utils/date';

interface HeaderProps {
  userName: string;
  totalPoints: number;
  onOpenSettings: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  userName,
  totalPoints,
  onOpenSettings,
}) => {
  const greeting = userName
    ? `${getGreeting()}, ${userName}`
    : `${getGreeting()}!`;

  return (
    <header className="sticky top-0 z-20 pt-safe backdrop-blur-md bg-canvas/85 border-b border-blush/50">
      <div className="max-w-md mx-auto px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-blush/80 border border-rose/30 flex items-center justify-center shrink-0 shadow-sm">
            <img
              src="/icons/favicon.svg"
              alt=""
              className="w-7 h-7"
              aria-hidden="true"
            />
          </div>
          <div className="min-w-0">
            <h1 className="font-display font-bold text-lg leading-tight text-ink tracking-tight">
              Bloom
            </h1>
            <p className="text-xs text-ink-muted truncate">{greeting}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-cream border border-blush text-xs font-semibold text-ink shadow-sm"
            aria-label={`${totalPoints} Bloom points`}
          >
            <Sparkles className="w-3.5 h-3.5 text-rose" aria-hidden="true" />
            <span className="tabular-nums">{totalPoints} pts</span>
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings and backup"
            className="w-11 h-11 rounded-2xl bg-white/90 border border-blush/80 flex items-center justify-center text-ink hover:bg-blush/40 active:scale-95 transition"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
};
