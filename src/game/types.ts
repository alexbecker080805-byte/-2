export type GamePhase = 'title' | 'playing' | 'paused' | 'victory' | 'defeat';

export type TowerTypeId = 'crossbow' | 'mortar' | 'frost' | 'tesla' | 'rail';

export type EnemyTypeId =
  | 'scout'
  | 'footman'
  | 'ironclad'
  | 'shaman'
  | 'drake'
  | 'boss_colossus'
  | 'boss_overlord';

export type TargetingMode = 'first' | 'strongest' | 'closest';

export type TargetDomain = 'ground' | 'air' | 'both';

export interface Vec2 {
  x: number;
  z: number;
}

export interface TowerTierStats {
  damage: number;
  range: number;
  fireRate: number; // shots per second
  splashRadius?: number;
  slowFactor?: number; // 0..1 remaining speed multiplier (e.g. 0.55 means 45% slow)
  slowDuration?: number;
  chainCount?: number;
  armorPierce?: number; // 0..1 fraction of armor ignored
  upgradeCost: number; // cost to upgrade TO this tier (or build cost for tier 1)
}

export interface TowerEffectiveCounter {
  enemyId: EnemyTypeId;
  reason: string;
}

export interface TowerDefinition {
  id: TowerTypeId;
  hotkey: string;
  name: string;
  role: string;
  description: string;
  accentColor: string;
  targetDomain: TargetDomain;
  projectileType: 'bolt' | 'shell' | 'frost' | 'lightning' | 'beam';
  bestAgainst: TowerEffectiveCounter[];
  tiers: [TowerTierStats, TowerTierStats, TowerTierStats];
}

export interface EnemyDefinition {
  id: EnemyTypeId;
  name: string;
  isBoss: boolean;
  isFlying?: boolean;
  maxHp: number;
  speed: number; // world units per second
  armor: number; // flat damage reduction before pierce
  bounty: number;
  lifeDamage: number;
  scoreValue: number;
  regenPerSec?: number;
  shieldPulseCooldown?: number;
  auraSpeedBoost?: number;
  scale: number;
  color: string;
}

export interface WaveGroup {
  enemyId: EnemyTypeId;
  count: number;
  interval: number; // seconds between spawns
  delayAfter?: number; // pause before next group in same wave
}

export interface WaveDefinition {
  name: string;
  isBossWave?: boolean;
  bonusGold: number;
  groups: WaveGroup[];
}

export type BiomeId = 'highland' | 'obsidian';

export interface BuildPad {
  id: string;
  x: number;
  z: number;
}

export interface LevelDefinition {
  id: number;
  name: string;
  subtitle: string;
  biome: BiomeId;
  startingGold: number;
  startingLives: number;
  hasBoss: boolean;
  bossName?: string;
  waypoints: Vec2[];
  buildPads: BuildPad[];
  waves: WaveDefinition[];
}

export interface PlacedTower {
  uid: string;
  padId: string;
  typeId: TowerTypeId;
  tier: 1 | 2 | 3;
  x: number;
  z: number;
  totalInvested: number;
  cooldown: number;
  targeting: TargetingMode;
  aimAngle: number;
  kills: number;
  damageDealt: number;
  recoilTimer: number;
  buildAnim: number;
}

export interface ActiveEnemy {
  uid: string;
  typeId: EnemyTypeId;
  name: string;
  isBoss: boolean;
  x: number;
  y: number;
  z: number;
  hp: number;
  maxHp: number;
  baseSpeed: number;
  armor: number;
  bounty: number;
  lifeDamage: number;
  scoreValue: number;
  waypointIndex: number;
  distanceTraveled: number;
  slowTimer: number;
  slowFactor: number;
  hitFlashTimer: number;
  shieldTimer: number;
  shieldActiveTimer: number;
  regenPerSec: number;
  auraSpeedBoost: number;
  facingAngle: number;
  walkPhase: number;
  dead: boolean;
  deathTimer: number;
  reachedGoal: boolean;
}

export interface ActiveProjectile {
  uid: string;
  type: 'bolt' | 'shell' | 'frost' | 'lightning' | 'beam';
  fromX: number;
  fromY: number;
  fromZ: number;
  x: number;
  y: number;
  z: number;
  targetUid: string;
  targetX: number;
  targetY: number;
  targetZ: number;
  speed: number;
  damage: number;
  armorPierce: number;
  splashRadius: number;
  slowFactor: number;
  slowDuration: number;
  chainCount: number;
  sourceTowerUid: string;
  progress: number;
  arcHeight: number;
  ttl: number;
  color: string;
}

export interface VisualEffectEvent {
  type:
    | 'muzzle'
    | 'hit'
    | 'explosion'
    | 'lightning'
    | 'beam'
    | 'kill'
    | 'boss_spawn'
    | 'boss_shield'
    | 'tower_build'
    | 'tower_upgrade'
    | 'leak';
  x: number;
  y: number;
  z: number;
  toX?: number;
  toY?: number;
  toZ?: number;
  color: string;
  radius?: number;
  heavy?: boolean;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  category: 'combat' | 'economy' | 'mastery' | 'boss';
  points: number;
}

export interface RunStats {
  towersBuilt: number;
  towersUpgraded: number;
  towersSold: number;
  enemiesKilled: number;
  bossesKilled: number;
  goldEarned: number;
  damageDealt: number;
  perfectWaves: number;
  livesLostInCurrentWave: number;
}

export interface LeaderboardEntry {
  id: string;
  commander: string;
  score: number;
  levelReached: number;
  wavesCleared: number;
  bossesDefeated: number;
  dateIso: string;
  isPlayer: boolean;
}

export interface SaveProgress {
  commanderName: string;
  highestUnlockedLevel: number;
  levelStars: Record<number, number>; // 1..3 stars per level
  levelBestScores: Record<number, number>;
  totalScore: number;
  totalKills: number;
  totalBossesKilled: number;
  unlockedAchievements: string[];
  leaderboard: LeaderboardEntry[];
  muted: boolean;
}

export interface SimulationState {
  level: LevelDefinition;
  gold: number;
  lives: number;
  maxLives: number;
  score: number;
  waveIndex: number; // 0-based current/next wave
  waveActive: boolean;
  wavePrepTimer: number;
  spawnQueue: Array<{ enemyId: EnemyTypeId; waitBefore: number }>;
  spawnTimer: number;
  towers: PlacedTower[];
  enemies: ActiveEnemy[];
  projectiles: ActiveProjectile[];
  effects: VisualEffectEvent[];
  stats: RunStats;
  outcome: 'ongoing' | 'victory' | 'defeat';
  elapsedSeconds: number;
  hitstopTimer: number;
  cameraTrauma: number;
  nextUid: number;
  newlyUnlockedAchievements: string[];
}
