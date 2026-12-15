import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import {
  AchievementsModal,
  EncyclopediaModal,
  LeaderboardModal,
  OutcomeModal,
  PauseModal,
} from './components/Modals';
import { TitleScreen } from './components/TitleScreen';
import { soundEngine } from './game/audio';
import { LEVELS, TOWER_LIST } from './game/data';
import {
  buildTower,
  createSimulation,
  evaluateAchievements,
  sellTower,
  setTowerTargeting,
  startNextWave,
  upgradeTower,
} from './game/engine';
import { loadProgress, recordRunResult, resetProgress, saveProgress } from './game/storage';
import type { GamePhase, SaveProgress, TargetingMode, TowerTypeId } from './game/types';
import { GameCanvas, type HudSnapshot } from './three/GameCanvas';

interface FrozenOutcome {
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
}

function getInitialQueryParams(): { autostart: boolean; levelId: number | null; wave: number | null } {
  if (typeof window === 'undefined') return { autostart: false, levelId: null, wave: null };
  const params = new URLSearchParams(window.location.search);
  const autostart = params.get('autostart') === '1';
  const lvlParam = Number(params.get('level'));
  const levelId =
    Number.isInteger(lvlParam) && lvlParam >= 1 && lvlParam <= LEVELS.length ? lvlParam : null;
  const waveParam = Number(params.get('wave'));
  const wave = Number.isInteger(waveParam) && waveParam >= 1 ? waveParam : null;
  return { autostart, levelId, wave };
}

export default function App() {
  const query = useMemo(() => getInitialQueryParams(), []);
  const [save, setSave] = useState<SaveProgress>(() => {
    const loaded = loadProgress();
    soundEngine.setMuted(loaded.muted);
    return loaded;
  });

  const initialLevelId = query.levelId ?? Math.min(save.highestUnlockedLevel, LEVELS.length);
  const [selectedLevelId, setSelectedLevelId] = useState<number>(initialLevelId);
  const currentLevel = useMemo(
    () => LEVELS.find((l) => l.id === selectedLevelId) ?? LEVELS[0],
    [selectedLevelId],
  );

  const [phase, setPhase] = useState<GamePhase>(query.autostart ? 'playing' : 'title');
  const [simSpeed, setSimSpeed] = useState<1 | 2>(1);
  const [selectedShopTower, setSelectedShopTower] = useState<TowerTypeId | null>(null);
  const [selectedTowerUid, setSelectedTowerUid] = useState<string | null>(null);
  const [selectedPadId, setSelectedPadId] = useState<string | null>(null);
  const [selectedScreenPos, setSelectedScreenPos] = useState<{ x: number; y: number } | null>(null);
  const [syncVersion, setSyncVersion] = useState(0);
  const [modalOpen, setModalOpen] = useState<
    'none' | 'leaderboard' | 'achievements' | 'encyclopedia'
  >('none');
  const [toastAchievementIds, setToastAchievementIds] = useState<string[]>([]);
  const [frozenOutcome, setFrozenOutcome] = useState<FrozenOutcome | null>(null);

  const simRef = useRef(
    (() => {
      const sim = createSimulation(currentLevel, save.unlockedAchievements);
      if (query.wave && query.wave <= currentLevel.waves.length) {
        sim.waveIndex = query.wave - 1;
        sim.gold += (query.wave - 1) * 140;
      }
      return sim;
    })(),
  );

  const [hud, setHud] = useState<HudSnapshot>(() => ({
    gold: simRef.current.gold,
    lives: currentLevel.startingLives,
    maxLives: currentLevel.startingLives,
    score: 0,
    waveIndex: simRef.current.waveIndex,
    totalWaves: currentLevel.waves.length,
    waveActive: false,
    waveName: currentLevel.waves[simRef.current.waveIndex]?.name ?? '',
    isBossWave: Boolean(currentLevel.waves[simRef.current.waveIndex]?.isBossWave),
    activeBoss: null,
    enemiesRemaining: 0,
    selectedTowerUid: null,
    selectedPadId: null,
  }));

  // Sync document.body.dataset.state for accessibility & automated state checks
  useEffect(() => {
    const bodyState =
      phase === 'victory' || phase === 'defeat'
        ? 'gameover'
        : phase === 'paused'
          ? 'paused'
          : phase === 'playing'
            ? 'playing'
            : 'title';
    document.body.dataset.state = bodyState;
  }, [phase]);

  const syncImmediateHud = useCallback(() => {
    const sim = simRef.current;
    const boss = sim.enemies.find((e) => e.isBoss && !e.dead);
    const curWave = sim.level.waves[Math.min(sim.waveIndex, sim.level.waves.length - 1)];
    setHud({
      gold: Math.round(sim.gold),
      lives: Math.round(sim.lives),
      maxLives: sim.maxLives,
      score: Math.round(sim.score),
      waveIndex: sim.waveIndex,
      totalWaves: sim.level.waves.length,
      waveActive: sim.waveActive,
      waveName: curWave?.name ?? '',
      isBossWave: Boolean(curWave?.isBossWave),
      activeBoss: boss
        ? {
            name: boss.name,
            hp: Math.round(boss.hp),
            maxHp: boss.maxHp,
            shielded: boss.shieldActiveTimer > 0,
          }
        : null,
      enemiesRemaining: sim.enemies.length + sim.spawnQueue.length,
      selectedTowerUid,
      selectedPadId,
    });
    setSyncVersion((v) => v + 1);
  }, [selectedPadId, selectedTowerUid]);

  const handleAchievementsUnlocked = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      setSave((prev) => {
        const merged = Array.from(new Set([...prev.unlockedAchievements, ...ids]));
        if (merged.length === prev.unlockedAchievements.length) return prev;
        const next = { ...prev, unlockedAchievements: merged };
        saveProgress(next);
        return next;
      });
      setToastAchievementIds((prev) => Array.from(new Set([...prev, ...ids])).slice(-3));
      setTimeout(() => {
        setToastAchievementIds((prev) => prev.filter((x) => !ids.includes(x)));
      }, 4200);
    },
    [],
  );

  const startLevel = useCallback(
    (levelId: number) => {
      const targetLevel = LEVELS.find((l) => l.id === levelId) ?? LEVELS[0];
      setSelectedLevelId(targetLevel.id);
      simRef.current = createSimulation(targetLevel, save.unlockedAchievements);
      setSelectedTowerUid(null);
      setSelectedPadId(null);
      setSelectedScreenPos(null);
      setSelectedShopTower(null);
      setFrozenOutcome(null);
      setModalOpen('none');
      setPhase('playing');
      document.body.dataset.state = 'playing';
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      setSyncVersion((v) => v + 1);
      setHud({
        gold: targetLevel.startingGold,
        lives: targetLevel.startingLives,
        maxLives: targetLevel.startingLives,
        score: 0,
        waveIndex: 0,
        totalWaves: targetLevel.waves.length,
        waveActive: false,
        waveName: targetLevel.waves[0]?.name ?? '',
        isBossWave: Boolean(targetLevel.waves[0]?.isBossWave),
        activeBoss: null,
        enemiesRemaining: 0,
        selectedTowerUid: null,
        selectedPadId: null,
      });
    },
    [save.unlockedAchievements],
  );

  const handleCommanderNameChange = useCallback((name: string) => {
    setSave((prev) => {
      const next = { ...prev, commanderName: name };
      saveProgress(next);
      return next;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    setSave((prev) => {
      const muted = !prev.muted;
      soundEngine.setMuted(muted);
      const next = { ...prev, muted };
      saveProgress(next);
      return next;
    });
  }, []);

  const handlePadClick = useCallback(
    (padId: string) => {
      setSelectedTowerUid(null);
      if (selectedShopTower) {
        const built = buildTower(simRef.current, padId, selectedShopTower);
        if (built) {
          setSelectedPadId(null);
          const unlocked = evaluateAchievements(simRef.current, {
            totalKills: save.totalKills,
            totalBossesKilled: save.totalBossesKilled,
            unlockedIds: save.unlockedAchievements,
          });
          handleAchievementsUnlocked(unlocked);
          syncImmediateHud();
          return;
        }
      }
      setSelectedPadId(padId);
    },
    [
      handleAchievementsUnlocked,
      save.totalBossesKilled,
      save.totalKills,
      save.unlockedAchievements,
      selectedShopTower,
      syncImmediateHud,
    ],
  );

  const handleBuildOnSelectedPad = useCallback(
    (typeId: TowerTypeId) => {
      if (!selectedPadId) return;
      const built = buildTower(simRef.current, selectedPadId, typeId);
      if (built) {
        setSelectedPadId(null);
        setSelectedShopTower(typeId);
        const unlocked = evaluateAchievements(simRef.current, {
          totalKills: save.totalKills,
          totalBossesKilled: save.totalBossesKilled,
          unlockedIds: save.unlockedAchievements,
        });
        handleAchievementsUnlocked(unlocked);
        syncImmediateHud();
      }
    },
    [
      handleAchievementsUnlocked,
      save.totalBossesKilled,
      save.totalKills,
      save.unlockedAchievements,
      selectedPadId,
      syncImmediateHud,
    ],
  );

  const handleTowerClick = useCallback((towerUid: string) => {
    setSelectedPadId(null);
    setSelectedTowerUid(towerUid);
  }, []);

  const handleUpgradeTower = useCallback(
    (towerUid: string) => {
      if (upgradeTower(simRef.current, towerUid)) {
        const unlocked = evaluateAchievements(simRef.current, {
          totalKills: save.totalKills,
          totalBossesKilled: save.totalBossesKilled,
          unlockedIds: save.unlockedAchievements,
        });
        handleAchievementsUnlocked(unlocked);
        syncImmediateHud();
      }
    },
    [
      handleAchievementsUnlocked,
      save.totalBossesKilled,
      save.totalKills,
      save.unlockedAchievements,
      syncImmediateHud,
    ],
  );

  const handleSellTower = useCallback(
    (towerUid: string) => {
      const refund = sellTower(simRef.current, towerUid);
      if (refund > 0) {
        soundEngine.playSell();
        setSelectedTowerUid(null);
        syncImmediateHud();
      }
    },
    [syncImmediateHud],
  );

  const handleChangeTargeting = useCallback(
    (towerUid: string, mode: TargetingMode) => {
      setTowerTargeting(simRef.current, towerUid, mode);
      syncImmediateHud();
    },
    [syncImmediateHud],
  );

  const handleStartWave = useCallback(() => {
    if (startNextWave(simRef.current)) {
      syncImmediateHud();
    }
  }, [syncImmediateHud]);

  const handleOutcome = useCallback(
    (outcome: 'victory' | 'defeat') => {
      const sim = simRef.current;
      const victory = outcome === 'victory';
      if (victory) soundEngine.playVictory();
      else soundEngine.playDefeat();

      const previouslyUnlocked = new Set(save.unlockedAchievements);
      const newlyInRun = sim.newlyUnlockedAchievements.filter((id) => !previouslyUnlocked.has(id));

      const updatedSave = recordRunResult(save, {
        levelId: sim.level.id,
        victory,
        score: Math.round(sim.score),
        livesRemaining: Math.round(sim.lives),
        maxLives: sim.maxLives,
        wavesCleared: sim.waveIndex,
        kills: sim.stats.enemiesKilled,
        bossesKilled: sim.stats.bossesKilled,
        unlockedInRun: sim.newlyUnlockedAchievements,
      });
      setSave(updatedSave);

      setFrozenOutcome({
        victory,
        levelId: sim.level.id,
        levelName: sim.level.name,
        score: Math.round(sim.score),
        bestScore: updatedSave.levelBestScores[sim.level.id] ?? Math.round(sim.score),
        wavesCleared: sim.waveIndex,
        totalWaves: sim.level.waves.length,
        kills: sim.stats.enemiesKilled,
        livesRemaining: Math.round(sim.lives),
        maxLives: sim.maxLives,
        unlockedInRun: newlyInRun,
      });
      setPhase(outcome);
    },
    [save],
  );

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable;
      if (isTyping) return;

      if (modalOpen !== 'none') {
        if (e.code === 'Escape') setModalOpen('none');
        return;
      }

      if (phase === 'title') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          startLevel(selectedLevelId);
        }
        return;
      }

      if (e.code === 'KeyM') {
        handleToggleMute();
        return;
      }

      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (phase === 'playing') {
          if (selectedTowerUid || selectedPadId || selectedShopTower) {
            setSelectedTowerUid(null);
            setSelectedPadId(null);
            setSelectedScreenPos(null);
            setSelectedShopTower(null);
          } else {
            setPhase('paused');
          }
        } else if (phase === 'paused') {
          setPhase('playing');
        }
        return;
      }

      if (phase === 'playing') {
        if (e.code === 'Space') {
          e.preventDefault();
          handleStartWave();
          return;
        }
        const digitIdx = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(e.code);
        if (digitIdx !== -1) {
          const towerId = TOWER_LIST[digitIdx].id;
          if (selectedPadId) {
            handleBuildOnSelectedPad(towerId);
          } else {
            setSelectedTowerUid(null);
            setSelectedShopTower(towerId);
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleBuildOnSelectedPad,
    handleStartWave,
    handleToggleMute,
    modalOpen,
    phase,
    selectedLevelId,
    selectedPadId,
    selectedShopTower,
    selectedTowerUid,
    startLevel,
  ]);

  const selectedTower = useMemo(() => {
    if (!selectedTowerUid) return null;
    return simRef.current.towers.find((t) => t.uid === selectedTowerUid) ?? null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTowerUid, syncVersion]);

  const persistedTotals = useMemo(
    () => ({
      totalKills: save.totalKills,
      totalBossesKilled: save.totalBossesKilled,
      unlockedIds: save.unlockedAchievements,
    }),
    [save.totalBossesKilled, save.totalKills, save.unlockedAchievements],
  );

  return (
    <main className="relative w-full h-full overflow-hidden">
      <GameCanvas
        simRef={simRef}
        level={currentLevel}
        phase={phase}
        simSpeed={simSpeed}
        selectedShopTower={selectedShopTower}
        selectedTowerUid={selectedTowerUid}
        selectedPadId={selectedPadId}
        persistedTotals={persistedTotals}
        onPadClick={handlePadClick}
        onTowerClick={handleTowerClick}
        onBackgroundClick={() => {
          setSelectedTowerUid(null);
          setSelectedPadId(null);
          setSelectedScreenPos(null);
        }}
        onHudSync={setHud}
        onSelectedScreenPos={setSelectedScreenPos}
        onOutcome={handleOutcome}
        onAchievementsUnlocked={handleAchievementsUnlocked}
        syncVersion={syncVersion}
      />

      {phase === 'title' && (
        <TitleScreen
          save={save}
          selectedLevelId={selectedLevelId}
          onSelectLevel={setSelectedLevelId}
          onCommanderNameChange={handleCommanderNameChange}
          onStartGame={startLevel}
          onOpenLeaderboard={() => setModalOpen('leaderboard')}
          onOpenAchievements={() => setModalOpen('achievements')}
          onOpenEncyclopedia={() => setModalOpen('encyclopedia')}
          onToggleMute={handleToggleMute}
        />
      )}

      {(phase === 'playing' || phase === 'paused') && (
        <GameHud
          hud={hud}
          level={currentLevel}
          simSpeed={simSpeed}
          muted={save.muted}
          selectedShopTower={selectedShopTower}
          selectedTower={selectedTower}
          selectedScreenPos={selectedScreenPos}
          toastAchievementIds={toastAchievementIds}
          onToggleSpeed={() => setSimSpeed((s) => (s === 1 ? 2 : 1))}
          onToggleMute={handleToggleMute}
          onPause={() => setPhase((p) => (p === 'paused' ? 'playing' : 'paused'))}
          onOpenEncyclopedia={() => setModalOpen('encyclopedia')}
          onOpenLeaderboard={() => setModalOpen('leaderboard')}
          onOpenAchievements={() => setModalOpen('achievements')}
          onSelectShopTower={(typeId) => {
            setSelectedTowerUid(null);
            setSelectedPadId(null);
            setSelectedScreenPos(null);
            setSelectedShopTower((cur) => (cur === typeId ? null : typeId));
          }}
          onBuildOnSelectedPad={handleBuildOnSelectedPad}
          onStartWave={handleStartWave}
          onUpgradeTower={handleUpgradeTower}
          onSellTower={handleSellTower}
          onChangeTargeting={handleChangeTargeting}
          onClearSelection={() => {
            setSelectedTowerUid(null);
            setSelectedPadId(null);
            setSelectedScreenPos(null);
          }}
        />
      )}

      {phase === 'paused' && modalOpen === 'none' && (
        <PauseModal
          levelName={`${currentLevel.id}. ${currentLevel.name}`}
          onResume={() => setPhase('playing')}
          onRestart={() => startLevel(currentLevel.id)}
          onExitToTitle={() => {
            setPhase('title');
            setSelectedTowerUid(null);
            setSelectedPadId(null);
          }}
        />
      )}

      {(phase === 'victory' || phase === 'defeat') && frozenOutcome && modalOpen === 'none' && (
        <OutcomeModal
          victory={frozenOutcome.victory}
          levelId={frozenOutcome.levelId}
          levelName={frozenOutcome.levelName}
          score={frozenOutcome.score}
          bestScore={frozenOutcome.bestScore}
          wavesCleared={frozenOutcome.wavesCleared}
          totalWaves={frozenOutcome.totalWaves}
          kills={frozenOutcome.kills}
          livesRemaining={frozenOutcome.livesRemaining}
          maxLives={frozenOutcome.maxLives}
          unlockedInRun={frozenOutcome.unlockedInRun}
          onReplay={() => startLevel(frozenOutcome.levelId)}
          onNextLevel={() => startLevel(Math.min(LEVELS.length, frozenOutcome.levelId + 1))}
          onOpenLeaderboard={() => setModalOpen('leaderboard')}
          onExitToTitle={() => {
            setPhase('title');
            setFrozenOutcome(null);
          }}
        />
      )}

      {modalOpen === 'encyclopedia' && (
        <EncyclopediaModal onClose={() => setModalOpen('none')} />
      )}

      {modalOpen === 'achievements' && (
        <AchievementsModal save={save} onClose={() => setModalOpen('none')} />
      )}

      {modalOpen === 'leaderboard' && (
        <LeaderboardModal
          save={save}
          onResetProgress={() => {
            const fresh = resetProgress();
            setSave(fresh);
            setSelectedLevelId(1);
          }}
          onClose={() => setModalOpen('none')}
        />
      )}
    </main>
  );
}
