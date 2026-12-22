import type { EquipSlot, EquippedItems, ItemKind, ItemTier } from '../game/types';

const INK = '#2A1A10';

/**
 * Hand-drawn cartoon item artwork where Tier 1 / Tier 2 / Tier 3 genuinely
 * change SILHOUETTE & DETAIL (not just colour):
 * - Tier 1: small & simple, wood and iron
 * - Tier 2: bigger, steel with gold trim & gem, soft glow
 * - Tier 3: huge & ornate, spikes or wings, pulsing aura
 * Fire grows bigger layered flames; ice grows taller crystalline spikes;
 * Steam & Mist keep unique dual-element designs; Golden adds a crisp gold halo
 * without hiding tier shape or element colour.
 */
export function ItemArt({
  kind,
  tier = 1,
  golden = false,
  className = 'w-9 h-9',
}: {
  kind: ItemKind;
  tier?: ItemTier;
  golden?: boolean;
  className?: string;
}) {
  const isHammer =
    kind === 'hammer' || kind === 'fire_hammer' || kind === 'ice_hammer' || kind === 'steam_hammer';
  const isShield =
    kind === 'shield' || kind === 'fire_shield' || kind === 'ice_shield' || kind === 'mist_shield';

  const auraColor =
    kind === 'moonblade'
      ? '#E0F2FE'
      : kind === 'fire_hammer' || kind === 'fire_shield' || kind === 'flame'
        ? '#FB923C'
        : kind === 'ice_hammer' || kind === 'ice_shield' || kind === 'ice_cube'
          ? '#7DD3FC'
          : kind === 'steam_hammer' || kind === 'mist_shield'
            ? '#5EEAD4'
            : '#FDE047';

  // Unique element palette per hammer/shield (never washed out by golden!)
  const hammerHeadFill =
    kind === 'fire_hammer'
      ? '#DC2626'
      : kind === 'ice_hammer'
        ? '#38BDF8'
        : kind === 'steam_hammer'
          ? '#CBD5E1'
          : tier === 1
            ? '#94A3B8'
            : tier === 2
              ? '#E2E8F0'
              : '#F8FAFC';

  const hammerHandleFill =
    kind === 'fire_hammer'
      ? '#7C2D12'
      : kind === 'ice_hammer'
        ? '#0C4A6E'
        : kind === 'steam_hammer'
          ? '#475569'
          : '#8C5A32';

  const shieldOuter =
    kind === 'fire_shield'
      ? '#EA580C'
      : kind === 'ice_shield'
        ? '#0EA5E9'
        : kind === 'mist_shield'
          ? '#2DD4BF'
          : tier === 1
            ? '#94A3B8'
            : '#CBD5E1';

  const shieldInner =
    kind === 'fire_shield'
      ? '#7F1D1D'
      : kind === 'ice_shield'
        ? '#E0F2FE'
        : kind === 'mist_shield'
          ? '#155E75'
          : tier === 1
            ? '#92400E'
            : tier === 2
              ? '#1E40AF'
              : '#4C1D95';

  const gemColor =
    kind === 'fire_hammer' || kind === 'fire_shield'
      ? '#FDE047'
      : kind === 'ice_hammer' || kind === 'ice_shield'
        ? '#FFFFFF'
        : kind === 'steam_hammer' || kind === 'mist_shield'
          ? '#5EEAD4'
          : '#38BDF8';

  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      fill="none"
      aria-hidden="true"
      style={
        golden
          ? { filter: 'drop-shadow(0 0 3px #FDE047) drop-shadow(0 0 1px #F59E0B)' }
          : undefined
      }
    >
      {/* Golden ring halo (frames item WITHOUT hiding element colors!) */}
      {golden && (
        <circle
          cx="24"
          cy="24"
          r="21.5"
          stroke="#FDE047"
          strokeWidth="2.4"
          strokeDasharray="4 2.5"
          opacity="0.95"
        />
      )}

      {/* Tier 2 soft glow & Tier 3 pulsing aura */}
      {tier === 2 && (
        <circle cx="24" cy="24" r="18" fill={auraColor} fillOpacity="0.22" />
      )}
      {tier === 3 && (
        <g className="animate-aura-pulse">
          <circle cx="24" cy="24" r="20.5" fill={auraColor} fillOpacity="0.34" />
          <circle
            cx="24"
            cy="24"
            r="19"
            stroke={auraColor}
            strokeWidth="1.6"
            strokeDasharray="5 3"
            opacity="0.9"
          />
        </g>
      )}

      {/* ==================== MOONBLADE (curved silver sword + crescent moon guard) ==================== */}
      {kind === 'moonblade' && (
        <g>
          {/* Sweeping silver moonlight crescent trail */}
          <path
            d="M8 22C11 9 25 3 38 11C28 9 18 14 14 26Z"
            fill="#E0F2FE"
            opacity="0.72"
            className="animate-aura-pulse"
          />
          {/* Hilt & moonstone pommel */}
          <rect x="8" y="34" width="12" height="5" rx="2.5" transform="rotate(-45 8 34)" fill="#1E3A5F" stroke={INK} strokeWidth="2.2" />
          <circle cx="8.5" cy="39.5" r="3.4" fill="#E0F2FE" stroke={INK} strokeWidth="2" />
          {/* Crescent moon crossguard */}
          <path
            d="M11 26C14 24 19 25 22 29C25 32 25 37 22 40C20 35 16 30 11 26Z"
            fill="#FDE047"
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Curved silver blade */}
          <path
            d="M16 30C24 23 33 14 41 6C42 15 36 25 22 34Z"
            fill="#E2E8F0"
            stroke={INK}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path
            d="M19 29C26 22 33 15 39 9C38 14 33 21 22 30Z"
            fill="#FFFFFF"
            opacity="0.88"
          />
          {/* Tiny moon sparkles */}
          <path d="M35 28l1.2 2.6 2.6 1.2-2.6 1.2-1.2 2.6-1.2-2.6-2.6-1.2 2.6-1.2z" fill="#FFFFFF" stroke="#38BDF8" strokeWidth="0.8" />
          <circle cx="14" cy="14" r="1.8" fill="#FFFFFF" />
        </g>
      )}

      {/* ==================== HAMMERS (Plain / Fire / Ice / Steam) ==================== */}
      {isHammer && (
        <g>
          {/* Tier 3 ornate wing/spike crest behind head */}
          {tier === 3 && kind === 'hammer' && (
            <g>
              <path d="M18 14L8 7L14 21Z" fill="#FACC15" stroke={INK} strokeWidth="2.1" strokeLinejoin="round" />
              <path d="M35 29L43 38L28 33Z" fill="#FACC15" stroke={INK} strokeWidth="2.1" strokeLinejoin="round" />
            </g>
          )}
          {tier === 3 && kind === 'fire_hammer' && (
            <g>
              {/* Roaring Tier 3 crown of flames */}
              <path
                d="M17 12C18 5 24 2 26 8C29 2 37 4 36 12C42 9 46 15 41 21C44 25 40 31 33 28L18 16Z"
                fill="#F97316"
                stroke={INK}
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <path
                d="M23 11C25 6 31 6 32 12C36 10 38 16 33 20L22 14Z"
                fill="#FDE047"
              />
            </g>
          )}
          {tier === 2 && kind === 'fire_hammer' && (
            <path
              d="M24 7C27 3 34 4 34 11C38 10 41 16 36 20L24 14Z"
              fill="#F97316"
              stroke={INK}
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
          )}
          {tier === 1 && kind === 'fire_hammer' && (
            <path
              d="M28 7C32 9 35 12 34 17L26 14C25 11 26 9 28 7Z"
              fill="#F97316"
              stroke={INK}
              strokeWidth="2"
              strokeLinejoin="round"
            />
          )}

          {tier === 3 && kind === 'ice_hammer' && (
            <g>
              {/* Tall jagged Tier 3 crystal crown */}
              <polygon points="15,13 18,2 25,11 33,1 35,12 45,9 39,20 46,27 35,28" fill="#BAE6FD" stroke={INK} strokeWidth="2.1" strokeLinejoin="round" />
              <polygon points="24,10 31,4 32,12" fill="#FFFFFF" />
              <polygon points="36,13 42,11 38,18" fill="#E0F2FE" />
            </g>
          )}
          {tier === 2 && kind === 'ice_hammer' && (
            <g>
              <polygon points="22,11 28,3 33,10 41,8 37,17" fill="#7DD3FC" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
              <polygon points="27,9 29,5 32,9" fill="#FFFFFF" />
            </g>
          )}
          {tier === 1 && kind === 'ice_hammer' && (
            <polygon points="27,12 33,5 36,14" fill="#7DD3FC" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          )}

          {kind === 'steam_hammer' && (
            <g>
              {tier === 3 && (
                <>
                  {/* Twin golden wing-valves & big steam plume */}
                  <path d="M16 14L6 8L12 22Z" fill="#FB923C" stroke={INK} strokeWidth="2.1" strokeLinejoin="round" />
                  <path d="M35 28L44 34L32 20Z" fill="#38BDF8" stroke={INK} strokeWidth="2.1" strokeLinejoin="round" />
                  <circle cx="30" cy="6" r="5" fill="#FFFFFF" stroke={INK} strokeWidth="2" />
                  <circle cx="38" cy="11" r="5.5" fill="#E0F2FE" stroke={INK} strokeWidth="2" />
                  <circle cx="42" cy="19" r="4.5" fill="#CCFBF1" stroke={INK} strokeWidth="1.9" />
                </>
              )}
              {tier === 2 && (
                <>
                  <circle cx="32" cy="7" r="4.6" fill="#FFFFFF" stroke={INK} strokeWidth="2" />
                  <circle cx="39" cy="14" r="4.6" fill="#E0F2FE" stroke={INK} strokeWidth="2" />
                </>
              )}
              {tier === 1 && (
                <circle cx="34" cy="10" r="4" fill="#F8FAFC" stroke={INK} strokeWidth="2" />
              )}
            </g>
          )}

          {/* Handle scales from simple wood (T1) -> banded (T2) -> long gilded (T3) */}
          <rect
            x={tier === 1 ? 10 : tier === 2 ? 8 : 6}
            y={tier === 1 ? 33 : tier === 2 ? 35 : 37}
            width={tier === 1 ? 19 : tier === 2 ? 23 : 27}
            height={tier === 1 ? 5.2 : tier === 2 ? 6 : 6.6}
            rx="3"
            transform={`rotate(-45 ${tier === 1 ? 10 : tier === 2 ? 8 : 6} ${tier === 1 ? 33 : tier === 2 ? 35 : 37})`}
            fill={hammerHandleFill}
            stroke={INK}
            strokeWidth="2.5"
          />

          {/* Pommel */}
          <circle
            cx={tier === 1 ? 12 : tier === 2 ? 10 : 8}
            cy={tier === 1 ? 34 : tier === 2 ? 36 : 38}
            r={tier === 1 ? 2.6 : tier === 2 ? 3.4 : 4.2}
            fill={tier === 1 ? '#B45309' : '#FACC15'}
            stroke={INK}
            strokeWidth="2"
          />

          {/* Hammer Head grows dramatically T1 -> T2 -> T3 */}
          <g transform={`rotate(45 27 19)`}>
            {tier === 1 && (
              <>
                <rect x="20" y="12" width="16" height="11" rx="3" fill={hammerHeadFill} stroke={INK} strokeWidth="2.8" />
                {kind === 'steam_hammer' && (
                  <>
                    <rect x="22" y="14" width="6" height="7" rx="1" fill="#F97316" />
                    <rect x="28" y="14" width="6" height="7" rx="1" fill="#38BDF8" />
                  </>
                )}
                <line x1="23" y1="15" x2="32" y2="15" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.65" />
              </>
            )}

            {tier === 2 && (
              <>
                <rect x="16" y="10" width="22" height="15" rx="4" fill={hammerHeadFill} stroke={INK} strokeWidth="2.9" />
                {/* Gold trim bands */}
                <rect x="16" y="10" width="4.5" height="15" rx="1.5" fill="#FACC15" stroke={INK} strokeWidth="1.8" />
                <rect x="33.5" y="10" width="4.5" height="15" rx="1.5" fill="#FACC15" stroke={INK} strokeWidth="1.8" />
                {kind === 'steam_hammer' ? (
                  <>
                    <rect x="21" y="12" width="6" height="11" fill="#F97316" />
                    <rect x="27" y="12" width="6" height="11" fill="#38BDF8" />
                  </>
                ) : (
                  <polygon points="27,13 30.5,17.5 27,22 23.5,17.5" fill={gemColor} stroke={INK} strokeWidth="1.6" />
                )}
              </>
            )}

            {tier === 3 && (
              <>
                {/* Massive ornate warhammer with side spikes */}
                <polygon points="10,17.5 16,12 16,23" fill="#FACC15" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
                <polygon points="44,17.5 38,12 38,23" fill="#FACC15" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
                <rect x="14" y="8" width="26" height="19" rx="5" fill={hammerHeadFill} stroke={INK} strokeWidth="3" />
                <rect x="14" y="8" width="5" height="19" rx="2" fill="#FACC15" stroke={INK} strokeWidth="1.8" />
                <rect x="35" y="8" width="5" height="19" rx="2" fill="#FACC15" stroke={INK} strokeWidth="1.8" />
                {kind === 'steam_hammer' ? (
                  <>
                    <rect x="19.5" y="10.5" width="7.5" height="14" fill="#F97316" />
                    <rect x="27" y="10.5" width="7.5" height="14" fill="#38BDF8" />
                    <circle cx="27" cy="17.5" r="3.4" fill="#FFFFFF" stroke={INK} strokeWidth="1.6" />
                  </>
                ) : (
                  <polygon points="27,11.5 31.5,17.5 27,23.5 22.5,17.5" fill={gemColor} stroke={INK} strokeWidth="1.8" />
                )}
              </>
            )}
          </g>
        </g>
      )}

      {/* ==================== SHIELDS (Plain / Fire / Ice / Mist) ==================== */}
      {isShield && (
        <g>
          {/* Tier 3 ornate side wings / spikes */}
          {tier === 3 && (
            kind === 'fire_shield' ? (
              <g>
                <path d="M9 17L2 10L6 24L3 31L11 29Z" fill="#F97316" stroke={INK} strokeWidth="2.1" strokeLinejoin="round" />
                <path d="M39 17L46 10L42 24L45 31L37 29Z" fill="#F97316" stroke={INK} strokeWidth="2.1" strokeLinejoin="round" />
                <path d="M18 6L24 1L30 6Z" fill="#FDE047" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
              </g>
            ) : kind === 'ice_shield' ? (
              <g>
                <polygon points="10,16 1,10 6,24 2,31 11,30" fill="#BAE6FD" stroke={INK} strokeWidth="2.1" strokeLinejoin="round" />
                <polygon points="38,16 47,10 42,24 46,31 37,30" fill="#BAE6FD" stroke={INK} strokeWidth="2.1" strokeLinejoin="round" />
                <polygon points="19,7 24,1 29,7" fill="#FFFFFF" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
              </g>
            ) : kind === 'mist_shield' ? (
              <g>
                <path d="M10 15C2 10 1 23 8 28L12 24Z" fill="#FB923C" stroke={INK} strokeWidth="2.1" strokeLinejoin="round" />
                <path d="M38 15C46 10 47 23 40 28L36 24Z" fill="#38BDF8" stroke={INK} strokeWidth="2.1" strokeLinejoin="round" />
                <circle cx="24" cy="5" r="4" fill="#FFFFFF" stroke={INK} strokeWidth="2" />
              </g>
            ) : (
              <g>
                <path d="M10 14L2 8L5 25L12 28Z" fill="#FACC15" stroke={INK} strokeWidth="2.1" strokeLinejoin="round" />
                <path d="M38 14L46 8L43 25L36 28Z" fill="#FACC15" stroke={INK} strokeWidth="2.1" strokeLinejoin="round" />
                <path d="M19 6L24 1L29 6Z" fill="#FACC15" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
              </g>
            )
          )}

          {/* Tier 1: small simple round buckler; Tier 2: kite shield with gold trim; Tier 3: large crested heater shield */}
          {tier === 1 && (
            <>
              <circle cx="24" cy="24" r="13.5" fill={shieldOuter} stroke={INK} strokeWidth="3" />
              <circle cx="24" cy="24" r="9.5" fill={shieldInner} stroke={INK} strokeWidth="2" />
              {kind === 'fire_shield' ? (
                <path d="M24 18c2 2 4 4 4 6.5a4 4 0 1 1-8 0c0-2.5 2-4.5 4-6.5Z" fill="#FDE047" />
              ) : kind === 'ice_shield' ? (
                <polygon points="24,18 28.5,24 24,30 19.5,24" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.4" />
              ) : kind === 'mist_shield' ? (
                <path d="M19 25c0-2 1.5-3.2 3.2-2.6.8-1.6 3-1.6 3.8 0 1.7-.6 3.2.6 3.2 2.6 0 1.5-1.2 2.5-2.6 2.5h-5c-1.4 0-2.6-1-2.6-2.5Z" fill="#FFFFFF" stroke={INK} strokeWidth="1.5" />
              ) : (
                <circle cx="24" cy="24" r="3.4" fill="#CBD5E1" stroke={INK} strokeWidth="2" />
              )}
            </>
          )}

          {tier === 2 && (
            <>
              <path
                d="M24 7L39 12V23C39 32 32.5 38 24 41C15.5 38 9 32 9 23V12L24 7Z"
                fill={shieldOuter}
                stroke={INK}
                strokeWidth="3"
                strokeLinejoin="round"
              />
              {/* Gold inner rim */}
              <path
                d="M24 10.5L35.5 14.5V22.5C35.5 29.5 30.5 34.5 24 37C17.5 34.5 12.5 29.5 12.5 22.5V14.5L24 10.5Z"
                fill={shieldInner}
                stroke="#FACC15"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              {kind === 'fire_shield' ? (
                <path d="M24 14c3.2 3 5.8 5.5 5.8 9.2a5.8 5.8 0 1 1-11.6 0c0-3.2 2.4-5.7 4-7.2 0 1.5 1 2 1.8 2 .4-1.5.5-2.6 0-4Z" fill="#FDE047" stroke={INK} strokeWidth="1.5" />
              ) : kind === 'ice_shield' ? (
                <path d="M24 14v17M17 22.5h14M19.5 17.5l9 10M28.5 17.5l-9 10" stroke="#0284C7" strokeWidth="2.4" strokeLinecap="round" />
              ) : kind === 'mist_shield' ? (
                <>
                  <path d="M24 11L13 15V22.5C13 29 18 34 24 36.5V11Z" fill="#FB923C" opacity="0.88" />
                  <path d="M17 24c0-2.6 2-4.2 4.2-3.4 1-2.2 4.6-2.2 5.6 0 2.2-.8 4.2.8 4.2 3.4 0 2-1.6 3.5-3.5 3.5h-7c-2 0-3.5-1.5-3.5-3.5Z" fill="#FFFFFF" stroke={INK} strokeWidth="1.8" />
                </>
              ) : (
                <polygon points="24,16 29.5,22.5 24,29 18.5,22.5" fill={gemColor} stroke={INK} strokeWidth="2" />
              )}
            </>
          )}

          {tier === 3 && (
            <>
              <path
                d="M24 5L41 10.5V23.5C41 33.5 33.5 40 24 44C14.5 40 7 33.5 7 23.5V10.5L24 5Z"
                fill={shieldOuter}
                stroke={INK}
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              <path
                d="M24 9L37 13.5V23C37 30.8 31.2 36 24 39.2C16.8 36 11 30.8 11 23V13.5L24 9Z"
                fill={shieldInner}
                stroke="#FDE047"
                strokeWidth="2.8"
                strokeLinejoin="round"
              />
              {kind === 'fire_shield' ? (
                <path d="M24 12C28 16 32 19 32 24A8 8 0 1 1 16 24C16 19.5 19.5 16.5 22 14.5C22 16.5 23 17.5 24 17.5C24.5 15.5 24.5 13.5 24 12Z" fill="#FDE047" stroke={INK} strokeWidth="1.8" />
              ) : kind === 'ice_shield' ? (
                <g>
                  <polygon points="24,12 29,23 24,34 19,23" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.8" />
                  <path d="M15 23h18M18 16l12 14M30 16L18 30" stroke="#0284C7" strokeWidth="2.2" strokeLinecap="round" />
                </g>
              ) : kind === 'mist_shield' ? (
                <>
                  <path d="M24 9.5L11.5 13.8V23C11.5 30.5 17 35.5 24 38.6V9.5Z" fill="#F97316" opacity="0.9" />
                  <path d="M15.5 24.5c0-3 2.5-5 5-4 1-2.5 5-2.5 6 0 2.5-1 5 1 5 4 0 2.2-1.8 4-4 4h-8c-2.2 0-4-1.8-4-4Z" fill="#FFFFFF" stroke={INK} strokeWidth="2" />
                </>
              ) : (
                <g>
                  <polygon points="24,13 31,23 24,33 17,23" fill="#38BDF8" stroke="#FDE047" strokeWidth="2.2" />
                  <circle cx="24" cy="23" r="3" fill="#FFFFFF" />
                </g>
              )}
            </>
          )}
        </g>
      )}

      {/* ==================== NECKLACE (T1 cord + pebble -> T2 gold chain + gem -> T3 winged halo pendant) ==================== */}
      {kind === 'necklace' && (
        <g>
          {tier === 1 && (
            <>
              <path d="M14 14C14 23 18.5 28 24 28C29.5 28 34 23 34 14" stroke="#A16236" strokeWidth="3.2" strokeLinecap="round" />
              <circle cx="24" cy="31" r="6.5" fill="#10B981" stroke={INK} strokeWidth="2.8" />
              <circle cx="22.2" cy="29" r="1.8" fill="#A7F3D0" />
            </>
          )}
          {tier === 2 && (
            <>
              <path d="M11 12C11 22.5 17 28 24 28C31 28 37 22.5 37 12" stroke="#FACC15" strokeWidth="4" strokeLinecap="round" />
              <path d="M11 12C11 22.5 17 28 24 28C31 28 37 22.5 37 12" stroke={INK} strokeWidth="1.2" strokeDasharray="2 3" />
              <polygon points="24,22 33,31 24,41 15,31" fill="#34D399" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
              <polygon points="24,25.5 28.5,31 24,36.5 19.5,31" fill="#A7F3D0" />
              <circle cx="17" cy="22" r="2.2" fill="#FDE047" stroke={INK} strokeWidth="1.3" />
              <circle cx="31" cy="22" r="2.2" fill="#FDE047" stroke={INK} strokeWidth="1.3" />
            </>
          )}
          {tier === 3 && (
            <>
              {/* Ornate winged collar + royal radiant emerald crest */}
              <path d="M9 27L3 18L13 21Z" fill="#FACC15" stroke={INK} strokeWidth="2.1" strokeLinejoin="round" />
              <path d="M39 27L45 18L35 21Z" fill="#FACC15" stroke={INK} strokeWidth="2.1" strokeLinejoin="round" />
              <path d="M9 11C9 22 15.5 28 24 28C32.5 28 39 22 39 11" stroke="#FDE047" strokeWidth="4.8" strokeLinecap="round" />
              <path d="M9 11C9 22 15.5 28 24 28C32.5 28 39 22 39 11" stroke={INK} strokeWidth="1.4" strokeDasharray="2.5 3" />
              <polygon points="24,18 35,30 24,43 13,30" fill="#10B981" stroke="#FDE047" strokeWidth="2.6" strokeLinejoin="round" />
              <polygon points="24,18 35,30 24,43 13,30" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
              <polygon points="24,23 29.5,30 24,37 18.5,30" fill="#A7F3D0" />
              <circle cx="24" cy="30" r="2.6" fill="#FFFFFF" />
            </>
          )}
        </g>
      )}

      {/* ==================== STAR CHARM (T1 simple 5-pt -> T2 ornate 6-pt w/ gem -> T3 winged radiant sunburst) ==================== */}
      {kind === 'charm' && (
        <g>
          {tier === 1 && (
            <polygon
              points="24,11 28,19.5 37,20.5 30.2,26.8 32.2,36 24,31.2 15.8,36 17.8,26.8 11,20.5 20,19.5"
              fill="#EAB308"
              stroke={INK}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
          )}
          {tier === 2 && (
            <>
              <polygon
                points="24,7 29.5,17 41,18.5 32.8,26.5 35,38 24,32.2 13,38 15.2,26.5 7,18.5 18.5,17"
                fill="#FACC15"
                stroke={INK}
                strokeWidth="2.9"
                strokeLinejoin="round"
              />
              <polygon points="24,18 28.5,24 24,30 19.5,24" fill="#38BDF8" stroke={INK} strokeWidth="1.8" />
            </>
          )}
          {tier === 3 && (
            <>
              {/* Sunburst rays + angel wings */}
              <path d="M12 24L2 14L9 28L3 34L14 31Z" fill="#FEF08A" stroke={INK} strokeWidth="2.1" strokeLinejoin="round" />
              <path d="M36 24L46 14L39 28L45 34L34 31Z" fill="#FEF08A" stroke={INK} strokeWidth="2.1" strokeLinejoin="round" />
              <polygon
                points="24,4 28.5,14.5 39.5,10 34,20.5 44,24 34,27.5 39.5,38 28.5,33.5 24,44 19.5,33.5 8.5,38 14,27.5 4,24 14,20.5 8.5,10 19.5,14.5"
                fill="#FACC15"
                stroke={INK}
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <circle cx="24" cy="24" r="6.5" fill="#FDE047" stroke={INK} strokeWidth="2" />
              <circle cx="24" cy="24" r="3.4" fill="#FFFFFF" />
            </>
          )}
        </g>
      )}

      {/* ==================== FLAME (growing flames T1 -> T2 -> T3) ==================== */}
      {kind === 'flame' && (
        <g>
          {tier === 1 && (
            <>
              <path d="M24 12C27.5 17 33 20 33 28A9 9 0 1 1 15 28C15 22 19 18 22 15.5C22 18 23.5 19 24 12Z" fill="#F97316" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
              <path d="M24 23C25.8 25 28 27 28 30A4 4 0 1 1 20 30C20 27 22 25 24 23Z" fill="#FDE047" />
            </>
          )}
          {tier === 2 && (
            <>
              <path d="M24 7C29 14 37 18 37 28A13 13 0 1 1 11 28C11 21 15 16 19 13C19 17 21 18 22 18C22 13 23 10 24 7Z" fill="#EF4444" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
              <path d="M24 17C27.5 21 31 24 31 29A7 7 0 1 1 17 29C17 24.5 20.5 21.5 24 17Z" fill="#F97316" />
              <path d="M24 24C25.8 26.5 27.5 28 27.5 31A3.5 3.5 0 1 1 20.5 31C20.5 28 22.2 26.5 24 24Z" fill="#FEF08A" />
            </>
          )}
          {tier === 3 && (
            <>
              <path d="M12 29L6 16L16 20L24 3L32 20L42 16L36 29C36 37 30.5 43 24 43C17.5 43 12 37 12 29Z" fill="#DC2626" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
              <path d="M17 30L14 21L20 24L24 11L28 24L34 21L31 30C31 35 28 38.5 24 38.5C20 38.5 17 35 17 30Z" fill="#F97316" />
              <path d="M24 20C27 24 29 27 29 31A5 5 0 1 1 19 31C19 27 21 24 24 20Z" fill="#FEF08A" />
            </>
          )}
        </g>
      )}

      {/* ==================== ICE CUBE (growing crystals T1 -> T2 -> T3) ==================== */}
      {kind === 'ice_cube' && (
        <g>
          {tier === 1 && (
            <>
              <polygon points="24,13 35,19 35,31 24,37 13,31 13,19" fill="#38BDF8" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
              <polygon points="24,13 35,19 24,25 13,19" fill="#BAE6FD" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
              <polygon points="24,25 35,19 35,31 24,37" fill="#0284C7" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
            </>
          )}
          {tier === 2 && (
            <>
              <polygon points="10,28 16,13 24,7 32,13 38,28 24,41" fill="#0EA5E9" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
              <polygon points="24,7 32,13 24,24 16,13" fill="#E0F2FE" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
              <polygon points="24,24 38,28 24,41 10,28" fill="#0284C7" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
              <circle cx="24" cy="14" r="2.2" fill="#FFFFFF" />
            </>
          )}
          {tier === 3 && (
            <>
              {/* Tall crystal cluster crown */}
              <polygon points="6,30 10,13 17,22 24,3 31,22 38,13 42,30 24,44" fill="#38BDF8" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
              <polygon points="24,3 30,22 24,36 18,22" fill="#E0F2FE" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
              <polygon points="24,3 27,20 24,28 21,20" fill="#FFFFFF" />
            </>
          )}
        </g>
      )}

      {/* Golden top-left sparkle star (kept outside core silhouette) */}
      {golden && (
        <path
          d="M9 4l1.4 3 3 1.4-3 1.4L9 13l-1.4-3.2L4.6 8.4l3-1.4L9 4Z"
          fill="#FEF08A"
          stroke={INK}
          strokeWidth="1.2"
        />
      )}
    </svg>
  );
}

/** Chunky hand-drawn cartoon treasure chest for Victory drop reveals */
export function TreasureChestArt({
  opened,
  className = 'w-24 h-20',
}: {
  opened: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 110 92" className={className} fill="none" aria-hidden="true">
      {opened && <ellipse cx="55" cy="40" rx="44" ry="22" fill="#FDE047" opacity="0.45" />}
      <ellipse cx="55" cy="83" rx="44" ry="7" fill="rgba(22,11,33,0.45)" />
      {opened ? (
        <g>
          <path d="M16 42L22 14C24 9 32 6 55 6C78 6 86 9 88 14L94 42H16Z" fill="#92400E" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
          <path d="M24 38L28 18C30 14 38 12 55 12C72 12 80 14 82 18L86 38H24Z" fill="#451A03" stroke={INK} strokeWidth="3" />
          <ellipse cx="55" cy="42" rx="34" ry="10" fill="#FDE047" stroke={INK} strokeWidth="2.5" />
        </g>
      ) : null}
      <rect x="16" y="42" width="78" height="39" rx="7" fill="#A16236" stroke={INK} strokeWidth="4" />
      <rect x="28" y="42" width="9" height="39" fill="#F59E0B" stroke={INK} strokeWidth="3" />
      <rect x="73" y="42" width="9" height="39" fill="#F59E0B" stroke={INK} strokeWidth="3" />
      <rect x="16" y="42" width="78" height="9" fill="#FACC15" stroke={INK} strokeWidth="3.5" />
      {!opened && (
        <g>
          <path d="M15 44C15 24 24 16 55 16C86 16 95 24 95 44H15Z" fill="#B45309" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
          <rect x="28" y="18" width="9" height="26" fill="#F59E0B" stroke={INK} strokeWidth="3" />
          <rect x="73" y="18" width="9" height="26" fill="#F59E0B" stroke={INK} strokeWidth="3" />
        </g>
      )}
      <rect x="46" y="38" width="18" height="20" rx="5" fill="#FDE047" stroke={INK} strokeWidth="3.5" />
      <circle cx="55" cy="46" r="3" fill={INK} />
      <path d="M55 48v5" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

export function EmptySlotIcon({ slot, className = 'w-6 h-6' }: { slot: EquipSlot; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {slot === 'weapon' && (
        <>
          <path d="M13 5l6 6-4 4-6-6 4-4Z" />
          <path d="M11 11l-6 6" />
        </>
      )}
      {slot === 'shield' && <path d="M12 3l7 3v5.5c0 4.5-3 7.8-7 9.5-4-1.7-7-5-7-9.5V6l7-3Z" />}
      {slot === 'necklace' && (
        <>
          <path d="M6 5c0 5 2.5 9 6 9s6-4 6-9" />
          <polygon points="12,13 15.5,16.5 12,21 8.5,16.5" />
        </>
      )}
      {slot === 'extra' && (
        <polygon points="12,3 14.8,8.8 21,9.7 16.5,14 17.6,20.2 12,17.2 6.4,20.2 7.5,14 3,9.7 9.2,8.8" />
      )}
    </svg>
  );
}

export function StatIcon({
  stat,
  className = 'w-4 h-4',
}: {
  stat: 'health' | 'attack' | 'defense' | 'luck';
  className?: string;
}) {
  if (stat === 'health') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path
          d="M12 20.5s-7.5-4.7-7.5-10.6C4.5 6.8 6.8 4.5 9.5 4.5c1.6 0 2.5 1 2.5 1s.9-1 2.5-1c2.7 0 5 2.3 5 5.4 0 5.9-7.5 10.6-7.5 10.6Z"
          fill="#EF4444"
          stroke={INK}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (stat === 'attack') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path d="M5 19l11-11" stroke="#F59E0B" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M13 4l7 7-3.5 3.5-7-7L13 4Z" fill="#CBD5E1" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      </svg>
    );
  }
  if (stat === 'defense') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path
          d="M12 3l7 3v5c0 4.6-3 8-7 10-4-2-7-5.4-7-10V6l7-3Z"
          fill="#38BDF8"
          stroke={INK}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <polygon
        points="12,3 14.9,8.9 21.5,9.8 16.7,14.5 17.8,21 12,17.9 6.2,21 7.3,14.5 2.5,9.8 9.1,8.9"
        fill="#FACC15"
        stroke={INK}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Compact hand-drawn cartoon hero portrait reflecting EXACT Tier 1 / 2 / 3 shapes & elements!
 */
export function CartoonHeroPortrait({ equipped }: { equipped: EquippedItems }) {
  const wTier = equipped.weapon?.tier ?? 1;
  const sTier = equipped.shield?.tier ?? 1;
  const nTier = equipped.necklace?.tier ?? 1;
  const eTier = equipped.extra?.tier ?? 1;

  const wColor =
    equipped.weapon?.kind === 'steam_hammer'
      ? '#CBD5E1'
      : equipped.weapon?.kind === 'fire_hammer'
        ? '#DC2626'
        : equipped.weapon?.kind === 'ice_hammer'
          ? '#38BDF8'
          : wTier === 1
            ? '#94A3B8'
            : '#F8FAFC';

  const sColor =
    equipped.shield?.kind === 'mist_shield'
      ? '#2DD4BF'
      : equipped.shield?.kind === 'fire_shield'
        ? '#EA580C'
        : equipped.shield?.kind === 'ice_shield'
          ? '#0EA5E9'
          : sTier === 1
            ? '#94A3B8'
            : '#CBD5E1';

  return (
    <svg viewBox="0 0 110 120" className="h-full w-full" aria-hidden="true">
      <ellipse cx="55" cy="108" rx="30" ry="7" fill="rgba(42,26,16,0.38)" />
      <path d="M40 62C22 65 14 78 18 89c8-4 14-6 24-5Z" fill="#F97316" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
      <rect x="38" y="92" width="14" height="14" rx="5" fill="#78350F" stroke={INK} strokeWidth="3.2" />
      <rect x="58" y="92" width="14" height="14" rx="5" fill="#78350F" stroke={INK} strokeWidth="3.2" />
      <rect x="34" y="60" width="42" height="36" rx="14" fill="#3B82F6" stroke={INK} strokeWidth="3.5" />
      <path d="M42 66h26v16c0 4-6 7-13 7s-13-3-13-7V66Z" fill="#E2E8F0" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <rect x="34" y="83" width="42" height="8" rx="3" fill="#92400E" stroke={INK} strokeWidth="2.8" />
      <rect x="50" y="82" width="10" height="10" rx="2" fill="#FACC15" stroke={INK} strokeWidth="2.4" />

      {/* Tiered Necklace on hero chest */}
      {equipped.necklace && (
        <g style={equipped.necklace.golden ? { filter: 'drop-shadow(0 0 3px #FDE047)' } : undefined}>
          <path
            d="M42 60C44 68 49 71 55 71C61 71 66 68 68 60"
            stroke={nTier === 1 ? '#A16236' : '#FACC15'}
            strokeWidth={nTier === 3 ? '3.4' : nTier === 2 ? '2.8' : '2.2'}
            strokeLinecap="round"
            fill="none"
          />
          {nTier === 1 && (
            <circle cx="55" cy="72" r="4.8" fill="#10B981" stroke={INK} strokeWidth="2.2" />
          )}
          {nTier === 2 && (
            <polygon points="55,65 62,72 55,80 48,72" fill="#34D399" stroke="#FACC15" strokeWidth="2.2" strokeLinejoin="round" />
          )}
          {nTier === 3 && (
            <>
              <path d="M46 71L38 65L46 75Z" fill="#FACC15" stroke={INK} strokeWidth="1.6" />
              <path d="M64 71L72 65L64 75Z" fill="#FACC15" stroke={INK} strokeWidth="1.6" />
              <polygon points="55,63 63,72 55,82 47,72" fill="#10B981" stroke="#FDE047" strokeWidth="2.4" strokeLinejoin="round" />
              <circle cx="55" cy="72" r="2.2" fill="#FFFFFF" />
            </>
          )}
        </g>
      )}

      {/* Tiered Weapon on hero shoulder (or curved silver Moonblade!) */}
      {equipped.weapon?.kind === 'moonblade' ? (
        <g transform="translate(80 56) rotate(12)">
          <circle cx="2" cy="-22" r="24" fill="#BAE6FD" opacity="0.34" className="animate-aura-pulse" />
          <path d="M-8 -8C-10 -26 -2 -44 10 -54C6 -38 2 -22 2 -6Z" fill="#E2E8F0" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M-4 -10C-5 -24 1 -38 8 -47C5 -34 2 -21 1 -10Z" fill="#FFFFFF" opacity="0.85" />
          <path d="M-12 -5C-6 -9 5 -9 10 -4C3 -1 -5 -1 -12 -5Z" fill="#FDE047" stroke={INK} strokeWidth="2.2" />
          <rect x="-3" y="-4" width="6" height="18" rx="2.5" fill="#1E3A5F" stroke={INK} strokeWidth="2.4" />
          <circle cx="0" cy="15" r="3.6" fill="#E0F2FE" stroke={INK} strokeWidth="2" />
        </g>
      ) : equipped.weapon && (
        <g
          transform="translate(80 44) rotate(14)"
          style={equipped.weapon.golden ? { filter: 'drop-shadow(0 0 4px #FDE047)' } : undefined}
        >
          {/* Tier 3 aura behind hammer */}
          {wTier === 3 && (
            <circle
              cx="0"
              cy="-5"
              r="22"
              fill={
                equipped.weapon.kind === 'fire_hammer'
                  ? '#FB923C'
                  : equipped.weapon.kind === 'ice_hammer'
                    ? '#7DD3FC'
                    : equipped.weapon.kind === 'steam_hammer'
                      ? '#5EEAD4'
                      : '#FDE047'
              }
              opacity="0.32"
              className="animate-aura-pulse"
            />
          )}
          {/* Elemental growing crown behind hammer head */}
          {equipped.weapon.kind === 'fire_hammer' && (
            <>
              <path
                d={
                  wTier === 3
                    ? 'M-14 -14C-12 -28 -4 -30 0 -22C4 -32 13 -27 14 -14Z'
                    : wTier === 2
                      ? 'M-10 -12C-8 -22 -2 -23 0 -17C3 -24 9 -21 10 -12Z'
                      : 'M-6 -9C-4 -16 3 -17 6 -9Z'
                }
                fill="#F97316"
                stroke={INK}
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {wTier >= 2 && (
                <path
                  d={wTier === 3 ? 'M-7 -14C-5 -22 0 -24 2 -18C4 -22 7 -19 7 -14Z' : 'M-4 -12C-2 -18 2 -18 4 -12Z'}
                  fill="#FDE047"
                />
              )}
            </>
          )}
          {equipped.weapon.kind === 'ice_hammer' && (
            <polygon
              points={
                wTier === 3
                  ? '-14,-14 -10,-30 -2,-18 6,-31 12,-18 19,-24 14,-13'
                  : wTier === 2
                    ? '-10,-12 -6,-23 0,-15 6,-24 11,-12'
                    : '-6,-9 0,-18 6,-9'
              }
              fill="#BAE6FD"
              stroke={INK}
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
          )}
          {equipped.weapon.kind === 'steam_hammer' && (
            <>
              <circle cx="0" cy={wTier === 3 ? -23 : -18} r={wTier === 3 ? 6 : 4.2} fill="#FFFFFF" stroke={INK} strokeWidth="1.8" />
              {wTier >= 2 && <circle cx="9" cy={wTier === 3 ? -19 : -15} r={wTier === 3 ? 5 : 3.6} fill="#E0F2FE" stroke={INK} strokeWidth="1.7" />}
              {wTier === 3 && <circle cx="-9" cy="-19" r="4.6" fill="#CCFBF1" stroke={INK} strokeWidth="1.7" />}
            </>
          )}

          <rect x="-3" y="0" width="6" height={wTier === 3 ? 46 : 42} rx="3" fill="#8C5A32" stroke={INK} strokeWidth="2.6" />
          {wTier === 1 && (
            <rect x="-12" y="-10" width="24" height="15" rx="4" fill={wColor} stroke={INK} strokeWidth="2.8" />
          )}
          {wTier === 2 && (
            <>
              <rect x="-15" y="-13" width="30" height="19" rx="5" fill={wColor} stroke="#FACC15" strokeWidth="2.6" />
              <rect x="-15" y="-13" width="30" height="19" rx="5" stroke={INK} strokeWidth="1.5" />
            </>
          )}
          {wTier === 3 && (
            <>
              <polygon points="-24,-4 -16,-12 -16,4" fill="#FACC15" stroke={INK} strokeWidth="2" />
              <polygon points="24,-4 16,-12 16,4" fill="#FACC15" stroke={INK} strokeWidth="2" />
              <rect x="-17" y="-15" width="34" height="22" rx="5" fill={wColor} stroke="#FDE047" strokeWidth="2.8" />
              <rect x="-17" y="-15" width="34" height="22" rx="5" stroke={INK} strokeWidth="1.5" />
            </>
          )}
          {equipped.weapon.kind === 'steam_hammer' ? (
            <>
              <rect x={wTier === 3 ? -12 : -10} y={wTier === 3 ? -11 : -8} width={wTier === 3 ? 12 : 10} height={wTier === 3 ? 14 : 10} fill="#F97316" />
              <rect x="0" y={wTier === 3 ? -11 : -8} width={wTier === 3 ? 12 : 10} height={wTier === 3 ? 14 : 10} fill="#38BDF8" />
            </>
          ) : wTier >= 2 ? (
            <polygon
              points={`0,${wTier === 3 ? -10 : -8} ${wTier === 3 ? 5 : 4},${wTier === 3 ? -4 : -3.5} 0,${wTier === 3 ? 2 : 1} ${wTier === 3 ? -5 : -4},${wTier === 3 ? -4 : -3.5}`}
              fill={
                equipped.weapon.kind === 'fire_hammer'
                  ? '#FDE047'
                  : equipped.weapon.kind === 'ice_hammer'
                    ? '#FFFFFF'
                    : '#38BDF8'
              }
              stroke={INK}
              strokeWidth="1.4"
            />
          ) : null}
        </g>
      )}

      {/* Tiered Shield on hero side */}
      {equipped.shield && (
        <g style={equipped.shield.golden ? { filter: 'drop-shadow(0 0 4px #FDE047)' } : undefined}>
          {sTier === 1 && (
            <>
              <circle cx="26" cy="77" r="12" fill={sColor} stroke={INK} strokeWidth="3" />
              <circle
                cx="26"
                cy="77"
                r="4.2"
                fill={
                  equipped.shield.kind === 'fire_shield'
                    ? '#FDE047'
                    : equipped.shield.kind === 'ice_shield'
                      ? '#FFFFFF'
                      : equipped.shield.kind === 'mist_shield'
                        ? '#CCFBF1'
                        : '#B45309'
                }
                stroke={INK}
                strokeWidth="1.6"
              />
            </>
          )}
          {sTier === 2 && (
            <>
              <path
                d="M27 62L40 66V76C40 84 34.5 89 27 92C19.5 89 14 84 14 76V66L27 62Z"
                fill={sColor}
                stroke="#FACC15"
                strokeWidth="2.8"
                strokeLinejoin="round"
              />
              {equipped.shield.kind === 'mist_shield' ? (
                <path d="M27 64L16 68V76C16 83 21 87.5 27 90V64Z" fill="#FB923C" opacity="0.88" />
              ) : null}
              <polygon points="27,70 31.5,76.5 27,83 22.5,76.5" fill={equipped.shield.kind === 'fire_shield' ? '#FDE047' : '#FFFFFF'} stroke={INK} strokeWidth="1.5" />
            </>
          )}
          {sTier === 3 && (
            <>
              <path
                d="M12 69L3 61L7 79L14 82Z"
                fill={
                  equipped.shield.kind === 'fire_shield'
                    ? '#F97316'
                    : equipped.shield.kind === 'ice_shield'
                      ? '#BAE6FD'
                      : '#FACC15'
                }
                stroke={INK}
                strokeWidth="1.8"
              />
              <path
                d="M27 59L43 64V76C43 86 36 92 27 96C18 92 11 86 11 76V64L27 59Z"
                fill={sColor}
                stroke="#FDE047"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              {equipped.shield.kind === 'mist_shield' ? (
                <path d="M27 61L13 66V76C13 84.5 19.5 90 27 93.5V61Z" fill="#F97316" opacity="0.9" />
              ) : null}
              <polygon
                points="27,68 33,77 27,86 21,77"
                fill={
                  equipped.shield.kind === 'fire_shield'
                    ? '#FDE047'
                    : equipped.shield.kind === 'ice_shield'
                      ? '#FFFFFF'
                      : equipped.shield.kind === 'mist_shield'
                        ? '#FFFFFF'
                        : '#38BDF8'
                }
                stroke={INK}
                strokeWidth="1.6"
              />
            </>
          )}
        </g>
      )}

      {/* Tiered Extra slot floating item (Flame, Ice Cube, or Star Charm) */}
      {equipped.extra && (
        <g style={equipped.extra.golden ? { filter: 'drop-shadow(0 0 3px #FDE047)' } : undefined}>
          {eTier === 3 && (
            <circle
              cx="22"
              cy="37"
              r="12"
              fill={
                equipped.extra.kind === 'flame'
                  ? '#FB923C'
                  : equipped.extra.kind === 'ice_cube'
                    ? '#7DD3FC'
                    : '#FDE047'
              }
              opacity="0.32"
              className="animate-aura-pulse"
            />
          )}
          {equipped.extra.kind === 'flame' ? (
            <g>
              <path
                d={
                  eTier === 3
                    ? 'M22 21C26 27 32 30 32 39A10 10 0 1 1 12 39C12 31 17 27 20 24C20 27 21 28 22 21Z'
                    : 'M22 26C25 30 29 33 29 39A7 7 0 1 1 15 39C15 34 18 31 20 29C20 31 21 32 22 26Z'
                }
                fill={eTier >= 2 ? '#EF4444' : '#F97316'}
                stroke={INK}
                strokeWidth="2.1"
                strokeLinejoin="round"
              />
              <circle cx="22" cy="40" r={eTier === 3 ? 4 : 2.8} fill="#FEF08A" />
            </g>
          ) : equipped.extra.kind === 'ice_cube' ? (
            <polygon
              points={
                eTier === 3
                  ? '12,38 15,27 22,20 29,27 32,38 22,47'
                  : '14,38 22,27 30,38 22,46'
              }
              fill="#38BDF8"
              stroke={INK}
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
          ) : (
            <g>
              {eTier === 3 && (
                <>
                  <path d="M12 37L4 30L10 42Z" fill="#FEF08A" stroke={INK} strokeWidth="1.6" />
                  <path d="M32 37L40 30L34 42Z" fill="#FEF08A" stroke={INK} strokeWidth="1.6" />
                </>
              )}
              <polygon
                points={
                  eTier === 1
                    ? '22,29 24.4,34 29.6,34.8 25.8,38.2 26.8,43.5 22,40.8 17.2,43.5 18.2,38.2 14.4,34.8 19.6,34'
                    : '22,25 25.5,32 33,33 27.5,38.5 28.8,46 22,42 15.2,46 16.5,38.5 11,33 18.5,32'
                }
                fill="#FACC15"
                stroke={INK}
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              {eTier >= 2 && <circle cx="22" cy="37" r="3" fill={eTier === 3 ? '#FFFFFF' : '#38BDF8'} stroke={INK} strokeWidth="1.2" />}
            </g>
          )}
        </g>
      )}

      <circle cx="55" cy="40" r="22" fill="#FDE6C4" stroke={INK} strokeWidth="3.5" />
      <ellipse cx="44" cy="45" rx="4.2" ry="2.6" fill="#FB7185" opacity="0.65" />
      <ellipse cx="66" cy="45" rx="4.2" ry="2.6" fill="#FB7185" opacity="0.65" />
      <circle cx="48" cy="40" r="3.4" fill={INK} />
      <circle cx="62" cy="40" r="3.4" fill={INK} />
      <circle cx="47" cy="38.8" r="1.1" fill="#FFFFFF" />
      <circle cx="61" cy="38.8" r="1.1" fill="#FFFFFF" />
      <path d="M50 48c3 3 7 3 10 0" stroke={INK} strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <path d="M55 15c-15 0-24 9-24 18h48c0-9-9-18-24-18Z" fill="#CBD5E1" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
      <rect x="28" y="29" width="54" height="6" rx="3" fill="#F59E0B" stroke={INK} strokeWidth="3" />
      <path d="M55 15c0-6 6-10 11-7-2 5-6 7-11 7Z" fill="#EF4444" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
    </svg>
  );
}
