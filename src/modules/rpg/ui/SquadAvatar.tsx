import { useId } from 'react';
import {
  ARMOR_PALETTE_OPTIONS,
  VISOR_STYLE_OPTIONS,
} from '../data/customization';
import type {
  CreatureSpeciesId,
  CustomAvatar,
  EnemyDef,
  HairStyleId,
  OriginId,
  VisorStyleId,
} from '../data/types';

interface HeroAvatarSvgProps {
  avatar: CustomAvatar;
  size?: number;
  className?: string;
}

function renderOriginSilhouetteBack(
  originId: OriginId,
  primaryHex: string,
  secondaryHex: string,
  trimHex: string,
) {
  if (originId === 'wasteland_nomad') {
    return (
      <g>
        {/* Asymmetric flowing ash cloak */}
        <path
          d="M 28 110 Q 52 94 74 102 L 106 102 Q 128 94 152 110 L 160 172 L 20 172 Z"
          fill={secondaryHex}
          stroke={trimHex}
          strokeWidth="1.6"
        />
        <path
          d="M 56 108 Q 90 124 124 108 L 118 134 Q 90 144 62 134 Z"
          fill={primaryHex}
          stroke={trimHex}
          strokeWidth="1.4"
        />
      </g>
    );
  }
  if (originId === 'scrap_tinker') {
    return (
      <g>
        {/* Backpack generator & antenna */}
        <line
          x1="130"
          y1="96"
          x2="138"
          y2="46"
          stroke={trimHex}
          strokeWidth="2.4"
        />
        <circle cx="138" cy="44" r="4" fill={trimHex} />
        <rect
          x="44"
          y="96"
          width="92"
          height="56"
          rx="10"
          fill={secondaryHex}
          stroke={trimHex}
          strokeWidth="1.4"
        />
        <circle cx="132" cy="116" r="7" fill="#0A0D12" stroke={trimHex} strokeWidth="2" />
      </g>
    );
  }
  // ex_vanguard heavy pauldrons & tactical collar fins
  return (
    <g>
      <path
        d="M 26 122 L 48 92 L 132 92 L 154 122 L 146 172 L 34 172 Z"
        fill={secondaryHex}
        stroke={trimHex}
        strokeWidth="1.8"
      />
      <polygon
        points="24,124 52,96 58,128 30,144"
        fill={primaryHex}
        stroke={trimHex}
        strokeWidth="1.6"
      />
      <polygon
        points="156,124 128,96 122,128 150,144"
        fill={primaryHex}
        stroke={trimHex}
        strokeWidth="1.6"
      />
      <polygon
        points="58,92 66,76 74,94"
        fill={primaryHex}
        stroke={trimHex}
        strokeWidth="1.2"
      />
      <polygon
        points="122,92 114,76 106,94"
        fill={primaryHex}
        stroke={trimHex}
        strokeWidth="1.2"
      />
    </g>
  );
}

function renderHairLayer(hairStyle: HairStyleId, trimHex: string) {
  switch (hairStyle) {
    case 'cyber_spikes':
      return (
        <g>
          <path
            d="M 52 72 L 46 42 L 66 50 L 76 26 L 92 44 L 112 24 L 118 48 L 136 42 L 128 72 Q 112 52 90 52 Q 68 52 52 72 Z"
            fill="#1F2937"
            stroke="#475569"
            strokeWidth="1.2"
          />
          <path d="M 76 28 L 84 48" stroke={trimHex} strokeWidth="1.6" opacity="0.8" />
        </g>
      );
    case 'nomad_braid':
      return (
        <g>
          <path
            d="M 54 74 Q 56 36 90 34 Q 124 36 126 74 Q 110 50 90 52 Q 70 50 54 74 Z"
            fill="#27272A"
            stroke="#52525B"
            strokeWidth="1.2"
          />
          <path
            d="M 122 66 Q 134 86 126 116"
            fill="none"
            stroke="#27272A"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <circle cx="126" cy="116" r="4" fill={trimHex} />
        </g>
      );
    case 'ash_sweep':
      return (
        <g>
          <path
            d="M 54 74 Q 54 34 92 34 Q 126 36 126 72 Q 108 56 76 62 L 58 76 Z"
            fill="#CBD5E1"
            stroke="#64748B"
            strokeWidth="1.2"
          />
        </g>
      );
    case 'halo_crop':
      return (
        <g>
          <path
            d="M 56 66 Q 58 36 90 35 Q 122 36 124 66 Q 106 50 90 50 Q 74 50 56 66 Z"
            fill="#0F172A"
            stroke={trimHex}
            strokeWidth="1.3"
          />
        </g>
      );
    case 'hooded_fringe':
      return (
        <g>
          <path
            d="M 44 92 Q 42 26 90 24 Q 138 26 136 92 L 122 78 Q 118 44 90 44 Q 62 44 58 78 Z"
            fill="#111827"
            stroke={trimHex}
            strokeWidth="1.8"
          />
        </g>
      );
    case 'razor_bob':
    default:
      return (
        <g>
          <path
            d="M 52 84 Q 52 34 90 34 Q 128 34 128 84 L 120 88 Q 118 52 90 52 Q 62 52 60 88 Z"
            fill="#1E293B"
            stroke="#475569"
            strokeWidth="1.2"
          />
          <path d="M 64 56 L 78 66" stroke={trimHex} strokeWidth="1.6" />
        </g>
      );
  }
}

function renderVisorLayer(visorStyle: VisorStyleId, lensHex: string) {
  switch (visorStyle) {
    case 'amber_optics':
      return (
        <g>
          <rect x="66" y="68" width="18" height="9" rx="3" fill="#0A0D12" stroke={lensHex} strokeWidth="1.6" />
          <rect x="96" y="68" width="18" height="9" rx="3" fill="#0A0D12" stroke={lensHex} strokeWidth="1.6" />
          <rect x="70" y="71" width="10" height="3" rx="1.5" fill={lensHex} />
          <rect x="100" y="71" width="10" height="3" rx="1.5" fill={lensHex} />
        </g>
      );
    case 'emerald_scan':
      return (
        <g>
          <circle cx="75" cy="73" r="3" fill="#0F172A" />
          <rect x="94" y="65" width="24" height="14" rx="4" fill={lensHex} fillOpacity="0.28" stroke={lensHex} strokeWidth="1.6" />
          <line x1="98" y1="72" x2="114" y2="72" stroke={lensHex} strokeWidth="1.5" />
        </g>
      );
    case 'scar_eye':
      return (
        <g>
          <path d="M 68 62 L 78 82" stroke="#F43F5E" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="75" cy="73" r="3.2" fill="#F43F5E" />
          <circle cx="105" cy="73" r="3.2" fill="#0F172A" />
          <circle cx="105" cy="73" r="1.4" fill="#E2E8F0" />
        </g>
      );
    case 'neural_band':
      return (
        <g>
          <path
            d="M 59 61 Q 90 56 121 61"
            fill="none"
            stroke={lensHex}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <circle cx="90" cy="59" r="3" fill="#FFFFFF" />
          <circle cx="75" cy="73" r="3" fill={lensHex} />
          <circle cx="105" cy="73" r="3" fill={lensHex} />
        </g>
      );
    case 'cyan_visor':
    default:
      return (
        <g>
          <path
            d="M 62 67 L 118 67 L 114 78 L 95 78 L 90 74 L 85 78 L 66 78 Z"
            fill={lensHex}
            fillOpacity="0.32"
            stroke={lensHex}
            strokeWidth="1.8"
          />
          <line x1="68" y1="71" x2="86" y2="71" stroke="#E0F2FE" strokeWidth="1.4" opacity="0.85" />
          <line x1="96" y1="71" x2="112" y2="71" stroke="#E0F2FE" strokeWidth="1.4" opacity="0.85" />
        </g>
      );
  }
}

export function HeroAvatarSvg({
  avatar,
  size = 160,
  className = '',
}: HeroAvatarSvgProps) {
  const uid = useId();
  const palette =
    ARMOR_PALETTE_OPTIONS.find((p) => p.id === avatar.armorPalette) ??
    ARMOR_PALETTE_OPTIONS[2];
  const visor =
    VISOR_STYLE_OPTIONS.find((v) => v.id === avatar.visorStyle) ??
    VISOR_STYLE_OPTIONS[0];

  return (
    <svg
      viewBox="0 0 180 180"
      width={size}
      height={size}
      className={className}
      aria-label={`Chân dung ${avatar.name}`}
    >
      <defs>
        <radialGradient id={`${uid}-aura`} cx="50%" cy="46%" r="50%">
          <stop offset="0%" stopColor={palette.trimHex} stopOpacity="0.28" />
          <stop offset="100%" stopColor="#0A0D12" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Ambient Neon Halo */}
      <circle cx="90" cy="88" r="80" fill={`url(#${uid}-aura)`} />

      {/* Origin Silhouette & Back Gear */}
      {renderOriginSilhouetteBack(
        avatar.originId,
        palette.primaryHex,
        palette.secondaryHex,
        palette.trimHex,
      )}

      {/* Chest Armor Core */}
      <path
        d="M 52 114 L 128 114 L 136 172 L 44 172 Z"
        fill={palette.primaryHex}
        stroke={palette.trimHex}
        strokeWidth="1.8"
      />
      <polygon
        points="90,122 104,138 90,154 76,138"
        fill="#0A0D12"
        stroke={palette.trimHex}
        strokeWidth="1.8"
      />
      <circle cx="90" cy="138" r="5" fill={palette.trimHex} />

      {/* Neck & Head */}
      <rect x="78" y="92" width="24" height="22" rx="6" fill={avatar.skinTone} />
      <path
        d="M 60 66 Q 60 44 90 44 Q 120 44 120 66 L 118 86 Q 116 102 90 104 Q 64 102 62 86 Z"
        fill={avatar.skinTone}
      />
      {/* Tactical Mouth/Chin Guard */}
      <path
        d="M 68 88 L 90 98 L 112 88 L 108 102 L 90 108 L 72 102 Z"
        fill={palette.secondaryHex}
        stroke={palette.trimHex}
        strokeWidth="1.2"
      />

      {/* Visor / Eyes */}
      {renderVisorLayer(avatar.visorStyle, visor.lensHex)}

      {/* Hair Silhouette */}
      {renderHairLayer(avatar.hairStyle, palette.trimHex)}
    </svg>
  );
}

interface PetPortraitSvgProps {
  petId: CreatureSpeciesId;
  size?: number;
  className?: string;
}

export function PetPortraitSvg({
  petId,
  size = 110,
  className = '',
}: PetPortraitSvgProps) {
  const uid = useId();

  if (petId === 'rust_beetle') {
    return (
      <svg
        viewBox="0 0 140 140"
        width={size}
        height={size}
        className={className}
        aria-label="Carap-B2 Rust Beetle"
      >
        <defs>
          <radialGradient id={`${uid}-beetle`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#0A0D12" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="70" cy="70" r="62" fill={`url(#${uid}-beetle)`} />
        {/* Mech Legs */}
        <path d="M 38 72 L 22 66 M 36 86 L 20 88 M 40 98 L 26 108" stroke="#D97706" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M 102 72 L 118 66 M 104 86 L 120 88 M 100 98 L 114 108" stroke="#D97706" strokeWidth="3.5" strokeLinecap="round" />
        {/* Rhinoceros Horn */}
        <path d="M 64 44 L 70 20 L 76 44 Z" fill="#F59E0B" stroke="#FDE68A" strokeWidth="1.4" />
        {/* Bronze-Rust Armored Carapace */}
        <ellipse cx="70" cy="80" rx="34" ry="32" fill="#2A1F18" stroke="#F59E0B" strokeWidth="2.2" />
        <line x1="70" y1="50" x2="70" y2="110" stroke="#F59E0B" strokeWidth="1.8" strokeOpacity="0.7" />
        <path d="M 44 68 Q 70 58 96 68" fill="none" stroke="#FBBF24" strokeWidth="2" />
        {/* Glowing amber optics */}
        <circle cx="58" cy="54" r="3.5" fill="#FDE68A" />
        <circle cx="82" cy="54" r="3.5" fill="#FDE68A" />
      </svg>
    );
  }

  if (petId === 'moss_tort') {
    return (
      <svg
        viewBox="0 0 140 140"
        width={size}
        height={size}
        className={className}
        aria-label="Verdi-04 Moss Tort"
      >
        <defs>
          <radialGradient id={`${uid}-tort`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#0A0D12" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="70" cy="70" r="62" fill={`url(#${uid}-tort)`} />
        {/* Hydraulic Legs */}
        <rect x="36" y="96" width="16" height="20" rx="5" fill="#1E293B" stroke="#10B981" strokeWidth="1.6" />
        <rect x="86" y="96" width="16" height="20" rx="5" fill="#1E293B" stroke="#10B981" strokeWidth="1.6" />
        {/* Mossy Alloy Dome Shell */}
        <path
          d="M 28 96 Q 28 42 70 42 Q 112 42 112 96 Z"
          fill="#0F2922"
          stroke="#10B981"
          strokeWidth="2.2"
        />
        <path
          d="M 42 72 Q 58 50 78 56 Q 94 60 100 78"
          fill="none"
          stroke="#34D399"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="62" cy="68" r="5" fill="#10B981" />
        <circle cx="84" cy="70" r="4" fill="#6EE7B7" />
        {/* Mech Head */}
        <rect x="102" y="74" width="24" height="18" rx="7" fill="#1E293B" stroke="#10B981" strokeWidth="1.8" />
        <circle cx="118" cy="82" r="3" fill="#34D399" />
      </svg>
    );
  }

  if (petId === 'ember_hound') {
    return (
      <svg
        viewBox="0 0 140 140"
        width={size}
        height={size}
        className={className}
        aria-label="Pyre-X2 Ember Hound"
      >
        <defs>
          <radialGradient id={`${uid}-hound`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#0A0D12" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="70" cy="70" r="62" fill={`url(#${uid}-hound)`} />
        {/* Flame vents & body */}
        <path d="M 32 96 L 46 68 L 96 68 L 106 106 L 88 106 L 82 88 L 54 88 L 48 106 Z" fill="#1F1916" stroke="#F59E0B" strokeWidth="2" />
        {/* Head & Jaw */}
        <polygon points="84,48 118,52 122,68 92,72" fill="#29201B" stroke="#F59E0B" strokeWidth="2" />
        <polygon points="82,48 92,28 98,48" fill="#F59E0B" />
        <polygon points="94,48 104,30 108,48" fill="#FB923C" />
        {/* Furnace Core */}
        <circle cx="74" cy="78" r="7" fill="#F59E0B" />
        <circle cx="106" cy="59" r="3" fill="#FDE68A" />
        {/* Thermal tail */}
        <path d="M 36 82 Q 18 62 28 42" fill="none" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }

  // volt_fox default
  return (
    <svg
      viewBox="0 0 140 140"
      width={size}
      height={size}
      className={className}
      aria-label="Kitsune-V9 Volt Fox"
    >
      <defs>
        <radialGradient id={`${uid}-fox`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#0A0D12" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="70" cy="70" r="62" fill={`url(#${uid}-fox)`} />
      {/* Twin electric tails */}
      <path d="M 42 94 Q 18 74 26 46 Q 38 64 46 84" fill="none" stroke="#06B6D4" strokeWidth="4" strokeLinecap="round" />
      <path d="M 46 98 Q 28 86 38 60" fill="none" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" />
      {/* Fox body */}
      <path d="M 44 108 L 54 74 L 92 74 L 98 108 L 84 108 L 80 90 L 62 90 L 58 108 Z" fill="#132234" stroke="#06B6D4" strokeWidth="2" />
      {/* Fox head & tall cyber ears */}
      <polygon points="68,46 76,22 86,44" fill="#0F172A" stroke="#06B6D4" strokeWidth="2" />
      <polygon points="94,44 106,20 112,48" fill="#0F172A" stroke="#06B6D4" strokeWidth="2" />
      <polygon points="66,46 114,46 122,64 92,74 68,66" fill="#172A40" stroke="#06B6D4" strokeWidth="2" />
      {/* Glowing cyan optics */}
      <line x1="88" y1="57" x2="108" y2="57" stroke="#67E8F9" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="74" cy="82" r="5" fill="#06B6D4" />
    </svg>
  );
}

interface EnemyPortraitSvgProps {
  archetype: EnemyDef['visualArchetype'];
  isBroken?: boolean;
  size?: number;
}

export function EnemyPortraitSvg({
  archetype,
  isBroken = false,
  size = 132,
}: EnemyPortraitSvgProps) {
  const accent = isBroken ? '#94A3B8' : archetype === 'sentinel' ? '#F59E0B' : archetype === 'stalker' ? '#10B981' : '#06B6D4';

  if (archetype === 'sentinel') {
    return (
      <svg viewBox="0 0 160 160" width={size} height={size} aria-label="Sector Sentinel Boss">
        <polygon points="36,136 44,50 80,26 116,50 124,136" fill="#181B24" stroke={accent} strokeWidth="2.4" />
        <polygon points="20,96 42,56 48,108 26,118" fill="#232834" stroke={accent} strokeWidth="2" />
        <polygon points="140,96 118,56 112,108 134,118" fill="#232834" stroke={accent} strokeWidth="2" />
        <circle cx="80" cy="68" r="14" fill="#0A0D12" stroke={accent} strokeWidth="2.4" />
        <circle cx="80" cy="68" r="6" fill={isBroken ? '#475569' : '#F59E0B'} />
        <rect x="60" y="96" width="40" height="14" rx="4" fill="#0A0D12" stroke={accent} strokeWidth="1.6" />
      </svg>
    );
  }

  if (archetype === 'scavenger') {
    return (
      <svg viewBox="0 0 140 140" width={size} height={size} aria-label="Scavenger Bot">
        <rect x="38" y="42" width="64" height="62" rx="12" fill="#1D222B" stroke={accent} strokeWidth="2.2" />
        <rect x="50" y="54" width="40" height="14" rx="4" fill="#0A0D12" stroke={accent} strokeWidth="1.6" />
        <circle cx="70" cy="61" r="4" fill={isBroken ? '#475569' : '#F59E0B'} />
        <path d="M 24 72 L 38 72 L 38 92 L 22 104" fill="none" stroke={accent} strokeWidth="4" strokeLinecap="round" />
        <path d="M 116 72 L 102 72 L 102 92 L 118 104" fill="none" stroke={accent} strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }

  if (archetype === 'stalker') {
    return (
      <svg viewBox="0 0 140 140" width={size} height={size} aria-label="Spore Stalker">
        <path d="M 42 114 Q 36 52 70 36 Q 104 52 98 114 Z" fill="#122721" stroke={accent} strokeWidth="2.2" />
        <circle cx="58" cy="66" r="5" fill={accent} />
        <circle cx="82" cy="66" r="5" fill={accent} />
        <circle cx="70" cy="50" r="7" fill="#34D399" fillOpacity="0.6" />
      </svg>
    );
  }

  if (archetype === 'fox') {
    return <PetPortraitSvg petId="volt_fox" size={size} />;
  }

  if (archetype === 'beetle') {
    return <PetPortraitSvg petId="rust_beetle" size={size} />;
  }

  // drone
  return (
    <svg viewBox="0 0 140 140" width={size} height={size} aria-label="Rust Drone">
      <line x1="34" y1="42" x2="106" y2="42" stroke={accent} strokeWidth="3" />
      <circle cx="34" cy="42" r="9" fill="#0A0D12" stroke={accent} strokeWidth="2" />
      <circle cx="106" cy="42" r="9" fill="#0A0D12" stroke={accent} strokeWidth="2" />
      <polygon points="48,54 92,54 84,96 56,96" fill="#1C2430" stroke={accent} strokeWidth="2.2" />
      <circle cx="70" cy="74" r="8" fill={isBroken ? '#475569' : '#06B6D4'} />
    </svg>
  );
}
