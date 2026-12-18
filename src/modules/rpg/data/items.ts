import type { ItemDef, ItemId } from './types';

export const ITEM_CATALOG: Record<ItemId, ItemDef> = {
  capture_core: {
    id: 'capture_core',
    name: 'Capture Core',
    category: 'capture',
    description:
      'Lõi cộng hưởng dùng để thu phục sinh vật Bio-Mech hoang dã trong bụi cỏ dị thường. Tỷ lệ thành công tăng mạnh khi HP địch < 35% hoặc đang BROKEN.',
    accentHex: '#06B6D4',
    battleUsable: true,
    fieldUsable: false,
  },
  med_patch: {
    id: 'med_patch',
    name: 'Med-Patch',
    category: 'healing',
    description:
      'Miếng dán nano sinh học hồi phục ngay 70 HP cho đồng đội được chọn hoặc đơn vị thấp máu nhất.',
    accentHex: '#10B981',
    battleUsable: true,
    fieldUsable: true,
  },
  volt_cell: {
    id: 'volt_cell',
    name: 'Volt Cell',
    category: 'energy',
    description:
      'Pin xung điện nén giúp nạp lại +2 AP ngay lập tức trong trận chiến.',
    accentHex: '#38BDF8',
    battleUsable: true,
    fieldUsable: false,
  },
  ration_pack: {
    id: 'ration_pack',
    name: 'Khẩu phần Ấm',
    category: 'healing',
    description:
      'Hộp súp nhiệt tự hâm từ tàn tích cũ. Hồi phục 45 HP cho toàn bộ đội hình trong trận hoặc hồi đầy sức cho đội ngoài thực địa.',
    accentHex: '#F59E0B',
    battleUsable: true,
    fieldUsable: true,
  },
};

export const ITEM_ORDER: ItemId[] = [
  'capture_core',
  'med_patch',
  'volt_cell',
  'ration_pack',
];

export function getItemDef(itemId: string): ItemDef | null {
  return (ITEM_CATALOG as Record<string, ItemDef | undefined>)[itemId] ?? null;
}
