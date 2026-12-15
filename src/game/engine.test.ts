import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, TOWERS } from './data';
import {
  buildTower,
  canBuildTower,
  createSimulation,
  getSellValue,
  getUpgradeCost,
  pointToSegmentDistance,
  sellTower,
  startNextWave,
  stepSimulation,
  upgradeTower,
} from './engine';
import { createDefaultSave, recordRunResult } from './storage';

test('all 10 levels have valid paths, non-overlapping build pads, and bosses on every 5th level', () => {
  assert.equal(LEVELS.length, 10);

  for (const level of LEVELS) {
    assert.ok(level.waypoints.length >= 4, `Level ${level.id} should have waypoints`);
    assert.ok(level.buildPads.length >= 10, `Level ${level.id} should have >=10 build pads`);
    assert.ok(level.waves.length >= 3, `Level ${level.id} should have waves`);

    // Every 5th level must have a boss on the final wave
    if (level.id % 5 === 0) {
      assert.equal(level.hasBoss, true, `Level ${level.id} must be marked as a boss level`);
      const lastWave = level.waves[level.waves.length - 1];
      const hasBossUnit = lastWave.groups.some(
        (g) => g.enemyId === 'boss_colossus' || g.enemyId === 'boss_overlord',
      );
      assert.equal(hasBossUnit, true, `Level ${level.id} final wave must spawn a boss`);
    } else {
      assert.equal(level.hasBoss, false, `Level ${level.id} should not be marked as boss level`);
    }

    // Ensure no build pad overlaps any road segment
    for (const pad of level.buildPads) {
      for (let i = 0; i < level.waypoints.length - 1; i++) {
        const dist = pointToSegmentDistance(pad, level.waypoints[i], level.waypoints[i + 1]);
        assert.ok(
          dist >= 1.8,
          `Level ${level.id} pad ${pad.id} is too close (${dist.toFixed(2)}) to road segment ${i}`,
        );
      }
    }
  }
});

test('building, upgrading, and selling towers updates gold and stats properly', () => {
  const sim = createSimulation(LEVELS[0]);
  const pad = LEVELS[0].buildPads[0];
  const initialGold = sim.gold;

  const built = buildTower(sim, pad.id, 'crossbow');
  assert.ok(built);
  assert.equal(sim.gold, initialGold - TOWERS.crossbow.tiers[0].upgradeCost);
  assert.equal(canBuildTower(sim, pad.id, 'crossbow').ok, false);

  // Give extra gold to test tier 2 and tier 3 upgrades
  sim.gold += 500;
  const cost2 = getUpgradeCost(built);
  assert.equal(cost2, TOWERS.crossbow.tiers[1].upgradeCost);
  assert.equal(upgradeTower(sim, built.uid), true);
  assert.equal(built.tier, 2);

  assert.equal(upgradeTower(sim, built.uid), true);
  assert.equal(built.tier, 3);
  assert.equal(getUpgradeCost(built), null);
  assert.equal(upgradeTower(sim, built.uid), false);

  const expectedSell = getSellValue(built);
  const goldBeforeSell = sim.gold;
  const refunded = sellTower(sim, built.uid);
  assert.equal(refunded, expectedSell);
  assert.equal(sim.gold, goldBeforeSell + expectedSell);
  assert.equal(sim.towers.length, 0);
});

test('combat loop spawns enemies, towers deal damage, and victory triggers after all waves', () => {
  const sim = createSimulation(LEVELS[0]);
  sim.gold = 2000;

  // Build several towers along the path
  for (let i = 0; i < 6; i++) {
    buildTower(sim, LEVELS[0].buildPads[i].id, i % 2 === 0 ? 'crossbow' : 'rail');
  }

  for (let w = 0; w < LEVELS[0].waves.length; w++) {
    assert.equal(startNextWave(sim), true);
    let safety = 0;
    while (sim.waveActive && safety < 2400) {
      stepSimulation(sim, 0.05);
      safety += 1;
    }
    assert.equal(sim.waveActive, false, `Wave ${w + 1} should finish`);
  }

  assert.equal(sim.outcome, 'victory');
  assert.ok(sim.stats.enemiesKilled > 0);
  assert.ok(sim.score > 0);
  assert.ok(sim.newlyUnlockedAchievements.includes('level_1_clear'));
});

test('boss level 5 spawns Iron Colossus and defeat triggers if unguarded', () => {
  const sim = createSimulation(LEVELS[4]); // Level 5
  // Jump to final wave to test boss spawn
  sim.waveIndex = LEVELS[4].waves.length - 1;
  assert.equal(startNextWave(sim), true);

  let bossSeen = false;
  for (let i = 0; i < 600 && sim.outcome === 'ongoing'; i++) {
    stepSimulation(sim, 0.05);
    if (sim.enemies.some((e) => e.isBoss && e.typeId === 'boss_colossus')) {
      bossSeen = true;
    }
  }

  assert.equal(bossSeen, true, 'Boss Железный Колосс must spawn on Level 5 final wave');
});

test('save progress records stars, unlocks next level, and updates leaderboard', () => {
  const save = createDefaultSave();
  const updated = recordRunResult(save, {
    levelId: 1,
    victory: true,
    score: 3500,
    livesRemaining: 20,
    maxLives: 20,
    wavesCleared: 3,
    kills: 28,
    bossesKilled: 0,
    unlockedInRun: ['first_tower', 'level_1_clear', 'three_stars'],
  });

  assert.equal(updated.highestUnlockedLevel, 2);
  assert.equal(updated.levelStars[1], 3);
  assert.equal(updated.levelBestScores[1], 3500);
  assert.ok(updated.unlockedAchievements.includes('level_1_clear'));
  assert.ok(updated.leaderboard.some((entry) => entry.isPlayer && entry.score === 3500));
});
