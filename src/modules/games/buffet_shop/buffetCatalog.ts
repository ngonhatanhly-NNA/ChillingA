import type {
  DecorDefinition,
  DecorId,
  GarnishDefinition,
  GarnishId,
  SauceDefinition,
  SauceId,
  ToppingDefinition,
  ToppingId,
} from './types';

export const TOPPING_CATALOG: Record<ToppingId, ToppingDefinition> = {
  fish_ball: {
    id: 'fish_ball',
    name: 'Cá viên',
    cost: 4,
    sellPrice: 12,
    unlockCost: 0,
    color: '#fde68a',
    accentColor: '#d97706',
  },
  beef_ball: {
    id: 'beef_ball',
    name: 'Bò viên',
    cost: 5,
    sellPrice: 14,
    unlockCost: 0,
    color: '#92400e',
    accentColor: '#451a03',
  },
  sausage: {
    id: 'sausage',
    name: 'Xúc xích',
    cost: 6,
    sellPrice: 16,
    unlockCost: 0,
    color: '#fb7185',
    accentColor: '#be123c',
  },
  cheese_stick: {
    id: 'cheese_stick',
    name: 'Phô mai que',
    cost: 7,
    sellPrice: 19,
    unlockCost: 0,
    color: '#facc15',
    accentColor: '#fef08a',
  },
  shrimp_ball: {
    id: 'shrimp_ball',
    name: 'Tôm viên',
    cost: 6,
    sellPrice: 18,
    unlockCost: 45,
    color: '#fb923c',
    accentColor: '#ea580c',
  },
  crab_stick: {
    id: 'crab_stick',
    name: 'Thanh cua',
    cost: 7,
    sellPrice: 20,
    unlockCost: 60,
    color: '#f87171',
    accentColor: '#f8fafc',
  },
  lotus_skewer: {
    id: 'lotus_skewer',
    name: 'Hồ lô nướng',
    cost: 8,
    sellPrice: 22,
    unlockCost: 80,
    color: '#dc2626',
    accentColor: '#fca5a5',
  },
  fish_tofu: {
    id: 'fish_tofu',
    name: 'Đậu hũ cá',
    cost: 8,
    sellPrice: 24,
    unlockCost: 95,
    color: '#fef3c7',
    accentColor: '#f59e0b',
  },
};

export const TOPPING_ORDER: ToppingId[] = [
  'fish_ball',
  'beef_ball',
  'sausage',
  'cheese_stick',
  'shrimp_ball',
  'crab_stick',
  'lotus_skewer',
  'fish_tofu',
];

export const STARTER_TOPPINGS: ToppingId[] = [
  'fish_ball',
  'beef_ball',
  'sausage',
  'cheese_stick',
];

export const SAUCE_CATALOG: Record<SauceId, SauceDefinition> = {
  chili: { id: 'chili', name: 'Tương ớt', color: '#ef4444' },
  hoisin: { id: 'hoisin', name: 'Tương đen', color: '#451a03' },
  garlic_butter: { id: 'garlic_butter', name: 'Sốt bơ tỏi', color: '#facc15' },
  mayo: { id: 'mayo', name: 'Mayonnaise', color: '#fef3c7' },
};

export const SAUCE_ORDER: SauceId[] = [
  'chili',
  'hoisin',
  'garlic_butter',
  'mayo',
];

export const GARNISH_CATALOG: Record<GarnishId, GarnishDefinition> = {
  cucumber: { id: 'cucumber', name: 'Dưa leo', color: '#4ade80' },
  pickles: { id: 'pickles', name: 'Đồ chua', color: '#fb923c' },
  vietnamese_coriander: {
    id: 'vietnamese_coriander',
    name: 'Rau răm',
    color: '#16a34a',
  },
};

export const GARNISH_ORDER: GarnishId[] = [
  'cucumber',
  'pickles',
  'vietnamese_coriander',
];

export const DECOR_CATALOG: Record<DecorId, DecorDefinition> = {
  lanterns: {
    id: 'lanterns',
    name: 'Đèn lồng vàng',
    description: 'Treo dây đèn lồng ấm áp — tăng nhẹ độ kiên nhẫn khách (+1.5s).',
    cost: 40,
  },
  plastic_tables: {
    id: 'plastic_tables',
    name: 'Bàn ghế nhựa vỉa hè',
    description: 'Thêm chỗ ngồi thoáng mát — khách thưởng thêm +3k tip mỗi đơn.',
    cost: 65,
  },
  neon_sign: {
    id: 'neon_sign',
    name: 'Bảng hiệu Neon ấm',
    description: 'Thu hút khách quen và tăng +15% điểm đánh giá khi giao chuẩn.',
    cost: 90,
  },
};

export const DECOR_ORDER: DecorId[] = [
  'lanterns',
  'plastic_tables',
  'neon_sign',
];

export function getDayStoryInfo(
  day: number,
  shopTier: 1 | 2 | 3,
): { title: string; body: string } {
  if (day === 1) {
    return {
      title: 'Ngày 1 — Xe đẩy Buffet Viên đầu hẻm',
      body: 'Đêm đầu tiên mở xe đẩy viên chiên ở đầu hẻm! Hãy thả viên vào nồi chiên đến khi "Chín vàng", gắp ra đĩa, rưới nước chấm & rau ăn kèm đúng theo bong bóng order của khách nhé!',
    };
  }
  if (day === 2) {
    return {
      title: 'Ngày 2 — Shipper & Sinh viên tan ca',
      body: 'Hôm qua khách khen nức nở! Tối nay shipper và sinh viên sẽ ghé đông hơn. Nhớ canh nồi kẻo cháy và nâng cấp thêm nồi chiên vào cuối ngày nhé.',
    };
  }
  if (shopTier === 2) {
    return {
      title: `Ngày ${day} — Quán vỉa hè có mái che`,
      body: 'Nhờ làm ăn uy tín, quán đã dựng được mái che ấm cúng! Hãy thử mở khóa Tôm viên và Thanh cua để đa dạng khay buffet.',
    };
  }
  return {
    title: `Ngày ${day} — Tiệm Buffet Viên đông khách`,
    body: 'Tiệm Buffet Viên đêm của bạn đã nổi tiếng khắp phố! Phục vụ nhanh tay các suất Buffet tự chọn và giữ đánh giá 5 sao nhé.',
  };
}

export function getDailyGoalCoins(day: number): number {
  return 90 + (day - 1) * 55;
}

export function getShopTierForDay(day: number, totalRevenue: number): 1 | 2 | 3 {
  if (day >= 4 || totalRevenue >= 420) {
    return 3;
  }
  if (day >= 2 || totalRevenue >= 110) {
    return 2;
  }
  return 1;
}
