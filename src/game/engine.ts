import { ENEMIES, TOWERS } from './data';
import type {
  ActiveEnemy,
  ActiveProjectile,
  EnemyTypeId,
  LevelDefinition,
  PlacedTower,
  SimulationState,
  TargetingMode,
  TowerTypeId,
  Vec2,
} from './types';

export function createSimulation(
  level: LevelDefinition,
  alreadyUnlockedAchievements: string[] = [],
): SimulationState {
  return {
    level,
    gold: level.startingGold,
    lives: level.startingLives,
    maxLives: level.startingLives,
    score: 0,
    waveIndex: 0,
    waveActive: false,
    wavePrepTimer: 0,
    spawnQueue: [],
    spawnTimer: 0,
    towers: [],
    enemies: [],
    projectiles: [],
    effects: [],
    stats: {
      towersBuilt: 0,
      towersUpgraded: 0,
      towersSold: 0,
      enemiesKilled: 0,
      bossesKilled: 0,
      goldEarned: 0,
      damageDealt: 0,
      perfectWaves: 0,
      livesLostInCurrentWave: 0,
    },
    outcome: 'ongoing',
    elapsedSeconds: 0,
    hitstopTimer: 0,
    cameraTrauma: 0,
    nextUid: 1,
    newlyUnlockedAchievements: [...alreadyUnlockedAchievements],
  };
}

function nextId(state: SimulationState, prefix: string): string {
  const id = `${prefix}_${state.nextUid}`;
  state.nextUid += 1;
  return id;
}

export function getTowerStats(tower: PlacedTower) {
  return TOWERS[tower.typeId].tiers[tower.tier - 1];
}

export function getUpgradeCost(tower: PlacedTower): number | null {
  if (tower.tier === 1) return TOWERS[tower.typeId].tiers[1].upgradeCost;
  if (tower.tier === 2) return TOWERS[tower.typeId].tiers[2].upgradeCost;
  return null;
}

export function getSellValue(tower: PlacedTower): number {
  return Math.round(tower.totalInvested * 0.7);
}

export function canBuildTower(
  state: SimulationState,
  padId: string,
  typeId: TowerTypeId,
): { ok: boolean; reason?: string } {
  if (state.outcome !== 'ongoing') return { ok: false, reason: 'Бой завершён' };
  const pad = state.level.buildPads.find((p) => p.id === padId);
  if (!pad) return { ok: false, reason: 'Площадка не найдена' };
  if (state.towers.some((t) => t.padId === padId)) {
    return { ok: false, reason: 'Площадка уже занята' };
  }
  const cost = TOWERS[typeId].tiers[0].upgradeCost;
  if (state.gold < cost) {
    return { ok: false, reason: 'Недостаточно золота' };
  }
  return { ok: true };
}

export function buildTower(
  state: SimulationState,
  padId: string,
  typeId: TowerTypeId,
): PlacedTower | null {
  const check = canBuildTower(state, padId, typeId);
  if (!check.ok) return null;

  const pad = state.level.buildPads.find((p) => p.id === padId)!;
  const cost = TOWERS[typeId].tiers[0].upgradeCost;
  state.gold -= cost;

  const tower: PlacedTower = {
    uid: nextId(state, 'twr'),
    padId,
    typeId,
    tier: 1,
    x: pad.x,
    z: pad.z,
    totalInvested: cost,
    cooldown: 0.15,
    targeting: 'first',
    aimAngle: 0,
    kills: 0,
    damageDealt: 0,
    recoilTimer: 0,
    buildAnim: 1.0,
  };

  state.towers.push(tower);
  state.stats.towersBuilt += 1;
  state.effects.push({
    type: 'tower_build',
    x: pad.x,
    y: 0.2,
    z: pad.z,
    color: TOWERS[typeId].accentColor,
  });
  return tower;
}

export function upgradeTower(state: SimulationState, towerUid: string): boolean {
  if (state.outcome !== 'ongoing') return false;
  const tower = state.towers.find((t) => t.uid === towerUid);
  if (!tower || tower.tier >= 3) return false;

  const cost = getUpgradeCost(tower);
  if (cost === null || state.gold < cost) return false;

  state.gold -= cost;
  tower.tier = (tower.tier + 1) as 2 | 3;
  tower.totalInvested += cost;
  tower.buildAnim = 1.0;
  state.stats.towersUpgraded += 1;

  state.effects.push({
    type: 'tower_upgrade',
    x: tower.x,
    y: 1.2,
    z: tower.z,
    color: TOWERS[tower.typeId].accentColor,
  });
  return true;
}

export function sellTower(state: SimulationState, towerUid: string): number {
  const idx = state.towers.findIndex((t) => t.uid === towerUid);
  if (idx === -1) return 0;
  const [tower] = state.towers.splice(idx, 1);
  const refund = getSellValue(tower);
  state.gold += refund;
  state.stats.towersSold += 1;
  return refund;
}

export function setTowerTargeting(
  state: SimulationState,
  towerUid: string,
  targeting: TargetingMode,
): void {
  const tower = state.towers.find((t) => t.uid === towerUid);
  if (tower) {
    tower.targeting = targeting;
  }
}

export function startNextWave(state: SimulationState): boolean {
  if (state.outcome !== 'ongoing') return false;
  if (state.waveActive) return false;
  if (state.waveIndex >= state.level.waves.length) return false;

  const waveDef = state.level.waves[state.waveIndex];
  const queue: Array<{ enemyId: EnemyTypeId; waitBefore: number }> = [];

  waveDef.groups.forEach((group, gIdx) => {
    for (let i = 0; i < group.count; i++) {
      const waitBefore = i === 0 ? (gIdx === 0 ? 0.1 : 0.4) : group.interval;
      queue.push({ enemyId: group.enemyId, waitBefore });
    }
    if (group.delayAfter && gIdx < waveDef.groups.length - 1) {
      // Attach extra pause to next group's first spawn handled via waitBefore
      const nextIdx = queue.length;
      // We'll inject into a marker by extending next item wait after pushing
      void nextIdx;
    }
  });

  // Recompute exact waitBefore including delayAfter between groups
  const exactQueue: Array<{ enemyId: EnemyTypeId; waitBefore: number }> = [];
  waveDef.groups.forEach((group, gIdx) => {
    const prevGroupDelay = gIdx > 0 ? waveDef.groups[gIdx - 1].delayAfter ?? 0.6 : 0;
    for (let i = 0; i < group.count; i++) {
      const waitBefore = i === 0 ? (gIdx === 0 ? 0.05 : prevGroupDelay) : group.interval;
      exactQueue.push({ enemyId: group.enemyId, waitBefore });
    }
  });

  state.spawnQueue = exactQueue;
  state.spawnTimer = exactQueue[0]?.waitBefore ?? 0;
  state.waveActive = true;
  state.stats.livesLostInCurrentWave = 0;
  return true;
}

function spawnEnemy(state: SimulationState, enemyId: EnemyTypeId): ActiveEnemy {
  const def = ENEMIES[enemyId];
  const start = state.level.waypoints[0];
  const next = state.level.waypoints[1] ?? start;
  const facing = Math.atan2(next.x - start.x, next.z - start.z);

  const enemy: ActiveEnemy = {
    uid: nextId(state, 'enm'),
    typeId: enemyId,
    name: def.name,
    isBoss: def.isBoss,
    x: start.x,
    y: enemyId === 'drake' ? 0.9 : 0,
    z: start.z,
    hp: def.maxHp,
    maxHp: def.maxHp,
    baseSpeed: def.speed,
    armor: def.armor,
    bounty: def.bounty,
    lifeDamage: def.lifeDamage,
    scoreValue: def.scoreValue,
    waypointIndex: 1,
    distanceTraveled: 0,
    slowTimer: 0,
    slowFactor: 1,
    hitFlashTimer: 0,
    shieldTimer: def.shieldPulseCooldown ?? 0,
    shieldActiveTimer: 0,
    regenPerSec: def.regenPerSec ?? 0,
    auraSpeedBoost: def.auraSpeedBoost ?? 1,
    facingAngle: facing,
    walkPhase: 0,
    dead: false,
    deathTimer: 0,
    reachedGoal: false,
  };

  state.enemies.push(enemy);
  if (def.isBoss) {
    state.effects.push({
      type: 'boss_spawn',
      x: start.x,
      y: 1.5,
      z: start.z,
      color: def.color,
      heavy: true,
    });
    state.cameraTrauma = Math.min(1, state.cameraTrauma + 0.55);
  }
  return enemy;
}

function applyDamageToEnemy(
  state: SimulationState,
  enemy: ActiveEnemy,
  rawDamage: number,
  armorPierce: number,
  sourceTowerUid: string,
): void {
  if (enemy.dead || enemy.reachedGoal) return;

  const effectiveArmor = enemy.armor * (1 - Math.min(1, Math.max(0, armorPierce)));
  let finalDamage = Math.max(2, rawDamage - effectiveArmor);
  if (enemy.shieldActiveTimer > 0) {
    finalDamage *= 0.45;
  }

  enemy.hp -= finalDamage;
  enemy.hitFlashTimer = 0.08;
  state.stats.damageDealt += finalDamage;

  const tower = state.towers.find((t) => t.uid === sourceTowerUid);
  if (tower) {
    tower.damageDealt += finalDamage;
  }

  if (enemy.hp <= 0) {
    enemy.hp = 0;
    enemy.dead = true;
    enemy.deathTimer = enemy.isBoss ? 0.65 : 0.35;
    state.gold += enemy.bounty;
    state.score += enemy.scoreValue;
    state.stats.goldEarned += enemy.bounty;
    state.stats.enemiesKilled += 1;
    if (enemy.isBoss) {
      state.stats.bossesKilled += 1;
      state.hitstopTimer = Math.max(state.hitstopTimer, 0.07);
      state.cameraTrauma = Math.min(1, state.cameraTrauma + 0.75);
    } else {
      state.hitstopTimer = Math.max(state.hitstopTimer, 0.015);
    }
    if (tower) {
      tower.kills += 1;
    }
    state.effects.push({
      type: 'kill',
      x: enemy.x,
      y: enemy.y + 0.6,
      z: enemy.z,
      color: ENEMIES[enemy.typeId].color,
      heavy: enemy.isBoss,
    });
  }
}

function canHitDomain(domain: 'ground' | 'air' | 'both', isFlying?: boolean): boolean {
  if (domain === 'both') return true;
  return domain === 'air' ? Boolean(isFlying) : !isFlying;
}

function selectTarget(
  tower: PlacedTower,
  enemies: ActiveEnemy[],
  range: number,
): ActiveEnemy | null {
  const domain = TOWERS[tower.typeId].targetDomain;
  const rangeSq = range * range;
  let best: ActiveEnemy | null = null;
  let bestScore = -Infinity;

  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (e.dead || e.reachedGoal) continue;
    if (!canHitDomain(domain, ENEMIES[e.typeId].isFlying)) continue;
    const dx = e.x - tower.x;
    const dz = e.z - tower.z;
    const distSq = dx * dx + dz * dz;
    if (distSq > rangeSq) continue;

    let score = 0;
    if (tower.targeting === 'first') {
      score = e.distanceTraveled + (e.isBoss ? 5 : 0);
    } else if (tower.targeting === 'strongest') {
      score = e.hp * 10 + e.distanceTraveled;
    } else {
      score = -distSq;
    }

    if (score > bestScore) {
      bestScore = score;
      best = e;
    }
  }
  return best;
}

export function stepSimulation(
  state: SimulationState,
  rawDt: number,
  persistedTotals: { totalKills: number; totalBossesKilled: number; unlockedIds: string[] } = {
    totalKills: 0,
    totalBossesKilled: 0,
    unlockedIds: [],
  },
): string[] {
  if (state.outcome !== 'ongoing') return [];

  const dt = Math.min(rawDt, 0.05);
  state.elapsedSeconds += dt;
  state.cameraTrauma = Math.max(0, state.cameraTrauma - dt * 1.4);

  // Hitstop pauses sim physics briefly on heavy kills while visual flash/trauma still decay
  if (state.hitstopTimer > 0) {
    state.hitstopTimer = Math.max(0, state.hitstopTimer - dt);
    return [];
  }

  // 1. Spawn queue processing
  if (state.waveActive && state.spawnQueue.length > 0) {
    state.spawnTimer -= dt;
    while (state.spawnQueue.length > 0 && state.spawnTimer <= 0) {
      const nextItem = state.spawnQueue.shift()!;
      spawnEnemy(state, nextItem.enemyId);
      if (state.spawnQueue.length > 0) {
        state.spawnTimer += state.spawnQueue[0].waitBefore;
      }
    }
  }

  // Check if any boss aura speeds up nearby allies
  let bossAuraSource: ActiveEnemy | null = null;
  for (let i = 0; i < state.enemies.length; i++) {
    const e = state.enemies[i];
    if (!e.dead && !e.reachedGoal && e.auraSpeedBoost > 1) {
      bossAuraSource = e;
      break;
    }
  }

  // 2. Update enemies
  const waypoints = state.level.waypoints;
  for (let i = state.enemies.length - 1; i >= 0; i--) {
    const e = state.enemies[i];
    if (e.hitFlashTimer > 0) {
      e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
    }

    if (e.dead) {
      e.deathTimer -= dt;
      if (e.deathTimer <= 0) {
        state.enemies.splice(i, 1);
      }
      continue;
    }

    if (e.slowTimer > 0) {
      e.slowTimer = Math.max(0, e.slowTimer - dt);
      if (e.slowTimer <= 0) {
        e.slowFactor = 1;
      }
    }

    if (e.regenPerSec > 0 && e.hp < e.maxHp) {
      e.hp = Math.min(e.maxHp, e.hp + e.regenPerSec * dt);
    }

    // Boss shield pulse telegraph & activation
    if (e.isBoss) {
      const def = ENEMIES[e.typeId];
      if (def.shieldPulseCooldown) {
        if (e.shieldActiveTimer > 0) {
          e.shieldActiveTimer = Math.max(0, e.shieldActiveTimer - dt);
        } else {
          e.shieldTimer -= dt;
          if (e.shieldTimer <= 0) {
            e.shieldActiveTimer = 2.6;
            e.shieldTimer = def.shieldPulseCooldown;
            state.effects.push({
              type: 'boss_shield',
              x: e.x,
              y: 1.2,
              z: e.z,
              color: '#5ec8ff',
              radius: 2.2,
            });
          }
        }
      }
    }

    let speedMult = e.slowFactor;
    if (bossAuraSource && bossAuraSource.uid !== e.uid) {
      const dx = e.x - bossAuraSource.x;
      const dz = e.z - bossAuraSource.z;
      if (dx * dx + dz * dz <= 36) {
        speedMult *= bossAuraSource.auraSpeedBoost;
      }
    }

    let remainingMove = e.baseSpeed * speedMult * dt;
    e.walkPhase += remainingMove * 2.4;

    while (remainingMove > 0 && e.waypointIndex < waypoints.length) {
      const target = waypoints[e.waypointIndex];
      const dx = target.x - e.x;
      const dz = target.z - e.z;
      const dist = Math.hypot(dx, dz);

      if (dist <= 0.001) {
        e.waypointIndex += 1;
        continue;
      }

      e.facingAngle = Math.atan2(dx, dz);

      if (dist <= remainingMove) {
        e.x = target.x;
        e.z = target.z;
        e.distanceTraveled += dist;
        remainingMove -= dist;
        e.waypointIndex += 1;
      } else {
        const inv = remainingMove / dist;
        e.x += dx * inv;
        e.z += dz * inv;
        e.distanceTraveled += remainingMove;
        remainingMove = 0;
      }
    }

    if (e.waypointIndex >= waypoints.length) {
      e.reachedGoal = true;
      state.lives = Math.max(0, state.lives - e.lifeDamage);
      state.stats.livesLostInCurrentWave += e.lifeDamage;
      state.cameraTrauma = Math.min(1, state.cameraTrauma + 0.45);
      state.effects.push({
        type: 'leak',
        x: e.x,
        y: 1.0,
        z: e.z,
        color: '#ef4444',
        heavy: true,
      });
      state.enemies.splice(i, 1);

      if (state.lives <= 0) {
        state.outcome = 'defeat';
        state.waveActive = false;
        return evaluateAchievements(state, persistedTotals);
      }
    }
  }

  // 3. Update towers & acquire targets
  for (let i = 0; i < state.towers.length; i++) {
    const tower = state.towers[i];
    if (tower.buildAnim > 0) {
      tower.buildAnim = Math.max(0, tower.buildAnim - dt * 3.5);
    }
    if (tower.recoilTimer > 0) {
      tower.recoilTimer = Math.max(0, tower.recoilTimer - dt);
    }
    if (tower.cooldown > 0) {
      tower.cooldown = Math.max(0, tower.cooldown - dt);
    }

    const stats = getTowerStats(tower);
    const target = selectTarget(tower, state.enemies, stats.range);
    if (!target) continue;

    // Smoothly turn turret toward target
    const desiredAngle = Math.atan2(target.x - tower.x, target.z - tower.z);
    let diff = desiredAngle - tower.aimAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    tower.aimAngle += diff * Math.min(1, dt * 12);

    if (tower.cooldown <= 0) {
      tower.cooldown = 1 / stats.fireRate;
      tower.recoilTimer = 0.16;
      const def = TOWERS[tower.typeId];
      const muzzleY = 1.65 + (tower.tier - 1) * 0.28;

      state.effects.push({
        type: 'muzzle',
        x: tower.x,
        y: muzzleY,
        z: tower.z,
        color: def.accentColor,
      });

      if (def.projectileType === 'lightning') {
        // Instant chain lightning hits up to chainCount enemies
        const hitUids = new Set<string>();
        let currentTarget: ActiveEnemy | null = target;
        let prevX = tower.x;
        let prevY = muzzleY + 0.35;
        let prevZ = tower.z;
        const maxChains = stats.chainCount ?? 3;

        for (let c = 0; c < maxChains && currentTarget; c++) {
          hitUids.add(currentTarget.uid);
          const damageMult = Math.pow(0.82, c);
          state.effects.push({
            type: 'lightning',
            x: prevX,
            y: prevY,
            z: prevZ,
            toX: currentTarget.x,
            toY: currentTarget.y + 0.65,
            toZ: currentTarget.z,
            color: def.accentColor,
          });
          applyDamageToEnemy(
            state,
            currentTarget,
            stats.damage * damageMult,
            stats.armorPierce ?? 0,
            tower.uid,
          );

          prevX = currentTarget.x;
          prevY = currentTarget.y + 0.65;
          prevZ = currentTarget.z;

          // Find next closest unhit enemy within 4.2 units
          let nextTarget: ActiveEnemy | null = null;
          let bestDistSq = 4.2 * 4.2;
          for (let k = 0; k < state.enemies.length; k++) {
            const cand = state.enemies[k];
            if (cand.dead || cand.reachedGoal || hitUids.has(cand.uid)) continue;
            if (!canHitDomain(def.targetDomain, ENEMIES[cand.typeId].isFlying)) continue;
            const dSq = (cand.x - prevX) ** 2 + (cand.z - prevZ) ** 2;
            if (dSq < bestDistSq) {
              bestDistSq = dSq;
              nextTarget = cand;
            }
          }
          currentTarget = nextTarget;
        }
      } else if (def.projectileType === 'beam') {
        state.effects.push({
          type: 'beam',
          x: tower.x,
          y: muzzleY + 0.25,
          z: tower.z,
          toX: target.x,
          toY: target.y + 0.65,
          toZ: target.z,
          color: def.accentColor,
        });
        applyDamageToEnemy(state, target, stats.damage, stats.armorPierce ?? 1, tower.uid);
      } else {
        const speed =
          def.projectileType === 'shell' ? 9.5 : def.projectileType === 'frost' ? 13.0 : 17.5;
        state.projectiles.push({
          uid: nextId(state, 'prj'),
          type: def.projectileType,
          fromX: tower.x,
          fromY: muzzleY,
          fromZ: tower.z,
          x: tower.x,
          y: muzzleY,
          z: tower.z,
          targetUid: target.uid,
          targetX: target.x,
          targetY: target.y + 0.55,
          targetZ: target.z,
          speed,
          damage: stats.damage,
          armorPierce: stats.armorPierce ?? 0,
          splashRadius: stats.splashRadius ?? 0,
          slowFactor: stats.slowFactor ?? 1,
          slowDuration: stats.slowDuration ?? 0,
          chainCount: 0,
          sourceTowerUid: tower.uid,
          progress: 0,
          arcHeight: def.projectileType === 'shell' ? 2.6 : 0.25,
          ttl: 2.5,
          color: def.accentColor,
        });
      }
    }
  }

  // 4. Update projectiles
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const p = state.projectiles[i];
    p.ttl -= dt;

    const liveTarget = state.enemies.find((e) => e.uid === p.targetUid && !e.dead);
    if (liveTarget && p.type !== 'shell') {
      p.targetX = liveTarget.x;
      p.targetY = liveTarget.y + 0.55;
      p.targetZ = liveTarget.z;
    }

    const totalDist = Math.max(0.4, Math.hypot(p.targetX - p.fromX, p.targetZ - p.fromZ));
    p.progress = Math.min(1, p.progress + (p.speed * dt) / totalDist);

    const t = p.progress;
    p.x = p.fromX + (p.targetX - p.fromX) * t;
    p.z = p.fromZ + (p.targetZ - p.fromZ) * t;
    p.y = p.fromY + (p.targetY - p.fromY) * t + Math.sin(t * Math.PI) * p.arcHeight;

    if (p.progress >= 1 || p.ttl <= 0) {
      if (p.splashRadius > 0) {
        const srcTower = state.towers.find((t) => t.uid === p.sourceTowerUid);
        const srcDomain = srcTower ? TOWERS[srcTower.typeId].targetDomain : 'ground';
        const rSq = p.splashRadius * p.splashRadius;
        for (let k = 0; k < state.enemies.length; k++) {
          const e = state.enemies[k];
          if (e.dead || e.reachedGoal) continue;
          if (!canHitDomain(srcDomain, ENEMIES[e.typeId].isFlying)) continue;
          const dx = e.x - p.targetX;
          const dz = e.z - p.targetZ;
          const distSq = dx * dx + dz * dz;
          if (distSq <= rSq) {
            const falloff = 1 - Math.sqrt(distSq) / (p.splashRadius * 1.6);
            applyDamageToEnemy(
              state,
              e,
              p.damage * Math.max(0.45, falloff),
              p.armorPierce,
              p.sourceTowerUid,
            );
          }
        }
        state.effects.push({
          type: 'explosion',
          x: p.targetX,
          y: 0.4,
          z: p.targetZ,
          color: p.color,
          radius: p.splashRadius,
          heavy: true,
        });
      } else if (liveTarget) {
        if (p.slowDuration > 0 && p.slowFactor < 1) {
          liveTarget.slowFactor = Math.min(liveTarget.slowFactor, p.slowFactor);
          liveTarget.slowTimer = Math.max(liveTarget.slowTimer, p.slowDuration);
        }
        applyDamageToEnemy(state, liveTarget, p.damage, p.armorPierce, p.sourceTowerUid);
        state.effects.push({
          type: 'hit',
          x: p.targetX,
          y: p.targetY,
          z: p.targetZ,
          color: p.color,
        });
      }
      state.projectiles.splice(i, 1);
    }
  }

  // 5. Wave completion & Victory check
  if (state.waveActive && state.spawnQueue.length === 0 && state.enemies.length === 0) {
    const clearedWave = state.level.waves[state.waveIndex];
    state.waveActive = false;
    state.gold += clearedWave.bonusGold;
    state.score += clearedWave.bonusGold * 3;
    state.stats.goldEarned += clearedWave.bonusGold;

    if (state.stats.livesLostInCurrentWave === 0) {
      state.stats.perfectWaves += 1;
    }

    state.waveIndex += 1;
    if (state.waveIndex >= state.level.waves.length) {
      state.score += state.lives * 50 + state.gold;
      state.outcome = 'victory';
    }
  }

  return evaluateAchievements(state, persistedTotals);
}

export function evaluateAchievements(
  state: SimulationState,
  persistedTotals: { totalKills: number; totalBossesKilled: number; unlockedIds: string[] },
): string[] {
  const already = new Set([...persistedTotals.unlockedIds, ...state.newlyUnlockedAchievements]);
  const unlockedNow: string[] = [];

  const grant = (id: string) => {
    if (!already.has(id)) {
      already.add(id);
      state.newlyUnlockedAchievements.push(id);
      unlockedNow.push(id);
    }
  };

  if (state.stats.towersBuilt >= 1) grant('first_tower');
  if (state.stats.towersBuilt >= 10) grant('architect');
  if (state.stats.towersUpgraded >= 1) grant('first_upgrade');
  if (state.towers.some((t) => t.tier >= 3)) grant('grand_citadel');
  if (state.stats.enemiesKilled >= 25) grant('first_blood');
  if (persistedTotals.totalKills + state.stats.enemiesKilled >= 100) grant('slayer_100');
  if (state.stats.perfectWaves >= 1) grant('perfect_wave');
  if (state.gold >= 500) grant('treasure_hoarder');

  if (state.outcome === 'victory') {
    if (state.level.id === 1) grant('level_1_clear');
    if (state.level.id === 5) grant('colossus_slayer');
    if (state.level.id === 10) grant('overlord_slayer');
    if (state.lives >= state.maxLives) grant('three_stars');
  }

  if (
    state.stats.bossesKilled > 0 &&
    state.level.id === 5 &&
    !already.has('colossus_slayer')
  ) {
    grant('colossus_slayer');
  }

  return unlockedNow;
}

export function pointToSegmentDistance(p: Vec2, a: Vec2, b: Vec2): number {
  const abx = b.x - a.x;
  const abz = b.z - a.z;
  const lenSq = abx * abx + abz * abz;
  if (lenSq === 0) return Math.hypot(p.x - a.x, p.z - a.z);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.z - a.z) * abz) / lenSq));
  const projX = a.x + t * abx;
  const projZ = a.z + t * abz;
  return Math.hypot(p.x - projX, p.z - projZ);
}
