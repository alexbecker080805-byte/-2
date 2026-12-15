import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Crosshair,
  FastForward,
  Hammer,
  Pause,
  Play,
  Shield,
  ShieldAlert,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ACHIEVEMENTS, ENEMIES, TOWERS, TOWER_LIST } from '../game/data';
import { getSellValue, getUpgradeCost } from '../game/engine';
import { getTargetDomainLabel } from '../game/towerStatsMeta';
import type {
  LevelDefinition,
  PlacedTower,
  TargetingMode,
  TowerDefinition,
  TowerTypeId,
} from '../game/types';
import type { HudSnapshot } from '../three/GameCanvas';
import {
  EnemyPortraitSvg,
  GoldCoinIcon,
  HeartShieldIcon,
  KrHeroPortraitSvg,
  KrRivetedRingSvg,
  SketchCornerFlourishSvg,
  SkullWaveIcon,
  StatDomainAirIcon,
  TowerIconSvg,
} from './Icons';
import { StatMetricIcon, TowerStatsBar } from './TowerStatsStrip';

interface GameHudProps {
  hud: HudSnapshot;
  level: LevelDefinition;
  simSpeed: 1 | 2;
  muted: boolean;
  selectedShopTower: TowerTypeId | null;
  selectedTower: PlacedTower | null;
  selectedScreenPos: { x: number; y: number } | null;
  toastAchievementIds: string[];
  onToggleSpeed: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onOpenEncyclopedia: () => void;
  onOpenLeaderboard: () => void;
  onOpenAchievements: () => void;
  onSelectShopTower: (typeId: TowerTypeId) => void;
  onBuildOnSelectedPad: (typeId: TowerTypeId) => void;
  onStartWave: () => void;
  onUpgradeTower: (towerUid: string) => void;
  onSellTower: (towerUid: string) => void;
  onChangeTargeting: (towerUid: string, mode: TargetingMode) => void;
  onClearSelection: () => void;
}

const TARGETING_LABELS: Array<{ id: TargetingMode; label: string; short: string }> = [
  { id: 'first', label: 'Первый', short: '1-й' },
  { id: 'strongest', label: 'Сильный', short: 'Сильн.' },
  { id: 'closest', label: 'Ближний', short: 'Ближн.' },
];

const TOWER_DOCK_SHORT_NAMES: Record<TowerTypeId, string> = {
  crossbow: 'Арбалет',
  mortar: 'Мортира',
  frost: 'Кристалл',
  tesla: 'Тесла',
  rail: 'Луч Солнца',
};

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  level,
  simSpeed,
  muted,
  selectedShopTower,
  selectedTower,
  selectedScreenPos,
  toastAchievementIds,
  onToggleSpeed,
  onToggleMute,
  onPause,
  onOpenEncyclopedia,
  onOpenLeaderboard,
  onOpenAchievements,
  onSelectShopTower,
  onBuildOnSelectedPad,
  onStartWave,
  onUpgradeTower,
  onSellTower,
  onChangeTargeting,
  onClearSelection,
}) => {
  const [hoveredRadialTower, setHoveredRadialTower] = useState<TowerTypeId | null>(null);
  const [hoveringUpgrade, setHoveringUpgrade] = useState(false);

  const canLaunchWave = !hud.waveActive && hud.waveIndex < hud.totalWaves;
  const currentWaveNum = Math.min(hud.waveIndex + (hud.waveActive ? 1 : 0), hud.totalWaves);

  const previewTowerId = hoveredRadialTower ?? selectedShopTower;
  const previewTowerDef = previewTowerId ? TOWERS[previewTowerId] : null;
  const sidePanelTower: TowerDefinition | null = selectedTower
    ? TOWERS[selectedTower.typeId]
    : previewTowerDef;

  // Clamp radial ring position safely inside viewport so it never overlaps top/bottom HUDs
  const clampedRadialPos = useMemo(() => {
    if (!selectedScreenPos || typeof window === 'undefined') return null;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const x = Math.max(160, Math.min(vw - 160, selectedScreenPos.x));
    const y = Math.max(155, Math.min(vh - 255, selectedScreenPos.y));
    return { x, y };
  }, [selectedScreenPos]);

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between sketch-viewport-frame">
      {/* Subtle Hand-Inked Corner Flourishes Framing the Viewport */}
      <SketchCornerFlourishSvg className="pointer-events-none fixed top-2 left-2 w-10 h-10 opacity-70" />
      <SketchCornerFlourishSvg className="pointer-events-none fixed top-2 right-2 w-10 h-10 opacity-70 -scale-x-100" />
      <SketchCornerFlourishSvg className="pointer-events-none fixed bottom-16 left-2 w-10 h-10 opacity-55 -scale-y-100 hidden md:block" />
      <SketchCornerFlourishSvg className="pointer-events-none fixed bottom-16 right-2 w-10 h-10 opacity-55 -scale-x-100 -scale-y-100 hidden md:block" />

      {/* Top Row: Sketchbook Parchment Cards + Boss Banner + Right Square Utility Buttons */}
      <div className="p-2.5 sm:p-3.5 flex flex-wrap sm:flex-nowrap items-start justify-between gap-2 sm:gap-4">
        {/* Top-Left Parchment Cards (Lives + Gold | Wave | Score) */}
        <div className="pointer-events-auto flex items-stretch gap-2 max-w-full">
          {/* Card 1: Lives & Gold */}
          <div className="kr-plaque px-3 py-1.5 sm:px-3.5 sm:py-2 flex items-center gap-3.5">
            <div className="flex items-center gap-1.5" title="Здоровье крепости">
              <HeartShieldIcon className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
              <span
                data-testid="hud-lives"
                className="font-mono-tabular text-sm sm:text-lg font-extrabold text-[#1e1c1a] leading-none"
              >
                {hud.lives}
              </span>
            </div>

            <div className="flex items-center gap-1.5" title="Золото в казне">
              <GoldCoinIcon className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
              <span
                data-testid="hud-gold"
                className="font-mono-tabular text-sm sm:text-lg font-extrabold text-[#1e1c1a] leading-none"
              >
                {hud.gold}
              </span>
            </div>
          </div>

          {/* Card 2: Skull + Wave */}
          <div className="kr-plaque px-3 py-1.5 sm:px-3.5 sm:py-2 flex items-center gap-2.5 min-w-0">
            <SkullWaveIcon className="w-5 h-5 shrink-0" />
            <div className="min-w-0">
              <div
                data-testid="hud-wave"
                className="font-display text-xs sm:text-sm font-bold tracking-wide text-[#1e1c1a] leading-none whitespace-nowrap"
              >
                ВОЛНА {currentWaveNum}/{hud.totalWaves}
              </div>
              <div className="text-[10px] font-semibold text-[#544a3d] truncate max-w-[105px] sm:max-w-[155px] mt-0.5">
                Ур. {level.id} · {level.name}
              </div>
            </div>
          </div>

          {/* Card 3: Score */}
          <div className="kr-plaque hidden md:flex flex-col justify-center px-3 py-1.5">
            <span className="text-[9px] font-bold uppercase tracking-wider text-[#544a3d] leading-none">
              Счёт
            </span>
            <span
              data-testid="hud-score"
              className="font-mono-tabular text-sm font-extrabold text-[#1e1c1a] leading-tight mt-0.5"
            >
              {hud.score}
            </span>
          </div>
        </div>

        {/* Center Boss HP Banner */}
        {hud.activeBoss && (
          <div
            data-testid="boss-banner"
            className="pointer-events-auto order-3 sm:order-2 kr-panel px-4 py-2 border-[#991b1b] w-full sm:w-auto sm:min-w-[280px] sm:max-w-[420px] sm:flex-1"
          >
            <div className="flex items-center justify-between gap-3 mb-1">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[#b91c1c]" />
                <span className="font-display text-sm sm:text-base font-bold text-[#7f1d1d]">
                  БОСС: {hud.activeBoss.name}
                </span>
              </div>
              <span className="font-mono-tabular text-xs font-bold text-[#991b1b]">
                {hud.activeBoss.shielded ? 'Щит · ' : ''}
                {hud.activeBoss.hp} / {hud.activeBoss.maxHp}
              </span>
            </div>
            <div className="w-full h-2.5 bg-[#e6dac0] rounded-sm overflow-hidden border border-[#1e1c1a]">
              <div
                className="h-full bg-[#dc2626] transition-[width] duration-150"
                style={{
                  width: `${Math.max(0, Math.min(100, (hud.activeBoss.hp / hud.activeBoss.maxHp) * 100))}%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Top-Right Sketchbook Square Utility Buttons */}
        <div className="pointer-events-auto order-2 sm:order-3 flex items-center gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleSpeed();
            }}
            aria-label={`Скорость игры: ${simSpeed}x`}
            className={`h-9 sm:h-10 px-2.5 sm:px-3 text-xs font-mono-tabular font-bold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
              simSpeed === 2 ? 'kr-btn-gold' : 'kr-btn-iron'
            }`}
          >
            <FastForward className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#1e1c1a]" />
            <span>{simSpeed}x</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Включить звук [M]' : 'Выключить звук [M]'}
            className="kr-btn-iron w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center cursor-pointer"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-[#b91c1c]" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#1e1c1a]" />
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenEncyclopedia();
            }}
            aria-label="Справочник башен и врагов"
            title="Справочник башен и врагов"
            className="kr-btn-iron w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-[#1e1c1a]" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenAchievements();
            }}
            aria-label="Достижения"
            title="Достижения"
            className="kr-btn-iron w-9 h-9 sm:w-10 sm:h-10 hidden sm:flex items-center justify-center cursor-pointer"
          >
            <Award className="w-4 h-4 text-[#1e1c1a]" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenLeaderboard();
            }}
            aria-label="Таблица лидеров"
            title="Таблица лидеров"
            className="kr-btn-iron w-9 h-9 sm:w-10 sm:h-10 hidden sm:flex items-center justify-center cursor-pointer"
          >
            <Trophy className="w-4 h-4 text-[#1e1c1a]" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="Пауза [P]"
            title="Пауза [P]"
            className="kr-btn-iron w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center cursor-pointer"
          >
            <Pause className="w-4 h-4 text-[#1e1c1a]" />
          </button>
        </div>
      </div>

      {/* Left-Side "Effective Against" Enemies Tactical Panel when any Tower is Selected */}
      {sidePanelTower && (
        <TowerEffectiveSidePanel
          tower={sidePanelTower}
          onClose={
            selectedTower
              ? onClearSelection
              : () => {
                  onSelectShopTower(sidePanelTower.id);
                }
          }
        />
      )}

      {/* Achievement Toast Notifications (Top-Right Below Buttons) */}
      {toastAchievementIds.length > 0 && (
        <div className="fixed top-16 right-3.5 z-20 flex flex-col gap-2 max-w-xs">
          {toastAchievementIds.map((id) => {
            const ach = ACHIEVEMENTS.find((a) => a.id === id);
            if (!ach) return null;
            return (
              <div
                key={id}
                className="pointer-events-auto kr-panel px-4 py-2.5 flex items-center gap-3"
              >
                <Award className="w-5 h-5 text-[#9a5b08] shrink-0" />
                <div>
                  <div className="text-[11px] text-[#854d0e] font-bold">
                    Достижение открыто · +{ach.points}
                  </div>
                  <div className="text-sm font-bold text-[#1e1c1a]">{ach.title}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Hand-Inked Compass Circular Radial Build / Upgrade Wheel */}
      {clampedRadialPos && (hud.selectedPadId || selectedTower) && (
        <div
          style={{ left: clampedRadialPos.x, top: clampedRadialPos.y }}
          className="fixed -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none"
        >
          {selectedTower ? (
            <TowerRadialWheel
              tower={selectedTower}
              gold={hud.gold}
              onUpgrade={() => onUpgradeTower(selectedTower.uid)}
              onSell={() => onSellTower(selectedTower.uid)}
              onCycleTargeting={() => {
                const idx = TARGETING_LABELS.findIndex((t) => t.id === selectedTower.targeting);
                const next = TARGETING_LABELS[(idx + 1) % TARGETING_LABELS.length];
                onChangeTargeting(selectedTower.uid, next.id);
              }}
              onHoverUpgrade={setHoveringUpgrade}
              onClose={onClearSelection}
            />
          ) : (
            <BuildRadialWheel
              gold={hud.gold}
              onBuild={(typeId) => {
                setHoveredRadialTower(null);
                onBuildOnSelectedPad(typeId);
              }}
              onHoverTower={setHoveredRadialTower}
              onClose={onClearSelection}
            />
          )}
        </div>
      )}

      {/* Bottom Zone: Contextual Stats Plaque + Continuous Parchment Dock Rail */}
      <div className="flex flex-col items-center gap-5 sm:gap-6">
        {selectedTower ? (
          <TowerInspectorPlaque
            tower={selectedTower}
            gold={hud.gold}
            hoveringUpgrade={hoveringUpgrade}
            onHoverUpgrade={setHoveringUpgrade}
            onUpgrade={() => onUpgradeTower(selectedTower.uid)}
            onSell={() => onSellTower(selectedTower.uid)}
            onChangeTargeting={(mode) => onChangeTargeting(selectedTower.uid, mode)}
            onClose={onClearSelection}
          />
        ) : previewTowerDef ? (
          <div className="px-2 flex flex-col items-center gap-1">
            <TowerStatsBar
              tower={previewTowerDef}
              tier={1}
              subtitle={`${previewTowerDef.tiers[0].upgradeCost} зол.`}
            />
            <div className="text-[11px] font-semibold text-[#faf5e6] hud-text-stroke pointer-events-none">
              Наведите на иконку показателя для пояснения · Нажмите на табличку на карте для постройки
            </div>
          </div>
        ) : null}

        {/* Continuous Sketchbook Parchment Bottom Dock Rail */}
        <div className="pointer-events-auto w-full kr-bottom-rail overflow-visible px-2.5 sm:px-4 py-2 flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Bottom-Left: Hand-Inked Hero Portrait Frame + 5 Protruding Tower Medallion Cards */}
          <div className="flex flex-wrap md:flex-nowrap items-end justify-center gap-x-2.5 gap-y-6 sm:gap-x-3.5 pt-4 md:pt-0 overflow-visible">
            {/* Hero Commander Portrait Card (matching bottom-left of mockup) */}
            <div className="hidden lg:block relative -mt-3 kr-plaque p-1 shrink-0">
              <div className="w-14 h-14 overflow-hidden border border-[#1e1c1a] bg-[#f8f3e4]">
                <KrHeroPortraitSvg className="w-full h-full" />
              </div>
              <span className="absolute -bottom-1.5 -right-1.5 w-5 h-5 bg-[#faf5e6] border-2 border-[#1e1c1a] text-[10px] font-mono-tabular font-extrabold text-[#1e1c1a] flex items-center justify-center rounded-sm shadow-sm">
                {level.id}
              </span>
            </div>

            {TOWER_LIST.map((tower) => {
              const cost = tower.tiers[0].upgradeCost;
              const affordable = hud.gold >= cost;
              const isSelected = selectedShopTower === tower.id && !selectedTower;
              const domain = getTargetDomainLabel(tower.targetDomain);

              return (
                <button
                  key={tower.id}
                  type="button"
                  data-testid={`shop-tower-${tower.id}`}
                  title={`${tower.name} (${cost} зол.)`}
                  onClick={() => {
                    if (hud.selectedPadId) {
                      onBuildOnSelectedPad(tower.id);
                    } else {
                      onSelectShopTower(tower.id);
                    }
                  }}
                  className={`group relative overflow-visible flex items-center gap-2 pl-1.5 pr-3 py-1.5 text-left transition-all cursor-pointer shrink-0 ${
                    isSelected
                      ? 'kr-wood-slot-selected'
                      : affordable
                        ? 'kr-wood-slot'
                        : 'kr-wood-slot opacity-70'
                  }`}
                >
                  <TowerIconSvg
                    typeId={tower.id}
                    className="relative z-10 w-[72px] h-[72px] sm:w-[82px] sm:h-[82px] -mt-7 -mb-2 -ml-2.5 shrink-0 drop-shadow-[0_4px_6px_rgba(30,24,18,0.34)]"
                  />
                  <div className="min-w-0 pr-0.5">
                    <div className="flex items-center gap-1">
                      <span className="text-xs sm:text-[13px] font-extrabold text-[#1e1c1a] whitespace-nowrap">
                        {TOWER_DOCK_SHORT_NAMES[tower.id]}
                      </span>
                      <span className="font-mono-tabular text-[10px] font-bold text-[#574d40]">
                        [{tower.hotkey}]
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs mt-0.5">
                      <span
                        className={`font-mono-tabular font-bold ${
                          affordable ? 'text-[#7c4a08]' : 'text-[#b91c1c]'
                        }`}
                      >
                        {cost} зол.
                      </span>
                      <span title={domain.full} className="inline-flex items-center">
                        <StatMetricIcon id={domain.metricId} className="w-4 h-4" />
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Bottom-Right: Sketchbook Skull Call-Wave Button */}
          <button
            type="button"
            data-testid="launch-wave-btn"
            disabled={!canLaunchWave}
            onClick={onStartWave}
            className={`px-4 py-2 font-display text-sm sm:text-base font-bold tracking-wide flex items-center justify-center gap-2.5 whitespace-nowrap shrink-0 transition-all ${
              canLaunchWave
                ? 'kr-btn-gold cursor-pointer'
                : 'kr-plaque text-[#544a3d] cursor-default'
            }`}
          >
            {canLaunchWave ? (
              <>
                <SkullWaveIcon className="w-5 h-5" />
                <Play className="w-4 h-4 fill-current" />
                <span>
                  {hud.waveIndex === 0 ? 'Начать 1 волну' : `Волна ${hud.waveIndex + 1}`} [Пробел]
                </span>
              </>
            ) : (
              <>
                <SkullWaveIcon className="w-5 h-5 opacity-80" />
                <span className="font-mono-tabular text-xs sm:text-sm">
                  Врагов на пути: {hud.enemiesRemaining}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

/* --- Side "Effective Against" Enemies Sketchbook Panel --- */
interface TowerEffectiveSidePanelProps {
  tower: TowerDefinition;
  onClose: () => void;
}

const TowerEffectiveSidePanel: React.FC<TowerEffectiveSidePanelProps> = ({ tower, onClose }) => (
  <aside
    data-testid="tower-effective-panel"
    aria-label={`Эффективность башни ${tower.name}`}
    className="pointer-events-auto fixed left-2.5 sm:left-3.5 top-16 sm:top-20 z-20 w-68 sm:w-80 max-h-[calc(100vh-230px)] overflow-y-auto custom-scroll kr-panel p-3"
  >
    <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#1e1c1a]/20">
      <div className="flex items-center gap-2.5 min-w-0">
        <TowerIconSvg
          typeId={tower.id}
          className="w-11 h-11 shrink-0 drop-shadow-[0_2px_4px_rgba(30,24,18,0.28)]"
        />
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-wider font-extrabold text-[#854d0e] leading-none">
            Эффективна против
          </div>
          <div className="text-sm font-extrabold text-[#1e1c1a] truncate mt-0.5">{tower.name}</div>
        </div>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Скрыть панель эффективности"
        className="kr-btn-iron w-6 h-6 flex items-center justify-center cursor-pointer shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>

    <div className="mt-2.5 flex flex-col gap-2">
      {tower.bestAgainst.map((counter) => {
        const enemy = ENEMIES[counter.enemyId];
        if (!enemy) return null;
        return (
          <div
            key={counter.enemyId}
            className="kr-hover-card flex items-center gap-2.5 p-2 bg-[#faf5e6] border border-[#1e1c1a]/65 rounded"
          >
            <EnemyPortraitSvg
              typeId={enemy.id}
              className="w-14 h-14 sm:w-15 sm:h-15 shrink-0 drop-shadow-[0_2px_4px_rgba(30,24,18,0.26)]"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-xs sm:text-[13px] font-extrabold text-[#1e1c1a] truncate">
                  {enemy.name}
                </span>
                {enemy.isFlying && (
                  <span title="Воздушная цель" className="shrink-0 inline-flex">
                    <StatDomainAirIcon className="w-3.5 h-3.5" />
                  </span>
                )}
                {enemy.armor >= 10 && (
                  <span title={`Тяжёлая броня (${enemy.armor})`} className="shrink-0 inline-flex">
                    <Shield className="w-3.5 h-3.5 text-[#475569]" />
                  </span>
                )}
              </div>
              <p className="text-[11px] leading-snug text-[#453d33] mt-0.5">{counter.reason}</p>
            </div>
          </div>
        );
      })}
    </div>
  </aside>
);

/* --- Hand-Inked Circular Radial Build Wheel over Empty Pad --- */
interface BuildRadialWheelProps {
  gold: number;
  onBuild: (typeId: TowerTypeId) => void;
  onHoverTower: (typeId: TowerTypeId | null) => void;
  onClose: () => void;
}

const BuildRadialWheel: React.FC<BuildRadialWheelProps> = ({
  gold,
  onBuild,
  onHoverTower,
  onClose,
}) => {
  const radius = 98;
  return (
    <div className="relative w-72 h-72 flex items-center justify-center pointer-events-none">
      {/* Hand-Inked Compass Ring */}
      <KrRivetedRingSvg size={222} className="pointer-events-none" />

      {/* Center Dismiss Button */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Закрыть меню постройки"
        className="pointer-events-auto absolute w-10 h-10 rounded-full kr-btn-iron flex items-center justify-center cursor-pointer"
      >
        <X className="w-5 h-5" />
      </button>

      {/* 5 Ink-Rimmed Tower Medallions + Parchment Price Tags Around Ring */}
      {TOWER_LIST.map((tower, idx) => {
        const angle = -Math.PI / 2 + (idx * (Math.PI * 2)) / TOWER_LIST.length;
        const ox = Math.cos(angle) * radius;
        const oy = Math.sin(angle) * radius;
        const cost = tower.tiers[0].upgradeCost;
        const affordable = gold >= cost;

        return (
          <button
            key={tower.id}
            type="button"
            onMouseEnter={() => onHoverTower(tower.id)}
            onMouseLeave={() => onHoverTower(null)}
            onClick={() => onBuild(tower.id)}
            style={{ transform: `translate(${ox}px, ${oy}px)` }}
            title={`${tower.name} (${cost} зол.)`}
            className={`kr-shape-hover pointer-events-auto absolute flex flex-col items-center cursor-pointer ${
              affordable ? '' : 'opacity-75'
            }`}
          >
            <TowerIconSvg
              typeId={tower.id}
              className={`w-[68px] h-[68px] drop-shadow-[0_4px_6px_rgba(30,24,18,0.4)] ${
                affordable ? '' : 'grayscale-[0.4]'
              }`}
            />
            <span
              className={`kr-price-tag -mt-2 px-2 py-0.5 font-mono-tabular text-[11px] font-extrabold leading-none ${
                affordable ? 'text-[#1e1c1a]' : 'text-[#b91c1c]'
              }`}
            >
              {cost}
            </span>
          </button>
        );
      })}
    </div>
  );
};

/* --- Hand-Inked Radial Upgrade / Sell Wheel over Built Tower --- */
interface TowerRadialWheelProps {
  tower: PlacedTower;
  gold: number;
  onUpgrade: () => void;
  onSell: () => void;
  onCycleTargeting: () => void;
  onHoverUpgrade: (hovering: boolean) => void;
  onClose: () => void;
}

const TowerRadialWheel: React.FC<TowerRadialWheelProps> = ({
  tower,
  gold,
  onUpgrade,
  onSell,
  onCycleTargeting,
  onHoverUpgrade,
  onClose,
}) => {
  const upgradeCost = getUpgradeCost(tower);
  const sellValue = getSellValue(tower);
  const canUpgrade = upgradeCost !== null && gold >= upgradeCost;
  const targetShort =
    TARGETING_LABELS.find((t) => t.id === tower.targeting)?.short ?? '1-й';

  return (
    <div className="relative w-56 h-56 flex items-center justify-center pointer-events-none">
      {/* Hand-Inked Compass Ring */}
      <KrRivetedRingSvg size={184} className="pointer-events-none" />

      {/* Top: Upgrade Plaque + Price Tag */}
      <button
        type="button"
        disabled={!canUpgrade}
        onMouseEnter={() => onHoverUpgrade(true)}
        onMouseLeave={() => onHoverUpgrade(false)}
        onClick={onUpgrade}
        style={{ transform: 'translate(0px, -80px)' }}
        title={upgradeCost === null ? 'Максимальный уровень' : `Улучшить за ${upgradeCost} зол.`}
        className={`kr-shape-hover pointer-events-auto absolute flex flex-col items-center ${
          upgradeCost === null
            ? 'opacity-80 cursor-default'
            : canUpgrade
              ? 'cursor-pointer'
              : 'opacity-70 cursor-not-allowed'
        }`}
      >
        <div
          className={`w-12 h-11 flex items-center justify-center ${
            canUpgrade ? 'kr-btn-gold' : 'kr-plaque'
          }`}
        >
          <svg viewBox="0 0 24 24" className="w-7 h-7" aria-hidden="true">
            <path
              d="M12 3L20 11H15V20H9V11H4L12 3Z"
              fill={upgradeCost === null ? '#94a3b8' : canUpgrade ? '#1e1c1a' : '#78716c'}
              stroke="#1e1c1a"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <span
          className={`kr-price-tag -mt-1.5 px-2 py-0.5 font-mono-tabular text-[11px] font-extrabold leading-none ${
            upgradeCost === null
              ? 'text-[#574d40]'
              : canUpgrade
                ? 'text-[#1e1c1a]'
                : 'text-[#b91c1c]'
          }`}
        >
          {upgradeCost === null ? 'МАКС' : upgradeCost}
        </span>
      </button>

      {/* Bottom: Sell $ Plaque */}
      <button
        type="button"
        onClick={onSell}
        style={{ transform: 'translate(0px, 80px)' }}
        title={`Продать башню (+${sellValue} зол.)`}
        className="kr-shape-hover pointer-events-auto absolute flex flex-col items-center cursor-pointer"
      >
        <div className="w-11 h-10 kr-plaque flex items-center justify-center border-[#991b1b]">
          <span className="font-display text-lg font-extrabold text-[#b91c1c] leading-none">
            $
          </span>
        </div>
        <span className="kr-price-tag -mt-1 px-1.5 py-0.5 font-mono-tabular text-[10px] font-extrabold text-[#1e1c1a] leading-none">
          +{sellValue}
        </span>
      </button>

      {/* Left: Cycle Targeting */}
      <button
        type="button"
        onClick={onCycleTargeting}
        style={{ transform: 'translate(-82px, 0px)' }}
        title="Сменить приоритет цели"
        className="pointer-events-auto absolute w-12 h-12 kr-btn-iron flex flex-col items-center justify-center cursor-pointer"
      >
        <Crosshair className="w-4 h-4 text-[#0369a1]" />
        <span className="text-[9px] font-extrabold text-[#1e1c1a] leading-none mt-0.5">
          {targetShort}
        </span>
      </button>

      {/* Right: Close */}
      <button
        type="button"
        onClick={onClose}
        style={{ transform: 'translate(82px, 0px)' }}
        aria-label="Закрыть кольцо башни"
        className="pointer-events-auto absolute w-10 h-10 kr-btn-iron flex items-center justify-center cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

/* --- Bottom-Center Inspector Plaque with Sketchbook Stats Bar + Controls --- */
interface TowerInspectorPlaqueProps {
  tower: PlacedTower;
  gold: number;
  hoveringUpgrade: boolean;
  onHoverUpgrade: (hovering: boolean) => void;
  onUpgrade: () => void;
  onSell: () => void;
  onChangeTargeting: (mode: TargetingMode) => void;
  onClose: () => void;
}

const TowerInspectorPlaque: React.FC<TowerInspectorPlaqueProps> = ({
  tower,
  gold,
  hoveringUpgrade,
  onHoverUpgrade,
  onUpgrade,
  onSell,
  onChangeTargeting,
  onClose,
}) => {
  const def = TOWERS[tower.typeId];
  const upgradeCost = getUpgradeCost(tower);
  const sellValue = getSellValue(tower);
  const canUpgrade = upgradeCost !== null && gold >= upgradeCost;

  return (
    <div
      data-testid="tower-inspector"
      className="pointer-events-auto px-2 flex flex-col items-center gap-1.5 max-w-[96vw]"
    >
      <TowerStatsBar
        tower={def}
        tier={tower.tier}
        showUpgradeDeltas={hoveringUpgrade}
        subtitle={`Ур. ${tower.tier}/3 · Убито ${tower.kills}`}
      />

      <div className="kr-plaque px-3 py-1.5 flex flex-wrap items-center justify-center gap-2">
        <div className="flex items-center gap-1 p-0.5 bg-[#e8dec7] rounded border border-[#1e1c1a]/65">
          {TARGETING_LABELS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeTargeting(item.id)}
              className={`px-2 py-1 text-[11px] font-bold rounded transition-colors cursor-pointer whitespace-nowrap ${
                tower.targeting === item.id
                  ? 'bg-[#1e1c1a] text-[#faf5e6]'
                  : 'text-[#4a4135] hover:text-[#1e1c1a]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          data-testid="upgrade-tower-btn"
          disabled={!canUpgrade}
          onMouseEnter={() => onHoverUpgrade(true)}
          onMouseLeave={() => onHoverUpgrade(false)}
          onClick={onUpgrade}
          className={`px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
            upgradeCost === null
              ? 'kr-plaque text-[#6b6052] cursor-default'
              : canUpgrade
                ? 'kr-btn-gold cursor-pointer'
                : 'kr-plaque text-[#8b2c2c] cursor-not-allowed'
          }`}
        >
          <Hammer className="w-3.5 h-3.5" />
          <span>
            {upgradeCost === null ? 'Макс. уровень' : `Улучшить · ${upgradeCost} зол.`}
          </span>
        </button>

        <button
          type="button"
          data-testid="sell-tower-btn"
          onClick={onSell}
          className="kr-btn-crimson px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Продать +{sellValue}</span>
        </button>

        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть инспектор башни"
          className="kr-btn-iron w-7 h-7 flex items-center justify-center cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
