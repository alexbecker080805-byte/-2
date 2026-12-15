import React from 'react';
import type { EnemyTypeId, TowerTypeId } from '../game/types';

export const BastionCrestSvg: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <path
      d="M32 4L54 13V31C54 45.5 44.5 55.8 32 60C19.5 55.8 10 45.5 10 31V13L32 4Z"
      fill="#f5ecd6"
      stroke="#1e1c1a"
      strokeWidth="2.6"
      strokeLinejoin="round"
    />
    <path
      d="M32 8L50 15.5V30.5C50 42.5 42 51.2 32 55C22 51.2 14 42.5 14 30.5V15.5L32 8Z"
      fill="#e8d8b5"
      stroke="#1e1c1a"
      strokeWidth="1.4"
    />
    <path
      d="M21 22H26V26H29V22H35V26H38V22H43V32L39 36V47H25V36L21 32V22Z"
      fill="#d8c39b"
      stroke="#1e1c1a"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path d="M29 47V37C29 35.3 30.3 34 32 34C33.7 34 35 35.3 35 37V47H29Z" fill="#b45309" stroke="#1e1c1a" strokeWidth="1.4" />
    <path d="M32 10L35 16H29L32 10Z" fill="#d97706" stroke="#1e1c1a" strokeWidth="1.3" />
  </svg>
);

export const HeartShieldIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 21s-7-4.5-7-10.2C5 7.6 7.4 5.5 9.8 5.5c1.3 0 2.2.7 2.2.7s.9-.7 2.2-.7c2.4 0 4.8 2.1 4.8 5.3C19 16.5 12 21 12 21z"
      fill="#df3b44"
      stroke="#1e1c1a"
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <path d="M8.5 9.2c.4-.8 1.2-1.2 2-1.2" stroke="#ffe4e6" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

export const GoldCoinIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="8.5" fill="#eab338" stroke="#1e1c1a" strokeWidth="1.9" />
    <circle cx="12" cy="12" r="5.6" fill="#fbd86d" stroke="#854d0e" strokeWidth="1.2" />
    <path d="M12 8.5V15.5M9.5 11H14.5" stroke="#6b3e07" strokeWidth="1.7" strokeLinecap="round" />
  </svg>
);

export const SkullWaveIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 3.5C7.6 3.5 4.5 6.8 4.5 10.7C4.5 13.1 5.8 15.1 7.5 16.3V19.2C7.5 20 8.1 20.5 8.9 20.5H15.1C15.9 20.5 16.5 20 16.5 19.2V16.3C18.2 15.1 19.5 13.1 19.5 10.7C19.5 6.8 16.4 3.5 12 3.5Z"
      fill="#faf6ea"
      stroke="#1e1c1a"
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <circle cx="9.2" cy="11.2" r="1.7" fill="#1e1c1a" />
    <circle cx="14.8" cy="11.2" r="1.7" fill="#1e1c1a" />
    <path d="M11.2 14.5L12 13.2L12.8 14.5H11.2Z" fill="#1e1c1a" />
    <path d="M9.8 18.2V20.2M12 18.2V20.2M14.2 18.2V20.2" stroke="#1e1c1a" strokeWidth="1.4" />
  </svg>
);

/* High-contrast hand-inked stat icons tuned for cream parchment backgrounds */
export const StatDamageIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M5 19L10.5 13.5M14.5 3.5L20.5 9.5L18.5 11.5L12.5 5.5L14.5 3.5ZM4.5 16.5L7.5 19.5"
      stroke="#b91c1c"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M19 19L13.5 13.5M9.5 3.5L3.5 9.5L5.5 11.5L11.5 5.5L9.5 3.5ZM19.5 16.5L16.5 19.5"
      stroke="#b91c1c"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const StatFireRateIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M5.2 16.5A8 8 0 1 1 18.8 16.5"
      stroke="#9a5b08"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <path d="M12 13L16 8.5" stroke="#b45309" strokeWidth="2.3" strokeLinecap="round" />
    <circle cx="12" cy="13" r="2" fill="#1e1c1a" />
  </svg>
);

export const StatRangeIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="8.5" stroke="#0369a1" strokeWidth="2" />
    <circle cx="12" cy="12" r="5" stroke="#0284c7" strokeWidth="1.8" />
    <circle cx="12" cy="12" r="2" fill="#0369a1" />
  </svg>
);

export const StatArmorPierceIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 3.5L18.5 6.5V11.8C18.5 16.2 15.6 19.5 12 20.8C8.4 19.5 5.5 16.2 5.5 11.8V6.5L12 3.5Z"
      stroke="#6d28d9"
      strokeWidth="2.1"
      strokeLinejoin="round"
    />
    <path d="M4.5 4.5L19.5 19.5" stroke="#4c1d95" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const StatSplashIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 2.5L14.4 8.2L20.5 6.8L16.3 11.6L21.2 15.5L15 16L15.8 21.5L11.5 17.2L7 21L8.5 15.5L2.8 14L7.8 10.6L4.5 5.5L10.3 8L12 2.5Z"
      fill="#ea580c"
      stroke="#1e1c1a"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
  </svg>
);

export const StatSlowIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 2.5V21.5M3.8 7.2L20.2 16.8M20.2 7.2L3.8 16.8"
      stroke="#0284c7"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <circle cx="12" cy="12" r="2.3" fill="#0369a1" stroke="#1e1c1a" strokeWidth="1" />
  </svg>
);

export const StatChainIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M13.5 2.5L6.5 13H11.5L10.5 21.5L17.5 11H12.5L13.5 2.5Z"
      fill="#10b981"
      stroke="#1e1c1a"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  </svg>
);

export const StatDomainGroundIcon: React.FC<{ className?: string }> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M3 18.5L8.5 10.5L13 15L16.5 11.5L21 18.5H3Z"
      fill="#c28340"
      stroke="#1e1c1a"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path d="M2.5 20.5H21.5" stroke="#1e1c1a" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const StatDomainAirIcon: React.FC<{ className?: string }> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M3 12C6.5 7.5 11.5 6.5 20.5 5.5C17.5 10.5 15.5 13 11 14.5L9 17.5L7.5 14L3 12Z"
      fill="#38bdf8"
      stroke="#1e1c1a"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </svg>
);

export const StatDomainBothIcon: React.FC<{ className?: string }> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M4 9.5C7 6 11.5 5 19.5 4.2C17 8 15 10 11 11.2L8.5 11.2L4 9.5Z"
      fill="#60a5fa"
      stroke="#1e1c1a"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path
      d="M3 19.5L8 14L12.5 17L16 14.5L21 19.5H3Z"
      fill="#2dd4bf"
      stroke="#1e1c1a"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
  </svg>
);

export const TowerIconSvg: React.FC<{ typeId: TowerTypeId; className?: string }> = ({
  typeId,
  className = 'w-14 h-14',
}) => (
  <img
    src={`/assets/icons/tower_${typeId}.png`}
    alt=""
    aria-hidden="true"
    draggable={false}
    className={`${className} object-contain select-none`}
  />
);

export const EnemyPortraitSvg: React.FC<{ typeId: EnemyTypeId; className?: string }> = ({
  typeId,
  className = 'w-14 h-14',
}) => (
  <img
    src={`/assets/icons/enemy_${typeId}.png`}
    alt=""
    aria-hidden="true"
    draggable={false}
    className={`${className} object-contain select-none`}
  />
);

/* Hand-inked sketchbook commander portrait matching bottom-left of reference mockup */
export const KrHeroPortraitSvg: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
    <rect width="56" height="56" fill="#f8f3e4" />
    {/* Subtle sketchbook cross-hatch */}
    <path d="M4 10H52M4 20H52M4 30H52M4 40H52" stroke="#1e1c1a" strokeWidth="0.4" opacity="0.12" />
    {/* Cloak & tunic shoulders */}
    <path
      d="M9 56C11 41 18 35 28 35C38 35 45 41 47 56H9Z"
      fill="#ebe2cc"
      stroke="#1e1c1a"
      strokeWidth="2.1"
      strokeLinejoin="round"
    />
    <path d="M22 36L28 45L34 36" stroke="#1e1c1a" strokeWidth="1.6" strokeLinejoin="round" />
    {/* Pointed elf ears */}
    <path d="M16 25L9 22L15 29" fill="#f7f1e0" stroke="#1e1c1a" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M40 25L47 22L41 29" fill="#f7f1e0" stroke="#1e1c1a" strokeWidth="1.8" strokeLinejoin="round" />
    {/* Face */}
    <circle cx="28" cy="25" r="11.5" fill="#fbf7eb" stroke="#1e1c1a" strokeWidth="2.1" />
    {/* Sketch adventurer cap / hair */}
    <path
      d="M15.5 22C16.5 13 22 9.5 28 9.5C34 9.5 39.5 13 40.5 22C36 18 32 17 28 17C24 17 20 18 15.5 22Z"
      fill="#dfd4ba"
      stroke="#1e1c1a"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path d="M17 21.5C21 19 35 19 39 21.5" stroke="#1e1c1a" strokeWidth="1.6" strokeLinecap="round" />
    {/* Eyes & smile */}
    <circle cx="24" cy="26" r="1.5" fill="#1e1c1a" />
    <circle cx="32" cy="26" r="1.5" fill="#1e1c1a" />
    <path d="M25.5 30.5C27.2 31.8 29.3 31.7 30.8 30.3" stroke="#1e1c1a" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/* Hand-inked sketchbook double compass wheel for the radial build/upgrade menu */
export const KrRivetedRingSvg: React.FC<{ size?: number; className?: string }> = ({
  size = 156,
  className = '',
}) => {
  const r = size / 2 - 10;
  const cx = size / 2;
  const cy = size / 2;
  const tickCount = 16;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className={className}
      aria-hidden="true"
    >
      {/* Cream parchment halo under ink lines */}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#f7f2e3" strokeWidth="10" opacity="0.92" />
      {/* Double hand-inked charcoal rim */}
      <circle cx={cx} cy={cy} r={r + 3.5} fill="none" stroke="#1e1c1a" strokeWidth="2" />
      <circle cx={cx} cy={cy} r={r - 3.5} fill="none" stroke="#1e1c1a" strokeWidth="1.6" strokeDasharray="8 3" />
      {/* Small compass tick marks */}
      {Array.from({ length: tickCount }).map((_, i) => {
        const a = (i / tickCount) * Math.PI * 2;
        const x1 = cx + Math.cos(a) * (r - 5);
        const y1 = cy + Math.sin(a) * (r - 5);
        const x2 = cx + Math.cos(a) * (r + 5);
        const y2 = cy + Math.sin(a) * (r + 5);
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="#1e1c1a"
            strokeWidth={i % 4 === 0 ? '2' : '1.2'}
            strokeLinecap="round"
          />
        );
      })}
    </svg>
  );
};

/* Hand-inked corner scroll flourish for framing the sketchbook viewport */
export const SketchCornerFlourishSvg: React.FC<{ className?: string }> = ({
  className = 'w-12 h-12',
}) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <path
      d="M6 54V18C6 11.4 11.4 6 18 6H54"
      stroke="#1e1c1a"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <path
      d="M12 44C12 31 12 22 16 17C20 12 29 12 44 12"
      stroke="#1e1c1a"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <path
      d="M16 26C19 21 24 19 28 21C31 22.5 31 27 27 28.5C24 29.5 21 27.5 22 25"
      stroke="#1e1c1a"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <path
      d="M26 16C21 19 19 24 21 28"
      stroke="#1e1c1a"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
  </svg>
);
