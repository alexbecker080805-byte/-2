import React, { useState } from 'react';
import { Award, BookOpen, CheckCircle2, Lock, RotateCcw, Shield, Star, Trophy, X } from 'lucide-react';
import { ACHIEVEMENTS, ENEMIES, LEVELS, TOWER_LIST } from '../game/data';
import { getTargetDomainLabel } from '../game/towerStatsMeta';
import type { SaveProgress } from '../game/types';
import { EnemyPortraitSvg, TowerIconSvg } from './Icons';
import { TowerStatsBar } from './TowerStatsStrip';

interface PauseModalProps {
  levelName: string;
  onResume: () => void;
  onRestart: () => void;
  onExitToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  levelName,
  onResume,
  onRestart,
  onExitToTitle,
}) => (
  <div className="fixed inset-0 z-30 bg-[#14120f]/60 backdrop-blur-[2px] flex items-center justify-center p-4">
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
      className="w-full max-w-sm kr-panel rounded-xl p-6 text-center"
    >
      <h2 id="pause-title" className="font-display text-2xl font-bold text-[#1e1c1a]">
        Пауза
      </h2>
      <p className="text-xs font-semibold text-[#574d40] mt-1">{levelName}</p>

      <div className="mt-6 flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onResume}
          className="kr-btn-gold w-full py-2.5 px-4 rounded-lg font-bold text-sm cursor-pointer"
        >
          Продолжить бой
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="kr-btn-iron w-full py-2.5 px-4 rounded-lg font-semibold text-sm cursor-pointer"
        >
          Начать уровень заново
        </button>
        <button
          type="button"
          onClick={onExitToTitle}
          className="w-full py-2.5 px-4 rounded-lg bg-[#ede4ce] hover:bg-[#e5dac0] border-2 border-[#1e1c1a]/65 text-[#1e1c1a] font-semibold text-sm cursor-pointer"
        >
          На карту кампании
        </button>
      </div>
    </div>
  </div>
);

interface OutcomeModalProps {
  victory: boolean;
  levelId: number;
  levelName: string;
  score: number;
  bestScore: number;
  wavesCleared: number;
  totalWaves: number;
  kills: number;
  livesRemaining: number;
  maxLives: number;
  unlockedInRun: string[];
  onReplay: () => void;
  onNextLevel: () => void;
  onOpenLeaderboard: () => void;
  onExitToTitle: () => void;
}

export const OutcomeModal: React.FC<OutcomeModalProps> = ({
  victory,
  levelId,
  levelName,
  score,
  bestScore,
  wavesCleared,
  totalWaves,
  kills,
  livesRemaining,
  maxLives,
  unlockedInRun,
  onReplay,
  onNextLevel,
  onOpenLeaderboard,
  onExitToTitle,
}) => {
  const hasNextLevel = victory && levelId < LEVELS.length;
  const stars = victory
    ? livesRemaining >= maxLives
      ? 3
      : livesRemaining >= Math.ceil(maxLives * 0.6)
        ? 2
        : 1
    : 0;

  return (
    <div className="fixed inset-0 z-30 bg-[#14120f]/65 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="outcome-title"
        className="w-full max-w-md kr-panel rounded-xl p-6"
      >
        <div className="text-center">
          <div
            className={`text-xs font-bold tracking-wider uppercase ${
              victory ? 'text-[#854d0e]' : 'text-[#b91c1c]'
            }`}
          >
            Уровень {levelId} · {levelName}
          </div>
          <h2 id="outcome-title" className="font-display text-3xl font-bold text-[#1e1c1a] mt-1">
            {victory ? 'Победа!' : 'Крепость пала'}
          </h2>

          {victory && (
            <div
              className="flex items-center justify-center gap-2 mt-3"
              aria-label={`Рейтинг: ${stars} из 3 звёзд`}
            >
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`w-7 h-7 ${
                    s <= stars
                      ? 'text-[#b45309] fill-[#f59e0b]'
                      : 'text-[#b8ae99] fill-[#e5dbc4]'
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2.5 text-center">
          <div className="p-3 rounded-lg bg-[#faf5e7] border-2 border-[#1e1c1a]/75">
            <div className="text-[11px] font-semibold text-[#574d40]">Счёт</div>
            <div className="font-mono-tabular text-lg font-extrabold text-[#9a5b08]">{score}</div>
            <div className="text-[10px] text-[#6b6052] font-mono-tabular">
              Рекорд: {bestScore}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-[#faf5e7] border-2 border-[#1e1c1a]/75">
            <div className="text-[11px] font-semibold text-[#574d40]">Волны</div>
            <div className="font-mono-tabular text-lg font-extrabold text-[#1e1c1a]">
              {wavesCleared} / {totalWaves}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-[#faf5e7] border-2 border-[#1e1c1a]/75">
            <div className="text-[11px] font-semibold text-[#574d40]">Побеждено врагов</div>
            <div className="font-mono-tabular text-lg font-extrabold text-[#1e1c1a]">{kills}</div>
          </div>
        </div>

        {unlockedInRun.length > 0 && (
          <div className="mt-4 p-3 rounded-lg bg-[#ecfdf5] border-2 border-[#15803d]">
            <div className="text-xs font-bold text-[#166534] mb-1">
              Новые достижения ({unlockedInRun.length}):
            </div>
            <div className="text-xs font-semibold text-[#14532d]">
              {unlockedInRun
                .map((id) => ACHIEVEMENTS.find((a) => a.id === id)?.title)
                .filter(Boolean)
                .join(' · ')}
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2.5">
          {hasNextLevel ? (
            <button
              type="button"
              data-start="true"
              onClick={onNextLevel}
              className="kr-btn-gold w-full py-2.5 px-4 rounded-lg font-bold text-sm cursor-pointer"
            >
              Следующий уровень
            </button>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onReplay}
              className="kr-btn-gold w-full py-2.5 px-4 rounded-lg font-bold text-sm cursor-pointer"
            >
              Играть снова
            </button>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            {hasNextLevel && (
              <button
                type="button"
                onClick={onReplay}
                className="kr-btn-iron py-2 px-3 rounded-lg text-xs font-semibold cursor-pointer"
              >
                Переиграть
              </button>
            )}
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className={`kr-btn-iron py-2 px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                hasNextLevel ? '' : 'col-span-1'
              }`}
            >
              Таблица лидеров
            </button>
            <button
              type="button"
              onClick={onExitToTitle}
              className={`py-2 px-3 rounded-lg bg-[#ede4ce] hover:bg-[#e4d9be] border-2 border-[#1e1c1a]/65 text-xs font-semibold text-[#1e1c1a] cursor-pointer ${
                hasNextLevel ? 'col-span-2' : ''
              }`}
            >
              На карту кампании
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface EncyclopediaModalProps {
  onClose: () => void;
}

export const EncyclopediaModal: React.FC<EncyclopediaModalProps> = ({ onClose }) => {
  const [tab, setTab] = useState<'towers' | 'enemies'>('towers');
  const [tierView, setTierView] = useState<1 | 2 | 3>(1);

  return (
    <div className="fixed inset-0 z-40 bg-[#14120f]/65 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="enc-title"
        className="w-full max-w-4xl kr-panel rounded-xl p-5 sm:p-6 flex flex-col max-h-[88vh]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b-2 border-[#1e1c1a]/20">
          <div className="flex items-center gap-3">
            <BookOpen className="w-6 h-6 text-[#854d0e]" />
            <div>
              <h2 id="enc-title" className="font-display text-2xl font-bold text-[#1e1c1a]">
                Энциклопедия Бастиона
              </h2>
              <p className="text-xs font-medium text-[#574d40]">
                Наведите на любой показатель башни, чтобы увидеть пояснение
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-[#e8dec7] rounded-lg border border-[#1e1c1a]/70">
              <button
                type="button"
                onClick={() => setTab('towers')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
                  tab === 'towers'
                    ? 'bg-[#1e1c1a] text-[#faf5e6]'
                    : 'text-[#4a4135] hover:text-[#1e1c1a]'
                }`}
              >
                Башни ({TOWER_LIST.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('enemies')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
                  tab === 'enemies'
                    ? 'bg-[#1e1c1a] text-[#faf5e6]'
                    : 'text-[#4a4135] hover:text-[#1e1c1a]'
                }`}
              >
                Враги ({Object.keys(ENEMIES).length})
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть энциклопедию"
              className="kr-btn-iron w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {tab === 'towers' ? (
          <div className="mt-4 flex flex-col gap-3 overflow-y-auto custom-scroll pr-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#453d33]">Уровень улучшения башни:</span>
              <div className="flex items-center gap-1 p-1 bg-[#e8dec7] rounded-lg border border-[#1e1c1a]/70">
                {([1, 2, 3] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTierView(t)}
                    className={`px-2.5 py-1 rounded text-xs font-mono-tabular font-bold cursor-pointer ${
                      tierView === t
                        ? 'bg-[#1e1c1a] text-[#faf5e6]'
                        : 'text-[#4a4135] hover:text-[#1e1c1a]'
                    }`}
                  >
                    Ур. {t}
                  </button>
                ))}
              </div>
            </div>

            {TOWER_LIST.map((tower) => {
              const tierStats = tower.tiers[tierView - 1];
              const domain = getTargetDomainLabel(tower.targetDomain);
              return (
                <div
                  key={tower.id}
                  className="kr-hover-card p-3.5 rounded-xl bg-[#faf5e7] border-2 border-[#1e1c1a]/80 flex flex-col gap-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <TowerIconSvg
                        typeId={tower.id}
                        className="w-16 h-16 sm:w-[72px] sm:h-[72px] shrink-0 drop-shadow-[0_3px_5px_rgba(30,24,18,0.28)]"
                      />
                      <div>
                        <div className="font-display text-base font-bold text-[#1e1c1a]">
                          {tower.name}
                        </div>
                        <div className="text-[11px] font-semibold text-[#574d40]">
                          {tower.role} · <span className={domain.colorClass}>{domain.full}</span>
                        </div>
                      </div>
                    </div>

                    <div className="font-mono-tabular text-xs font-extrabold text-[#854d0e]">
                      {tierView === 1 ? 'Постройка:' : `Улучшение до ${tierView} ур.:`}{' '}
                      {tierStats.upgradeCost} зол.
                    </div>
                  </div>

                  <p className="text-xs text-[#3d352b] leading-relaxed">{tower.description}</p>

                  <div className="pt-1">
                    <TowerStatsBar
                      tower={tower}
                      tier={tierView}
                      compact
                      subtitle={`Ур. ${tierView}/3`}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-[#3d352b]">
                    <span className="font-bold text-[#854d0e]">Эффективна против:</span>
                    {tower.bestAgainst.map((c) => {
                      const enemy = ENEMIES[c.enemyId];
                      if (!enemy) return null;
                      return (
                        <span
                          key={c.enemyId}
                          title={c.reason}
                          className="kr-hover-card inline-flex items-center gap-2 px-2 py-1 bg-[#f0e7d2] border border-[#1e1c1a]/65 rounded"
                        >
                          <EnemyPortraitSvg typeId={enemy.id} className="w-9 h-9 shrink-0" />
                          <span className="text-[#1e1c1a] font-bold">{enemy.name}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mt-4 overflow-y-auto custom-scroll pr-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {Object.values(ENEMIES).map((enemy) => (
              <div
                key={enemy.id}
                className={`kr-hover-card p-3.5 rounded-lg border-2 ${
                  enemy.isBoss
                    ? 'bg-[#fef2f2] border-[#991b1b]'
                    : 'bg-[#faf5e7] border-[#1e1c1a]/75'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <EnemyPortraitSvg
                      typeId={enemy.id}
                      className="w-16 h-16 sm:w-[72px] sm:h-[72px] shrink-0 drop-shadow-[0_3px_5px_rgba(30,24,18,0.28)]"
                    />
                    <h3 className="font-display text-base font-bold text-[#1e1c1a]">
                      {enemy.name}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-bold ${
                        enemy.isFlying ? 'text-[#0369a1]' : 'text-[#574d40]'
                      }`}
                    >
                      {enemy.isFlying ? 'Воздушный' : 'Наземный'}
                    </span>
                    {enemy.isBoss && (
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#b91c1c]">
                        · Босс
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs font-mono-tabular text-[#3d352b]">
                  <div>Здоровье: {enemy.maxHp}</div>
                  <div className="flex items-center gap-1">
                    <Shield className="w-3 h-3 text-[#475569]" />
                    Броня: {enemy.armor}
                  </div>
                  <div>Скорость: {enemy.speed.toFixed(1)}</div>
                  <div className="font-bold text-[#854d0e]">Награда: +{enemy.bounty} зол.</div>
                </div>

                {(enemy.regenPerSec || enemy.shieldPulseCooldown || enemy.auraSpeedBoost) && (
                  <div className="mt-2 pt-2 border-t border-[#1e1c1a]/15 text-[11px] font-semibold text-[#0369a1]">
                    {[
                      enemy.regenPerSec ? `Регенерация ${enemy.regenPerSec}/с` : null,
                      enemy.shieldPulseCooldown
                        ? `Щит каждые ${enemy.shieldPulseCooldown}с (-55% урона)`
                        : null,
                      enemy.auraSpeedBoost ? 'Аура ускорения союзников' : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

interface AchievementsModalProps {
  save: SaveProgress;
  onClose: () => void;
}

const CATEGORY_RU: Record<string, string> = {
  combat: 'Бой',
  economy: 'Экономика',
  mastery: 'Тактика',
  boss: 'Боссы',
};

export const AchievementsModal: React.FC<AchievementsModalProps> = ({ save, onClose }) => {
  const unlockedSet = new Set(save.unlockedAchievements);
  const totalPoints = ACHIEVEMENTS.filter((a) => unlockedSet.has(a.id)).reduce(
    (sum, a) => sum + a.points,
    0,
  );

  return (
    <div className="fixed inset-0 z-40 bg-[#14120f]/65 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ach-title"
        className="w-full max-w-2xl kr-panel rounded-xl p-6 flex flex-col max-h-[85vh]"
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b-2 border-[#1e1c1a]/20">
          <div className="flex items-center gap-3">
            <Award className="w-6 h-6 text-[#854d0e]" />
            <div>
              <h2 id="ach-title" className="font-display text-2xl font-bold text-[#1e1c1a]">
                Достижения
              </h2>
              <p className="text-xs font-semibold text-[#574d40] font-mono-tabular">
                Открыто {unlockedSet.size} из {ACHIEVEMENTS.length} · Очки славы: {totalPoints}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно достижений"
            className="kr-btn-iron w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 overflow-y-auto custom-scroll pr-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {ACHIEVEMENTS.map((ach) => {
            const unlocked = unlockedSet.has(ach.id);
            return (
              <div
                key={ach.id}
                className={`kr-hover-card p-3.5 rounded-lg border-2 ${
                  unlocked
                    ? 'bg-[#f0fdf4] border-[#15803d]'
                    : 'bg-[#f3ecda] border-[#1e1c1a]/45 opacity-80'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold text-[#574d40]">
                      {CATEGORY_RU[ach.category]} · {ach.points} очк.
                    </div>
                    <h3 className="text-sm font-extrabold text-[#1e1c1a] mt-0.5">{ach.title}</h3>
                  </div>
                  {unlocked ? (
                    <CheckCircle2 className="w-5 h-5 text-[#15803d] shrink-0" />
                  ) : (
                    <Lock className="w-4 h-4 text-[#78716c] shrink-0" />
                  )}
                </div>
                <p className="text-xs text-[#3d352b] mt-1.5 leading-relaxed">{ach.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface LeaderboardModalProps {
  save: SaveProgress;
  onResetProgress: () => void;
  onClose: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  save,
  onResetProgress,
  onClose,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="fixed inset-0 z-40 bg-[#14120f]/65 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="lb-title"
        className="w-full max-w-2xl kr-panel rounded-xl p-6 flex flex-col max-h-[85vh]"
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b-2 border-[#1e1c1a]/20">
          <div className="flex items-center gap-3">
            <Trophy className="w-6 h-6 text-[#854d0e]" />
            <div>
              <h2 id="lb-title" className="font-display text-2xl font-bold text-[#1e1c1a]">
                Таблица лидеров
              </h2>
              <p className="text-xs font-semibold text-[#574d40] font-mono-tabular">
                Всего побеждено врагов: {save.totalKills} · Боссов повержено:{' '}
                {save.totalBossesKilled}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть таблицу лидеров"
            className="kr-btn-iron w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 overflow-y-auto custom-scroll">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b-2 border-[#1e1c1a]/25 text-[11px] font-bold uppercase tracking-wider text-[#574d40]">
                <th className="py-2 px-2">#</th>
                <th className="py-2 px-2">Командир</th>
                <th className="py-2 px-2 text-right">Уровень</th>
                <th className="py-2 px-2 text-right">Боссы</th>
                <th className="py-2 px-2 text-right">Счёт</th>
                <th className="py-2 px-2 text-right">Дата</th>
              </tr>
            </thead>
            <tbody>
              {save.leaderboard.map((entry, idx) => (
                <tr
                  key={entry.id}
                  className={`border-b border-[#1e1c1a]/15 text-sm ${
                    entry.isPlayer
                      ? 'bg-[#fef3c7] text-[#1e1c1a] font-bold'
                      : 'text-[#292524]'
                  }`}
                >
                  <td className="py-2.5 px-2 font-mono-tabular font-extrabold text-[#854d0e]">
                    {idx + 1}
                  </td>
                  <td className="py-2.5 px-2 font-semibold">
                    {entry.commander}
                    {entry.isPlayer ? ' (Вы)' : ''}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono-tabular">
                    {entry.levelReached}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono-tabular">
                    {entry.bossesDefeated}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono-tabular font-extrabold text-[#9a5b08]">
                    {entry.score}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono-tabular text-xs text-[#574d40]">
                    {entry.dateIso}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 pt-3 border-t-2 border-[#1e1c1a]/20 flex items-center justify-between gap-4">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="text-xs font-semibold text-[#574d40] hover:text-[#b91c1c] flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Сбросить локальный прогресс</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#b91c1c]">Точно сбросить сохранения?</span>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="px-2.5 py-1 rounded bg-[#b91c1c] text-xs font-semibold text-white cursor-pointer"
              >
                Да, сбросить
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-1 rounded bg-[#e5dbc4] border border-[#1e1c1a]/50 text-xs font-semibold text-[#1e1c1a] cursor-pointer"
              >
                Отмена
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="kr-btn-gold px-4 py-2 rounded-lg text-xs font-bold cursor-pointer"
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
};
