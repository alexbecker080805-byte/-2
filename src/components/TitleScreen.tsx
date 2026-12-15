import React from 'react';
import {
  Award,
  BookOpen,
  Lock,
  Play,
  ShieldAlert,
  Star,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ACHIEVEMENTS, LEVELS } from '../game/data';
import type { SaveProgress } from '../game/types';
import { BastionCrestSvg, SkullWaveIcon } from './Icons';

interface TitleScreenProps {
  save: SaveProgress;
  selectedLevelId: number;
  onSelectLevel: (levelId: number) => void;
  onCommanderNameChange: (name: string) => void;
  onStartGame: (levelId: number) => void;
  onOpenLeaderboard: () => void;
  onOpenAchievements: () => void;
  onOpenEncyclopedia: () => void;
  onToggleMute: () => void;
}

// 10 stage coordinates in percentage (x%, y%) over the 1600x900 fantasy campaign map
const STAGE_NODES: Array<{ id: number; x: number; y: number }> = [
  { id: 1, x: 16, y: 69 },
  { id: 2, x: 24, y: 58 },
  { id: 3, x: 32, y: 47 },
  { id: 4, x: 27, y: 31 },
  { id: 5, x: 40, y: 23 },
  { id: 6, x: 52, y: 34 },
  { id: 7, x: 63, y: 47 },
  { id: 8, x: 73, y: 63 },
  { id: 9, x: 81, y: 44 },
  { id: 10, x: 87, y: 26 },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  save,
  selectedLevelId,
  onSelectLevel,
  onCommanderNameChange,
  onStartGame,
  onOpenLeaderboard,
  onOpenAchievements,
  onOpenEncyclopedia,
  onToggleMute,
}) => {
  const selectedLevel = LEVELS.find((l) => l.id === selectedLevelId) ?? LEVELS[0];
  const totalStars = LEVELS.reduce((acc, lvl) => acc + (save.levelStars[lvl.id] ?? 0), 0);
  const maxStars = LEVELS.length * 3;
  const selectedBest = save.levelBestScores[selectedLevel.id] ?? 0;
  const selectedStars = save.levelStars[selectedLevel.id] ?? 0;

  return (
    <div className="fixed inset-0 z-20 overflow-hidden select-none bg-[#172219]">
      {/* Illustrated Kingdom Rush-inspired Fantasy Campaign World Map */}
      <svg
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="seaGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3c879f" />
            <stop offset="100%" stopColor="#265e73" />
          </linearGradient>
          <linearGradient id="meadowGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#77a436" />
            <stop offset="65%" stopColor="#5d8c2a" />
            <stop offset="100%" stopColor="#466e22" />
          </linearGradient>
          <linearGradient id="desertGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#b89861" />
            <stop offset="100%" stopColor="#826641" />
          </linearGradient>
          <linearGradient id="obsidianGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#4d484b" />
            <stop offset="55%" stopColor="#353136" />
            <stop offset="100%" stopColor="#211d22" />
          </linearGradient>
          <linearGradient id="mountainSnow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f1f5f9" />
            <stop offset="45%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
          <radialGradient id="lavaGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ff7b29" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#dc2626" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Base Sea & Coastal Ocean */}
        <rect width="1600" height="900" fill="url(#seaGrad)" />
        {/* Sea wave ripples */}
        <path
          d="M60 790 Q120 778 180 790 M240 830 Q310 818 380 830 M460 760 Q520 748 580 760"
          stroke="#72b9ce"
          strokeWidth="3"
          strokeOpacity="0.45"
          fill="none"
          strokeLinecap="round"
        />

        {/* Green Highland Continent (Left) */}
        <path
          d="M0 120 L740 70 L840 310 L920 560 L760 640 L630 610 L510 670 L390 740 L230 730 L120 820 L0 800 Z"
          fill="url(#meadowGrad)"
          stroke="#3b591a"
          strokeWidth="6"
        />

        {/* Sandy Desert Transition (Bottom Center-Right) */}
        <path
          d="M630 610 L920 560 L1080 680 L1140 900 L690 900 L670 760 L610 680 Z"
          fill="url(#desertGrad)"
          stroke="#6b5130"
          strokeWidth="5"
        />

        {/* Volcanic Obsidian Ashlands (Right) */}
        <path
          d="M740 70 L1600 0 L1600 900 L1100 900 L980 690 L880 480 L760 290 Z"
          fill="url(#obsidianGrad)"
          stroke="#19161a"
          strokeWidth="6"
        />

        {/* Lava Cracks & Glow in Obsidian Realm */}
        <ellipse cx="1390" cy="240" rx="130" ry="90" fill="url(#lavaGlow)" />
        <ellipse cx="1180" cy="640" rx="140" ry="80" fill="url(#lavaGlow)" />
        <path
          d="M1260 660 L1320 620 L1380 650 L1440 590 M1330 220 L1390 250 L1450 210"
          stroke="#fb923c"
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
          opacity="0.85"
        />
        <path
          d="M1260 660 L1320 620 L1380 650 L1440 590 M1330 220 L1390 250 L1450 210"
          stroke="#fef08a"
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
        />

        {/* Winding Highland River */}
        <path
          d="M520 75 C500 180, 420 260, 480 350 C540 440, 440 540, 560 610 C640 655, 650 750, 620 880"
          stroke="#3586a3"
          strokeWidth="36"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M520 75 C500 180, 420 260, 480 350 C540 440, 440 540, 560 610 C640 655, 650 750, 620 880"
          stroke="#57acc7"
          strokeWidth="22"
          strokeLinecap="round"
          fill="none"
        />

        {/* Central Snow-Capped Mountain Ridge */}
        {[
          [730, 120, 120, 150],
          [820, 180, 140, 180],
          [770, 290, 150, 175],
          [860, 380, 145, 170],
          [940, 480, 130, 160],
        ].map(([cx, cy, w, h], idx) => (
          <g key={idx}>
            <polygon
              points={`${cx},${cy - h * 0.55} ${cx - w * 0.5},${cy + h * 0.45} ${cx + w * 0.5},${cy + h * 0.45}`}
              fill="#475569"
              stroke="#1e293b"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <polygon
              points={`${cx},${cy - h * 0.55} ${cx - w * 0.24},${cy - h * 0.05} ${cx},${cy - h * 0.14} ${cx + w * 0.24},${cy - h * 0.05}`}
              fill="url(#mountainSnow)"
              stroke="#cbd5e1"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </g>
        ))}

        {/* Highland Forest Clusters */}
        {[
          [110, 340],
          [155, 365],
          [130, 405],
          [190, 390],
          [220, 440],
          [165, 455],
          [380, 560],
          [420, 585],
          [360, 610],
          [560, 260],
          [605, 285],
          [575, 325],
          [625, 345],
        ].map(([tx, ty], i) => (
          <g key={`tree-${i}`}>
            <circle cx={tx} cy={ty + 8} r="22" fill="#2d4c14" opacity="0.45" />
            <circle cx={tx} cy={ty} r="21" fill="#3d731f" stroke="#224211" strokeWidth="3" />
            <circle cx={tx - 5} cy={ty - 5} r="12" fill="#5da12f" />
          </g>
        ))}

        {/* Dead Twisted Trees in Obsidian Lands */}
        {[
          [1150, 250],
          [1220, 290],
          [1110, 420],
          [1360, 440],
          [1430, 480],
          [1240, 740],
        ].map(([dx, dy], i) => (
          <g key={`dead-${i}`} stroke="#1b181d" strokeWidth="4" strokeLinecap="round" fill="none">
            <path d={`M${dx} ${dy + 18} L${dx} ${dy - 12} M${dx} ${dy - 2} L${dx - 14} ${dy - 16} M${dx} ${dy - 6} L${dx + 14} ${dy - 18}`} />
          </g>
        ))}

        {/* Highland Royal Citadel Landmark (Top-Left) */}
        <g transform="translate(150, 175)">
          <rect x="-42" y="-12" width="84" height="44" rx="4" fill="#cbd5e1" stroke="#334155" strokeWidth="4" />
          <rect x="-52" y="-26" width="22" height="58" rx="3" fill="#94a3b8" stroke="#334155" strokeWidth="3.5" />
          <rect x="30" y="-26" width="22" height="58" rx="3" fill="#94a3b8" stroke="#334155" strokeWidth="3.5" />
          <polygon points="-55,-26 -41,-52 -27,-26" fill="#2563eb" stroke="#1e293b" strokeWidth="3" />
          <polygon points="27,-26 41,-52 55,-26" fill="#2563eb" stroke="#1e293b" strokeWidth="3" />
          <polygon points="-18,-12 0,-48 18,-12" fill="#1d4ed8" stroke="#1e293b" strokeWidth="3" />
          <path d="M-12 32 V12 A12 12 0 0 1 12 12 V32 Z" fill="#452c16" stroke="#1e293b" strokeWidth="3" />
        </g>

        {/* Obsidian Dark Citadel Landmark (Top-Right) */}
        <g transform="translate(1410, 195)">
          <polygon points="-45,38 -32,-38 -15,-12 0,-58 15,-12 32,-38 45,38" fill="#1f1b24" stroke="#0f0c12" strokeWidth="4" />
          <polygon points="-8,38 -8,10 0,-2 8,10 8,38" fill="#ea580c" opacity="0.9" />
          <circle cx="0" cy="-22" r="5" fill="#facc15" />
        </g>

        {/* Compass Rose (Bottom Left Decoration) */}
        <g transform="translate(115, 815)" opacity="0.55">
          <circle cx="0" cy="0" r="34" fill="none" stroke="#e2d4b7" strokeWidth="2" />
          <polygon points="0,-42 7,-7 0,-12 -7,-7" fill="#f3e4c3" />
          <polygon points="0,42 7,7 0,12 -7,7" fill="#9ca3af" />
          <polygon points="-42,0 -7,-7 -12,0 -7,7" fill="#9ca3af" />
          <polygon points="42,0 7,-7 12,0 7,7" fill="#9ca3af" />
        </g>

        {/* Dotted Campaign Trail Connecting All 10 Stage Nodes */}
        {STAGE_NODES.slice(0, -1).map((node, idx) => {
          const next = STAGE_NODES[idx + 1];
          const x1 = (node.x / 100) * 1600;
          const y1 = (node.y / 100) * 900;
          const x2 = (next.x / 100) * 1600;
          const y2 = (next.y / 100) * 900;
          const unlocked = next.id <= save.highestUnlockedLevel;

          return (
            <g key={`path-${node.id}`}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="#14171b"
                strokeWidth="10"
                strokeDasharray="10 14"
                strokeLinecap="round"
                opacity="0.55"
              />
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={unlocked ? '#f4c767' : '#64748b'}
                strokeWidth="5"
                strokeDasharray="10 14"
                strokeLinecap="round"
                opacity={unlocked ? 0.95 : 0.45}
              />
            </g>
          );
        })}
      </svg>

      {/* Interactive 10 Stage Banners Layer */}
      <div className="absolute inset-0 pointer-events-none">
        {STAGE_NODES.map((pos) => {
          const lvl = LEVELS.find((l) => l.id === pos.id)!;
          const locked = lvl.id > save.highestUnlockedLevel;
          const stars = save.levelStars[lvl.id] ?? 0;
          const isCompleted = stars > 0;
          const isFrontier = !locked && !isCompleted;
          const isSelected = lvl.id === selectedLevel.id;

          return (
            <button
              key={lvl.id}
              type="button"
              disabled={locked}
              onClick={() => onSelectLevel(lvl.id)}
              style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
              aria-label={`Уровень ${lvl.id}: ${lvl.name}${lvl.hasBoss ? ' (Босс)' : ''}${locked ? ' — заблокирован' : ''}`}
              className={`kr-shape-hover pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 group flex flex-col items-center focus:outline-none ${
                locked ? 'cursor-not-allowed opacity-75' : 'cursor-pointer'
              } ${isSelected ? 'scale-115 z-20' : 'z-10'}`}
            >
              {/* Stars Row Above Completed Banners */}
              {!locked && (
                <div className="flex items-center gap-0.5 mb-0.5 drop-shadow-[0_2px_2px_rgba(0,0,0,0.9)]">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={`w-3.5 h-3.5 ${
                        s <= stars
                          ? 'text-[#fbbf24] fill-[#fbbf24]'
                          : 'text-[#374151] fill-[#1f2937]'
                      }`}
                    />
                  ))}
                </div>
              )}

              {/* Heraldic Shield / Banner */}
              <div
                className={`relative w-11 h-12 sm:w-12 sm:h-13 flex items-center justify-center transition-all ${
                  isSelected
                    ? 'drop-shadow-[0_0_12px_rgba(250,204,21,0.9)]'
                    : 'drop-shadow-[0_4px_6px_rgba(0,0,0,0.75)]'
                }`}
              >
                <svg viewBox="0 0 48 54" className="w-full h-full" aria-hidden="true">
                  <path
                    d="M6 6 H42 V36 L24 49 L6 36 Z"
                    fill={
                      locked
                        ? '#2b3038'
                        : isFrontier
                          ? '#b91c1c'
                          : '#1d4ed8'
                    }
                    stroke={isSelected ? '#fde047' : locked ? '#525963' : '#e5b85c'}
                    strokeWidth={isSelected ? '3.5' : '2.5'}
                  />
                  <path
                    d="M10 10 H38 V33 L24 43 L10 33 Z"
                    fill="none"
                    stroke="rgba(255,255,255,0.22)"
                    strokeWidth="1.2"
                  />
                </svg>

                <div className="relative z-10 -mt-1 flex flex-col items-center">
                  {locked ? (
                    <Lock className="w-4 h-4 text-[#9ca3af]" />
                  ) : lvl.hasBoss ? (
                    <SkullWaveIcon className="w-5 h-5" />
                  ) : isFrontier ? (
                    <Swords className="w-4 h-4 text-[#fef08a]" />
                  ) : (
                    <span className="font-display text-base font-bold text-white leading-none">
                      {lvl.id}
                    </span>
                  )}
                </div>
              </div>

              {/* Stage Number Tag */}
              <span
                className={`mt-0.5 px-1.5 py-0.2 rounded text-[10px] font-bold tracking-wide hud-text-stroke whitespace-nowrap ${
                  isSelected
                    ? 'text-[#fde047]'
                    : locked
                      ? 'text-[#9ca3af]'
                      : 'text-[#f8f4ea]'
                }`}
              >
                {lvl.id}. {lvl.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Top-Left Brand & Audio Plaque (Sketchbook Parchment Style) */}
      <div className="fixed top-3 left-3 sm:top-4 sm:left-4 z-30 flex items-center gap-2.5">
        <div className="kr-plaque px-3.5 py-2 flex items-center gap-3">
          <BastionCrestSvg className="w-10 h-10 shrink-0" />
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-wide text-[#1e1c1a] leading-none">
              Бастион: Рубежи
            </h1>
            <p className="text-[11px] font-semibold text-[#544a3d] mt-0.5">
              Тактическая 3D оборона цитадели · 10 рубежей
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={save.muted ? 'Включить звук' : 'Выключить звук'}
          className="kr-btn-iron w-11 h-11 flex items-center justify-center cursor-pointer"
        >
          {save.muted ? (
            <VolumeX className="w-5 h-5 text-[#b91c1c]" />
          ) : (
            <Volume2 className="w-5 h-5 text-[#1e1c1a]" />
          )}
        </button>
      </div>

      {/* Top-Right Star Counter Ribbon */}
      <div className="fixed top-3 right-3 sm:top-4 sm:right-4 z-30">
        <div className="kr-plaque px-4 py-2 flex items-center gap-2.5">
          <Star className="w-5 h-5 text-[#b45309] fill-[#f59e0b]" />
          <span className="font-mono-tabular text-base sm:text-lg font-extrabold text-[#1e1c1a]">
            {totalStars} / {maxStars}
          </span>
        </div>
      </div>

      {/* Bottom-Left Selected Level Sketchbook Briefing Card */}
      <div className="fixed bottom-3 left-3 sm:bottom-5 sm:left-5 z-30 w-[calc(100vw-24px)] max-w-[390px]">
        <div className="kr-panel p-4">
          <div className="kr-parchment p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#854d0e]">
                  Рубеж {selectedLevel.id} ·{' '}
                  {selectedLevel.biome === 'obsidian' ? 'Обсидиановый каньон' : 'Зелёные рубежи'}
                </div>
                <h2 className="font-display text-2xl font-bold text-[#1e1c1a] leading-tight mt-0.5">
                  {selectedLevel.name}
                </h2>
              </div>
              <div className="flex items-center gap-0.5 pt-1">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={`w-4 h-4 ${
                      s <= selectedStars
                        ? 'text-[#b45309] fill-[#f59e0b]'
                        : 'text-[#a3947a] fill-[#e5dac2]'
                    }`}
                  />
                ))}
              </div>
            </div>

            <p className="text-xs text-[#453d33] mt-1 leading-snug">
              {selectedLevel.hasBoss ? (
                <span className="inline-flex items-center gap-1 font-bold text-[#991b1b]">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                  Финальный босс: {selectedLevel.bossName}
                </span>
              ) : (
                selectedLevel.subtitle
              )}
            </p>

            <div className="mt-2.5 pt-2 border-t border-[#1e1c1a]/20 flex items-center justify-between text-[11px] font-bold text-[#4a3f31]">
              <span>Волн: {selectedLevel.waves.length}</span>
              <span>Старт: {selectedLevel.startingGold} зол.</span>
              <span className="font-mono-tabular">
                Рекорд: {selectedBest > 0 ? selectedBest : '—'}
              </span>
            </div>
          </div>

          {/* Commander Name Input */}
          <div className="mt-3 flex items-center gap-2">
            <label htmlFor="commander-name-input" className="sr-only">
              Имя командира
            </label>
            <input
              id="commander-name-input"
              type="text"
              maxLength={24}
              value={save.commanderName}
              onChange={(e) => onCommanderNameChange(e.target.value)}
              placeholder="Имя командира..."
              className="kr-hover-card flex-1 px-3 py-2 rounded bg-[#faf6ea] border-2 border-[#1e1c1a] text-xs sm:text-sm font-semibold text-[#1e1c1a] placeholder:text-[#786d5e] focus:outline-none focus:ring-2 focus:ring-[#16a34a]/50"
            />

            <button
              type="button"
              data-start="true"
              onClick={() => onStartGame(selectedLevel.id)}
              className="kr-btn-gold px-5 py-2 font-display text-base sm:text-lg font-bold tracking-wide flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>В бой!</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom-Right 3 Sketchbook Emblem Buttons */}
      <div className="fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-30 hidden md:flex items-end gap-2.5">
        <button
          type="button"
          onClick={onOpenEncyclopedia}
          className="kr-btn-iron px-3.5 py-2.5 flex flex-col items-center gap-1 min-w-[104px] cursor-pointer"
        >
          <BookOpen className="w-6 h-6 text-[#854d0e]" />
          <span className="font-display text-xs font-bold tracking-wide text-[#1e1c1a] whitespace-nowrap">
            Энциклопедия
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenAchievements}
          className="kr-btn-iron px-3.5 py-2.5 flex flex-col items-center gap-1 min-w-[104px] cursor-pointer"
        >
          <Award className="w-6 h-6 text-[#854d0e]" />
          <span className="font-display text-xs font-bold tracking-wide text-[#1e1c1a] whitespace-nowrap">
            Достижения ({save.unlockedAchievements.length}/{ACHIEVEMENTS.length})
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenLeaderboard}
          className="kr-btn-iron px-3.5 py-2.5 flex flex-col items-center gap-1 min-w-[104px] cursor-pointer"
        >
          <Trophy className="w-6 h-6 text-[#854d0e]" />
          <span className="font-display text-xs font-bold tracking-wide text-[#1e1c1a] whitespace-nowrap">
            Лидеры
          </span>
        </button>
      </div>

      {/* Compact mobile utility bar above briefing card on small screens */}
      <div className="fixed top-16 right-3 z-30 flex md:hidden flex-col gap-2">
        <button
          type="button"
          onClick={onOpenEncyclopedia}
          aria-label="Энциклопедия"
          className="kr-btn-iron w-10 h-10 flex items-center justify-center cursor-pointer"
        >
          <BookOpen className="w-5 h-5 text-[#1e1c1a]" />
        </button>
        <button
          type="button"
          onClick={onOpenAchievements}
          aria-label="Достижения"
          className="kr-btn-iron w-10 h-10 flex items-center justify-center cursor-pointer"
        >
          <Award className="w-5 h-5 text-[#1e1c1a]" />
        </button>
        <button
          type="button"
          onClick={onOpenLeaderboard}
          aria-label="Таблица лидеров"
          className="kr-btn-iron w-10 h-10 flex items-center justify-center cursor-pointer"
        >
          <Trophy className="w-5 h-5 text-[#1e1c1a]" />
        </button>
      </div>
    </div>
  );
};
