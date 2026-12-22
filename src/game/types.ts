export type GamePhase = 'MAP' | 'READY' | 'FIGHTING' | 'VICTORY' | 'DEFEAT';

export type ElementType = 'none' | 'fire' | 'ice' | 'steam' | 'moon';
export type EnemyElementType = 'none' | 'fire' | 'ice';

export type EquipSlot = 'weapon' | 'shield' | 'necklace' | 'extra';

export type ItemKind =
  | 'hammer'
  | 'fire_hammer'
  | 'ice_hammer'
  | 'steam_hammer'
  | 'moonblade'
  | 'shield'
  | 'fire_shield'
  | 'ice_shield'
  | 'mist_shield'
  | 'flame'
  | 'ice_cube'
  | 'necklace'
  | 'charm';

export type ItemTier = 1 | 2 | 3;

export interface ItemInstance {
  uid: string;
  kind: ItemKind;
  tier: ItemTier;
  golden?: boolean;
}

export interface EquippedItems {
  weapon: ItemInstance | null;
  shield: ItemInstance | null;
  necklace: ItemInstance | null;
  extra: ItemInstance | null;
}

export interface ItemStats {
  health: number;
  attack: number;
  defense: number;
  luck: number;
}

export interface ComputedStats {
  health: number;
  attack: number;
  defense: number;
  luck: number;
  weaponElement: ElementType;
  shieldElement: ElementType;
}

export interface LevelEnemySpec {
  element: EnemyElementType;
  isBoss?: boolean;
  name: string;
  maxHp: number;
  attack: number;
  defense: number;
}

/** A wave contains 1 enemy (solo) or 2 enemies fighting together on screen (index 0 = front). */
export type LevelWaveSpec = LevelEnemySpec[];

export interface LevelDefinition {
  level: number;
  title: string;
  isBossLevel: boolean;
  isHard: boolean;
  isTower?: boolean;
  waves: LevelWaveSpec[];
}

export interface SkeletonState {
  id: number;
  level: number;
  waveIndex: number;
  waveCount: number;
  positionInWave: number; // 0 = front, 1 = back
  element: EnemyElementType;
  isBoss: boolean;
  name: string;
  maxHp: number;
  hp: number;
  attack: number;
  defense: number;
}

export interface ActiveEnemySnapshot {
  name: string;
  element: EnemyElementType;
  hp: number;
  maxHp: number;
  isBoss: boolean;
  telegraphing?: boolean;
}

export interface FightSnapshot {
  phase: GamePhase;
  heroHp: number;
  heroMaxHp: number;
  heroLevel: number;
  skeletonHp: number;
  skeletonMaxHp: number;
  skeletonLevel: number;
  skeletonElement: EnemyElementType;
  skeletonIsBoss: boolean;
  skeletonName: string;
  waveIndex: number;
  waveCount: number;
  /** Live enemies in the current wave (1 or 2 when fighting together). index 0 is the front target. */
  activeEnemies: ActiveEnemySnapshot[];
  isHard: boolean;
  isTower: boolean;
  towerFloor: number;
  paused: boolean;
  speed2x: boolean;
  /** Tense combat states */
  lowHpRage: boolean;
  enemyTelegraphing: boolean;
  blockActive: boolean;
  blockCooldown: number;
  moonSlashStep: number; // 0, 1, or 2 (next hit is cleave when 2)
  slowMo: boolean;
}

export interface SaveState {
  heroLevel: number;
  selectedLevel: number;
  unlockedLevel: number;
  clearedLevels: number[];
  equipped: EquippedItems;
  inventory: (ItemInstance | null)[]; // length 12 (4 x 3)
  forgeInputs: [ItemInstance | null, ItemInstance | null];
  unclaimedDrops: ItemInstance[];
  discoveredSecrets: ItemKind[];
  towerBestFloor: number;
  tutorialSkipped: boolean;
  craftedFireHammer: boolean;
  craftedIceHammer: boolean;
  muted: boolean;
  wins: number;
}

export type ItemLocation =
  | { area: 'inventory'; index: number }
  | { area: 'equip'; slot: EquipSlot }
  | { area: 'forge'; index: 0 | 1 };
