import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  StatArmorPierceIcon,
  StatChainIcon,
  StatDamageIcon,
  StatDomainAirIcon,
  StatDomainBothIcon,
  StatDomainGroundIcon,
  StatFireRateIcon,
  StatRangeIcon,
  StatSlowIcon,
  StatSplashIcon,
  TowerIconSvg,
} from './Icons';
import type { TowerDefinition } from '../game/types';
import { buildTowerStatMetrics, type StatMetricId, type TowerStatMetric } from '../game/towerStatsMeta';

export const StatMetricIcon: React.FC<{ id: StatMetricId; className?: string }> = ({
  id,
  className = 'w-4 h-4',
}) => {
  switch (id) {
    case 'damage':
      return <StatDamageIcon className={className} />;
    case 'fireRate':
      return <StatFireRateIcon className={className} />;
    case 'range':
      return <StatRangeIcon className={className} />;
    case 'armorPierce':
      return <StatArmorPierceIcon className={className} />;
    case 'splash':
      return <StatSplashIcon className={className} />;
    case 'slow':
      return <StatSlowIcon className={className} />;
    case 'chain':
      return <StatChainIcon className={className} />;
    case 'domainGround':
      return <StatDomainGroundIcon className={className} />;
    case 'domainAir':
      return <StatDomainAirIcon className={className} />;
    case 'domainBoth':
      return <StatDomainBothIcon className={className} />;
  }
};

interface StatChipProps {
  metric: TowerStatMetric;
  compact?: boolean;
  showDelta?: boolean;
}

export const StatChipWithTooltip: React.FC<StatChipProps> = ({
  metric,
  compact = false,
  showDelta = false,
}) => {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ left: number; bottom: number; caretOffset: number } | null>(
    null,
  );
  const chipRef = useRef<HTMLButtonElement>(null);

  const openTooltip = () => {
    const el = chipRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const clampedX = Math.max(138, Math.min(window.innerWidth - 138, centerX));
      setCoords({
        left: clampedX,
        bottom: window.innerHeight - rect.top + 10,
        caretOffset: centerX - clampedX,
      });
    }
    setOpen(true);
  };

  return (
    <div
      className="relative inline-flex shrink-0"
      onMouseEnter={openTooltip}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        ref={chipRef}
        type="button"
        onFocus={openTooltip}
        onBlur={() => setOpen(false)}
        onClick={(e) => {
          e.stopPropagation();
          if (open) {
            setOpen(false);
          } else {
            openTooltip();
          }
        }}
        aria-label={`${metric.title}: ${metric.tooltipValueText ?? metric.valueText}${metric.unitText ?? ''}. ${metric.description}`}
        className={`group flex items-center gap-1.5 rounded-md border border-transparent transition-colors cursor-help focus:outline-none ${
          compact ? 'px-1.5 py-0.5' : 'px-2 py-1'
        } ${open ? 'bg-[#1e1c1a]/10' : 'hover:bg-[#1e1c1a]/6'}`}
      >
        <StatMetricIcon
          id={metric.id}
          className={compact ? 'w-3.5 h-3.5 shrink-0' : 'w-4 h-4 shrink-0'}
        />
        {metric.valueText && (
          <span
            className={`font-mono-tabular font-bold leading-none ${
              compact ? 'text-xs' : 'text-sm sm:text-base'
            } ${metric.colorClass}`}
          >
            {metric.valueText}
          </span>
        )}
        {metric.unitText && (
          <span className="text-[11px] font-semibold text-[#5c5244] -ml-0.5 leading-none">
            {metric.unitText}
          </span>
        )}
        {showDelta && metric.upgradeDeltaText && (
          <span className="text-[11px] font-mono-tabular font-bold text-[#15803d] leading-none">
            ({metric.upgradeDeltaText})
          </span>
        )}
      </button>

      {open &&
        coords &&
        createPortal(
          <div
            role="tooltip"
            style={{ left: coords.left, bottom: coords.bottom }}
            className="pointer-events-none fixed -translate-x-1/2 z-[120] w-56 sm:w-64 kr-panel rounded-lg p-2.5 text-left shadow-xl"
          >
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#1e1c1a]/20">
              <div className="flex items-center gap-1.5">
                <StatMetricIcon id={metric.id} className="w-4 h-4 shrink-0" />
                <span className="text-xs font-bold text-[#1e1c1a]">{metric.title}</span>
              </div>
              <span className={`font-mono-tabular text-xs font-bold ${metric.colorClass}`}>
                {metric.tooltipValueText ?? metric.valueText}
                {metric.unitText ?? ''}
                {metric.upgradeDeltaText ? (
                  <span className="text-[#15803d] ml-1">({metric.upgradeDeltaText})</span>
                ) : null}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] leading-snug text-[#3d352b]">{metric.description}</p>
            {/* Downward caret */}
            <div
              aria-hidden="true"
              style={{ transform: `translateX(calc(-50% + ${coords.caretOffset}px))` }}
              className="absolute top-full left-1/2 w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[6px] border-t-[#1e1c1a]"
            />
          </div>,
          document.body,
        )}
    </div>
  );
};

interface TowerStatsBarProps {
  tower: TowerDefinition;
  tier: 1 | 2 | 3;
  showUpgradeDeltas?: boolean;
  subtitle?: string;
  compact?: boolean;
}

export const TowerStatsBar: React.FC<TowerStatsBarProps> = ({
  tower,
  tier,
  showUpgradeDeltas = false,
  subtitle,
  compact = false,
}) => {
  const tierIdx = (tier - 1) as 0 | 1 | 2;
  const metrics = buildTowerStatMetrics(tower, tierIdx, showUpgradeDeltas);

  return (
    <div
      data-testid="tower-stats-bar"
      className={`pointer-events-auto kr-stat-bar flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 ${
        compact ? 'px-3.5 py-1.5' : 'px-4 py-2'
      }`}
    >
      <div className="flex items-center gap-3 pr-3 border-r-2 border-[#1e1c1a]/25">
        <TowerIconSvg
          typeId={tower.id}
          className={`${compact ? 'w-12 h-12' : 'w-14 h-14 -my-1.5'} shrink-0 drop-shadow-[0_3px_5px_rgba(30,24,18,0.28)]`}
        />
        <div className="flex flex-col leading-none">
          <span className="font-display text-sm sm:text-base font-bold tracking-wide text-[#1e1c1a] uppercase whitespace-nowrap">
            {tower.name}
          </span>
          {subtitle && (
            <span className="text-[10px] text-[#574d40] font-mono-tabular font-semibold whitespace-nowrap mt-0.5">
              {subtitle}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-0.5 sm:gap-1.5">
        {metrics.map((m) => (
          <StatChipWithTooltip
            key={m.id}
            metric={m}
            compact={compact}
            showDelta={showUpgradeDeltas}
          />
        ))}
      </div>
    </div>
  );
};
