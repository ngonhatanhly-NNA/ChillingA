import type {
  ArmorPaletteId,
  CustomAvatar,
  HairStyleId,
  Origin,
  OriginId,
  VisorStyleId,
} from './types';

export interface HairStyleOption {
  id: HairStyleId;
  label: string;
}

export interface VisorStyleOption {
  id: VisorStyleId;
  label: string;
  lensHex: string;
}

export interface ArmorPaletteOption {
  id: ArmorPaletteId;
  label: string;
  primaryHex: string;
  secondaryHex: string;
  trimHex: string;
  glowHex: string;
}

export const HAIR_STYLE_OPTIONS: HairStyleOption[] = [
  { id: 'razor_bob', label: 'Razor Bob' },
  { id: 'cyber_spikes', label: 'Volt Spikes' },
  { id: 'nomad_braid', label: 'Ash Braid' },
  { id: 'ash_sweep', label: 'Swept Fringe' },
  { id: 'halo_crop', label: 'Tactical Crop' },
  { id: 'hooded_fringe', label: 'Ruins Cowl' },
];

export const VISOR_STYLE_OPTIONS: VisorStyleOption[] = [
  { id: 'cyan_visor', label: 'Holo Cyan Visor', lensHex: '#06B6D4' },
  { id: 'amber_optics', label: 'Hazard Amber Optics', lensHex: '#F59E0B' },
  { id: 'emerald_scan', label: 'Moss Bio-Scan', lensHex: '#10B981' },
  { id: 'scar_eye', label: 'Bionic Monocle', lensHex: '#F43F5E' },
  { id: 'neural_band', label: 'Neural Crown', lensHex: '#818CF8' },
];

export const ARMOR_PALETTE_OPTIONS: ArmorPaletteOption[] = [
  {
    id: 'moss_ops',
    label: 'Moss Ops',
    primaryHex: '#1E293B',
    secondaryHex: '#0F172A',
    trimHex: '#10B981',
    glowHex: 'rgba(16, 185, 129, 0.5)',
  },
  {
    id: 'hazard_amber',
    label: 'Hazard Amber',
    primaryHex: '#27231E',
    secondaryHex: '#151310',
    trimHex: '#F59E0B',
    glowHex: 'rgba(245, 158, 11, 0.5)',
  },
  {
    id: 'holo_cyan',
    label: 'Holo Cyan',
    primaryHex: '#162434',
    secondaryHex: '#0B131E',
    trimHex: '#06B6D4',
    glowHex: 'rgba(6, 182, 212, 0.55)',
  },
  {
    id: 'crimson_ash',
    label: 'Crimson Ash',
    primaryHex: '#2B1820',
    secondaryHex: '#160B10',
    trimHex: '#F43F5E',
    glowHex: 'rgba(244, 63, 94, 0.5)',
  },
  {
    id: 'obsidian_chrome',
    label: 'Obsidian Chrome',
    primaryHex: '#1D222E',
    secondaryHex: '#0D1017',
    trimHex: '#94A3B8',
    glowHex: 'rgba(148, 163, 184, 0.45)',
  },
];

export const SKIN_TONE_OPTIONS: Array<{ label: string; hex: string }> = [
  { label: 'Porcelain Ash', hex: '#EED4C4' },
  { label: 'Warm Sand', hex: '#D8AE90' },
  { label: 'Solar Bronze', hex: '#B98463' },
  { label: 'Deep Umber', hex: '#86583E' },
  { label: 'Synth Pale', hex: '#CFD8E3' },
];

export const ORIGINS: Record<OriginId, Origin> = {
  ex_vanguard: {
    id: 'ex_vanguard',
    name: 'Ex-Vanguard',
    title: 'Đội tiên phong Aegis thất thủ',
    lore: 'Từng là lá chắn tuyến đầu bảo vệ các mái vòm Aether trước Ngày Tro Tàn. Giáp phản lực còn sót lại giúp bạn chịu đòn và phá giáp cực tốt.',
    bonusTag: '+HP & Kháng sát thương · Phá giáp mạnh',
    accentHex: '#06B6D4',
    startingStats: {
      maxHp: 148,
      atk: 24,
      def: 16,
      spd: 14,
    },
    startingSkillIds: [
      'kinetic_slash',
      'aegis_breaker',
      'kinetic_barricade',
      'rail_burst',
    ],
  },
  scrap_tinker: {
    id: 'scrap_tinker',
    name: 'Scrap Tinker',
    title: 'Kỹ sư tái chế lõi năng lượng',
    lore: 'Sinh tồn giữa bãi phế liệu bằng đôi tay chế tạo cuộn phóng điện và lựu đạn nhiệt hạch từ xác drone cũ.',
    bonusTag: '+ATK Nguyên tố · Chuyên Shock & Burn',
    accentHex: '#F59E0B',
    startingStats: {
      maxHp: 124,
      atk: 29,
      def: 12,
      spd: 16,
    },
    startingSkillIds: [
      'arc_shot',
      'plasma_arc',
      'thermite_toss',
      'overclock_surge',
    ],
  },
  wasteland_nomad: {
    id: 'wasteland_nomad',
    name: 'Wasteland Nomad',
    title: 'Kẻ du mục vùng rêu phóng xạ',
    lore: 'Thông thuộc mọi lối mòn dưới thảm rêu phát sáng và bão tro. Tốc độ vượt trội giúp bạn ra đòn trước và điều phối AP linh hoạt.',
    bonusTag: '+Tốc độ cao · Hồi phục & Khai thác điểm yếu',
    accentHex: '#10B981',
    startingStats: {
      maxHp: 132,
      atk: 26,
      def: 13,
      spd: 21,
    },
    startingSkillIds: [
      'kinetic_slash',
      'spore_dart',
      'bio_pulse',
      'gale_pierce',
    ],
  },
};

export const ORIGIN_LIST: Origin[] = Object.values(ORIGINS);

export function createDefaultAvatar(): CustomAvatar {
  return {
    name: 'Kaelen',
    originId: 'ex_vanguard',
    hairStyle: 'razor_bob',
    visorStyle: 'cyan_visor',
    armorPalette: 'holo_cyan',
    skinTone: SKIN_TONE_OPTIONS[1].hex,
  };
}
