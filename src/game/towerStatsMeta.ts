import type { TargetDomain, TowerDefinition, TowerTierStats } from './types';

export type StatMetricId =
  | 'damage'
  | 'fireRate'
  | 'range'
  | 'armorPierce'
  | 'splash'
  | 'slow'
  | 'chain'
  | 'domainGround'
  | 'domainAir'
  | 'domainBoth';

export interface TowerStatMetric {
  id: StatMetricId;
  title: string;
  valueText: string;
  tooltipValueText?: string;
  unitText?: string;
  upgradeDeltaText?: string;
  colorClass: string;
  description: string;
}

export function getTargetDomainLabel(domain: TargetDomain): {
  short: string;
  full: string;
  description: string;
  metricId: 'domainGround' | 'domainAir' | 'domainBoth';
  colorClass: string;
} {
  switch (domain) {
    case 'ground':
      return {
        short: 'Земля',
        full: 'Только земля',
        metricId: 'domainGround',
        colorClass: 'text-[#9a5b08]',
        description:
          'Башня атакует только наземных врагов и не может поражать летающие цели (например, Небесных змеев).',
      };
    case 'air':
      return {
        short: 'Воздух',
        full: 'Только воздух',
        metricId: 'domainAir',
        colorClass: 'text-[#0369a1]',
        description: 'Башня специализируется только на воздушных целях.',
      };
    case 'both':
      return {
        short: 'Земля + Воздух',
        full: 'Земля и воздух',
        metricId: 'domainBoth',
        colorClass: 'text-[#0f766e]',
        description:
          'Универсальная башня: одинаково эффективно бьёт как по наземным отрядам, так и по летающим целям.',
      };
  }
}

export function buildTowerStatMetrics(
  tower: TowerDefinition,
  tierIndex: 0 | 1 | 2,
  showUpgradeDeltas = false,
): TowerStatMetric[] {
  const cur: TowerTierStats = tower.tiers[tierIndex];
  const next: TowerTierStats | undefined =
    showUpgradeDeltas && tierIndex < 2 ? tower.tiers[tierIndex + 1] : undefined;
  const domainInfo = getTargetDomainLabel(tower.targetDomain);

  const metrics: TowerStatMetric[] = [
    {
      id: 'damage',
      title: 'Урон за выстрел',
      valueText: `${cur.damage}`,
      upgradeDeltaText: next ? `+${next.damage - cur.damage}` : undefined,
      colorClass: 'text-[#b91c1c]',
      description:
        'Базовый урон, который башня наносит цели за одно попадание (до вычета брони противника).',
    },
    {
      id: 'fireRate',
      title: 'Скорострельность',
      valueText: cur.fireRate.toFixed(2),
      unitText: '/с',
      upgradeDeltaText:
        next && next.fireRate > cur.fireRate
          ? `+${(next.fireRate - cur.fireRate).toFixed(2)}`
          : undefined,
      colorClass: 'text-[#9a5b08]',
      description:
        'Сколько выстрелов башня делает за одну секунду. Чем выше значение, тем быстрее перезарядка.',
    },
    {
      id: 'range',
      title: 'Дальность обстрела',
      valueText: cur.range.toFixed(1),
      upgradeDeltaText:
        next && next.range > cur.range ? `+${(next.range - cur.range).toFixed(1)}` : undefined,
      colorClass: 'text-[#0369a1]',
      description:
        'Радиус действия башни вокруг площадки (в клетках карты). Показывается зелёным кольцом.',
    },
    {
      id: 'armorPierce',
      title: 'Пробивание брони',
      valueText: `${Math.round((cur.armorPierce ?? 0) * 100)}%`,
      upgradeDeltaText:
        next && (next.armorPierce ?? 0) > (cur.armorPierce ?? 0)
          ? `+${Math.round(((next.armorPierce ?? 0) - (cur.armorPierce ?? 0)) * 100)}%`
          : undefined,
      colorClass: 'text-[#6d28d9]',
      description:
        'Процент брони врага, который игнорирует выстрел. Очень важно против тяжёлых латников и боссов.',
    },
    {
      id: domainInfo.metricId,
      title: 'Типы целей',
      valueText: '',
      tooltipValueText: domainInfo.full,
      colorClass: domainInfo.colorClass,
      description: domainInfo.description,
    },
  ];

  if (cur.splashRadius !== undefined) {
    metrics.push({
      id: 'splash',
      title: 'Радиус взрыва',
      valueText: cur.splashRadius.toFixed(1),
      unitText: 'м',
      upgradeDeltaText:
        next?.splashRadius !== undefined && next.splashRadius > cur.splashRadius
          ? `+${(next.splashRadius - cur.splashRadius).toFixed(1)}`
          : undefined,
      colorClass: 'text-[#c2410c]',
      description:
        'Зона поражения ударной волной — все наземные враги в этом радиусе получают урон от разрыва ядра.',
    });
  }

  if (cur.slowFactor !== undefined) {
    const slowPct = Math.round((1 - cur.slowFactor) * 100);
    const nextSlowPct =
      next?.slowFactor !== undefined ? Math.round((1 - next.slowFactor) * 100) : null;
    metrics.push({
      id: 'slow',
      title: 'Замедление врагов',
      valueText: `-${slowPct}%`,
      upgradeDeltaText:
        nextSlowPct !== null && nextSlowPct > slowPct
          ? `+${nextSlowPct - slowPct}%`
          : undefined,
      colorClass: 'text-[#0369a1]',
      description: `Снижает скорость передвижения поражённых врагов на ${slowPct}% на ${cur.slowDuration ?? 2.4} сек.`,
    });
  }

  if (cur.chainCount !== undefined) {
    metrics.push({
      id: 'chain',
      title: 'Цепной разряд',
      valueText: `×${cur.chainCount}`,
      upgradeDeltaText:
        next?.chainCount !== undefined && next.chainCount > cur.chainCount
          ? `+${next.chainCount - cur.chainCount}`
          : undefined,
      colorClass: 'text-[#047857]',
      description: `Один выстрел поражает до ${cur.chainCount} ближайших врагов подряд, перескакивая по цепи.`,
    });
  }

  return metrics;
}
