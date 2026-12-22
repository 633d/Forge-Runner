import { useCallback, useEffect, useRef, useState } from 'react';
import { Trash2, Plus, ArrowRight, Lock, ArrowDown, Sparkles, Hammer } from 'lucide-react';
import {
  FORGE_RECIPE_TEXT,
  ITEM_DEFS,
  canEquipInSlot,
  getItemStats,
  isUntrashable,
  resolveForgeRecipe,
} from '../game/items';
import type {
  ComputedStats,
  EquipSlot,
  EquippedItems,
  ItemInstance,
  ItemKind,
  ItemLocation,
} from '../game/types';
import { CartoonHeroPortrait, EmptySlotIcon, ItemArt, StatIcon } from './CartoonArt';

interface BottomPanelsProps {
  unlockedLevel: number;
  forging: boolean;
  equipped: EquippedItems;
  inventory: (ItemInstance | null)[];
  forgeInputs: [ItemInstance | null, ItemInstance | null];
  stats: ComputedStats;
  selected: ItemLocation | null;
  trashMode: boolean;
  guideHighlight: 'mix' | 'equip_fire' | 'equip_ice' | null;
  onSelectInventory: (index: number) => void;
  onDoubleClickInventory: (index: number) => void;
  onClickEquipSlot: (slot: EquipSlot) => void;
  onClickForgeSlot: (index: 0 | 1) => void;
  onClickTrashButton: () => void;
  onClickMix: () => void;
  onDragDrop: (from: ItemLocation, to: ItemLocation | 'trash') => void;
}

type DropTarget = ItemLocation | 'trash';

interface DragState {
  from: ItemLocation;
  item: ItemInstance;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
  curX: number;
  curY: number;
  active: boolean;
  snapTarget: DropTarget | null;
  snapX: number;
  snapY: number;
}

interface SlideBackState {
  item: ItemInstance;
  x: number;
  y: number;
  active: boolean;
  toX: number;
  toY: number;
}

const TIER_LABEL: Record<1 | 2 | 3, string> = {
  1: 'I',
  2: 'II',
  3: 'III',
};

const TIER_BADGE_BG: Record<1 | 2 | 3, string> = {
  1: 'bg-[#E2E8F0] text-[#2A1A10]',
  2: 'bg-[#38BDF8] text-[#0C2D48]',
  3: 'bg-[#FDE047] text-[#2A1A10]',
};

function getItemCellBg(kind: ItemKind, golden?: boolean): string {
  if (kind === 'moonblade') {
    return 'bg-gradient-to-b from-[#1E3A5F] via-[#334155] to-[#0F172A] ring-2 ring-inset ring-[#E0F2FE] shadow-[inset_0_0_12px_rgba(186,230,253,0.45)]';
  }
  if (golden) {
    return 'bg-gradient-to-b from-[#92400E]/95 via-[#713F12]/95 to-[#422006]/95 ring-2 ring-inset ring-[#FDE047] shadow-[inset_0_0_8px_rgba(253,224,71,0.35)]';
  }
  if (kind === 'steam_hammer' || kind === 'mist_shield') {
    return 'bg-gradient-to-b from-[#0F766E]/90 via-[#155E75]/90 to-[#7C2D12]/90';
  }
  if (kind === 'flame' || kind === 'fire_hammer' || kind === 'fire_shield') {
    return 'bg-gradient-to-b from-[#7C2D12]/90 to-[#431407]/95';
  }
  if (kind === 'ice_cube' || kind === 'ice_hammer' || kind === 'ice_shield') {
    return 'bg-gradient-to-b from-[#075985]/90 to-[#0C2D48]/95';
  }
  if (kind === 'necklace' || kind === 'charm') {
    return 'bg-gradient-to-b from-[#713F12]/90 to-[#422006]/95';
  }
  return 'bg-gradient-to-b from-[#57341B]/95 to-[#3B2110]/95';
}

function formatTooltip(item: ItemInstance): string {
  const def = ITEM_DEFS[item.kind];
  const st = getItemStats(item);
  const parts: string[] = [];
  if (st.health) parts.push(`+${st.health} HP`);
  if (st.attack) parts.push(`+${st.attack} ATK`);
  if (st.defense) parts.push(`+${st.defense} DEF`);
  if (st.luck) parts.push(`+${st.luck} LUCK`);
  const goldTag = item.golden ? ' [GOLDEN +25%]' : '';
  const tierStr = item.kind === 'moonblade' ? ' [MYTHIC]' : ` T${item.tier}`;
  return `${def.name}${tierStr}${goldTag} (${parts.join(', ')}) — ${def.shortDesc}`;
}

function sameLocation(a: ItemLocation | null, b: ItemLocation): boolean {
  if (!a || a.area !== b.area) return false;
  if (a.area === 'inventory' && b.area === 'inventory') return a.index === b.index;
  if (a.area === 'equip' && b.area === 'equip') return a.slot === b.slot;
  if (a.area === 'forge' && b.area === 'forge') return a.index === b.index;
  return false;
}

function sameTarget(a: DropTarget | null, b: DropTarget): boolean {
  if (!a) return false;
  if (a === 'trash' || b === 'trash') return a === b;
  return sameLocation(a, b);
}

function targetKey(t: DropTarget): string {
  if (t === 'trash') return 'trash';
  if (t.area === 'inventory') return `inv_${t.index}`;
  if (t.area === 'equip') return `eq_${t.slot}`;
  return `fg_${t.index}`;
}

function ItemTile({ item, dimmed = false }: { item: ItemInstance; dimmed?: boolean }) {
  return (
    <div
      className={`relative flex h-full w-full select-none items-center justify-center rounded-[7px] pointer-events-none ${getItemCellBg(item.kind, item.golden)} ${dimmed ? 'opacity-25' : ''}`}
      title={formatTooltip(item)}
    >
      <ItemArt
        kind={item.kind}
        tier={item.tier}
        golden={item.golden}
        className="h-[88%] w-[88%] drop-shadow-[0_2px_0_rgba(42,26,16,0.7)]"
      />
      {item.golden && (
        <span
          className="absolute left-0.5 top-0.5 rounded bg-[#FDE047] px-[2px] text-[8px] font-black leading-none text-[#713F12] border border-[#2A1A10]"
          aria-label="Golden"
        >
          ★
        </span>
      )}
      <span
        className={`absolute bottom-0.5 right-0.5 rounded px-1 font-mono text-[8.5px] font-bold leading-none border border-[#2A1A10] ${
          item.kind === 'moonblade'
            ? 'bg-[#E0F2FE] text-[#0F172A]'
            : item.golden
              ? 'bg-[#FEF08A] text-[#713F12]'
              : TIER_BADGE_BG[item.tier]
        }`}
      >
        {item.kind === 'moonblade' ? '☽' : TIER_LABEL[item.tier]}
      </span>
    </div>
  );
}

export function BottomPanels({
  unlockedLevel,
  forging,
  equipped,
  inventory,
  forgeInputs,
  stats,
  selected,
  trashMode,
  guideHighlight,
  onSelectInventory,
  onDoubleClickInventory,
  onClickEquipSlot,
  onClickForgeSlot,
  onClickTrashButton,
  onClickMix,
  onDragDrop,
}: BottomPanelsProps) {
  const slotRefs = useRef<Map<string, HTMLElement>>(new Map());
  const registerSlotRef = useCallback(
    (key: string) => (el: HTMLElement | null) => {
      if (el) slotRefs.current.set(key, el);
      else slotRefs.current.delete(key);
    },
    []
  );

  const [drag, setDrag] = useState<DragState | null>(null);
  const [slideBack, setSlideBack] = useState<SlideBackState | null>(null);
  const dragRef = useRef<DragState | null>(null);
  dragRef.current = drag;
  const suppressClickRef = useRef(false);
  const slideTimerRef = useRef<number | null>(null);

  const equipRef = useRef(equipped);
  equipRef.current = equipped;
  const invRef = useRef(inventory);
  invRef.current = inventory;
  const forgeRef = useRef(forgeInputs);
  forgeRef.current = forgeInputs;

  const isTargetValid = useCallback((item: ItemInstance, from: ItemLocation, target: DropTarget): boolean => {
    if (target === 'trash') {
      return !isUntrashable(item.kind);
    }
    if (sameLocation(from, target)) return false;

    const targetItem =
      target.area === 'inventory'
        ? invRef.current[target.index]
        : target.area === 'equip'
          ? equipRef.current[target.slot]
          : forgeRef.current[target.index];

    if (target.area === 'forge' && item.kind === 'moonblade') return false;
    if (target.area === 'equip' && !canEquipInSlot(item, target.slot)) return false;
    if (from.area === 'equip' && targetItem && !canEquipInSlot(targetItem, from.slot)) return false;
    if (from.area === 'forge' && targetItem?.kind === 'moonblade') return false;
    return true;
  }, []);

  const findNearestValidTarget = useCallback(
    (item: ItemInstance, from: ItemLocation, x: number, y: number): { target: DropTarget; cx: number; cy: number } | null => {
      const candidates: DropTarget[] = [
        { area: 'equip', slot: 'weapon' },
        { area: 'equip', slot: 'shield' },
        { area: 'equip', slot: 'necklace' },
        { area: 'equip', slot: 'extra' },
        { area: 'forge', index: 0 },
        { area: 'forge', index: 1 },
        'trash',
        ...Array.from({ length: 12 }, (_, i) => ({ area: 'inventory' as const, index: i })),
      ];

      let best: { target: DropTarget; cx: number; cy: number; dist: number } | null = null;
      const MAGNET_RADIUS = 88;

      for (const cand of candidates) {
        if (!isTargetValid(item, from, cand)) continue;
        const el = slotRefs.current.get(targetKey(cand));
        if (!el) continue;
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const inside = x >= r.left - 8 && x <= r.right + 8 && y >= r.top - 8 && y <= r.bottom + 8;
        const dist = inside ? 0 : Math.hypot(x - cx, y - cy);
        if (dist <= MAGNET_RADIUS) {
          if (!best || dist < best.dist) {
            best = { target: cand, cx, cy, dist };
          }
        }
      }
      return best ? { target: best.target, cx: best.cx, cy: best.cy } : null;
    },
    [isTargetValid]
  );

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const cur = dragRef.current;
      if (!cur) return;
      const moved = Math.hypot(e.clientX - cur.startX, e.clientY - cur.startY);
      const active = cur.active || moved >= 7;
      if (!active) return;

      const snap = findNearestValidTarget(cur.item, cur.from, e.clientX, e.clientY);
      setDrag({
        ...cur,
        active: true,
        curX: e.clientX,
        curY: e.clientY,
        snapTarget: snap ? snap.target : null,
        snapX: snap ? snap.cx : e.clientX,
        snapY: snap ? snap.cy : e.clientY,
      });
    };

    const onUp = () => {
      const cur = dragRef.current;
      if (!cur) return;
      setDrag(null);
      if (!cur.active) return;

      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 60);

      if (cur.snapTarget) {
        onDragDrop(cur.from, cur.snapTarget);
      } else {
        // Spring slide back to origin slot!
        if (slideTimerRef.current) window.clearTimeout(slideTimerRef.current);
        setSlideBack({
          item: cur.item,
          x: cur.curX,
          y: cur.curY,
          toX: cur.originX,
          toY: cur.originY,
          active: false,
        });
        requestAnimationFrame(() => {
          setSlideBack((prev) => (prev ? { ...prev, active: true } : null));
        });
        slideTimerRef.current = window.setTimeout(() => setSlideBack(null), 240);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      if (slideTimerRef.current) window.clearTimeout(slideTimerRef.current);
    };
  }, [findNearestValidTarget, onDragDrop]);

  const startPointerDrag = (from: ItemLocation, item: ItemInstance | null, e: React.PointerEvent<HTMLElement>) => {
    if (!item || (forging && from.area === 'forge')) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    setSlideBack(null);
    setDrag({
      from,
      item,
      startX: e.clientX,
      startY: e.clientY,
      originX: rect.left + rect.width / 2,
      originY: rect.top + rect.height / 2,
      curX: e.clientX,
      curY: e.clientY,
      active: false,
      snapTarget: null,
      snapX: e.clientX,
      snapY: e.clientY,
    });
  };

  const recipeResult = resolveForgeRecipe(forgeInputs[0], forgeInputs[1], unlockedLevel);
  const recipeLocked = Boolean(recipeResult && recipeResult.lockedAtLevel !== null);
  const selectedItem =
    selected?.area === 'inventory'
      ? inventory[selected.index]
      : selected?.area === 'equip'
        ? equipped[selected.slot]
        : selected?.area === 'forge'
          ? forgeInputs[selected.index]
          : null;

  const isDragging = Boolean(drag?.active);

  const renderEquipSlot = (slot: EquipSlot, label: string) => {
    const item = equipped[slot];
    const loc: ItemLocation = { area: 'equip', slot };
    const isSelected = sameLocation(selected, loc);
    const isSnapTarget = isDragging && sameTarget(drag?.snapTarget ?? null, loc);
    const isOriginDragged = isDragging && sameLocation(drag?.from ?? null, loc);
    const compatible =
      (isDragging && drag && isTargetValid(drag.item, drag.from, loc)) ||
      (!isDragging && selectedItem && selected?.area === 'inventory' && canEquipInSlot(selectedItem, slot));
    const showGuideArrow =
      slot === 'weapon' && (guideHighlight === 'equip_fire' || guideHighlight === 'equip_ice');

    return (
      <div className="relative flex flex-col items-center gap-[2px] shrink-0">
        {showGuideArrow && (
          <ArrowDown
            className="absolute -top-4 z-20 h-4 w-4 animate-bounce text-[#FDE047] drop-shadow-[0_2px_0_#2A1A10]"
            strokeWidth={3.5}
            aria-hidden="true"
          />
        )}
        <button
          ref={registerSlotRef(targetKey(loc))}
          type="button"
          onPointerDown={(e) => startPointerDrag(loc, item, e)}
          onClick={() => {
            if (suppressClickRef.current) return;
            onClickEquipSlot(slot);
          }}
          aria-label={`${label} slot: ${item ? ITEM_DEFS[item.kind].name : 'Empty'}`}
          title={item ? formatTooltip(item) : `${label} slot`}
          style={{ touchAction: 'none' }}
          className={`relative flex h-[clamp(42px,8vh,68px)] w-[clamp(46px,9.5vh,76px)] items-center justify-center p-0.5 transition-all duration-100 ${
            isSnapTarget
              ? 'cartoon-slot-selected ring-4 ring-[#4ADE80] scale-[1.09] z-10'
              : isSelected
                ? 'cartoon-slot-selected scale-[1.04]'
                : compatible || showGuideArrow
                  ? 'cartoon-slot ring-2 ring-[#FDE047]'
                  : 'cartoon-slot hover:brightness-110'
          }`}
        >
          {item ? (
            <ItemTile item={item} dimmed={isOriginDragged} />
          ) : (
            <EmptySlotIcon slot={slot} className="h-[52%] w-[52%] text-[#9E6B40]/75 pointer-events-none" />
          )}
        </button>
        <span className="text-[8.5px] font-extrabold leading-tight text-[#FDE68A] whitespace-nowrap">
          {label}
        </span>
      </div>
    );
  };

  return (
    <div className="relative grid h-full w-full grid-cols-3 gap-2 bg-[#3B2112] p-2 lg:gap-2.5 border-t-4 border-[#2A1A10] overflow-hidden">
      {/* PANEL 1: Hero Gear (live-editable during fights, zero clipping!) */}
      <section className="cartoon-wood-panel grid h-full min-h-0 min-w-0 grid-rows-[auto_minmax(0,1fr)_auto] gap-1 p-2 overflow-hidden">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <h2 className="font-display text-sm font-bold leading-none text-[#FDE047] cartoon-text-outline lg:text-base whitespace-nowrap">
            Hero Gear
          </h2>
          {selectedItem && (
            <span className="truncate text-[10px] font-bold text-[#FFF8E7]/90">
              {selectedItem.golden ? '★ ' : ''}
              {ITEM_DEFS[selectedItem.kind].name}
              {selectedItem.kind === 'moonblade' ? ' ☽' : ` T${selectedItem.tier}`}
            </span>
          )}
        </div>

        {/* Middle Row: Slots + labels with guaranteed breathing room + compact hero portrait */}
        <div className="flex min-h-0 items-center justify-between gap-1 overflow-visible px-0.5 py-0.5">
          <div className="flex flex-col items-center justify-center gap-1 shrink-0">
            {renderEquipSlot('weapon', 'Weapon')}
            {renderEquipSlot('necklace', 'Necklace')}
          </div>

          <div className="flex h-[clamp(64px,13vh,118px)] w-[clamp(56px,11vh,104px)] min-w-0 shrink items-center justify-center rounded-xl border-2 border-[#2A1A10]/65 bg-gradient-to-b from-[#4A2666]/55 via-[#2A223D]/45 to-[#1F1629]/60 p-0.5 overflow-hidden">
            <CartoonHeroPortrait equipped={equipped} />
          </div>

          <div className="flex flex-col items-center justify-center gap-1 shrink-0">
            {renderEquipSlot('shield', 'Shield')}
            {renderEquipSlot('extra', 'Extra')}
          </div>
        </div>

        {/* Dedicated Bottom Row: Health, Attack, Defense, Luck */}
        <div className="grid grid-cols-4 gap-1 rounded-lg border-2 border-[#2A1A10] bg-[#3E2210]/95 px-1 py-1">
          <div className="flex flex-col items-center leading-none gap-0.5">
            <div className="flex items-center gap-0.5">
              <StatIcon stat="health" className="h-3.5 w-3.5 shrink-0" />
              <span className="font-mono text-[11px] font-bold tabular-nums text-[#FFF8E7]">
                {stats.health}
              </span>
            </div>
            <span className="text-[8px] font-bold text-[#FDE68A]/90">Health</span>
          </div>
          <div className="flex flex-col items-center leading-none gap-0.5">
            <div className="flex items-center gap-0.5">
              <StatIcon stat="attack" className="h-3.5 w-3.5 shrink-0" />
              <span className="font-mono text-[11px] font-bold tabular-nums text-[#FDE047]">
                {stats.attack}
              </span>
            </div>
            <span className="text-[8px] font-bold text-[#FDE68A]/90">Attack</span>
          </div>
          <div className="flex flex-col items-center leading-none gap-0.5">
            <div className="flex items-center gap-0.5">
              <StatIcon stat="defense" className="h-3.5 w-3.5 shrink-0" />
              <span className="font-mono text-[11px] font-bold tabular-nums text-[#BAE6FD]">
                {stats.defense}
              </span>
            </div>
            <span className="text-[8px] font-bold text-[#FDE68A]/90">Defense</span>
          </div>
          <div className="flex flex-col items-center leading-none gap-0.5">
            <div className="flex items-center gap-0.5">
              <StatIcon stat="luck" className="h-3.5 w-3.5 shrink-0" />
              <span className="font-mono text-[11px] font-bold tabular-nums text-[#FDE68A]">
                {stats.luck}
              </span>
            </div>
            <span className="text-[8px] font-bold text-[#FDE68A]/90">Luck</span>
          </div>
        </div>
      </section>

      {/* PANEL 2: Inventory 4 x 3 Grid + Trash Button */}
      <section className="cartoon-wood-panel flex h-full min-h-0 min-w-0 flex-col p-2 overflow-hidden">
        <div className="mb-1 flex shrink-0 items-center justify-between gap-2">
          <h2 className="font-display text-sm font-bold leading-none text-[#FDE047] cartoon-text-outline lg:text-base whitespace-nowrap">
            Bag (4×3)
          </h2>

          <button
            ref={registerSlotRef('trash')}
            type="button"
            onClick={onClickTrashButton}
            className={`cartoon-btn flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-bold whitespace-nowrap transition-transform ${
              isDragging && drag?.snapTarget === 'trash'
                ? 'bg-[#EF4444] text-white ring-4 ring-[#FDE047] scale-110'
                : trashMode
                  ? 'bg-[#EF4444] text-white'
                  : 'bg-[#DC2626] text-[#FFF8E7] hover:bg-[#EF4444]'
            }`}
            title={
              selectedItem
                ? isUntrashable(selectedItem.kind)
                  ? `${ITEM_DEFS[selectedItem.kind].name} can't be trashed`
                  : 'Discard selected item'
                : 'Drag item here or toggle trash mode'
            }
          >
            <Trash2 className="h-3 w-3" aria-hidden="true" />
            <span>{trashMode ? 'Done' : 'Trash'}</span>
          </button>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-4 grid-rows-3 gap-1">
          {inventory.slice(0, 12).map((item, idx) => {
            const loc: ItemLocation = { area: 'inventory', index: idx };
            const isSelected = sameLocation(selected, loc);
            const isSnapTarget = isDragging && sameTarget(drag?.snapTarget ?? null, loc);
            const isOriginDragged = isDragging && sameLocation(drag?.from ?? null, loc);
            const highlightForGuide =
              item &&
              ((guideHighlight === 'equip_fire' && item.kind === 'fire_hammer') ||
                (guideHighlight === 'equip_ice' && item.kind === 'ice_hammer'));

            return (
              <button
                key={idx}
                ref={registerSlotRef(targetKey(loc))}
                type="button"
                onPointerDown={(e) => startPointerDrag(loc, item, e)}
                onClick={() => {
                  if (suppressClickRef.current) return;
                  onSelectInventory(idx);
                }}
                onDoubleClick={() => onDoubleClickInventory(idx)}
                style={{ touchAction: 'none' }}
                aria-label={
                  item
                    ? `${item.golden ? 'Golden ' : ''}${ITEM_DEFS[item.kind].name}${item.kind === 'moonblade' ? '' : ` tier ${item.tier}`}`
                    : `Empty bag slot ${idx + 1}`
                }
                className={`relative flex min-h-0 items-center justify-center p-0.5 transition-all duration-100 ${
                  isSnapTarget
                    ? 'cartoon-slot-selected ring-4 ring-[#4ADE80] scale-[1.06] z-10'
                    : isSelected
                      ? 'cartoon-slot-selected scale-[1.03]'
                      : highlightForGuide
                        ? 'cartoon-slot ring-2 ring-[#FDE047]'
                        : trashMode && item && !isUntrashable(item.kind)
                          ? 'cartoon-slot ring-2 ring-red-500 hover:bg-red-950/60'
                          : 'cartoon-slot hover:brightness-110'
                }`}
              >
                {item && <ItemTile item={item} dimmed={isOriginDragged} />}
              </button>
            );
          })}
        </div>
      </section>

      {/* PANEL 3: Forge (live-editable during fights!) */}
      <section className="cartoon-wood-panel relative flex h-full min-h-0 min-w-0 flex-col justify-between p-2 overflow-hidden">
        {forging && (
          <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center rounded-[10px] bg-[#2A1A10]/70">
            <Hammer
              className="h-12 w-12 text-[#FDE047] drop-shadow-[0_3px_0_#2A1A10] animate-forge-slam"
              strokeWidth={2.5}
              aria-hidden="true"
            />
            <span className="mt-1 font-display text-sm font-bold text-[#FDE047] cartoon-text-outline">
              Forging...
            </span>
          </div>
        )}

        <div className="flex shrink-0 items-center justify-between gap-2">
          <h2 className="font-display text-sm font-bold leading-none text-[#FDE047] cartoon-text-outline lg:text-base whitespace-nowrap">
            Forge
          </h2>
          {guideHighlight === 'mix' && (
            <span className="flex items-center gap-0.5 text-[10px] font-extrabold text-[#FDE047]">
              <ArrowDown className="h-3.5 w-3.5 animate-bounce" strokeWidth={3} aria-hidden="true" />
              Mix here
            </span>
          )}
        </div>

        <div className="flex min-h-0 flex-1 items-center justify-center gap-1.5 py-0.5">
          {([0, 1] as const).map((slotIdx) => {
            const item = forgeInputs[slotIdx];
            const loc: ItemLocation = { area: 'forge', index: slotIdx };
            const isSelected = sameLocation(selected, loc);
            const isSnapTarget = isDragging && sameTarget(drag?.snapTarget ?? null, loc);
            const isOriginDragged = isDragging && sameLocation(drag?.from ?? null, loc);

            return (
              <div key={slotIdx} className="contents">
                {slotIdx === 1 && (
                  <Plus
                    className="h-4 w-4 shrink-0 text-[#FDE047] drop-shadow-[0_2px_0_#2A1A10]"
                    strokeWidth={3.5}
                    aria-hidden="true"
                  />
                )}
                <button
                  ref={registerSlotRef(targetKey(loc))}
                  type="button"
                  disabled={forging}
                  onPointerDown={(e) => startPointerDrag(loc, item, e)}
                  onClick={() => {
                    if (suppressClickRef.current) return;
                    onClickForgeSlot(slotIdx);
                  }}
                  style={{ touchAction: 'none' }}
                  aria-label={`Forge slot ${slotIdx + 1}: ${item ? ITEM_DEFS[item.kind].name : 'Empty'}`}
                  className={`relative flex h-[clamp(46px,8.2vh,68px)] w-[clamp(46px,8.2vh,68px)] shrink-0 items-center justify-center p-0.5 transition-all duration-100 ${
                    isSnapTarget
                      ? 'cartoon-slot-selected ring-4 ring-[#4ADE80] scale-[1.09] z-10'
                      : isSelected
                        ? 'cartoon-slot-selected scale-105'
                        : (selectedItem && !forging && !item && selectedItem.kind !== 'moonblade') ||
                            (guideHighlight === 'mix' && !item)
                          ? 'cartoon-slot ring-2 ring-[#FDE047]'
                          : 'cartoon-slot hover:brightness-110'
                  } ${forging ? 'opacity-80 cursor-not-allowed' : ''}`}
                >
                  {item ? (
                    <ItemTile item={item} dimmed={isOriginDragged} />
                  ) : (
                    <span className="font-display text-lg font-bold text-[#9E6B40]/60 pointer-events-none">?</span>
                  )}
                </button>
              </div>
            );
          })}

          <ArrowRight
            className={`h-4 w-4 shrink-0 drop-shadow-[0_2px_0_#2A1A10] ${
              recipeResult && !recipeLocked ? 'text-[#4ADE80]' : recipeLocked ? 'text-[#FDE047]' : 'text-[#9E6B40]'
            }`}
            strokeWidth={3.5}
            aria-hidden="true"
          />

          <div
            className={`relative flex h-[clamp(46px,8.2vh,68px)] w-[clamp(46px,8.2vh,68px)] shrink-0 items-center justify-center rounded-xl border-[3px] p-0.5 ${
              recipeResult
                ? recipeLocked
                  ? 'border-[#F59E0B] bg-[#3B2112]/92 shadow-[0_0_0_2px_#2A1A10]'
                  : recipeResult.golden
                    ? 'border-[#FDE047] bg-[#713F12]/90 shadow-[0_0_0_2px_#2A1A10,0_0_12px_rgba(253,224,71,0.55)]'
                    : recipeResult.isSecret
                      ? 'border-[#2DD4BF] bg-[#134E4A]/90 shadow-[0_0_0_2px_#2A1A10,0_0_10px_rgba(45,212,191,0.5)]'
                      : 'border-[#4ADE80] bg-[#14532D]/80 shadow-[0_0_0_2px_#2A1A10,inset_0_2px_0_rgba(255,255,255,0.28)]'
                : 'border-[#2A1A10] bg-[#2D170A]/75 border-dashed'
            }`}
            aria-label={
              recipeResult
                ? recipeLocked
                  ? `Locked until Level ${recipeResult.lockedAtLevel}`
                  : `Result preview: ${recipeResult.golden ? 'Golden ' : ''}${ITEM_DEFS[recipeResult.kind].name} tier ${recipeResult.tier}`
                : 'No recipe match'
            }
          >
            {recipeResult ? (
              recipeLocked ? (
                <div className="flex flex-col items-center justify-center text-center leading-none">
                  <Lock className="h-5 w-5 text-[#FDE047]" aria-hidden="true" />
                  <span className="mt-0.5 text-[8.5px] font-black text-[#FDE047]">
                    L{recipeResult.lockedAtLevel}
                  </span>
                </div>
              ) : (
                <ItemTile
                  item={{
                    uid: 'preview',
                    kind: recipeResult.kind,
                    tier: recipeResult.tier,
                    golden: recipeResult.golden,
                  }}
                />
              )
            ) : (
              <span className="font-display text-xs font-bold text-[#9E6B40]/65">
                {forgeInputs[0] && forgeInputs[1] ? '✕' : 'OUT'}
              </span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-end justify-between gap-2 pt-0.5">
          <div className="min-w-0 flex-1 text-[8.5px] font-bold leading-tight text-[#FFF8E7]/90">
            {recipeResult ? (
              recipeLocked ? (
                <div className="mb-0.5 flex items-center gap-1 text-[10px] font-extrabold text-[#FDE047]">
                  <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    Unlocks at L{recipeResult.lockedAtLevel} ({ITEM_DEFS[recipeResult.kind].name} T{recipeResult.tier})
                  </span>
                </div>
              ) : (
                <div
                  className={`mb-0.5 flex items-center gap-1 text-[10px] ${
                    recipeResult.golden ? 'text-[#FDE047]' : recipeResult.isSecret ? 'text-[#5EEAD4]' : 'text-[#4ADE80]'
                  }`}
                >
                  {recipeResult.isSecret && <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />}
                  <span className="truncate">
                    Ready: {recipeResult.golden ? 'Golden ' : ''}
                    {ITEM_DEFS[recipeResult.kind].name} T{recipeResult.tier}
                  </span>
                </div>
              )
            ) : forgeInputs[0] && forgeInputs[1] ? (
              <div className="mb-0.5 text-[10px] text-[#FCA5A5]">No matching recipe</div>
            ) : null}
            <div>{FORGE_RECIPE_TEXT}</div>
          </div>
          <button
            type="button"
            disabled={forging || !recipeResult || recipeLocked}
            onClick={onClickMix}
            className={`cartoon-btn shrink-0 rounded-lg bg-[#22C55E] px-4 py-1.5 font-display text-base font-bold leading-none text-[#052E16] hover:bg-[#4ADE80] ${
              guideHighlight === 'mix' && recipeResult && !recipeLocked ? 'ring-2 ring-[#FDE047]' : ''
            }`}
          >
            MIX
          </button>
        </div>
      </section>

      {/* Floating magnetic dragged item ghost (mouse + touch) */}
      {drag?.active && (
        <div
          className="pointer-events-none fixed z-50 h-14 w-14 -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_8px_12px_rgba(0,0,0,0.6)]"
          style={{
            left: drag.snapTarget ? drag.snapX : drag.curX,
            top: drag.snapTarget ? drag.snapY : drag.curY,
            transform: `translate(-50%, -50%) scale(${drag.snapTarget ? 1.12 : 1.06})`,
            transition: drag.snapTarget ? 'left 75ms ease-out, top 75ms ease-out, transform 75ms ease-out' : 'none',
          }}
        >
          <ItemTile item={drag.item} />
        </div>
      )}

      {/* Spring slide-back ghost on invalid drop */}
      {slideBack && (
        <div
          className="pointer-events-none fixed z-50 h-12 w-12 -translate-x-1/2 -translate-y-1/2"
          style={{
            left: slideBack.active ? slideBack.toX : slideBack.x,
            top: slideBack.active ? slideBack.toY : slideBack.y,
            transition: 'left 210ms cubic-bezier(0.22, 1.35, 0.36, 1), top 210ms cubic-bezier(0.22, 1.35, 0.36, 1)',
          }}
        >
          <ItemTile item={slideBack.item} />
        </div>
      )}
    </div>
  );
}
