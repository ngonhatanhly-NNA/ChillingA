import type {
  BioMechCreature,
  CreatureSpeciesDef,
  CreatureSpeciesId,
  PetDef,
  PetId,
} from './types';

export const PET_CATALOG: Record<PetId, PetDef> = {
  volt_fox: {
    id: 'volt_fox',
    name: 'Kitsune-V9',
    codename: 'Volt Fox',
    element: 'volt',
    role: 'Tấn công nhanh & Phá giáp Điện',
    description:
      'Cáo cơ khí với đuôi tụ điện phát sáng xanh cyan. Di chuyển chớp nhoáng để rút cạn khiên của máy móc cổ đại.',
    passiveName: 'Static Overdrive',
    passiveDesc: 'Tăng 15% tốc độ khởi đầu và cộng thêm sát thương Volt lên mục tiêu Shock.',
    accentHex: '#06B6D4',
    baseStats: {
      maxHp: 94,
      atk: 25,
      def: 10,
      spd: 22,
    },
    skillIds: ['arc_shot', 'volt_fang', 'static_nova'],
  },
  moss_tort: {
    id: 'moss_tort',
    name: 'Verdi-04',
    codename: 'Moss Tort',
    element: 'bio',
    role: 'Hộ vệ Sinh học & Hồi phục đội hình',
    description:
      'Rùa bán sinh học phủ rêu phát quang trên mai hợp kim. Chuyên tạo lá chắn năng lượng và kích hoạt bào tử chữa lành.',
    passiveName: 'Regen Carapace',
    passiveDesc: 'Hồi nhẹ sinh lực khi vào trận và tăng hiệu quả lá chắn cho toàn đội.',
    accentHex: '#10B981',
    baseStats: {
      maxHp: 136,
      atk: 19,
      def: 18,
      spd: 12,
    },
    skillIds: ['spore_dart', 'bio_pulse', 'carapace_dome'],
  },
  ember_hound: {
    id: 'ember_hound',
    name: 'Pyre-X2',
    codename: 'Ember Hound',
    element: 'thermal',
    role: 'Sát thương Nhiệt hạch & Thiêu đốt',
    description:
      'Chó săn lõi lò phản ứng mini với bộ hàm plasma cam rực. Gây áp lực nhiệt cực mạnh và phá vỡ hàng phòng ngự.',
    passiveName: 'Scorch Fang',
    passiveDesc: 'Đòn đánh Thermal dễ gây trạng thái Burn và tăng sát thương khi mục tiêu Broken.',
    accentHex: '#F59E0B',
    baseStats: {
      maxHp: 108,
      atk: 27,
      def: 12,
      spd: 17,
    },
    skillIds: ['ember_bite', 'thermite_toss', 'inferno_howl'],
  },
};

export const PET_LIST: PetDef[] = Object.values(PET_CATALOG);

export const CREATURE_CATALOG: Record<CreatureSpeciesId, CreatureSpeciesDef> = {
  ...PET_CATALOG,
  rust_beetle: {
    id: 'rust_beetle',
    name: 'Carap-B2',
    codename: 'Rust Beetle',
    element: 'kinetic',
    role: 'Giáp Nặng & Húc Phá Khiên',
    description:
      'Bọ cánh cứng cơ giới phủ rỉ đồng từ tuyến đường cũ. Giáp trước dày đặc giúp húc văng lớp phòng ngự kẻ thù.',
    passiveName: 'Iron Carapace',
    passiveDesc: 'Khởi đầu trận đấu với +18 Barrier và tăng 15% lực phá giáp Kinetic.',
    accentHex: '#F59E0B',
    baseStats: {
      maxHp: 122,
      atk: 23,
      def: 17,
      spd: 14,
    },
    skillIds: ['kinetic_slash', 'aegis_breaker', 'kinetic_barricade'],
  },
};

export function getCreatureSpeciesDef(speciesId: string): CreatureSpeciesDef {
  return (
    (CREATURE_CATALOG as Record<string, CreatureSpeciesDef | undefined>)[
      speciesId
    ] ?? CREATURE_CATALOG.volt_fox
  );
}

export function createBioMechCreature(
  speciesId: CreatureSpeciesId,
  options?: { level?: number; isWild?: boolean; nickname?: string; uidSuffix?: string },
): BioMechCreature {
  const def = getCreatureSpeciesDef(speciesId);
  const level = Math.max(1, options?.level ?? 1);
  const maxHp = def.baseStats.maxHp + (level - 1) * 12;
  return {
    id: `pet_${speciesId}_${options?.uidSuffix ?? Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    speciesId: def.id,
    nickname: options?.nickname ?? def.name,
    level,
    exp: 0,
    hp: maxHp,
    maxHp,
    element: def.element,
    skills: [...def.skillIds],
    isWild: options?.isWild ?? false,
  };
}
