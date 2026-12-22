import {
  GOLDEN_ITEM_CONFIG,
  HERO_COMBAT_CONFIG,
  ITEM_UNLOCK_LEVELS,
  LEVEL_DEFS,
  LEVEL_DROP_COUNTS,
  buildEndlessTowerLevel,
} from './difficulty';
import type {
  ComputedStats,
  ElementType,
  EnemyElementType,
  EquipSlot,
  EquippedItems,
  ItemInstance,
  ItemKind,
  ItemStats,
  ItemTier,
  LevelDefinition,
  SaveState,
  SkeletonState,
} from './types';

export { LEVEL_DEFS, buildEndlessTowerLevel };
export const INVENTORY_SIZE = 12; // 4 x 3 grid
export const MAX_TIER: ItemTier = 3;
export const TOTAL_LEVELS = 8;
export const STORAGE_KEY = 'forge_runner_cartoon_v4';

export interface ItemDefinition {
  kind: ItemKind;
  name: string;
  equipSlot: EquipSlot | null;
  allowExtra: boolean;
  element: ElementType;
  unlockCategory: keyof typeof ITEM_UNLOCK_LEVELS;
  baseStats: ItemStats;
  tierScale: ItemStats;
  shortDesc: string;
  isSecret?: boolean;
}

export const ITEM_DEFS: Record<ItemKind, ItemDefinition> = {
  hammer: {
    kind: 'hammer',
    name: 'Hammer',
    equipSlot: 'weapon',
    allowExtra: false,
    element: 'none',
    unlockCategory: 'weapon',
    baseStats: { health: 0, attack: 12, defense: 0, luck: 0 },
    tierScale: { health: 0, attack: 11, defense: 0, luck: 2 },
    shortDesc: 'Chunky wooden mallet',
  },
  fire_hammer: {
    kind: 'fire_hammer',
    name: 'Fire Hammer',
    equipSlot: 'weapon',
    allowExtra: false,
    element: 'fire',
    unlockCategory: 'weapon',
    baseStats: { health: 0, attack: 18, defense: 0, luck: 3 },
    tierScale: { health: 0, attack: 15, defense: 0, luck: 3 },
    shortDesc: '2x dmg vs ice enemies',
  },
  ice_hammer: {
    kind: 'ice_hammer',
    name: 'Ice Hammer',
    equipSlot: 'weapon',
    allowExtra: false,
    element: 'ice',
    unlockCategory: 'weapon',
    baseStats: { health: 0, attack: 18, defense: 0, luck: 3 },
    tierScale: { health: 0, attack: 15, defense: 0, luck: 3 },
    shortDesc: '2x dmg vs fire enemies',
  },
  steam_hammer: {
    kind: 'steam_hammer',
    name: 'Steam Hammer',
    equipSlot: 'weapon',
    allowExtra: false,
    element: 'steam',
    unlockCategory: 'weapon',
    baseStats: { health: 0, attack: 21, defense: 0, luck: 4 },
    tierScale: { health: 0, attack: 16, defense: 0, luck: 3 },
    shortDesc: '2x dmg vs fire AND ice!',
    isSecret: true,
  },
  moonblade: {
    kind: 'moonblade',
    name: 'Moonblade',
    equipSlot: 'weapon',
    allowExtra: false,
    element: 'moon',
    unlockCategory: 'weapon',
    baseStats: { health: 40, attack: 68, defense: 6, luck: 14 },
    tierScale: { health: 0, attack: 0, defense: 0, luck: 0 },
    shortDesc: '2x vs fire & ice · Every 3rd hit hits ALL!',
  },
  shield: {
    kind: 'shield',
    name: 'Shield',
    equipSlot: 'shield',
    allowExtra: false,
    element: 'none',
    unlockCategory: 'shield',
    baseStats: { health: 30, attack: 0, defense: 6, luck: 0 },
    tierScale: { health: 26, attack: 0, defense: 5, luck: 0 },
    shortDesc: 'Sturdy iron buckler',
  },
  fire_shield: {
    kind: 'fire_shield',
    name: 'Fire Shield',
    equipSlot: 'shield',
    allowExtra: false,
    element: 'fire',
    unlockCategory: 'shield',
    baseStats: { health: 44, attack: 4, defense: 9, luck: 2 },
    tierScale: { health: 34, attack: 5, defense: 7, luck: 2 },
    shortDesc: '2x burn counter vs ice',
  },
  ice_shield: {
    kind: 'ice_shield',
    name: 'Ice Shield',
    equipSlot: 'shield',
    allowExtra: false,
    element: 'ice',
    unlockCategory: 'shield',
    baseStats: { health: 44, attack: 4, defense: 9, luck: 2 },
    tierScale: { health: 34, attack: 5, defense: 7, luck: 2 },
    shortDesc: '2x frost counter vs fire',
  },
  mist_shield: {
    kind: 'mist_shield',
    name: 'Mist Shield',
    equipSlot: 'shield',
    allowExtra: false,
    element: 'steam',
    unlockCategory: 'shield',
    baseStats: { health: 52, attack: 5, defense: 11, luck: 3 },
    tierScale: { health: 38, attack: 5, defense: 8, luck: 2 },
    shortDesc: '30% less fire & ice dmg',
    isSecret: true,
  },
  necklace: {
    kind: 'necklace',
    name: 'Necklace',
    equipSlot: 'necklace',
    allowExtra: false,
    element: 'none',
    unlockCategory: 'necklace',
    baseStats: { health: 26, attack: 5, defense: 3, luck: 6 },
    tierScale: { health: 22, attack: 5, defense: 3, luck: 5 },
    shortDesc: 'Boosts Health & Luck',
  },
  charm: {
    kind: 'charm',
    name: 'Star Charm',
    equipSlot: 'extra',
    allowExtra: true,
    element: 'none',
    unlockCategory: 'charm',
    baseStats: { health: 18, attack: 6, defense: 3, luck: 8 },
    tierScale: { health: 18, attack: 5, defense: 3, luck: 6 },
    shortDesc: 'Extra slot trinket',
  },
  flame: {
    kind: 'flame',
    name: 'Flame',
    equipSlot: 'extra',
    allowExtra: true,
    element: 'fire',
    unlockCategory: 'element',
    baseStats: { health: 0, attack: 6, defense: 0, luck: 2 },
    tierScale: { health: 0, attack: 5, defense: 0, luck: 2 },
    shortDesc: 'Forge with Hammer or Shield',
  },
  ice_cube: {
    kind: 'ice_cube',
    name: 'Ice Cube',
    equipSlot: 'extra',
    allowExtra: true,
    element: 'ice',
    unlockCategory: 'element',
    baseStats: { health: 14, attack: 0, defense: 4, luck: 2 },
    tierScale: { health: 12, attack: 0, defense: 3, luck: 2 },
    shortDesc: 'Forge with Hammer or Shield',
  },
};

export const FORGE_RECIPE_TEXT =
  'Hammer/Shield + Flame/Ice = Element (keeps tier!) · 2 identical = next tier (max 3) · 2 golden = golden';

export const RECIPE_LIST = [
  { a: 'hammer' as ItemKind, b: 'flame' as ItemKind, out: 'fire_hammer' as ItemKind, note: '2× dmg vs ice' },
  { a: 'hammer' as ItemKind, b: 'ice_cube' as ItemKind, out: 'ice_hammer' as ItemKind, note: '2× dmg vs fire' },
  { a: 'shield' as ItemKind, b: 'flame' as ItemKind, out: 'fire_shield' as ItemKind, note: '2× counter vs ice' },
  { a: 'shield' as ItemKind, b: 'ice_cube' as ItemKind, out: 'ice_shield' as ItemKind, note: '2× counter vs fire' },
];

export const SECRET_RECIPE_LIST = [
  { a: 'fire_hammer' as ItemKind, b: 'ice_cube' as ItemKind, out: 'steam_hammer' as ItemKind, note: '2× dmg vs fire & ice' },
  { a: 'fire_shield' as ItemKind, b: 'ice_cube' as ItemKind, out: 'mist_shield' as ItemKind, note: '30% less dmg from both' },
];

export function isSecretKind(kind: ItemKind): boolean {
  return Boolean(ITEM_DEFS[kind].isSecret);
}

/** Returns the campaign level required to unlock this item kind at the given tier. */
export function getUnlockLevel(kind: ItemKind, tier: ItemTier): number {
  const cat = ITEM_DEFS[kind].unlockCategory;
  return ITEM_UNLOCK_LEVELS[cat][tier];
}

/** Returns the highest unlocked tier (0 = completely locked) for an item kind at unlockedLevel. */
export function getMaxUnlockedTier(kind: ItemKind, unlockedLevel: number): 0 | ItemTier {
  if (unlockedLevel >= getUnlockLevel(kind, 3)) return 3;
  if (unlockedLevel >= getUnlockLevel(kind, 2)) return 2;
  if (unlockedLevel >= getUnlockLevel(kind, 1)) return 1;
  return 0;
}

/** Returns human-readable list of newly unlocked categories/tiers when reaching `level`. */
export function getNewUnlocksForLevel(level: number): string[] {
  const unlocks: string[] = [];
  if (ITEM_UNLOCK_LEVELS.weapon[2] === level) unlocks.push('Weapon T2');
  if (ITEM_UNLOCK_LEVELS.weapon[3] === level) unlocks.push('Weapon T3');
  if (ITEM_UNLOCK_LEVELS.shield[2] === level) unlocks.push('Shield T2');
  if (ITEM_UNLOCK_LEVELS.shield[3] === level) unlocks.push('Shield T3');
  if (ITEM_UNLOCK_LEVELS.necklace[1] === level) unlocks.push('Necklace T1');
  if (ITEM_UNLOCK_LEVELS.necklace[2] === level) unlocks.push('Necklace T2');
  if (ITEM_UNLOCK_LEVELS.necklace[3] === level) unlocks.push('Necklace T3');
  if (ITEM_UNLOCK_LEVELS.charm[1] === level) unlocks.push('Star Charm T1');
  if (ITEM_UNLOCK_LEVELS.charm[2] === level) unlocks.push('Star Charm T2');
  if (ITEM_UNLOCK_LEVELS.charm[3] === level) unlocks.push('Star Charm T3');
  return unlocks;
}

export function getLevelDef(level: number, isTower = false): LevelDefinition {
  if (isTower) return buildEndlessTowerLevel(level);
  const clamped = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(level)));
  return LEVEL_DEFS[clamped - 1];
}

export function getWeaknessLabel(element: EnemyElementType): string {
  if (element === 'fire') return 'Weak to Ice (2× dmg)';
  if (element === 'ice') return 'Weak to Fire (2× dmg)';
  return 'No weakness';
}

export function isWeakToElement(defender: EnemyElementType, attacker: ElementType): boolean {
  if (defender === 'none') return false;
  if (attacker === 'steam' || attacker === 'moon') return true;
  if (defender === 'fire' && attacker === 'ice') return true;
  if (defender === 'ice' && attacker === 'fire') return true;
  return false;
}

export function isUntrashable(kind: ItemKind): boolean {
  return kind === 'moonblade';
}

let uidCounter = 1;
export function createItem(kind: ItemKind, tier: ItemTier = 1, golden = false): ItemInstance {
  return {
    uid: `it_${Date.now().toString(36)}_${(uidCounter++).toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    kind,
    tier,
    ...(golden ? { golden: true } : {}),
  };
}

export function canEquipInSlot(item: ItemInstance, slot: EquipSlot): boolean {
  const def = ITEM_DEFS[item.kind];
  if (slot === 'extra') return def.allowExtra || def.equipSlot === 'extra';
  return def.equipSlot === slot;
}

export function getTargetEquipSlot(item: ItemInstance): EquipSlot {
  const def = ITEM_DEFS[item.kind];
  return def.equipSlot ?? 'extra';
}

export function getItemStats(item: ItemInstance): ItemStats {
  const def = ITEM_DEFS[item.kind];
  const bonus = item.tier - 1;
  const mult = item.golden ? GOLDEN_ITEM_CONFIG.statMultiplier : 1;
  return {
    health: Math.round((def.baseStats.health + def.tierScale.health * bonus) * mult),
    attack: Math.round((def.baseStats.attack + def.tierScale.attack * bonus) * mult),
    defense: Math.round((def.baseStats.defense + def.tierScale.defense * bonus) * mult),
    luck: Math.round((def.baseStats.luck + def.tierScale.luck * bonus) * mult),
  };
}

export function computeHeroStats(heroLevel: number, equipped: EquippedItems): ComputedStats {
  const lv = Math.max(0, heroLevel - 1);
  let health = HERO_COMBAT_CONFIG.baseHealth + lv * HERO_COMBAT_CONFIG.healthPerLevel;
  let attack = HERO_COMBAT_CONFIG.baseAttack + lv * HERO_COMBAT_CONFIG.attackPerLevel;
  let defense = HERO_COMBAT_CONFIG.baseDefense + Math.floor(lv * HERO_COMBAT_CONFIG.defensePerLevel);
  let luck = HERO_COMBAT_CONFIG.baseLuck + Math.floor(lv * HERO_COMBAT_CONFIG.luckPerLevel);

  const list = [equipped.weapon, equipped.shield, equipped.necklace, equipped.extra];
  for (const item of list) {
    if (!item) continue;
    const s = getItemStats(item);
    health += s.health;
    attack += s.attack;
    defense += s.defense;
    luck += s.luck;
  }

  return {
    health: Math.round(health),
    attack: Math.round(attack),
    defense: Math.round(defense),
    luck: Math.round(luck),
    weaponElement: equipped.weapon ? ITEM_DEFS[equipped.weapon.kind].element : 'none',
    shieldElement: equipped.shield ? ITEM_DEFS[equipped.shield.kind].element : 'none',
  };
}

export interface ForgeRecipeResolution {
  kind: ItemKind;
  tier: ItemTier;
  golden: boolean;
  isSecret: boolean;
  isUpgrade: boolean;
  lockedAtLevel: number | null;
}

export function resolveForgeRecipe(
  a: ItemInstance | null,
  b: ItemInstance | null,
  unlockedLevel = TOTAL_LEVELS
): ForgeRecipeResolution | null {
  if (!a || !b) return null;

  if (a.kind === 'moonblade' || b.kind === 'moonblade') return null;

  const golden = Boolean(a.golden && b.golden);

  const finalize = (
    kind: ItemKind,
    tier: ItemTier,
    isSecret: boolean,
    isUpgrade: boolean,
    skipTierLock = false
  ): ForgeRecipeResolution => {
    const req = getUnlockLevel(kind, tier);
    return {
      kind,
      tier,
      golden,
      isSecret,
      isUpgrade,
      lockedAtLevel: !skipTierLock && req > unlockedLevel ? req : null,
    };
  };

  if (a.kind === b.kind && a.tier === b.tier) {
    if (a.tier >= MAX_TIER) return null;
    return finalize(a.kind, (a.tier + 1) as ItemTier, isSecretKind(a.kind), true);
  }

  const pair: ItemKind[] = [a.kind, b.kind];
  const has = (k: ItemKind) => pair.includes(k);
  const highestTier = Math.min(MAX_TIER, Math.max(a.tier, b.tier)) as ItemTier;
  // Infusing Flame or Ice Cube onto a Tier II/III hammer or shield always keeps its tier!
  const getGearTier = (k: ItemKind): ItemTier =>
    a.kind === k ? a.tier : b.kind === k ? b.tier : highestTier;

  // Secret recipes
  if (has('fire_hammer') && has('ice_cube')) {
    return finalize('steam_hammer', Math.max(getGearTier('fire_hammer'), highestTier) as ItemTier, true, false, true);
  }
  if (has('fire_shield') && has('ice_cube')) {
    return finalize('mist_shield', Math.max(getGearTier('fire_shield'), highestTier) as ItemTier, true, false, true);
  }

  // Standard elemental infusion recipes (keep tier II or III!)
  if (has('hammer') && has('flame')) {
    return finalize('fire_hammer', Math.max(getGearTier('hammer'), highestTier) as ItemTier, false, false, true);
  }
  if (has('hammer') && has('ice_cube')) {
    return finalize('ice_hammer', Math.max(getGearTier('hammer'), highestTier) as ItemTier, false, false, true);
  }
  if (has('shield') && has('flame')) {
    return finalize('fire_shield', Math.max(getGearTier('shield'), highestTier) as ItemTier, false, false, true);
  }
  if (has('shield') && has('ice_cube')) {
    return finalize('ice_shield', Math.max(getGearTier('shield'), highestTier) as ItemTier, false, false, true);
  }

  return null;
}

let skelIdCounter = 1;
export function buildWaveForLevel(levelDef: LevelDefinition, waveIndex = 0): SkeletonState[] {
  const safeIdx = Math.max(0, Math.min(levelDef.waves.length - 1, waveIndex));
  const wave = levelDef.waves[safeIdx];
  return wave.map((spec, pos) => ({
    id: skelIdCounter++,
    level: levelDef.level,
    waveIndex: safeIdx,
    waveCount: levelDef.waves.length,
    positionInWave: pos,
    element: spec.element,
    isBoss: Boolean(spec.isBoss),
    name: spec.name,
    maxHp: spec.maxHp,
    hp: spec.maxHp,
    attack: spec.attack,
    defense: spec.defense,
  }));
}

const DROP_POOL: { kind: ItemKind; weight: number }[] = [
  { kind: 'hammer', weight: 20 },
  { kind: 'shield', weight: 20 },
  { kind: 'flame', weight: 22 },
  { kind: 'ice_cube', weight: 22 },
  { kind: 'necklace', weight: 10 },
  { kind: 'charm', weight: 10 },
];

function rollSingleUnlockedItem(
  levelNumber: number,
  luck: number,
  isTower: boolean,
  effectiveUnlock: number
): ItemInstance {
  const eligiblePool = DROP_POOL.filter((entry) => getMaxUnlockedTier(entry.kind, effectiveUnlock) >= 1);
  const pool = eligiblePool.length > 0 ? eligiblePool : DROP_POOL.slice(0, 2);
  const totalWeight = pool.reduce((s, d) => s + d.weight, 0);

  const t2Chance = isTower
    ? Math.min(0.62, 0.36 + levelNumber * 0.03 + luck * 0.005)
    : Math.min(0.45, 0.08 + Math.max(0, levelNumber - 3) * 0.06 + luck * 0.006);
  const t3Chance = isTower
    ? Math.min(0.28, 0.06 + levelNumber * 0.025 + luck * 0.003)
    : levelNumber >= 7
      ? 0.08
      : 0;
  const goldenChance = isTower
    ? Math.min(0.3, GOLDEN_ITEM_CONFIG.dropChanceFromL3 + levelNumber * 0.015)
    : levelNumber >= 3
      ? GOLDEN_ITEM_CONFIG.dropChanceFromL3
      : 0;

  let r = Math.random() * totalWeight;
  let picked: ItemKind = pool[0].kind;
  for (const entry of pool) {
    r -= entry.weight;
    if (r <= 0) {
      picked = entry.kind;
      break;
    }
  }
  const maxTier = Math.max(1, getMaxUnlockedTier(picked, effectiveUnlock)) as ItemTier;
  const roll = Math.random();
  let tier: ItemTier = roll < t3Chance ? 3 : roll < t3Chance + t2Chance ? 2 : 1;
  if (tier > maxTier) tier = maxTier;
  const golden = Math.random() < goldenChance;
  return createItem(picked, tier, golden);
}

/**
 * Fixed first-win campaign rewards (HARD levels add 1 extra random unlocked item):
 * - L1: hammer, shield, flame, ice cube
 * - L2: necklace, hammer, shield, flame
 * - L3: star, 2 hammers, flame, ice cube
 * - L4 (HARD): 2 shields, necklace, flame, ice cube (+1 bonus)
 * - L5: 2 stars, necklace, hammer, ice cube
 * - L6: fire hammer II, hammer II, shield II, flame, ice cube
 * - L7 (HARD): 2 necklace II, 2 star II, fire hammer II (+1 bonus)
 * - L8: Moonblade!
 *
 * Replays give 3 random unlocked items (+1 on HARD levels -> 4).
 * Locked items and tiers NEVER drop on random rolls.
 */
export function rollVictoryDrops(
  levelNumber: number,
  luck: number,
  isTower = false,
  unlockedLevel = TOTAL_LEVELS,
  isFirstWin = false
): ItemInstance[] {
  const def = getLevelDef(levelNumber, isTower);
  const effectiveUnlock = isTower ? TOTAL_LEVELS : unlockedLevel;

  if (!isTower && isFirstWin) {
    const fixed: ItemInstance[] = [];
    if (levelNumber === 1) {
      fixed.push(createItem('hammer', 1), createItem('shield', 1), createItem('flame', 1), createItem('ice_cube', 1));
    } else if (levelNumber === 2) {
      fixed.push(createItem('necklace', 1), createItem('hammer', 1), createItem('shield', 1), createItem('flame', 1));
    } else if (levelNumber === 3) {
      fixed.push(createItem('charm', 1), createItem('hammer', 1), createItem('hammer', 1), createItem('flame', 1), createItem('ice_cube', 1));
    } else if (levelNumber === 4) {
      fixed.push(createItem('shield', 1), createItem('shield', 1), createItem('necklace', 1), createItem('flame', 1), createItem('ice_cube', 1));
    } else if (levelNumber === 5) {
      fixed.push(createItem('charm', 1), createItem('charm', 1), createItem('necklace', 1), createItem('hammer', 1), createItem('ice_cube', 1));
    } else if (levelNumber === 6) {
      fixed.push(createItem('fire_hammer', 2), createItem('hammer', 2), createItem('shield', 2), createItem('flame', 1), createItem('ice_cube', 1));
    } else if (levelNumber === 7) {
      fixed.push(createItem('necklace', 2), createItem('necklace', 2), createItem('charm', 2), createItem('charm', 2), createItem('fire_hammer', 2));
    } else if (levelNumber === 8) {
      fixed.push(createItem('moonblade', 3));
    }

    if (def.isHard) {
      fixed.push(rollSingleUnlockedItem(levelNumber, luck, false, Math.max(effectiveUnlock, levelNumber)));
    }
    return fixed;
  }

  const count = isTower
    ? def.isBossLevel
      ? 4
      : 3
    : LEVEL_DROP_COUNTS.replayCount + (def.isHard ? LEVEL_DROP_COUNTS.hardBonusCount : 0);

  const drops: ItemInstance[] = [];
  for (let i = 0; i < count; i++) {
    drops.push(rollSingleUnlockedItem(levelNumber, luck, isTower, effectiveUnlock));
  }
  return drops;
}

export function createDefaultSave(): SaveState {
  return {
    heroLevel: 1,
    selectedLevel: 1,
    unlockedLevel: 1,
    clearedLevels: [],
    equipped: {
      weapon: createItem('hammer', 1),
      shield: createItem('shield', 1),
      necklace: null,
      extra: null,
    },
    inventory: Array(INVENTORY_SIZE).fill(null),
    forgeInputs: [null, null],
    unclaimedDrops: [],
    discoveredSecrets: [],
    towerBestFloor: 0,
    tutorialSkipped: false,
    craftedFireHammer: false,
    craftedIceHammer: false,
    muted: false,
    wins: 0,
  };
}

export function loadSave(): SaveState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    const defaults = createDefaultSave();
    const validKind = (k: unknown): k is ItemKind =>
      typeof k === 'string' && k in ITEM_DEFS;
    const validItem = (x: unknown): ItemInstance | null => {
      if (!x || typeof x !== 'object') return null;
      const obj = x as Partial<ItemInstance>;
      if (!validKind(obj.kind)) return null;
      const tier: ItemTier = obj.tier === 2 ? 2 : obj.tier === 3 ? 3 : 1;
      return {
        uid: typeof obj.uid === 'string' ? obj.uid : createItem(obj.kind, tier).uid,
        kind: obj.kind,
        tier,
        ...(obj.golden ? { golden: true } : {}),
      };
    };

    const inv = Array(INVENTORY_SIZE).fill(null) as (ItemInstance | null)[];
    if (Array.isArray(parsed.inventory)) {
      for (let i = 0; i < INVENTORY_SIZE; i++) {
        inv[i] = validItem(parsed.inventory[i]);
      }
    }

    const cleared = Array.isArray(parsed.clearedLevels)
      ? Array.from(
          new Set(
            parsed.clearedLevels.filter(
              (n): n is number => typeof n === 'number' && n >= 1 && n <= TOTAL_LEVELS
            )
          )
        )
      : [];

    const unlocked =
      typeof parsed.unlockedLevel === 'number' && parsed.unlockedLevel >= 1
        ? Math.min(TOTAL_LEVELS, Math.floor(parsed.unlockedLevel))
        : 1;

    const selected =
      typeof parsed.selectedLevel === 'number' && parsed.selectedLevel >= 1
        ? Math.min(unlocked, Math.floor(parsed.selectedLevel))
        : 1;

    const forgeInputs: [ItemInstance | null, ItemInstance | null] = [
      Array.isArray(parsed.forgeInputs) ? validItem(parsed.forgeInputs[0]) : null,
      Array.isArray(parsed.forgeInputs) ? validItem(parsed.forgeInputs[1]) : null,
    ];

    const unclaimedDrops = Array.isArray(parsed.unclaimedDrops)
      ? parsed.unclaimedDrops.map(validItem).filter((x): x is ItemInstance => x !== null)
      : [];

    const discoveredSecrets = Array.isArray(parsed.discoveredSecrets)
      ? Array.from(
          new Set(parsed.discoveredSecrets.filter((k): k is ItemKind => validKind(k) && isSecretKind(k)))
        )
      : [];

    return {
      heroLevel:
        typeof parsed.heroLevel === 'number' && parsed.heroLevel >= 1
          ? Math.floor(parsed.heroLevel)
          : defaults.heroLevel,
      selectedLevel: selected,
      unlockedLevel: unlocked,
      clearedLevels: cleared,
      equipped: {
        weapon: parsed.equipped ? validItem(parsed.equipped.weapon) : defaults.equipped.weapon,
        shield: parsed.equipped ? validItem(parsed.equipped.shield) : defaults.equipped.shield,
        necklace: parsed.equipped ? validItem(parsed.equipped.necklace) : defaults.equipped.necklace,
        extra: parsed.equipped ? validItem(parsed.equipped.extra) : defaults.equipped.extra,
      },
      inventory: Array.isArray(parsed.inventory) ? inv : defaults.inventory,
      forgeInputs,
      unclaimedDrops,
      discoveredSecrets,
      towerBestFloor:
        typeof parsed.towerBestFloor === 'number' && parsed.towerBestFloor >= 0
          ? Math.floor(parsed.towerBestFloor)
          : 0,
      tutorialSkipped: Boolean(parsed.tutorialSkipped),
      craftedFireHammer: Boolean(parsed.craftedFireHammer),
      craftedIceHammer: Boolean(parsed.craftedIceHammer),
      muted: Boolean(parsed.muted),
      wins: typeof parsed.wins === 'number' && parsed.wins >= 0 ? Math.floor(parsed.wins) : 0,
    };
  } catch {
    return createDefaultSave();
  }
}

export function saveGame(state: SaveState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}
