import { ACHIEVEMENTS, SEED_LEADERBOARD } from './data';
import type { LeaderboardEntry, SaveProgress } from './types';

const STORAGE_KEY = 'bastion_frontier_save_v1';

export function createDefaultSave(): SaveProgress {
  return {
    commanderName: 'Командир',
    highestUnlockedLevel: 1,
    levelStars: {},
    levelBestScores: {},
    totalScore: 0,
    totalKills: 0,
    totalBossesKilled: 0,
    unlockedAchievements: [],
    leaderboard: [...SEED_LEADERBOARD],
    muted: false,
  };
}

export function loadProgress(): SaveProgress {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createDefaultSave();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveProgress>;
    const defaults = createDefaultSave();
    return {
      commanderName:
        typeof parsed.commanderName === 'string' && parsed.commanderName.trim().length > 0
          ? parsed.commanderName.slice(0, 24)
          : defaults.commanderName,
      highestUnlockedLevel:
        typeof parsed.highestUnlockedLevel === 'number' && parsed.highestUnlockedLevel >= 1
          ? Math.min(10, Math.floor(parsed.highestUnlockedLevel))
          : 1,
      levelStars: parsed.levelStars && typeof parsed.levelStars === 'object' ? parsed.levelStars : {},
      levelBestScores:
        parsed.levelBestScores && typeof parsed.levelBestScores === 'object'
          ? parsed.levelBestScores
          : {},
      totalScore: typeof parsed.totalScore === 'number' ? parsed.totalScore : 0,
      totalKills: typeof parsed.totalKills === 'number' ? parsed.totalKills : 0,
      totalBossesKilled: typeof parsed.totalBossesKilled === 'number' ? parsed.totalBossesKilled : 0,
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
        ? parsed.unlockedAchievements.filter((id) => ACHIEVEMENTS.some((a) => a.id === id))
        : [],
      leaderboard:
        Array.isArray(parsed.leaderboard) && parsed.leaderboard.length > 0
          ? parsed.leaderboard
          : [...SEED_LEADERBOARD],
      muted: Boolean(parsed.muted),
    };
  } catch {
    return createDefaultSave();
  }
}

export function saveProgress(progress: SaveProgress): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function recordRunResult(
  current: SaveProgress,
  params: {
    levelId: number;
    victory: boolean;
    score: number;
    livesRemaining: number;
    maxLives: number;
    wavesCleared: number;
    kills: number;
    bossesKilled: number;
    unlockedInRun: string[];
  },
): SaveProgress {
  const stars = params.victory
    ? params.livesRemaining >= params.maxLives
      ? 3
      : params.livesRemaining >= Math.ceil(params.maxLives * 0.6)
        ? 2
        : 1
    : 0;

  const nextLevelStars = { ...current.levelStars };
  if (stars > (nextLevelStars[params.levelId] ?? 0)) {
    nextLevelStars[params.levelId] = stars;
  }

  const nextBestScores = { ...current.levelBestScores };
  if (params.score > (nextBestScores[params.levelId] ?? 0)) {
    nextBestScores[params.levelId] = params.score;
  }

  const highestUnlockedLevel = params.victory
    ? Math.min(10, Math.max(current.highestUnlockedLevel, params.levelId + 1))
    : current.highestUnlockedLevel;

  const mergedAchievements = Array.from(
    new Set([...current.unlockedAchievements, ...params.unlockedInRun]),
  );

  const newEntry: LeaderboardEntry = {
    id: `run_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    commander: current.commanderName || 'Командир',
    score: params.score,
    levelReached: params.levelId,
    wavesCleared: params.wavesCleared,
    bossesDefeated: params.bossesKilled,
    dateIso: new Date().toISOString().slice(0, 10),
    isPlayer: true,
  };

  const leaderboard = [...current.leaderboard, newEntry]
    .sort((a, b) => b.score - a.score)
    .slice(0, 15);

  const next: SaveProgress = {
    ...current,
    highestUnlockedLevel,
    levelStars: nextLevelStars,
    levelBestScores: nextBestScores,
    totalScore: current.totalScore + params.score,
    totalKills: current.totalKills + params.kills,
    totalBossesKilled: current.totalBossesKilled + params.bossesKilled,
    unlockedAchievements: mergedAchievements,
    leaderboard,
  };

  saveProgress(next);
  return next;
}

export function resetProgress(): SaveProgress {
  const fresh = createDefaultSave();
  saveProgress(fresh);
  return fresh;
}
