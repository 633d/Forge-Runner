import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Shield,
  Pause,
  Play,
  Volume2,
  VolumeX,
  Map as MapIcon,
  RotateCcw,
  ArrowRight,
  ArrowDown,
  X,
  HelpCircle,
  BookOpen,
  FastForward,
  Skull,
  Sparkles,
} from 'lucide-react';
import { BottomPanels } from './components/BottomPanels';
import { ItemArt, TreasureChestArt } from './components/CartoonArt';
import { HowToPlayModal, RecipeBookModal, ResetConfirmModal } from './components/GuideModals';
import { LevelMap } from './components/LevelMap';
import { forgeAudio } from './game/audio';
import { CartoonBattleEngine } from './game/cartoonBattleEngine';
import {
  ITEM_DEFS,
  TOTAL_LEVELS,
  canEquipInSlot,
  computeHeroStats,
  createDefaultSave,
  createItem,
  getItemStats,
  getLevelDef,
  getNewUnlocksForLevel,
  getTargetEquipSlot,
  getWeaknessLabel,
  isUntrashable,
  loadSave,
  resolveForgeRecipe,
  rollVictoryDrops,
  saveGame,
} from './game/items';
import type {
  EquipSlot,
  FightSnapshot,
  GamePhase,
  ItemInstance,
  ItemKind,
  ItemLocation,
  SaveState,
} from './game/types';

function sameLoc(a: ItemLocation | null, b: ItemLocation): boolean {
  if (!a || a.area !== b.area) return false;
  if (a.area === 'inventory' && b.area === 'inventory') return a.index === b.index;
  if (a.area === 'equip' && b.area === 'equip') return a.slot === b.slot;
  if (a.area === 'forge' && b.area === 'forge') return a.index === b.index;
  return false;
}

function hasKindAnywhere(save: SaveState, kind: ItemKind): boolean {
  if (save.inventory.some((x) => x?.kind === kind)) return true;
  if (save.forgeInputs.some((x) => x?.kind === kind)) return true;
  if (save.unclaimedDrops.some((x) => x.kind === kind)) return true;
  if (Object.values(save.equipped).some((x) => x?.kind === kind)) return true;
  return false;
}

export default function App() {
  const [save, setSave] = useState<SaveState>(() => loadSave());
  const [phase, setPhase] = useState<GamePhase>('MAP');
  const [selectedTower, setSelectedTower] = useState(false);
  const [towerFloor, setTowerFloor] = useState(1);
  const [selected, setSelected] = useState<ItemLocation | null>(null);
  const [trashMode, setTrashMode] = useState(false);

  // Victory chest reveal state
  const [lastDrops, setLastDrops] = useState<ItemInstance[]>([]);
  const [chestOpened, setChestOpened] = useState(false);
  const [revealedCount, setRevealedCount] = useState(0);
  const revealTimersRef = useRef<number[]>([]);

  // Secret recipe discovery toast, gradual unlock toast, & forge reveal animation
  const [newRecipeToast, setNewRecipeToast] = useState<ItemKind | null>(null);
  const [newUnlockToast, setNewUnlockToast] = useState<string[] | null>(null);
  const [forging, setForging] = useState(false);
  const [forgeReveal, setForgeReveal] = useState<{
    item: ItemInstance;
    label: string;
    isMythic?: boolean;
  } | null>(null);
  const [infoToast, setInfoToast] = useState<string | null>(null);
  const [recipeBadge, setRecipeBadge] = useState(false);
  const toastTimerRef = useRef<number | null>(null);
  const unlockTimerRef = useRef<number | null>(null);
  const forgeTimerRef = useRef<number | null>(null);
  const infoTimerRef = useRef<number | null>(null);

  const [speed2x, setSpeed2x] = useState(false);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showRecipeBook, setShowRecipeBook] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<CartoonBattleEngine | null>(null);
  const saveRef = useRef(save);
  saveRef.current = save;

  const clearRevealTimers = useCallback(() => {
    for (const id of revealTimersRef.current) {
      window.clearTimeout(id);
    }
    revealTimersRef.current = [];
  }, []);

  useEffect(() => () => {
    clearRevealTimers();
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    if (unlockTimerRef.current) window.clearTimeout(unlockTimerRef.current);
    if (forgeTimerRef.current) window.clearTimeout(forgeTimerRef.current);
    if (infoTimerRef.current) window.clearTimeout(infoTimerRef.current);
  }, [clearRevealTimers]);

  const showInfoToast = useCallback((msg: string) => {
    setInfoToast(msg);
    if (infoTimerRef.current) window.clearTimeout(infoTimerRef.current);
    infoTimerRef.current = window.setTimeout(() => setInfoToast(null), 2600);
  }, []);

  const stats = useMemo(
    () => computeHeroStats(save.heroLevel, save.equipped),
    [save.heroLevel, save.equipped]
  );

  const activeLevelDef = useMemo(
    () => getLevelDef(selectedTower ? towerFloor : save.selectedLevel, selectedTower),
    [selectedTower, towerFloor, save.selectedLevel]
  );

  const firstEnemy = activeLevelDef.waves[0][0];

  const [snapshot, setSnapshot] = useState<FightSnapshot>({
    phase: 'MAP',
    heroHp: stats.health,
    heroMaxHp: stats.health,
    heroLevel: save.heroLevel,
    skeletonHp: firstEnemy.maxHp,
    skeletonMaxHp: firstEnemy.maxHp,
    skeletonLevel: activeLevelDef.level,
    skeletonElement: firstEnemy.element,
    skeletonIsBoss: Boolean(firstEnemy.isBoss),
    skeletonName: firstEnemy.name,
    waveIndex: 0,
    waveCount: activeLevelDef.waves.length,
    activeEnemies: activeLevelDef.waves[0].map((e) => ({
      name: e.name,
      element: e.element,
      hp: e.maxHp,
      maxHp: e.maxHp,
      isBoss: Boolean(e.isBoss),
    })),
    isHard: activeLevelDef.isHard,
    isTower: selectedTower,
    towerFloor: selectedTower ? towerFloor : 0,
    paused: false,
    speed2x: false,
    lowHpRage: false,
    enemyTelegraphing: false,
    blockActive: false,
    blockCooldown: 0,
    moonSlashStep: 0,
    slowMo: false,
  });

  useEffect(() => {
    forgeAudio.setMuted(save.muted);
    saveGame(save);
  }, [save]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new CartoonBattleEngine(
      canvas,
      saveRef.current.heroLevel,
      saveRef.current.selectedLevel,
      saveRef.current.equipped,
      {
        onSnapshot: (snap) => setSnapshot(snap),
        onVictory: (clearedLvl, isTower) => {
          const cur = saveRef.current;
          const curStats = computeHeroStats(cur.heroLevel, cur.equipped);
          const nextUnlockedPreview = isTower
            ? cur.unlockedLevel
            : Math.min(TOTAL_LEVELS, Math.max(cur.unlockedLevel, clearedLvl + 1));

          // Check if clearing this level newly opens any item/tier unlock!
          if (!isTower && nextUnlockedPreview > cur.unlockedLevel) {
            const newlyUnlocked = getNewUnlocksForLevel(nextUnlockedPreview);
            if (newlyUnlocked.length > 0) {
              setNewUnlockToast(newlyUnlocked);
              if (unlockTimerRef.current) window.clearTimeout(unlockTimerRef.current);
              unlockTimerRef.current = window.setTimeout(() => setNewUnlockToast(null), 6500);
            }
          }

          // Fixed first-win rewards on L1-L8 (Moonblade on L8!); 3 random unlocked items on replays (+1 on HARD!)
          const isFirstWin = !isTower && !cur.clearedLevels.includes(clearedLvl);
          const drops = rollVictoryDrops(
            clearedLvl,
            curStats.luck,
            isTower,
            Math.max(cur.unlockedLevel, isFirstWin ? nextUnlockedPreview : cur.unlockedLevel),
            isFirstWin
          );
          setLastDrops(drops);
          setChestOpened(false);
          setRevealedCount(0);
          clearRevealTimers();

          setSave((prev) => {
            const nextInv = [...prev.inventory];
            const nextUnclaimed = [...prev.unclaimedDrops];
            for (const drop of drops) {
              const emptyIdx = nextInv.findIndex((x) => x === null);
              if (emptyIdx !== -1) {
                nextInv[emptyIdx] = drop;
              } else {
                nextUnclaimed.push(drop);
              }
            }

            if (isTower) {
              return {
                ...prev,
                towerBestFloor: Math.max(prev.towerBestFloor, clearedLvl),
                wins: prev.wins + 1,
                inventory: nextInv,
                unclaimedDrops: nextUnclaimed,
              };
            }

            const firstClear = !prev.clearedLevels.includes(clearedLvl);
            const nextCleared = firstClear
              ? [...prev.clearedLevels, clearedLvl]
              : prev.clearedLevels;
            const nextUnlocked = Math.min(
              TOTAL_LEVELS,
              Math.max(prev.unlockedLevel, clearedLvl + 1)
            );
            return {
              ...prev,
              heroLevel: firstClear ? prev.heroLevel + 1 : prev.heroLevel,
              unlockedLevel: nextUnlocked,
              clearedLevels: nextCleared,
              wins: prev.wins + 1,
              inventory: nextInv,
              unclaimedDrops: nextUnclaimed,
            };
          });
          setPhase('VICTORY');
          forgeAudio.playVictory();
        },
        onDefeat: () => {
          setLastDrops([]);
          setChestOpened(false);
          setRevealedCount(0);
          clearRevealTimers();
          setPhase('DEFEAT');
        },
      }
    );
    engineRef.current = engine;

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [clearRevealTimers]);

  useEffect(() => {
    engineRef.current?.syncState(
      save.heroLevel,
      selectedTower ? towerFloor : save.selectedLevel,
      selectedTower,
      save.equipped,
      phase
    );
  }, [save.heroLevel, save.selectedLevel, selectedTower, towerFloor, save.equipped, phase]);

  // 2x speed is available only when replaying cleared campaign levels
  const canUse2x = !selectedTower && save.clearedLevels.includes(save.selectedLevel);

  useEffect(() => {
    if (!canUse2x && speed2x) {
      setSpeed2x(false);
      engineRef.current?.setSpeed2x(false);
    }
  }, [canUse2x, speed2x]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && phase === 'FIGHTING' && !showHowToPlay && !showRecipeBook && !showResetConfirm) {
        e.preventDefault();
        engineRef.current?.triggerBlock();
        return;
      }
      if (e.key === 'Escape') {
        if (showHowToPlay) setShowHowToPlay(false);
        else if (showRecipeBook) setShowRecipeBook(false);
        else if (showResetConfirm) setShowResetConfirm(false);
        else if (forgeReveal) setForgeReveal(null);
        else if (phase === 'FIGHTING') engineRef.current?.togglePause();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, showHowToPlay, showRecipeBook, showResetConfirm, forgeReveal]);

  const guide = useMemo((): {
    text: string;
    highlightFight: boolean;
    panelHighlight: 'mix' | 'equip_fire' | 'equip_ice' | null;
  } | null => {
    if (save.tutorialSkipped || phase === 'FIGHTING' || selectedTower) return null;

    const cleared1 = save.clearedLevels.includes(1);
    const cleared2 = save.clearedLevels.includes(2);
    const cleared3 = save.clearedLevels.includes(3);

    if (!cleared1) {
      return {
        text: 'Press Fight! Watch for glowing heavy hits — tap BLOCK (Space)!',
        highlightFight: true,
        panelHighlight: null,
      };
    }

    if (cleared1 && !cleared2) {
      if (save.equipped.weapon?.kind === 'fire_hammer') {
        return {
          text: 'Fire Hammer equipped! Fight Level 2 (Ice Skeleton, 2× dmg).',
          highlightFight: true,
          panelHighlight: null,
        };
      }
      if (hasKindAnywhere(save, 'fire_hammer')) {
        return {
          text: 'Drag your Fire Hammer into the Weapon slot (works mid-fight too!).',
          highlightFight: false,
          panelHighlight: 'equip_fire',
        };
      }
      if (hasKindAnywhere(save, 'flame')) {
        return {
          text: 'Mix Hammer + Flame in the Forge for a Fire Hammer!',
          highlightFight: false,
          panelHighlight: 'mix',
        };
      }
    }

    if (cleared2 && !cleared3) {
      if (hasKindAnywhere(save, 'necklace') && !save.equipped.necklace) {
        return {
          text: 'Equip your new Necklace for extra Health, Attack & Luck!',
          highlightFight: true,
          panelHighlight: null,
        };
      }
      if (save.equipped.weapon?.kind === 'ice_hammer' || save.equipped.weapon?.kind === 'steam_hammer') {
        return {
          text: 'Great gear! Fight Level 3 (tap BLOCK when enemies glow!).',
          highlightFight: true,
          panelHighlight: null,
        };
      }
      if (hasKindAnywhere(save, 'ice_hammer')) {
        return {
          text: 'Equip your Ice Hammer to shred Fire Skeletons (2× dmg).',
          highlightFight: false,
          panelHighlight: 'equip_ice',
        };
      }
      if (hasKindAnywhere(save, 'ice_cube')) {
        return {
          text: 'Mix Hammer + Ice Cube for an Ice Hammer, or try 2 Hammers for Tier II!',
          highlightFight: false,
          panelHighlight: 'mix',
        };
      }
    }

    return null;
  }, [save, phase, selectedTower]);

  const forgeInputs = save.forgeInputs;

  const getItemAt = useCallback(
    (loc: ItemLocation): ItemInstance | null => {
      if (loc.area === 'inventory') return save.inventory[loc.index] ?? null;
      if (loc.area === 'equip') return save.equipped[loc.slot];
      return save.forgeInputs[loc.index];
    },
    [save.inventory, save.equipped, save.forgeInputs]
  );

  const performMove = useCallback(
    (from: ItemLocation, to: ItemLocation | 'trash') => {
      if (to !== 'trash' && sameLoc(from, to)) return;

      const sourceItem = getItemAt(from);
      if (!sourceItem) return;

      if (to === 'trash') {
        if (isUntrashable(sourceItem.kind)) {
          showInfoToast("Moonblade can't be trashed!");
          return;
        }
        forgeAudio.unlock();
        forgeAudio.playEquip();
        setSave((prev) => {
          const nextInv = [...prev.inventory];
          const nextEquip = { ...prev.equipped };
          const nextForge: [ItemInstance | null, ItemInstance | null] = [...prev.forgeInputs];
          if (from.area === 'inventory') nextInv[from.index] = null;
          else if (from.area === 'equip') nextEquip[from.slot] = null;
          else nextForge[from.index] = null;
          return { ...prev, inventory: nextInv, equipped: nextEquip, forgeInputs: nextForge };
        });
        setSelected(null);
        return;
      }

      const targetItem = getItemAt(to);
      if (to.area === 'forge' && sourceItem.kind === 'moonblade') {
        showInfoToast("Moonblade can't be forged!");
        return;
      }
      if (to.area === 'equip' && !canEquipInSlot(sourceItem, to.slot)) return;
      if (from.area === 'equip' && targetItem && !canEquipInSlot(targetItem, from.slot)) return;
      if (from.area === 'forge' && targetItem?.kind === 'moonblade') return;

      forgeAudio.unlock();
      forgeAudio.playEquip();

      setSave((prev) => {
        const nextInv = [...prev.inventory];
        const nextEquip = { ...prev.equipped };
        const nextForge: [ItemInstance | null, ItemInstance | null] = [...prev.forgeInputs];

        const setInCopy = (loc: ItemLocation, val: ItemInstance | null) => {
          if (loc.area === 'inventory') nextInv[loc.index] = val;
          else if (loc.area === 'equip') nextEquip[loc.slot] = val;
          else nextForge[loc.index] = val;
        };

        setInCopy(from, targetItem);
        setInCopy(to, sourceItem);
        return { ...prev, inventory: nextInv, equipped: nextEquip, forgeInputs: nextForge };
      });
      setSelected(null);
    },
    [getItemAt, showInfoToast]
  );

  const handleSelectInventory = useCallback(
    (index: number) => {
      const item = save.inventory[index];
      const clickedLoc: ItemLocation = { area: 'inventory', index };

      if (trashMode) {
        if (item) performMove(clickedLoc, 'trash');
        return;
      }
      if (selected) {
        if (sameLoc(selected, clickedLoc)) setSelected(null);
        else performMove(selected, clickedLoc);
        return;
      }
      if (item) setSelected(clickedLoc);
    },
    [save.inventory, trashMode, selected, performMove]
  );

  const handleDoubleClickInventory = useCallback(
    (index: number) => {
      if (trashMode) return;
      const item = save.inventory[index];
      if (!item) return;
      const targetSlot = getTargetEquipSlot(item);
      if (canEquipInSlot(item, targetSlot)) {
        performMove({ area: 'inventory', index }, { area: 'equip', slot: targetSlot });
      }
    },
    [trashMode, save.inventory, performMove]
  );

  const handleClickEquipSlot = useCallback(
    (slot: EquipSlot) => {
      const loc: ItemLocation = { area: 'equip', slot };
      if (trashMode) {
        if (save.equipped[slot]) performMove(loc, 'trash');
        return;
      }
      if (selected) {
        if (sameLoc(selected, loc)) setSelected(null);
        else performMove(selected, loc);
        return;
      }
      const item = save.equipped[slot];
      if (item) {
        const emptyIdx = save.inventory.findIndex((x) => x === null);
        if (emptyIdx !== -1) performMove(loc, { area: 'inventory', index: emptyIdx });
        else setSelected(loc);
      }
    },
    [trashMode, selected, save.equipped, save.inventory, performMove]
  );

  const handleClickForgeSlot = useCallback(
    (index: 0 | 1) => {
      if (forging) return;
      const loc: ItemLocation = { area: 'forge', index };
      if (trashMode) {
        if (save.forgeInputs[index]) performMove(loc, 'trash');
        return;
      }
      if (selected) {
        if (sameLoc(selected, loc)) setSelected(null);
        else performMove(selected, loc);
        return;
      }
      const item = save.forgeInputs[index];
      if (item) {
        const emptyIdx = save.inventory.findIndex((x) => x === null);
        if (emptyIdx !== -1) performMove(loc, { area: 'inventory', index: emptyIdx });
        else setSelected(loc);
      }
    },
    [forging, trashMode, selected, save.forgeInputs, save.inventory, performMove]
  );

  const handleClickTrashButton = useCallback(() => {
    if (selected) {
      performMove(selected, 'trash');
      setTrashMode(false);
    } else {
      setTrashMode((prev) => !prev);
    }
  }, [selected, performMove]);

  const handleClickMix = useCallback(() => {
    if (forging) return;
    const recipe = resolveForgeRecipe(save.forgeInputs[0], save.forgeInputs[1], save.unlockedLevel);
    if (!recipe || recipe.lockedAtLevel !== null) return;

    const crafted = createItem(recipe.kind, recipe.tier, recipe.golden);
    const isNewSecret =
      recipe.isSecret && !saveRef.current.discoveredSecrets.includes(recipe.kind);

    forgeAudio.unlock();
    forgeAudio.playAnvilSlam();
    setSelected(null);
    setTrashMode(false);
    setForging(true);

    if (forgeTimerRef.current) window.clearTimeout(forgeTimerRef.current);
    forgeTimerRef.current = window.setTimeout(() => {
      setForging(false);

      if (isNewSecret) {
        forgeAudio.playDiscovery();
        setNewRecipeToast(recipe.kind);
        setRecipeBadge(true);
        if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = window.setTimeout(() => setNewRecipeToast(null), 5000);
      } else {
        forgeAudio.playRevealItem(Boolean(crafted.golden || crafted.tier >= 2));
      }

      setForgeReveal({
        item: crafted,
        label: isNewSecret
          ? 'New Recipe Discovered!'
          : recipe.isUpgrade
            ? `Upgraded to Tier ${recipe.tier}!`
            : 'Forged!',
      });

      setSave((prev) => {
        const nextInv = [...prev.inventory];
        const nextUnclaimed = [...prev.unclaimedDrops];
        const emptyIdx = nextInv.findIndex((x) => x === null);
        if (emptyIdx !== -1) {
          nextInv[emptyIdx] = crafted;
        } else {
          nextUnclaimed.push(crafted);
        }
        const nextSecrets =
          recipe.isSecret && !prev.discoveredSecrets.includes(recipe.kind)
            ? [...prev.discoveredSecrets, recipe.kind]
            : prev.discoveredSecrets;
        return {
          ...prev,
          inventory: nextInv,
          forgeInputs: [null, null],
          unclaimedDrops: nextUnclaimed,
          discoveredSecrets: nextSecrets,
          craftedFireHammer: prev.craftedFireHammer || crafted.kind === 'fire_hammer',
          craftedIceHammer: prev.craftedIceHammer || crafted.kind === 'ice_hammer',
        };
      });
    }, 660);
  }, [forging, save.forgeInputs, save.unlockedLevel]);

  const handleClaimUnclaimed = useCallback(
    (uid: string) => {
      const emptyIdx = save.inventory.findIndex((x) => x === null);
      if (emptyIdx === -1) return;
      forgeAudio.unlock();
      forgeAudio.playCoin();
      setSave((prev) => {
        const target = prev.unclaimedDrops.find((d) => d.uid === uid);
        if (!target) return prev;
        const e = prev.inventory.findIndex((x) => x === null);
        if (e === -1) return prev;
        const nextInv = [...prev.inventory];
        nextInv[e] = target;
        return {
          ...prev,
          inventory: nextInv,
          unclaimedDrops: prev.unclaimedDrops.filter((d) => d.uid !== uid),
        };
      });
    },
    [save.inventory]
  );

  const handleDiscardUnclaimed = useCallback(
    (uid: string) => {
      const target = saveRef.current.unclaimedDrops.find((d) => d.uid === uid);
      if (target && isUntrashable(target.kind)) {
        showInfoToast("Moonblade can't be trashed!");
        return;
      }
      forgeAudio.unlock();
      forgeAudio.playEquip();
      setSave((prev) => ({
        ...prev,
        unclaimedDrops: prev.unclaimedDrops.filter((d) => d.uid !== uid),
      }));
    },
    [showInfoToast]
  );

  const handleOpenChest = useCallback(() => {
    if (chestOpened) return;
    setChestOpened(true);
    forgeAudio.unlock();
    forgeAudio.playChestOpen();
    clearRevealTimers();

    lastDrops.forEach((drop, idx) => {
      const id = window.setTimeout(() => {
        setRevealedCount(idx + 1);
        if (drop.kind === 'moonblade') {
          forgeAudio.playDiscovery();
          setForgeReveal({
            item: drop,
            label: 'Mythic Weapon Obtained!',
            isMythic: true,
          });
        } else {
          forgeAudio.playRevealItem(Boolean(drop.golden));
        }
      }, 280 + idx * 320);
      revealTimersRef.current.push(id);
    });
  }, [chestOpened, lastDrops, clearRevealTimers]);

  const handleSelectLevel = useCallback((level: number) => {
    if (level > saveRef.current.unlockedLevel) return;
    forgeAudio.unlock();
    forgeAudio.playEquip();
    setSelectedTower(false);
    setSave((prev) => ({ ...prev, selectedLevel: level }));
  }, []);

  const handleSelectTower = useCallback(() => {
    if (!saveRef.current.clearedLevels.includes(8)) return;
    forgeAudio.unlock();
    forgeAudio.playEquip();
    setSelectedTower(true);
    setTowerFloor(1);
  }, []);

  const handleStartFight = useCallback(
    (levelNumber: number, isTower = false) => {
      clearRevealTimers();
      setSelected(null);
      setTrashMode(false);
      setLastDrops([]);
      setChestOpened(false);
      setRevealedCount(0);
      setSelectedTower(isTower);
      if (isTower) {
        setTowerFloor(levelNumber);
      } else {
        setSave((prev) => ({ ...prev, selectedLevel: levelNumber }));
      }
      const allow2x = !isTower && saveRef.current.clearedLevels.includes(levelNumber);
      if (!allow2x) setSpeed2x(false);
      setPhase('FIGHTING');
      engineRef.current?.startFight(levelNumber, isTower, allow2x);
      if (allow2x) engineRef.current?.setSpeed2x(speed2x);
    },
    [clearRevealTimers, speed2x]
  );

  const handleNextLevel = useCallback(() => {
    if (selectedTower) {
      handleStartFight(towerFloor + 1, true);
    } else {
      const nextLvl = Math.min(TOTAL_LEVELS, save.selectedLevel + 1);
      handleStartFight(nextLvl, false);
    }
  }, [selectedTower, towerFloor, save.selectedLevel, handleStartFight]);

  const handleGoToMap = useCallback(() => {
    clearRevealTimers();
    setSelected(null);
    setTrashMode(false);
    setLastDrops([]);
    setChestOpened(false);
    setRevealedCount(0);
    setPhase('MAP');
  }, [clearRevealTimers]);

  const handleToggleMute = useCallback(() => {
    setSave((prev) => {
      const muted = !prev.muted;
      forgeAudio.setMuted(muted);
      return { ...prev, muted };
    });
  }, []);

  const handleToggle2x = useCallback(() => {
    if (!canUse2x) return;
    setSpeed2x((prev) => {
      const next = !prev;
      engineRef.current?.setSpeed2x(next);
      return next;
    });
  }, [canUse2x]);

  const handleOpenRecipes = useCallback(() => {
    setRecipeBadge(false);
    setShowRecipeBook(true);
  }, []);

  const handleSkipTutorial = useCallback(() => {
    setSave((prev) => ({ ...prev, tutorialSkipped: true }));
  }, []);

  const handleConfirmReset = useCallback(() => {
    clearRevealTimers();
    if (forgeTimerRef.current) window.clearTimeout(forgeTimerRef.current);
    forgeAudio.unlock();
    forgeAudio.playEquip();
    const fresh = createDefaultSave();
    fresh.muted = saveRef.current.muted;
    setSave(fresh);
    setSelectedTower(false);
    setTowerFloor(1);
    setSelected(null);
    setTrashMode(false);
    setLastDrops([]);
    setChestOpened(false);
    setRevealedCount(0);
    setForging(false);
    setForgeReveal(null);
    setNewUnlockToast(null);
    setSpeed2x(false);
    setNewRecipeToast(null);
    setRecipeBadge(false);
    setShowResetConfirm(false);
    setPhase('MAP');
    engineRef.current?.syncState(fresh.heroLevel, fresh.selectedLevel, false, fresh.equipped, 'MAP');
  }, [clearRevealTimers]);

  const heroPct =
    snapshot.heroMaxHp > 0
      ? Math.max(0, Math.min(100, (snapshot.heroHp / snapshot.heroMaxHp) * 100))
      : 0;
  const frontEnemy = snapshot.activeEnemies[0] ?? {
    name: snapshot.skeletonName,
    element: snapshot.skeletonElement,
    hp: snapshot.skeletonHp,
    maxHp: snapshot.skeletonMaxHp,
    isBoss: snapshot.skeletonIsBoss,
  };
  const backEnemy = snapshot.activeEnemies[1] ?? null;
  const skelPct =
    frontEnemy.maxHp > 0
      ? Math.max(0, Math.min(100, (frontEnemy.hp / frontEnemy.maxHp) * 100))
      : 0;
  const backPct =
    backEnemy && backEnemy.maxHp > 0
      ? Math.max(0, Math.min(100, (backEnemy.hp / backEnemy.maxHp) * 100))
      : 0;
  const bagHasRoom = save.inventory.some((x) => x === null);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#3B2112]">
      {/* TOP 60%: Battle Arena / 8-Level Map + Endless Tower */}
      <div className="relative h-[60%] min-h-0 w-full overflow-hidden">
        <canvas
          ref={canvasRef}
          className="block h-full w-full"
          aria-label="Forge Runner Cartoon Battle Arena"
        />

        {/* Low-HP Pulsing Red Vignette (< 30% HP) */}
        {snapshot.lowHpRage && phase === 'FIGHTING' && (
          <div
            className="pointer-events-none absolute inset-0 z-10 animate-heartbeat-vignette"
            style={{
              boxShadow: 'inset 0 0 85px 28px rgba(220, 38, 38, 0.85)',
            }}
            aria-hidden="true"
          />
        )}

        {/* Single-row uncluttered Top Bar */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 px-2.5 pt-2">
          {/* Top-Left: Hero HP Bar, Level, Rage & Moonblade indicator */}
          <div className="w-[195px] lg:w-[235px] shrink-0">
            <div className="mb-0.5 flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1">
                <span className="font-display text-sm font-bold leading-none text-[#FFF8E7] cartoon-text-outline whitespace-nowrap">
                  Hero
                </span>
                {snapshot.lowHpRage && (
                  <span className="cartoon-badge rounded bg-[#DC2626] px-1 py-0 text-[8px] font-black text-[#FDE047] animate-pulse whitespace-nowrap">
                    RAGE +25%
                  </span>
                )}
              </div>
              <span className="cartoon-badge rounded-md bg-[#FDE047] px-1.5 py-0.5 font-mono text-[9.5px] font-bold leading-none text-[#2A1A10] whitespace-nowrap">
                Lv {snapshot.heroLevel}
              </span>
            </div>
            <div className="relative h-4.5 w-full overflow-hidden rounded-full border-[2.5px] border-[#160B21] bg-[#2D173A] shadow-[0_2px_0_#160B21]">
              <div
                className={`h-full origin-left transition-transform duration-100 ${
                  snapshot.lowHpRage
                    ? 'bg-gradient-to-b from-[#F87171] to-[#DC2626]'
                    : 'bg-gradient-to-b from-[#4ADE80] to-[#16A34A]'
                }`}
                style={{ transform: `scaleX(${heroPct / 100})` }}
              />
              <span className="absolute inset-0 flex items-center justify-center font-mono text-[10px] font-bold tabular-nums text-[#FFF8E7] cartoon-text-outline">
                {snapshot.heroHp}/{snapshot.heroMaxHp}
              </span>
            </div>
            {save.equipped.weapon?.kind === 'moonblade' && phase === 'FIGHTING' && (
              <div className="mt-0.5 text-[9px] font-black text-[#E0F2FE] cartoon-text-outline whitespace-nowrap">
                ☽ {snapshot.moonSlashStep === 2 ? 'NEXT HIT: ALL-ENEMY CLEAVE!' : `Moon Cleave ${snapshot.moonSlashStep}/3`}
              </div>
            )}
          </div>

          {/* Center: Small Icon-Only Buttons in ONE row */}
          <div className="pointer-events-auto flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => engineRef.current?.togglePause()}
              disabled={phase !== 'FIGHTING'}
              className="cartoon-btn flex h-7 w-7 items-center justify-center rounded-lg bg-[#FDE047] text-[#2A1A10]"
              aria-label={snapshot.paused ? 'Resume fight' : 'Pause fight'}
              title={snapshot.paused ? 'Resume (Esc)' : 'Pause (Esc)'}
            >
              {snapshot.paused ? (
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              ) : (
                <Pause className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              )}
            </button>

            {canUse2x && (
              <button
                type="button"
                onClick={handleToggle2x}
                className={`cartoon-btn flex h-7 items-center gap-0.5 rounded-lg px-1.5 font-mono text-[10px] font-black ${
                  speed2x ? 'bg-[#4ADE80] text-[#052E16]' : 'bg-[#FFF8E7] text-[#2A1A10]'
                }`}
                aria-label={speed2x ? 'Switch to 1x speed' : 'Switch to 2x speed'}
                title={speed2x ? '2× Speed ON (Replay)' : 'Toggle 2× Speed (Replay)'}
              >
                <FastForward className="h-3 w-3" aria-hidden="true" />
                <span>{speed2x ? '2×' : '1×'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleToggleMute}
              className="cartoon-btn flex h-7 w-7 items-center justify-center rounded-lg bg-[#FFF8E7] text-[#2A1A10]"
              aria-label={save.muted ? 'Unmute audio' : 'Mute audio'}
              title={save.muted ? 'Unmute audio' : 'Mute audio'}
            >
              {save.muted ? (
                <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowHowToPlay(true)}
              className="cartoon-btn flex h-7 w-7 items-center justify-center rounded-lg bg-[#FFF8E7] text-[#2A1A10]"
              aria-label="How to Play"
              title="How to Play"
            >
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleOpenRecipes}
              className="cartoon-btn relative flex h-7 w-7 items-center justify-center rounded-lg bg-[#FDE047] text-[#2A1A10]"
              aria-label="Recipe Book"
              title="Recipe Book"
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              {recipeBadge && (
                <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border border-[#2A1A10] bg-[#EF4444]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowResetConfirm(true)}
              className="cartoon-btn flex h-7 w-7 items-center justify-center rounded-lg bg-[#DC2626] text-white hover:bg-[#EF4444]"
              aria-label="Reset Game"
              title="Reset Game"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Top-Right: Wide Enemy Corner — Full Name, Full HP Bar, & Back Enemy Bar when fighting together */}
          <div className="w-[240px] lg:w-[300px] shrink-0">
            <div className="mb-0.5 flex items-center justify-between gap-1.5">
              <span className="cartoon-badge rounded-md bg-[#FFF8E7] px-1.5 py-0.5 font-mono text-[9.5px] font-bold leading-none text-[#2A1A10] whitespace-nowrap shrink-0">
                {snapshot.isTower ? `Fl.${snapshot.towerFloor}` : `Lv ${snapshot.skeletonLevel}`}
                {snapshot.waveCount > 1 ? ` · W${snapshot.waveIndex + 1}/${snapshot.waveCount}` : ''}
              </span>
              <span className="font-display text-sm font-bold leading-none text-[#FFF8E7] cartoon-text-outline whitespace-nowrap">
                {frontEnemy.name}
              </span>
            </div>
            <div className="relative h-4.5 w-full overflow-hidden rounded-full border-[2.5px] border-[#160B21] bg-[#3B0A1A] shadow-[0_2px_0_#160B21]">
              <div
                className={`h-full origin-left transition-transform duration-100 ${
                  frontEnemy.element === 'fire'
                    ? 'bg-gradient-to-b from-[#FB923C] to-[#DC2626]'
                    : frontEnemy.element === 'ice'
                      ? 'bg-gradient-to-b from-[#7DD3FC] to-[#0284C7]'
                      : 'bg-gradient-to-b from-[#F87171] to-[#B91C1C]'
                }`}
                style={{ transform: `scaleX(${skelPct / 100})` }}
              />
              <span className="absolute inset-0 flex items-center justify-center font-mono text-[10px] font-bold tabular-nums text-[#FFF8E7] cartoon-text-outline">
                {frontEnemy.hp}/{frontEnemy.maxHp}
              </span>
            </div>
            <div className="mt-0.5 flex items-center justify-end gap-1.5 text-[9.5px] font-extrabold text-[#FFF8E7] cartoon-text-outline whitespace-nowrap">
              {snapshot.isHard && phase === 'FIGHTING' && (
                <span className="inline-flex items-center gap-0.5 rounded bg-[#DC2626] px-1 py-0 text-[8px] font-black text-white border border-[#160B21]">
                  <Skull className="h-2.5 w-2.5" aria-hidden="true" />
                  HARD
                </span>
              )}
              <span>{getWeaknessLabel(frontEnemy.element)}</span>
            </div>

            {/* Secondary mini HP bar when 2 enemies are fighting TOGETHER */}
            {backEnemy && (
              <div className="mt-0.5 flex items-center gap-1.5">
                <span className="text-[9px] font-extrabold text-[#FFF8E7]/90 cartoon-text-outline whitespace-nowrap">
                  Back: {backEnemy.name}
                </span>
                <div className="relative h-3 flex-1 overflow-hidden rounded-full border-2 border-[#160B21] bg-[#3B0A1A]">
                  <div
                    className={`h-full origin-left transition-transform duration-100 ${
                      backEnemy.element === 'fire'
                        ? 'bg-gradient-to-b from-[#FB923C] to-[#DC2626]'
                        : backEnemy.element === 'ice'
                          ? 'bg-gradient-to-b from-[#7DD3FC] to-[#0284C7]'
                          : 'bg-gradient-to-b from-[#F87171] to-[#B91C1C]'
                    }`}
                    style={{ transform: `scaleX(${backPct / 100})` }}
                  />
                  <span className="absolute inset-0 flex items-center justify-center font-mono text-[8px] font-bold tabular-nums text-white">
                    {backEnemy.hp}/{backEnemy.maxHp}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Info Toast (e.g. Moonblade untrashable warning) */}
        {infoToast && (
          <div className="pointer-events-none animate-pop-in absolute left-1/2 top-[48px] z-50 -translate-x-1/2 rounded-xl border-[2.5px] border-[#FDE047] bg-[#2A1A10]/95 px-3.5 py-1 text-xs font-extrabold text-[#FDE047] shadow-[0_3px_0_#160B21]">
            {infoToast}
          </div>
        )}

        {/* Active BLOCK Button during fights (mouse, touch, or Spacebar!) */}
        {phase === 'FIGHTING' && !snapshot.paused && !snapshot.slowMo && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                engineRef.current?.triggerBlock();
              }}
              onClick={() => engineRef.current?.triggerBlock()}
              disabled={snapshot.blockCooldown > 0 && !snapshot.blockActive}
              className={`pointer-events-auto cartoon-btn flex items-center gap-2 rounded-2xl px-6 py-2 font-display text-lg font-bold leading-none transition-all ${
                snapshot.blockActive
                  ? 'bg-[#BAE6FD] text-[#0C2D48] ring-4 ring-white'
                  : snapshot.enemyTelegraphing
                    ? 'animate-block-pulse bg-gradient-to-b from-[#FDE047] to-[#EF4444] text-[#2A1A10]'
                    : 'bg-[#FFF8E7]/95 text-[#2A1A10] hover:bg-[#FDE047]'
              }`}
              aria-label="Block incoming attack (Space)"
            >
              <Shield className="h-5 w-5 stroke-[2.6]" aria-hidden="true" />
              <span>{snapshot.blockActive ? 'BLOCKING!' : snapshot.enemyTelegraphing ? 'BLOCK NOW!' : 'BLOCK'}</span>
              <span className="rounded bg-[#2A1A10]/15 px-1.5 py-0.5 font-mono text-[10px] font-black">
                Space
              </span>
            </button>
          </div>
        )}

        {/* New Gradual Unlock Celebratory Banner */}
        {newUnlockToast && newUnlockToast.length > 0 && (
          <button
            type="button"
            onClick={() => setNewUnlockToast(null)}
            className="pointer-events-auto animate-pop-in absolute left-1/2 top-[48px] z-40 -translate-x-1/2 flex items-center gap-2 rounded-2xl border-[3px] border-[#FDE047] bg-[#4C1D95]/96 px-4 py-1.5 shadow-[0_0_0_2px_#160B21,0_0_16px_rgba(253,224,71,0.55)]"
          >
            <Sparkles className="h-4 w-4 text-[#FDE047] shrink-0" aria-hidden="true" />
            <div className="text-left leading-tight">
              <div className="text-[10px] font-black uppercase tracking-wide text-[#FDE047]">
                New unlock!
              </div>
              <div className="text-xs font-extrabold text-white whitespace-nowrap">
                {newUnlockToast.join(' · ')}
              </div>
            </div>
          </button>
        )}

        {/* New Secret Recipe Discovery Toast */}
        {newRecipeToast && (
          <button
            type="button"
            onClick={() => setNewRecipeToast(null)}
            className="pointer-events-auto animate-pop-in absolute left-1/2 top-[48px] z-40 -translate-x-1/2 flex items-center gap-2 rounded-2xl border-[3px] border-[#5EEAD4] bg-[#134E4A]/96 px-3.5 py-1.5 shadow-[0_0_0_2px_#160B21,0_0_16px_rgba(94,234,212,0.65)]"
          >
            <Sparkles className="h-4 w-4 text-[#FDE047] shrink-0" aria-hidden="true" />
            <ItemArt kind={newRecipeToast} tier={1} className="h-7 w-7 shrink-0" />
            <div className="text-left leading-tight">
              <div className="text-[10px] font-black uppercase tracking-wide text-[#FDE047]">
                New Recipe Discovered!
              </div>
              <div className="text-xs font-extrabold text-white whitespace-nowrap">
                {ITEM_DEFS[newRecipeToast].name} — {ITEM_DEFS[newRecipeToast].shortDesc}
              </div>
            </div>
          </button>
        )}

        {/* Persistent Unclaimed Drops Tray */}
        {save.unclaimedDrops.length > 0 && phase !== 'FIGHTING' && (
          <div className="pointer-events-auto absolute left-2.5 top-[56px] z-30 flex max-w-[260px] flex-col gap-1 rounded-xl border-[3px] border-[#FDE047] bg-[#451A03]/95 p-1.5 shadow-[0_0_0_2px_#2A1A10]">
            <div className="text-[10px] font-extrabold text-[#FDE047]">
              Unclaimed Drops ({save.unclaimedDrops.length})
            </div>
            <div className="flex flex-wrap gap-1 max-h-[96px] overflow-y-auto">
              {save.unclaimedDrops.map((item) => (
                <div
                  key={item.uid}
                  className="flex items-center gap-1 rounded-lg border-2 border-[#2A1A10] bg-[#6B3F1F] px-1.5 py-0.5"
                >
                  <ItemArt kind={item.kind} tier={item.tier} golden={item.golden} className="h-5 w-5 shrink-0" />
                  <span className="text-[9.5px] font-bold text-[#FFF8E7] whitespace-nowrap">
                    {item.golden ? '★ ' : ''}
                    {ITEM_DEFS[item.kind].name} T{item.tier}
                  </span>
                  <button
                    type="button"
                    disabled={!bagHasRoom}
                    onClick={() => handleClaimUnclaimed(item.uid)}
                    className="cartoon-btn rounded bg-[#4ADE80] px-1.5 py-0.5 text-[9px] font-bold text-[#052E16]"
                    title={bagHasRoom ? 'Move to bag' : 'Free a bag slot first'}
                  >
                    Claim
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDiscardUnclaimed(item.uid)}
                    className="cartoon-btn rounded bg-[#DC2626] p-0.5 text-white"
                    aria-label={`Discard ${ITEM_DEFS[item.kind].name}`}
                    title="Discard item"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* LEVEL MAP (with inline Tutorial Banner + Endless Tower) */}
        {phase === 'MAP' && (
          <LevelMap
            unlockedLevel={save.unlockedLevel}
            clearedLevels={save.clearedLevels}
            selectedLevel={save.selectedLevel}
            selectedTower={selectedTower}
            towerFloor={towerFloor}
            towerBestFloor={save.towerBestFloor}
            highlightFight={Boolean(guide?.highlightFight)}
            tutorialText={guide?.text ?? null}
            onSkipTutorial={handleSkipTutorial}
            onSelectLevel={handleSelectLevel}
            onSelectTower={handleSelectTower}
            onStartFight={handleStartFight}
          />
        )}

        {/* VICTORY OVERLAY: Tap-to-Open Treasure Chest + One-by-One Drop Reveal */}
        {phase === 'VICTORY' && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex flex-col items-center justify-end gap-2 px-3">
            {guide?.text && (
              <div className="pointer-events-auto flex items-center gap-2 rounded-xl border-[2.5px] border-[#160B21] bg-[#FDE047] px-3 py-0.5 text-[11px] font-extrabold text-[#2A1A10] shadow-[0_2px_0_#160B21]">
                <span>{guide.text}</span>
                <button
                  type="button"
                  onClick={handleSkipTutorial}
                  className="rounded border-2 border-[#2A1A10] bg-[#FFF8E7] px-2 text-[9.5px] font-extrabold"
                >
                  Skip
                </button>
              </div>
            )}

            <div className="pointer-events-auto animate-pop-in flex flex-col items-center gap-1.5 rounded-2xl border-[4px] border-[#F59E0B] bg-[#5B351A]/95 px-4 py-2 shadow-[0_0_0_3px_#2A1A10,0_4px_0_3px_#2A1A10]">
              <span className="font-display text-lg font-bold leading-none text-[#FDE047] cartoon-text-outline">
                {selectedTower
                  ? `Tower Floor ${towerFloor} Cleared!`
                  : save.selectedLevel === TOTAL_LEVELS
                    ? 'Boss Defeated! Endless Tower Unlocked!'
                    : `Level ${save.selectedLevel} Won!`}
              </span>

              {!chestOpened ? (
                <button
                  type="button"
                  onClick={handleOpenChest}
                  className="group flex flex-col items-center gap-0.5 rounded-xl border-2 border-[#FDE047] bg-[#3E2210]/90 px-5 py-1.5 transition-transform hover:scale-105 active:scale-95"
                >
                  <TreasureChestArt opened={false} className="h-16 w-20 animate-bounce" />
                  <span className="font-display text-sm font-bold text-[#FDE047] cartoon-text-outline">
                    Tap Chest to Open! ({lastDrops.length} {lastDrops.length === 1 ? 'Item' : 'Items'})
                  </span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <TreasureChestArt opened className="h-12 w-14 shrink-0" />
                  <div className="flex items-center gap-2">
                    {lastDrops.map((drop, idx) => {
                      const revealed = idx < revealedCount;
                      const isUnclaimed = save.unclaimedDrops.some((u) => u.uid === drop.uid);
                      return (
                        <div
                          key={drop.uid}
                          className={`flex flex-col items-center rounded-xl border-[2.5px] px-2.5 py-1 transition-all duration-200 ${
                            revealed
                              ? drop.golden
                                ? 'animate-pop-in border-[#FDE047] bg-gradient-to-b from-[#A16207] to-[#713F12] shadow-[0_0_12px_rgba(253,224,71,0.65)]'
                                : isUnclaimed
                                  ? 'animate-pop-in border-[#FDE047] bg-[#451A03]'
                                  : 'animate-pop-in border-[#2A1A10] bg-[#3E2210]'
                              : 'border-[#2A1A10]/60 bg-[#2A1A10]/40 opacity-35'
                          }`}
                        >
                          {revealed ? (
                            <>
                              <ItemArt
                                kind={drop.kind}
                                tier={drop.tier}
                                golden={drop.golden}
                                className="h-9 w-9"
                              />
                              <span className="mt-0.5 text-[9.5px] font-bold text-[#FFF8E7] whitespace-nowrap">
                                {drop.golden ? '★ ' : ''}
                                {ITEM_DEFS[drop.kind].name} T{drop.tier}
                              </span>
                              {drop.golden && (
                                <span className="text-[8px] font-black text-[#FEF08A]">
                                  GOLDEN +25%
                                </span>
                              )}
                              {isUnclaimed && (
                                <span className="text-[8px] font-extrabold text-[#FDE047]">
                                  In Unclaimed
                                </span>
                              )}
                            </>
                          ) : (
                            <div className="flex h-12 w-12 items-center justify-center font-display text-lg font-bold text-[#FDE047]/60">
                              ?
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="pointer-events-auto flex items-center gap-2.5">
              {(selectedTower || save.selectedLevel < TOTAL_LEVELS) && (
                <div className="relative">
                  {guide?.highlightFight && (
                    <ArrowDown
                      className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 h-5 w-5 animate-bounce text-[#FDE047] drop-shadow-[0_2px_0_#2A1A10]"
                      strokeWidth={3.5}
                      aria-hidden="true"
                    />
                  )}
                  <button
                    type="button"
                    onClick={handleNextLevel}
                    className={`cartoon-btn flex items-center gap-1.5 rounded-2xl bg-gradient-to-b from-[#FDE047] to-[#F59E0B] px-6 py-2 font-display text-lg font-bold leading-none text-[#2A1A10] hover:brightness-105 ${
                      guide?.highlightFight ? 'ring-4 ring-white/90' : ''
                    }`}
                  >
                    <span>{selectedTower ? 'Next Floor' : 'Next Level'}</span>
                    <ArrowRight className="h-5 w-5 stroke-[2.8]" aria-hidden="true" />
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={handleGoToMap}
                className="cartoon-btn flex items-center gap-1.5 rounded-2xl bg-[#FFF8E7] px-6 py-2 font-display text-lg font-bold leading-none text-[#2A1A10] hover:brightness-105"
              >
                <MapIcon className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
                <span>Go to Map</span>
              </button>
            </div>
          </div>
        )}

        {/* DEFEAT OVERLAY (shows exact remaining enemy HP!) */}
        {phase === 'DEFEAT' && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex flex-col items-center justify-end gap-2 px-3">
            <div className="pointer-events-auto animate-pop-in rounded-xl border-[3.5px] border-[#EF4444] bg-[#450A0A]/94 px-4 py-1.5 text-center shadow-[0_3px_0_#2A1A10]">
              <div className="font-display text-lg font-bold leading-tight text-[#FFF8E7] cartoon-text-outline">
                {selectedTower
                  ? `Defeated on Tower Floor ${towerFloor}! (Best: Fl.${save.towerBestFloor})`
                  : `Defeated on Level ${save.selectedLevel}!`}
              </div>
              <div className="text-xs font-extrabold text-[#FCA5A5]">
                Enemy HP left:{' '}
                {snapshot.activeEnemies.length > 0
                  ? snapshot.activeEnemies
                      .map((e) => `${e.name} ${e.hp}/${e.maxHp}`)
                      .join(' · ')
                  : `${frontEnemy.name} ${frontEnemy.hp}/${frontEnemy.maxHp}`}
              </div>
            </div>
            <div className="pointer-events-auto flex items-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  handleStartFight(selectedTower ? towerFloor : save.selectedLevel, selectedTower)
                }
                className="cartoon-btn flex items-center gap-1.5 rounded-2xl bg-gradient-to-b from-[#FDE047] to-[#F59E0B] px-6 py-2 font-display text-lg font-bold leading-none text-[#2A1A10] hover:brightness-105"
              >
                <RotateCcw className="h-5 w-5 stroke-[2.8]" aria-hidden="true" />
                <span>Retry</span>
              </button>
              <button
                type="button"
                onClick={handleGoToMap}
                className="cartoon-btn flex items-center gap-1.5 rounded-2xl bg-[#FFF8E7] px-6 py-2 font-display text-lg font-bold leading-none text-[#2A1A10] hover:brightness-105"
              >
                <MapIcon className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
                <span>Go to Map</span>
              </button>
            </div>
          </div>
        )}

        {/* Pause Overlay */}
        {phase === 'FIGHTING' && snapshot.paused && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#2A1A10]/45">
            <button
              type="button"
              onClick={() => engineRef.current?.setPaused(false)}
              className="cartoon-btn flex items-center gap-2 rounded-2xl bg-[#FDE047] px-8 py-3 font-display text-2xl font-bold text-[#2A1A10]"
            >
              <Play className="h-6 w-6 fill-current" aria-hidden="true" />
              <span>Paused — Resume</span>
            </button>
          </div>
        )}
      </div>

      {/* BOTTOM 40%: Three Gold-Framed Wooden Panels */}
      <div className="h-[40%] min-h-0 w-full overflow-hidden">
        <BottomPanels
          unlockedLevel={save.unlockedLevel}
          forging={forging}
          equipped={save.equipped}
          inventory={save.inventory}
          forgeInputs={forgeInputs}
          stats={stats}
          selected={selected}
          trashMode={trashMode}
          guideHighlight={guide?.panelHighlight ?? null}
          onSelectInventory={handleSelectInventory}
          onDoubleClickInventory={handleDoubleClickInventory}
          onClickEquipSlot={handleClickEquipSlot}
          onClickForgeSlot={handleClickForgeSlot}
          onClickTrashButton={handleClickTrashButton}
          onClickMix={handleClickMix}
          onDragDrop={performMove}
        />
      </div>

      {/* Big Upgrade / Craft / Moonblade Reveal Modal */}
      {forgeReveal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#160B21]/78 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setForgeReveal(null)}
        >
          <div
            className={`cartoon-wood-panel animate-reveal-burst flex w-full max-w-[330px] flex-col items-center gap-2 p-5 text-center ${
              forgeReveal.isMythic || forgeReveal.item.kind === 'moonblade'
                ? 'animate-moon-shimmer bg-gradient-to-b from-[#1E3A5F] via-[#312E81] to-[#1E1B4B]'
                : forgeReveal.item.golden
                  ? 'ring-4 ring-[#FDE047]'
                  : ''
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className={`flex items-center gap-1.5 text-xs font-black uppercase tracking-wide ${
                forgeReveal.item.kind === 'moonblade' ? 'text-[#E0F2FE]' : 'text-[#FDE047]'
              }`}
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{forgeReveal.label}</span>
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </div>

            <div
              className={`relative flex h-28 w-28 items-center justify-center rounded-2xl border-[3.5px] ${
                forgeReveal.item.kind === 'moonblade'
                  ? 'border-[#E0F2FE] bg-gradient-to-b from-[#0F172A] to-[#1E3A5F] shadow-[0_0_28px_rgba(224,242,254,0.65)]'
                  : 'border-[#FDE047] bg-gradient-to-b from-[#4A2666] to-[#1F1629] shadow-[0_0_24px_rgba(253,224,71,0.5)]'
              }`}
            >
              <ItemArt
                kind={forgeReveal.item.kind}
                tier={forgeReveal.item.tier}
                golden={forgeReveal.item.golden}
                className="h-24 w-24"
              />
            </div>

            <div className="font-display text-2xl font-bold leading-tight text-[#FFF8E7] cartoon-text-outline">
              {forgeReveal.item.golden ? '★ ' : ''}
              {ITEM_DEFS[forgeReveal.item.kind].name}
              {forgeReveal.item.kind === 'moonblade' ? ' ☽' : ` T${forgeReveal.item.tier}`}
            </div>
            {forgeReveal.item.kind === 'moonblade' && (
              <div className="rounded-full border-2 border-[#160B21] bg-[#E0F2FE] px-2.5 py-0.5 text-[10px] font-black text-[#0F172A]">
                MYTHIC · CANNOT BE TRASHED
              </div>
            )}
            {forgeReveal.item.golden && (
              <div className="rounded-full border-2 border-[#2A1A10] bg-[#FDE047] px-2.5 py-0.5 text-[10px] font-black text-[#713F12]">
                GOLDEN +25% STRONGER
              </div>
            )}
            <div className="text-xs font-bold text-[#FDE68A]">
              {(() => {
                const st = getItemStats(forgeReveal.item);
                const list: string[] = [];
                if (st.health) list.push(`+${st.health} HP`);
                if (st.attack) list.push(`+${st.attack} ATK`);
                if (st.defense) list.push(`+${st.defense} DEF`);
                if (st.luck) list.push(`+${st.luck} LUCK`);
                return list.join(' · ');
              })()}
            </div>
            <div className="text-[11px] font-bold text-[#FFF8E7]/90">
              {ITEM_DEFS[forgeReveal.item.kind].shortDesc}
            </div>

            <button
              type="button"
              onClick={() => setForgeReveal(null)}
              className={`cartoon-btn mt-1 rounded-xl px-7 py-1.5 font-display text-lg font-bold text-[#2A1A10] ${
                forgeReveal.item.kind === 'moonblade'
                  ? 'bg-gradient-to-b from-[#E0F2FE] to-[#7DD3FC]'
                  : 'bg-gradient-to-b from-[#FDE047] to-[#F59E0B]'
              }`}
            >
              Awesome!
            </button>
          </div>
        </div>
      )}

      {/* Modals */}
      {showHowToPlay && <HowToPlayModal onClose={() => setShowHowToPlay(false)} />}
      {showRecipeBook && (
        <RecipeBookModal
          discoveredSecrets={save.discoveredSecrets}
          onClose={() => setShowRecipeBook(false)}
        />
      )}
      {showResetConfirm && (
        <ResetConfirmModal
          onCancel={() => setShowResetConfirm(false)}
          onConfirm={handleConfirmReset}
        />
      )}
    </div>
  );
}
