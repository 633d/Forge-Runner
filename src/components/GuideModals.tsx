import { X, Plus, ArrowRight, Sparkles, HelpCircle } from 'lucide-react';
import { ITEM_DEFS, RECIPE_LIST, SECRET_RECIPE_LIST } from '../game/items';
import type { ItemKind } from '../game/types';
import { ItemArt } from './CartoonArt';

export function HowToPlayModal({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1A10]/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-to-play-title"
    >
      <div className="cartoon-wood-panel animate-pop-in w-full max-w-[460px] p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2
            id="how-to-play-title"
            className="font-display text-2xl font-bold text-[#FDE047] cartoon-text-outline"
          >
            How to Play
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="cartoon-btn flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFF8E7] text-[#2A1A10]"
            aria-label="Close How to Play"
          >
            <X className="h-4 w-4 stroke-[3]" aria-hidden="true" />
          </button>
        </div>

        <ul className="space-y-2 text-sm font-bold leading-snug text-[#FFF8E7]">
          <li>
            1. Pick a level and press <span className="text-[#FDE047]">Fight!</span> Drag, equip, and mix gear <span className="text-[#4ADE80]">even mid-fight</span>—items snap like magnets into valid slots!
          </li>
          <li>
            2. When an enemy glows and raises its weapon, tap <span className="text-[#FDE047]">BLOCK</span> or press <span className="text-[#FDE047]">Space</span> to take <span className="text-[#BAE6FD]">75% less damage</span>!
          </li>
          <li>
            3. Below <span className="text-[#FCA5A5]">30% HP</span>, your hero hits <span className="text-[#FDE047]">25% harder</span>. Fire is weak to Ice (2×) and Ice is weak to Fire (2×).
          </li>
          <li>
            4. Flame or Ice Cube keeps a Tier II/III hammer or shield&apos;s tier. HARD levels add 1 extra item; replays drop 3 random unlocked items.
          </li>
          <li>
            5. Beat Level 8 to claim the mythic <span className="text-[#E0F2FE]">Moonblade</span> (2× vs Fire &amp; Ice, cleaves ALL every 3rd hit) and unlock the <span className="text-[#E9D5FF]">Endless Tower</span>!
          </li>
        </ul>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="cartoon-btn rounded-xl bg-[#FDE047] px-5 py-1.5 font-display text-base font-bold text-[#2A1A10]"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}

export function RecipeBookModal({
  discoveredSecrets,
  onClose,
}: {
  discoveredSecrets: ItemKind[];
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1A10]/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recipe-book-title"
    >
      <div className="cartoon-wood-panel animate-pop-in w-full max-w-[480px] p-5 max-h-[92vh] overflow-y-auto">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2
            id="recipe-book-title"
            className="font-display text-2xl font-bold text-[#FDE047] cartoon-text-outline"
          >
            Recipe Book
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="cartoon-btn flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFF8E7] text-[#2A1A10]"
            aria-label="Close Recipe Book"
          >
            <X className="h-4 w-4 stroke-[3]" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-1.5">
          {RECIPE_LIST.map((r) => (
            <div
              key={`${r.a}_${r.b}`}
              className="flex items-center justify-between gap-2 rounded-xl border-[2.5px] border-[#2A1A10] bg-[#3E2210] px-3 py-1.5"
            >
              <div className="flex items-center gap-1.5">
                <ItemArt kind={r.a} tier={1} className="h-8 w-8 shrink-0" />
                <Plus className="h-3.5 w-3.5 text-[#FDE047]" strokeWidth={3} aria-hidden="true" />
                <ItemArt kind={r.b} tier={1} className="h-8 w-8 shrink-0" />
                <ArrowRight className="h-3.5 w-3.5 text-[#4ADE80]" strokeWidth={3} aria-hidden="true" />
                <ItemArt kind={r.out} tier={1} className="h-8 w-8 shrink-0" />
              </div>
              <div className="text-right leading-tight">
                <div className="text-xs font-extrabold text-[#FFF8E7]">
                  {ITEM_DEFS[r.out].name}
                </div>
                <div className="text-[10px] font-bold text-[#FDE68A]">{r.note}</div>
              </div>
            </div>
          ))}

          {/* Secret Recipes Section */}
          <div className="pt-2">
            <div className="mb-1.5 flex items-center gap-1 text-xs font-black uppercase tracking-wide text-[#5EEAD4]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Secret Recipes</span>
            </div>
            <div className="space-y-1.5">
              {SECRET_RECIPE_LIST.map((r) => {
                const found = discoveredSecrets.includes(r.out);
                return (
                  <div
                    key={`${r.a}_${r.b}`}
                    className={`flex items-center justify-between gap-2 rounded-xl border-[2.5px] px-3 py-1.5 ${
                      found
                        ? 'border-[#2DD4BF] bg-[#134E4A]/90'
                        : 'border-[#2A1A10] bg-[#2B182E]/90'
                    }`}
                  >
                    {found ? (
                      <>
                        <div className="flex items-center gap-1.5">
                          <ItemArt kind={r.a} tier={1} className="h-8 w-8 shrink-0" />
                          <Plus className="h-3.5 w-3.5 text-[#FDE047]" strokeWidth={3} aria-hidden="true" />
                          <ItemArt kind={r.b} tier={1} className="h-8 w-8 shrink-0" />
                          <ArrowRight className="h-3.5 w-3.5 text-[#5EEAD4]" strokeWidth={3} aria-hidden="true" />
                          <ItemArt kind={r.out} tier={1} className="h-8 w-8 shrink-0" />
                        </div>
                        <div className="text-right leading-tight">
                          <div className="text-xs font-extrabold text-[#CCFBF1]">
                            {ITEM_DEFS[r.out].name}
                          </div>
                          <div className="text-[10px] font-bold text-[#FDE047]">{r.note}</div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex items-center gap-1.5 text-[#C4B5FD]">
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-dashed border-[#A78BFA] bg-[#1E1023]">
                            <HelpCircle className="h-4 w-4" aria-hidden="true" />
                          </div>
                          <Plus className="h-3.5 w-3.5 opacity-60" strokeWidth={3} aria-hidden="true" />
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-dashed border-[#A78BFA] bg-[#1E1023]">
                            <HelpCircle className="h-4 w-4" aria-hidden="true" />
                          </div>
                          <ArrowRight className="h-3.5 w-3.5 opacity-60" strokeWidth={3} aria-hidden="true" />
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-dashed border-[#5EEAD4] bg-[#1E1023] text-xs font-black text-[#5EEAD4]">
                            ???
                          </div>
                        </div>
                        <div className="text-right leading-tight">
                          <div className="text-xs font-extrabold text-[#E9D5FF]">???</div>
                          <div className="text-[10px] font-bold text-[#C4B5FD]/80">
                            Discover in the Forge
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border-[2.5px] border-[#2A1A10] bg-[#3E2210] px-3 py-1.5 text-center text-[11px] font-bold text-[#FFF8E7]">
            2 identical = <span className="text-[#FDE047]">Next Tier (max 3)</span> · 2 Golden = <span className="text-[#FDE047]">Golden (+25%)</span>
          </div>
        </div>

        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="cartoon-btn rounded-xl bg-[#FDE047] px-5 py-1.5 font-display text-base font-bold text-[#2A1A10]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export function ResetConfirmModal({
  onCancel,
  onConfirm,
}: {
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1A10]/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-game-title"
    >
      <div className="cartoon-wood-panel animate-pop-in w-full max-w-[360px] p-5 text-center">
        <h2
          id="reset-game-title"
          className="font-display text-2xl font-bold text-[#FDE047] cartoon-text-outline"
        >
          Reset Game?
        </h2>
        <p className="mt-2 text-sm font-bold text-[#FFF8E7]">
          This clears all level progress, Endless Tower best floor, discovered recipes, gear, and items back to a fresh start.
        </p>
        <div className="mt-4 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="cartoon-btn rounded-xl bg-[#FFF8E7] px-5 py-1.5 font-display text-base font-bold text-[#2A1A10]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="cartoon-btn rounded-xl bg-[#DC2626] px-5 py-1.5 font-display text-base font-bold text-white hover:bg-[#EF4444]"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
