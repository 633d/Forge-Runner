import { Check, Lock, Swords, Crown, ArrowDown, Skull, Flame } from 'lucide-react';
import { LEVEL_DEFS, getLevelDef, getWeaknessLabel } from '../game/items';
import type { EnemyElementType, LevelWaveSpec } from '../game/types';

interface LevelMapProps {
  unlockedLevel: number;
  clearedLevels: number[];
  selectedLevel: number;
  selectedTower: boolean;
  towerFloor: number;
  towerBestFloor: number;
  highlightFight?: boolean;
  tutorialText?: string | null;
  onSkipTutorial?: () => void;
  onSelectLevel: (level: number) => void;
  onSelectTower: () => void;
  onStartFight: (level: number, isTower: boolean) => void;
}

const NODE_POSITIONS: { x: number; y: number }[] = [
  { x: 7, y: 58 },
  { x: 17.5, y: 34 },
  { x: 28, y: 60 },
  { x: 38.5, y: 34 },
  { x: 49, y: 60 },
  { x: 59.5, y: 34 },
  { x: 70, y: 58 },
  { x: 80.5, y: 36 },
];

const TOWER_POS = { x: 92, y: 50 };

export function SkullIcon({
  element,
  isBoss = false,
  className = 'w-4 h-4',
}: {
  element: EnemyElementType;
  isBoss?: boolean;
  className?: string;
}) {
  const fill =
    element === 'fire' ? '#EF4444' : element === 'ice' ? '#38BDF8' : '#CBD5E1';
  const eyeFill =
    element === 'fire' ? '#FDE047' : element === 'ice' ? '#0C4A6E' : '#2A1A10';

  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      {isBoss && (
        <path
          d="M5 7L7 2l3 3 2-3 2 3 3-3 2 5H5Z"
          fill="#FACC15"
          stroke="#2A1A10"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      )}
      <path
        d="M12 4.5c-4.2 0-7.5 3.1-7.5 7 0 2.5 1.3 4.6 3.2 5.8v2.2c0 1 .8 1.8 1.8 1.8h5c1 0 1.8-.8 1.8-1.8v-2.2c1.9-1.2 3.2-3.3 3.2-5.8 0-3.9-3.3-7-7.5-7Z"
        fill={fill}
        stroke="#2A1A10"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="9.2" cy="12" r="1.8" fill={eyeFill} />
      <circle cx="14.8" cy="12" r="1.8" fill={eyeFill} />
      <path d="M10.5 17v2.2M13.5 17v2.2" stroke="#2A1A10" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function WaveSkullsRow({ waves, compact = false }: { waves: LevelWaveSpec[]; compact?: boolean }) {
  return (
    <div className="flex items-center justify-center gap-0.5 rounded-full border-2 border-[#2A1A10] bg-[#2D173A]/92 px-1 py-0.5">
      {waves.map((wave, wi) => (
        <div key={wi} className="flex items-center gap-[1px]">
          {wi > 0 && (
            <span className="text-[7px] font-black leading-none text-[#FDE047]/80 px-[1px]">›</span>
          )}
          <div
            className={`flex items-center ${
              wave.length > 1 ? 'rounded-sm bg-white/15 px-[1px]' : ''
            }`}
          >
            {wave.map((en, ei) => (
              <SkullIcon
                key={ei}
                element={en.element}
                isBoss={en.isBoss}
                className={compact ? 'h-2.5 w-2.5' : en.isBoss ? 'h-3.5 w-3.5' : 'h-3 w-3'}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function LevelMap({
  unlockedLevel,
  clearedLevels,
  selectedLevel,
  selectedTower,
  towerFloor,
  towerBestFloor,
  highlightFight = false,
  tutorialText = null,
  onSkipTutorial,
  onSelectLevel,
  onSelectTower,
  onStartFight,
}: LevelMapProps) {
  const towerUnlocked = clearedLevels.includes(8);
  const activeDef = selectedTower
    ? getLevelDef(towerFloor, true)
    : getLevelDef(selectedLevel, false);

  const pathPoints = NODE_POSITIONS.map((p) => `${p.x * 10},${p.y * 2.2}`).join(' ');
  const towerLinkPoints = `${NODE_POSITIONS[7].x * 10},${NODE_POSITIONS[7].y * 2.2} ${TOWER_POS.x * 10},${TOWER_POS.y * 2.2}`;

  return (
    <div className="pointer-events-auto absolute inset-0 flex flex-col justify-between gap-1 px-3 pb-2 pt-[54px] lg:px-5 lg:pt-[58px]">
      {/* Inline top row: Legend + optional Tutorial Banner (in normal flow -> ZERO overlap!) */}
      <div className="flex flex-col items-center gap-1 shrink-0">
        {tutorialText && (
          <div className="flex items-center gap-2 rounded-xl border-[2.5px] border-[#160B21] bg-[#FDE047] px-3 py-0.5 text-[11px] font-extrabold text-[#2A1A10] shadow-[0_2px_0_#160B21] max-w-[95%]">
            <span className="truncate">{tutorialText}</span>
            {onSkipTutorial && (
              <button
                type="button"
                onClick={onSkipTutorial}
                className="rounded border-2 border-[#2A1A10] bg-[#FFF8E7] px-2 py-0 text-[9.5px] font-extrabold hover:bg-white shrink-0"
              >
                Skip
              </button>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-2.5 rounded-full border-[2px] border-[#160B21] bg-[#F3ECFF]/92 px-3 py-0.5 text-[10px] font-bold text-[#160B21] shadow-[0_2px_0_#160B21]">
          <span className="flex items-center gap-1">
            <SkullIcon element="none" className="h-3 w-3" />
            Plain
          </span>
          <span className="flex items-center gap-1">
            <SkullIcon element="ice" className="h-3 w-3" />
            Ice (Weak: Fire)
          </span>
          <span className="flex items-center gap-1">
            <SkullIcon element="fire" className="h-3 w-3" />
            Fire (Weak: Ice)
          </span>
          <span className="flex items-center gap-1 text-[#DC2626] font-extrabold">
            <Skull className="h-3 w-3" aria-hidden="true" />
            HARD = +1 Drop
          </span>
        </div>
      </div>

      {/* Dotted 8-level path + Endless Tower node */}
      <div className="relative mx-auto min-h-[120px] w-full max-w-[1060px] flex-1 max-h-[195px]">
        <svg
          viewBox="0 0 1000 220"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <polyline
            points={pathPoints}
            fill="none"
            stroke="#2A1A10"
            strokeWidth="12"
            strokeDasharray="6 18"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            points={pathPoints}
            fill="none"
            stroke="#FDE047"
            strokeWidth="6"
            strokeDasharray="6 18"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            points={towerLinkPoints}
            fill="none"
            stroke="#2A1A10"
            strokeWidth="10"
            strokeDasharray="5 16"
            strokeLinecap="round"
          />
          <polyline
            points={towerLinkPoints}
            fill="none"
            stroke={towerUnlocked ? '#C084FC' : '#78716C'}
            strokeWidth="5"
            strokeDasharray="5 16"
            strokeLinecap="round"
          />
        </svg>

        {LEVEL_DEFS.map((lvl, i) => {
          const pos = NODE_POSITIONS[i];
          const unlocked = lvl.level <= unlockedLevel;
          const cleared = clearedLevels.includes(lvl.level);
          const isSelected = !selectedTower && lvl.level === selectedLevel;

          return (
            <button
              key={lvl.level}
              type="button"
              disabled={!unlocked}
              onClick={() => onSelectLevel(lvl.level)}
              style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
              aria-label={`Level ${lvl.level}: ${lvl.title}${lvl.isHard ? ' HARD' : ''}${lvl.isBossLevel ? ' Boss' : ''}${cleared ? ' (Cleared)' : !unlocked ? ' (Locked)' : ''}`}
              className={`group absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center transition-transform ${
                unlocked ? 'hover:scale-105' : 'cursor-not-allowed opacity-75'
              } ${isSelected ? 'z-10 scale-105' : ''}`}
            >
              <div
                className={`relative flex items-center justify-center rounded-full border-[3.5px] border-[#2A1A10] font-display font-bold shadow-[0_3px_0_#2A1A10] ${
                  lvl.isBossLevel ? 'h-11 w-11 text-lg sm:h-12 sm:w-12' : 'h-9 w-9 text-base sm:h-10 sm:w-10'
                } ${
                  isSelected
                    ? 'bg-[#FDE047] text-[#2A1A10] ring-4 ring-white/85'
                    : cleared
                      ? 'bg-[#4ADE80] text-[#052E16]'
                      : unlocked
                        ? lvl.isBossLevel || lvl.isHard
                          ? 'bg-[#EF4444] text-[#FFF8E7]'
                          : 'bg-[#F59E0B] text-[#2A1A10]'
                        : 'bg-[#78716C] text-[#E7E5E4]'
                }`}
              >
                {!unlocked ? (
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <span>{lvl.level}</span>
                )}

                {lvl.isBossLevel && (
                  <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 flex items-center gap-0.5 rounded bg-[#2A1A10] px-1 py-[1px] text-[7.5px] font-bold leading-none text-[#FDE047] whitespace-nowrap">
                    <Crown className="h-2.5 w-2.5" aria-hidden="true" />
                    BOSS
                  </span>
                )}

                {lvl.isHard && !lvl.isBossLevel && (
                  <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 flex items-center gap-0.5 rounded border border-[#2A1A10] bg-[#DC2626] px-1 py-[1px] text-[7.5px] font-black leading-none text-white whitespace-nowrap shadow-[0_1px_0_#2A1A10]">
                    <Skull className="h-2.5 w-2.5" aria-hidden="true" />
                    HARD
                  </span>
                )}

                {cleared && (
                  <span
                    className="absolute -right-1.5 -top-1.5 flex h-4.5 w-4.5 items-center justify-center rounded-full border-2 border-[#2A1A10] bg-[#16A34A] text-white"
                    aria-label="Cleared"
                  >
                    <Check className="h-2.5 w-2.5 stroke-[3.5]" aria-hidden="true" />
                  </span>
                )}
              </div>

              <div className="mt-1">
                <WaveSkullsRow waves={lvl.waves} compact={lvl.waves.length >= 3} />
              </div>
            </button>
          );
        })}

        {/* Endless Tower Node (Unlocks after clearing Level 8) */}
        <button
          type="button"
          disabled={!towerUnlocked}
          onClick={onSelectTower}
          style={{ left: `${TOWER_POS.x}%`, top: `${TOWER_POS.y}%` }}
          aria-label={towerUnlocked ? `Endless Tower, best floor ${towerBestFloor}` : 'Endless Tower locked until Level 8 cleared'}
          className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center transition-transform ${
            towerUnlocked ? 'hover:scale-105' : 'cursor-not-allowed opacity-70'
          } ${selectedTower ? 'z-10 scale-105' : ''}`}
        >
          <div
            className={`relative flex h-12 w-12 flex-col items-center justify-center rounded-2xl border-[3.5px] border-[#2A1A10] shadow-[0_3px_0_#2A1A10] ${
              selectedTower
                ? 'bg-gradient-to-b from-[#E879F9] to-[#7E22CE] text-white ring-4 ring-[#FDE047]'
                : towerUnlocked
                  ? 'bg-gradient-to-b from-[#A855F7] to-[#581C87] text-white'
                  : 'bg-[#57534E] text-[#D6D3D1]'
            }`}
          >
            {towerUnlocked ? (
              <Flame className="h-5 w-5 text-[#FDE047]" aria-hidden="true" />
            ) : (
              <Lock className="h-4 w-4" aria-hidden="true" />
            )}
            <span className="text-[7.5px] font-black leading-none tracking-tight">TOWER</span>
          </div>
          <span className="mt-1 rounded-full border-2 border-[#2A1A10] bg-[#2D173A]/95 px-1.5 py-0.5 text-[8.5px] font-extrabold leading-none text-[#E9D5FF] whitespace-nowrap">
            {towerUnlocked ? `Best: Fl.${towerBestFloor}` : 'After L8'}
          </span>
        </button>
      </div>

      {/* Selected Level / Endless Tower Preview Bar */}
      <div className="mx-auto flex w-full max-w-[920px] shrink-0 items-center justify-between gap-2.5 rounded-2xl border-[3px] border-[#F59E0B] bg-[#5B351A]/95 px-3 py-1.5 shadow-[0_0_0_2.5px_#2A1A10,0_3px_0_2.5px_#2A1A10]">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-display text-sm font-bold leading-none text-[#FDE047] cartoon-text-outline sm:text-base whitespace-nowrap">
              {selectedTower
                ? `Endless Tower · Floor ${activeDef.level}`
                : `Level ${activeDef.level}: ${activeDef.title}`}
            </span>
            {activeDef.isBossLevel && (
              <span className="rounded bg-[#DC2626] px-1.5 py-0.5 text-[8.5px] font-black text-white border border-[#2A1A10]">
                BOSS
              </span>
            )}
            {activeDef.isHard && !activeDef.isBossLevel && (
              <span className="flex items-center gap-0.5 rounded bg-[#DC2626] px-1.5 py-0.5 text-[8.5px] font-black text-white border border-[#2A1A10]">
                <Skull className="h-2.5 w-2.5" aria-hidden="true" />
                HARD · +1 Drop
              </span>
            )}
            {!selectedTower && clearedLevels.includes(activeDef.level) && (
              <span className="rounded bg-[#16A34A] px-1.5 py-0.5 text-[8.5px] font-bold text-white border border-[#2A1A10]">
                Cleared · 2× Available
              </span>
            )}
            {selectedTower && (
              <span className="rounded bg-[#7E22CE] px-1.5 py-0.5 text-[8.5px] font-bold text-[#F3E8FF] border border-[#2A1A10]">
                Best: Floor {towerBestFloor}
              </span>
            )}
          </div>

          {/* Wave summary pills showing "together" vs "then" */}
          <div className="flex flex-wrap items-center gap-1.5">
            {activeDef.waves.map((wave, wi) => (
              <div key={wi} className="flex items-center gap-1">
                {wi > 0 && (
                  <span className="text-[10px] font-black text-[#FDE047]">then</span>
                )}
                <div className="flex items-center gap-1.5 rounded-lg border-2 border-[#2A1A10] bg-[#3E2210] px-2 py-0.5">
                  {wave.map((en, ei) => (
                    <div key={ei} className="flex items-center gap-1">
                      {ei > 0 && <span className="text-[10px] font-black text-[#FDE047]">+</span>}
                      <SkullIcon element={en.element} isBoss={en.isBoss} className="h-3.5 w-3.5 shrink-0" />
                      <div className="leading-tight">
                        <div className="text-[10px] font-extrabold text-[#FFF8E7] whitespace-nowrap">
                          {en.name}
                        </div>
                        <div
                          className={`text-[8.5px] font-bold whitespace-nowrap ${
                            en.element === 'fire'
                              ? 'text-[#7DD3FC]'
                              : en.element === 'ice'
                                ? 'text-[#FDBA74]'
                                : 'text-[#CBD5E1]'
                          }`}
                        >
                          {getWeaknessLabel(en.element)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative shrink-0">
          {highlightFight && (
            <ArrowDown
              className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 h-5 w-5 animate-bounce text-[#FDE047] drop-shadow-[0_2px_0_#2A1A10]"
              strokeWidth={3.5}
              aria-hidden="true"
            />
          )}
          <button
            type="button"
            onClick={() =>
              onStartFight(selectedTower ? towerFloor : activeDef.level, selectedTower)
            }
            className={`cartoon-btn flex items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#FDE047] to-[#F59E0B] px-5 py-2 font-display text-lg font-bold leading-none text-[#2A1A10] hover:brightness-105 whitespace-nowrap ${
              highlightFight ? 'ring-4 ring-white/90' : ''
            }`}
          >
            <Swords className="h-4.5 w-4.5 stroke-[2.8]" aria-hidden="true" />
            <span>{selectedTower ? 'Enter Tower!' : 'Fight!'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
