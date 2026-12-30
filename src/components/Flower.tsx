import React from 'react';
import { FlowerStage, FlowerVariety } from '../types';

interface FlowerProps {
  variety: FlowerVariety;
  stage: FlowerStage;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  animate?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<FlowerProps['size']>, string> = {
  xs: 'w-10 h-10',
  sm: 'w-16 h-16',
  md: 'w-28 h-28',
  lg: 'w-44 h-44',
};

const PALETTE: Record<
  FlowerVariety,
  { main: string; light: string; deep: string; center: string }
> = {
  tulip: { main: '#F09DC6', light: '#FCE2EE', deep: '#D074A3', center: '#FFE39C' },
  daisy: { main: '#FFFFFF', light: '#FFF9FC', deep: '#EBDDE5', center: '#F7CE76' },
  sakura: { main: '#FAD2E4', light: '#FFF0F6', deep: '#E097BA', center: '#F5B3C9' },
  lavender: { main: '#C4B3ED', light: '#ECE6FA', deep: '#9D87D4', center: '#F7E7B4' },
  rose: { main: '#E489AE', light: '#FBD9E7', deep: '#BD5E85', center: '#FAD69A' },
};

const CeramicPot: React.FC = () => (
  <g>
    {/* Soft shadow under pot */}
    <ellipse cx="60" cy="112" rx="22" ry="4" fill="#594454" opacity="0.09" />
    {/* Pot body */}
    <path
      d="M41 88 L46 109 C46.6 111 48.5 112 50.5 112 L69.5 112 C71.5 112 73.4 111 74 109 L79 88 Z"
      fill="#F8D7E8"
      stroke="#D88AB5"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    {/* Pot highlight */}
    <path
      d="M46 92 L49 107"
      stroke="#FFFFFF"
      strokeWidth="2.5"
      strokeLinecap="round"
      opacity="0.65"
    />
    {/* Tiny cute heart on pot */}
    <path
      d="M60 103.2 C60 103.2 55.2 100 55.2 97.1 C55.2 95.6 56.4 94.6 57.7 94.6 C58.7 94.6 59.5 95.1 60 95.9 C60.5 95.1 61.3 94.6 62.3 94.6 C63.6 94.6 64.8 95.6 64.8 97.1 C64.8 100 60 103.2 60 103.2 Z"
      fill="#D88AB5"
      opacity="0.8"
    />
    {/* Pot rim */}
    <rect
      x="36"
      y="82"
      width="48"
      height="8"
      rx="4"
      fill="#FCEAF3"
      stroke="#D88AB5"
      strokeWidth="2"
    />
    {/* Soil */}
    <ellipse cx="60" cy="83" rx="19" ry="3.5" fill="#9E7B7F" opacity="0.55" />
  </g>
);

const SeedlingGraphic: React.FC = () => (
  <g>
    <path
      d="M60 83 Q60 72 60 66"
      stroke="#7FAF8B"
      strokeWidth="4"
      strokeLinecap="round"
      fill="none"
    />
    <path
      d="M60 71 C50 69 44 60 47 54 C54 53 60 60 60 71 Z"
      fill="#A8D1B1"
      stroke="#76A482"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path
      d="M60 68 C70 65 77 56 73 50 C66 50 60 58 60 68 Z"
      fill="#95C49F"
      stroke="#76A482"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <circle cx="52" cy="59" r="1.5" fill="#FFFFFF" opacity="0.6" />
  </g>
);

const GrowingGraphic: React.FC<{ variety: FlowerVariety }> = ({ variety }) => {
  const colors = PALETTE[variety];
  return (
    <g>
      <path
        d="M60 83 Q58 63 60 44"
        stroke="#7FAF8B"
        strokeWidth="4.5"
        strokeLinecap="round"
        fill="none"
      />
      {/* Leaves */}
      <path
        d="M59 73 C44 71 36 59 41 51 C49 52 57 61 59 73 Z"
        fill="#A8D1B1"
        stroke="#76A482"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M60 67 C75 65 83 54 78 46 C70 47 62 56 60 67 Z"
        fill="#95C49F"
        stroke="#76A482"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Closed pastel bud */}
      <path
        d="M60 49 C50 48 48 35 55 27 C57.5 24 60 22 60 22 C60 22 62.5 24 65 27 C72 35 70 48 60 49 Z"
        fill={colors.main}
        stroke={colors.deep}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M60 49 C56 42 56 32 60 26"
        stroke={colors.light}
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
        opacity="0.7"
      />
      {/* Sepal */}
      <path
        d="M52 46 Q60 53 68 46 Q64 43 60 48 Q56 43 52 46 Z"
        fill="#82B38E"
        stroke="#6B9B77"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </g>
  );
};

const BloomedHead: React.FC<{ variety: FlowerVariety }> = ({ variety }) => {
  const c = PALETTE[variety];
  switch (variety) {
    case 'tulip':
      return (
        <g transform="translate(60, 34)">
          <path
            d="M-15 10 C-22 -4 -17 -20 -8 -22 C-5 -12 -3 -5 0 -2 C3 -5 5 -12 8 -22 C17 -20 22 -4 15 10 C10 17 -10 17 -15 10 Z"
            fill={c.main}
            stroke={c.deep}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M-9 12 C-12 -2 -8 -18 0 -24 C8 -18 12 -2 9 12 C5 16 -5 16 -9 12 Z"
            fill={c.light}
            stroke={c.deep}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <ellipse cx="-3" cy="-8" rx="2.5" ry="6" fill="#FFFFFF" opacity="0.65" />
        </g>
      );
    case 'daisy':
      return (
        <g transform="translate(60, 33)">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
            <ellipse
              key={angle}
              cx="0"
              cy="-14"
              rx="6.2"
              ry="11"
              fill={c.main}
              stroke={c.deep}
              strokeWidth="1.6"
              transform={`rotate(${angle})`}
            />
          ))}
          <circle cx="0" cy="0" r="9.5" fill={c.center} stroke="#DFAF52" strokeWidth="1.8" />
          <circle cx="-3" cy="-3" r="2.2" fill="#FFF7D6" opacity="0.85" />
          {/* Cute tiny sleepy smile */}
          <circle cx="-3" cy="1" r="1.1" fill="#8C6239" opacity="0.7" />
          <circle cx="3" cy="1" r="1.1" fill="#8C6239" opacity="0.7" />
          <path
            d="M-2 3.8 Q0 5.5 2 3.8"
            stroke="#8C6239"
            strokeWidth="1.2"
            strokeLinecap="round"
            fill="none"
            opacity="0.7"
          />
        </g>
      );
    case 'sakura':
      return (
        <g transform="translate(60, 33)">
          {[0, 72, 144, 216, 288].map((angle) => (
            <path
              key={angle}
              d="M0 0 C-10 -6 -13 -19 -4 -23 L0 -18 L4 -23 C13 -19 10 -6 0 0 Z"
              fill={c.main}
              stroke={c.deep}
              strokeWidth="1.6"
              strokeLinejoin="round"
              transform={`rotate(${angle})`}
            />
          ))}
          <circle cx="0" cy="0" r="7" fill={c.light} stroke={c.deep} strokeWidth="1.4" />
          {[0, 60, 120, 180, 240, 300].map((angle) => (
            <g key={angle} transform={`rotate(${angle})`}>
              <line x1="0" y1="0" x2="0" y2="-6.5" stroke="#D8759C" strokeWidth="1.1" />
              <circle cx="0" cy="-7" r="1.4" fill="#F9CE7B" />
            </g>
          ))}
        </g>
      );
    case 'lavender':
      return (
        <g transform="translate(60, 34)">
          <path d="M-12 18 Q-14 -2 -16 -14" stroke="#7FAF8B" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          <path d="M12 18 Q14 -2 16 -14" stroke="#7FAF8B" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          {[-18, -12, -6, 0, 6].map((y, idx) => (
            <g key={y}>
              <ellipse
                cx={idx % 2 === 0 ? -4 : 4}
                cy={y}
                rx="5"
                ry="3.6"
                fill={idx % 2 === 0 ? c.main : c.light}
                stroke={c.deep}
                strokeWidth="1.2"
              />
              <ellipse
                cx={idx % 2 === 0 ? 4 : -4}
                cy={y + 1.5}
                rx="4.6"
                ry="3.3"
                fill={idx % 2 === 0 ? c.light : c.main}
                stroke={c.deep}
                strokeWidth="1.2"
              />
            </g>
          ))}
          <ellipse cx="0" cy="-22" rx="4" ry="5" fill={c.main} stroke={c.deep} strokeWidth="1.3" />
          {/* Side mini lavender buds */}
          {[-12, -6, 0].map((y) => (
            <ellipse key={`l-${y}`} cx="-16" cy={y} rx="3.5" ry="2.6" fill={c.light} stroke={c.deep} strokeWidth="1.1" />
          ))}
          {[-12, -6, 0].map((y) => (
            <ellipse key={`r-${y}`} cx="16" cy={y} rx="3.5" ry="2.6" fill={c.light} stroke={c.deep} strokeWidth="1.1" />
          ))}
        </g>
      );
    case 'rose':
      return (
        <g transform="translate(60, 33)">
          <circle cx="0" cy="-2" r="18" fill={c.main} stroke={c.deep} strokeWidth="1.8" />
          <path
            d="M-12 2 C-15 -11 -4 -17 7 -13 C16 -9 14 7 3 12 C-6 15 -14 8 -10 -2 C-7 -10 4 -11 8 -4 C11 2 4 8 -2 5 C-6 3 -5 -3 0 -3"
            fill={c.light}
            stroke={c.deep}
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="0" cy="-2" r="2.2" fill={c.deep} opacity="0.65" />
          <ellipse cx="-8" cy="-10" rx="3" ry="1.8" fill="#FFFFFF" opacity="0.6" transform="rotate(-30 -8 -10)" />
        </g>
      );
  }
};

export const Flower: React.FC<FlowerProps> = ({
  variety,
  stage,
  size = 'md',
  animate = true,
  className = '',
}) => {
  const animClass = animate
    ? stage === 'bloomed'
      ? 'animate-bloom-pop'
      : 'animate-flower-sway'
    : '';

  return (
    <div
      className={`relative inline-flex items-center justify-center ${SIZE_CLASSES[size]} ${className}`}
      role="img"
      aria-label={`${stage} ${variety} flower`}
    >
      <svg
        viewBox="0 0 120 120"
        className={`w-full h-full origin-bottom ${animClass}`}
        xmlns="http://www.w3.org/2000/svg"
      >
        {stage === 'bloomed' && (
          <g>
            {/* Soft halo behind bloomed flower */}
            <circle cx="60" cy="36" r="28" fill="#FFF7E9" opacity="0.85" />
            {/* Tiny sparkles */}
            <path d="M26 26 L28 31 L33 33 L28 35 L26 40 L24 35 L19 33 L24 31 Z" fill="#F2C879" opacity="0.85" />
            <path d="M94 22 L95.5 25.5 L99 27 L95.5 28.5 L94 32 L92.5 28.5 L89 27 L92.5 25.5 Z" fill="#D88AB5" opacity="0.7" />
          </g>
        )}

        {stage === 'seedling' && <SeedlingGraphic />}

        {stage === 'growing' && <GrowingGraphic variety={variety} />}

        {stage === 'bloomed' && (
          <g>
            <path
              d="M60 83 Q58 65 60 44"
              stroke="#7FAF8B"
              strokeWidth="4.8"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M59 74 C42 72 32 58 38 49 C48 51 57 62 59 74 Z"
              fill="#A8D1B1"
              stroke="#76A482"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M60 69 C77 67 87 53 81 44 C71 46 62 57 60 69 Z"
              fill="#95C49F"
              stroke="#76A482"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <BloomedHead variety={variety} />
          </g>
        )}

        <CeramicPot />
      </svg>
    </div>
  );
};
