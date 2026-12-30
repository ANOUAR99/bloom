import React from 'react';

interface ProgressCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  tint?: 'blush' | 'lavender' | 'cream' | 'sage';
  sublabel?: string;
}

const TINT_BG: Record<NonNullable<ProgressCardProps['tint']>, string> = {
  blush: 'bg-blush/65',
  lavender: 'bg-lavender/75',
  cream: 'bg-cream',
  sage: 'bg-sage-soft',
};

export const ProgressCard: React.FC<ProgressCardProps> = ({
  label,
  value,
  icon,
  tint = 'blush',
  sublabel,
}) => {
  return (
    <div className="bloom-surface rounded-3xl p-4 flex flex-col gap-2">
      <div
        className={`w-10 h-10 rounded-2xl ${TINT_BG[tint]} flex items-center justify-center text-ink`}
      >
        {icon}
      </div>
      <div>
        <div className="font-display font-bold text-2xl text-ink tabular-nums leading-tight">
          {value}
        </div>
        <div className="text-xs font-semibold text-ink-muted mt-0.5">{label}</div>
        {sublabel && (
          <div className="text-[11px] text-ink-muted/80 mt-0.5">{sublabel}</div>
        )}
      </div>
    </div>
  );
};
