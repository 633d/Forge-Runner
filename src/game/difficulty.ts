import type { EnemyElementType, LevelDefinition, LevelWaveSpec } from './types';

/**
 * Single source of truth for all Forge Runner difficulty, hero base stats,
 * attack timing, golden item tuning, gradual unlock levels, fixed campaign waves,
 * and Endless Tower scaling.
 *
 * Enemy stats never scale with hero level or gear.
 *
 * Gradual unlock table (unlocked once player reaches level X):
 *             Tier 1    Tier 2    Tier 3
 * Weapon      start     L4        L7
 * Shield      start     L5        L7
 * Necklace    L3        L5        L8
 * Star charm  L4        L6        L8
 *
 * Campaign design (at 1x speed, tuned for fast, tense fights):
 * - Fights last ~20-30s, L8 boss ~45s
 * - Expected HP left: ~35% on L1-3, ~20% on L4-6, ~10% on L7-8
 * - Heavy-hit telegraph (glow before big swing): press BLOCK / Space for 75% less damage
 * - Below 30% HP: red edges, heartbeat, hero hits 25% harder
 * - Final blow plays in slow motion
 */

export const HERO_COMBAT_CONFIG = {
  baseHealth: 220,
  baseAttack: 16,
  baseDefense: 4,
  baseLuck: 5,
  healthPerLevel: 35,
  attackPerLevel: 3,
  defensePerLevel: 1.5,
  luckPerLevel: 1.2,
  attackIntervalSeconds: 1.1,
  skeletonAttackIntervalSeconds: 1.5,
  bossAttackIntervalSeconds: 1.45,
  critBaseChance: 0.05,
  critPerLuck: 0.01,
  critMaxChance: 0.65,
  critMultiplier: 1.6,
  elementWeakMultiplier: 2.0,
  mistShieldReduction: 0.3, // 30% less damage from fire and ice enemies
  runForwardSeconds: 1.5,
  /** Tense combat tuning */
  heavyHitEveryN: 3, // enemy telegraphs a heavy hit every 3rd swing
  heavyHitBossEveryN: 2, // boss telegraphs every 2nd swing
  heavyHitMultiplier: 1.55,
  telegraphDurationSeconds: 0.95,
  blockWindowSeconds: 0.72,
  blockCooldownSeconds: 0.55,
  blockHeavyReduction: 0.75, // 75% less damage when blocking a heavy hit
  blockNormalReduction: 0.35, // 35% less damage when blocking a normal hit
  lowHpThreshold: 0.3,
  lowHpAttackBonus: 1.25, // +25% damage below 30% HP
  finalBlowSlowMoSeconds: 0.78,
  finalBlowTimeScale: 0.22,
} as const;

export const GOLDEN_ITEM_CONFIG = {
  dropChanceFromL3: 0.1,
  statMultiplier: 1.25,
} as const;

/** Minimum unlocked campaign level required to drop or forge each category's tier. */
export const ITEM_UNLOCK_LEVELS = {
  weapon: { 1: 1, 2: 4, 3: 7 },
  shield: { 1: 1, 2: 5, 3: 7 },
  necklace: { 1: 3, 2: 5, 3: 8 },
  charm: { 1: 4, 2: 6, 3: 8 },
  element: { 1: 1, 2: 4, 3: 7 },
} as const;

export const LEVEL_DROP_COUNTS = {
  replayCount: 3,
  hardBonusCount: 1,
} as const;

export const LEVEL_DEFS: LevelDefinition[] = [
  {
    level: 1,
    title: 'Meadow Gate',
    isBossLevel: false,
    isHard: false,
    waves: [
      [
        { element: 'none', name: 'Plain Skeleton', maxHp: 570, attack: 18, defense: 4 },
      ],
    ],
  },
  {
    level: 2,
    title: 'Frost Trail',
    isBossLevel: false,
    isHard: false,
    waves: [
      [
        { element: 'ice', name: 'Ice Skeleton', maxHp: 1550, attack: 20, defense: 6 },
      ],
    ],
  },
  {
    level: 3,
    title: 'Ember Pass',
    isBossLevel: false,
    isHard: false,
    waves: [
      [
        { element: 'fire', name: 'Fire Skeleton', maxHp: 900, attack: 20, defense: 7 },
        { element: 'ice', name: 'Ice Skeleton', maxHp: 460, attack: 19, defense: 7 },
      ],
    ],
  },
  {
    level: 4,
    title: 'Twin Bones',
    isBossLevel: false,
    isHard: true,
    waves: [
      [
        { element: 'none', name: 'Plain Skeleton', maxHp: 760, attack: 29, defense: 8 },
      ],
      [
        { element: 'fire', name: 'Fire Skeleton', maxHp: 1280, attack: 32, defense: 8 },
        { element: 'ice', name: 'Ice Skeleton', maxHp: 680, attack: 31, defense: 8 },
      ],
    ],
  },
  {
    level: 5,
    title: 'Cinder Ridge',
    isBossLevel: false,
    isHard: false,
    waves: [
      [
        { element: 'fire', name: 'Fire Skeleton', maxHp: 1780, attack: 54, defense: 10 },
      ],
      [
        { element: 'ice', name: 'Ice Skeleton', maxHp: 1120, attack: 52, defense: 10 },
      ],
      [
        { element: 'fire', name: 'Fire Skeleton', maxHp: 1750, attack: 55, defense: 10 },
      ],
    ],
  },
  {
    level: 6,
    title: 'Steam Crossing',
    isBossLevel: false,
    isHard: false,
    waves: [
      [
        { element: 'fire', name: 'Fire Skeleton', maxHp: 1560, attack: 48, defense: 11 },
        { element: 'ice', name: 'Ice Skeleton', maxHp: 1120, attack: 47, defense: 11 },
      ],
      [
        { element: 'fire', name: 'Fire Skeleton', maxHp: 1620, attack: 50, defense: 11 },
        { element: 'ice', name: 'Ice Skeleton', maxHp: 1160, attack: 48, defense: 11 },
      ],
    ],
  },
  {
    level: 7,
    title: 'Bone Gauntlet',
    isBossLevel: false,
    isHard: true,
    waves: [
      [
        { element: 'ice', name: 'Ice Skeleton', maxHp: 1480, attack: 67, defense: 12 },
      ],
      [
        { element: 'fire', name: 'Fire Skeleton', maxHp: 2250, attack: 69, defense: 12 },
      ],
      [
        { element: 'fire', name: 'Fire Skeleton', maxHp: 1880, attack: 67, defense: 12 },
        { element: 'ice', name: 'Ice Skeleton', maxHp: 1360, attack: 66, defense: 12 },
      ],
    ],
  },
  {
    level: 8,
    title: 'Skull King Keep',
    isBossLevel: true,
    isHard: false,
    waves: [
      [
        { element: 'fire', isBoss: true, name: 'Fire Bone Boss', maxHp: 15900, attack: 75, defense: 14 },
      ],
    ],
  },
];

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeEnemyName(element: EnemyElementType, isBoss: boolean): string {
  if (isBoss) {
    return element === 'ice' ? 'Frost Bone Boss' : element === 'fire' ? 'Fire Bone Boss' : 'Bone King Boss';
  }
  return element === 'ice' ? 'Ice Skeleton' : element === 'fire' ? 'Fire Skeleton' : 'Plain Skeleton';
}

/**
 * Generates a deterministic harder random encounter for each Endless Tower floor.
 * Every 5th floor is a Boss floor!
 */
export function buildEndlessTowerLevel(floor: number): LevelDefinition {
  const safeFloor = Math.max(1, Math.floor(floor));
  const rand = seededRand(safeFloor * 2654435761 + 17);
  const isBossFloor = safeFloor % 5 === 0;
  const pickEl = (): EnemyElementType => {
    const r = rand();
    if (r < 0.44) return 'fire';
    if (r < 0.88) return 'ice';
    return 'none';
  };

  const scale = Math.pow(1.22, safeFloor - 1);
  const baseAtk = Math.round(64 + safeFloor * 6.5);
  const baseDef = Math.round(14 + safeFloor * 1.6);

  const waves: LevelWaveSpec[] = [];

  if (isBossFloor) {
    const el: EnemyElementType = rand() < 0.5 ? 'fire' : 'ice';
    waves.push([
      {
        element: el,
        isBoss: true,
        name: makeEnemyName(el, true),
        maxHp: Math.round(15000 * scale),
        attack: Math.round(baseAtk * 1.12),
        defense: baseDef + 2,
      },
    ]);
  } else {
    const waveCount = safeFloor >= 4 ? 3 : 2;
    const totalHpBudget = Math.round(6400 * scale);
    const hpPerWave = Math.round(totalHpBudget / waveCount);

    for (let w = 0; w < waveCount; w++) {
      const together = rand() < Math.min(0.75, 0.35 + safeFloor * 0.05);
      if (together) {
        const el1 = pickEl();
        const el2: EnemyElementType = el1 === 'fire' ? 'ice' : el1 === 'ice' ? 'fire' : pickEl();
        waves.push([
          {
            element: el1,
            name: makeEnemyName(el1, false),
            maxHp: Math.round(hpPerWave * 0.56),
            attack: Math.round(baseAtk * 0.84),
            defense: baseDef,
          },
          {
            element: el2,
            name: makeEnemyName(el2, false),
            maxHp: Math.round(hpPerWave * 0.44),
            attack: Math.round(baseAtk * 0.82),
            defense: baseDef,
          },
        ]);
      } else {
        const el = pickEl();
        waves.push([
          {
            element: el,
            name: makeEnemyName(el, false),
            maxHp: hpPerWave,
            attack: baseAtk,
            defense: baseDef,
          },
        ]);
      }
    }
  }

  return {
    level: safeFloor,
    title: `Tower Floor ${safeFloor}`,
    isBossLevel: isBossFloor,
    isHard: !isBossFloor && safeFloor % 3 === 0,
    isTower: true,
    waves,
  };
}
