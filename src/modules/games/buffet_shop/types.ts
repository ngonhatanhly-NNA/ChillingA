export type ToppingId =
  | 'fish_ball'
  | 'beef_ball'
  | 'sausage'
  | 'cheese_stick'
  | 'shrimp_ball'
  | 'crab_stick'
  | 'lotus_skewer'
  | 'fish_tofu';

export type SauceId = 'chili' | 'hoisin' | 'garlic_butter' | 'mayo';

export type GarnishId = 'cucumber' | 'pickles' | 'vietnamese_coriander';

export type FryDoneness = 'raw' | 'golden' | 'burnt';

export type CustomerKind = 'student' | 'shipper' | 'office' | 'regular';

export type DecorId = 'lanterns' | 'plastic_tables' | 'neon_sign';

export type DayPhase = 'story_intro' | 'open' | 'day_summary';

export interface ToppingDefinition {
  id: ToppingId;
  name: string;
  cost: number;
  sellPrice: number;
  unlockCost: number;
  color: string;
  accentColor: string;
}

export interface SauceDefinition {
  id: SauceId;
  name: string;
  color: string;
}

export interface GarnishDefinition {
  id: GarnishId;
  name: string;
  color: string;
}

export interface DecorDefinition {
  id: DecorId;
  name: string;
  description: string;
  cost: number;
}

export interface FryerSlot {
  id: number;
  unlocked: boolean;
  items: ToppingId[];
  /** Cook progress: < 0.55 = raw, 0.55..1.0 = golden, > 1.0 = burnt. */
  cookProgress: number;
  doneness: FryDoneness;
}

export interface ServingTray {
  items: ToppingId[];
  doneness: FryDoneness | null;
  sauces: SauceId[];
  garnishes: GarnishId[];
}

export interface CustomerOrder {
  id: string;
  customerKind: CustomerKind;
  customerName: string;
  hairColor: string;
  shirtColor: string;
  isBuffetCustom: boolean;
  requestedToppings: Partial<Record<ToppingId, number>>;
  requestedTotalCount: number;
  requestedSauces: SauceId[];
  requestedGarnishes: GarnishId[];
  patience: number;
  maxPatience: number;
  basePrice: number;
  mood: 'happy' | 'waiting' | 'annoyed';
}

export interface OrderEvaluation {
  accuracy: number;
  exactMatch: boolean;
  isBurnt: boolean;
  isRaw: boolean;
  earnedCoins: number;
  tipCoins: number;
  ratingDelta: number;
  feedback: string;
}

export interface BuffetSaveData {
  day: number;
  coins: number;
  totalRevenueAllTime: number;
  rating: number;
  shopTier: 1 | 2 | 3;
  fryerSlotsCount: number;
  fryerSpeedLevel: number;
  unlockedToppings: ToppingId[];
  decorUnlocked: DecorId[];
  lastSavedAt: string;
}

export interface BuffetShopState {
  day: number;
  phase: DayPhase;
  shopTier: 1 | 2 | 3;
  coins: number;
  dailyRevenue: number;
  dailyGoalCoins: number;
  totalRevenueAllTime: number;
  rating: number;
  dayTimeRemaining: number;
  dayDuration: number;
  selectedFryerId: number;
  fryerSlotsCount: number;
  fryerSpeedLevel: number;
  unlockedToppings: ToppingId[];
  decorUnlocked: DecorId[];
  fryers: FryerSlot[];
  tray: ServingTray;
  customers: CustomerOrder[];
  spawnTimer: number;
  customersServedToday: number;
  perfectOrdersToday: number;
  storyTitle: string;
  storyBody: string;
  lastEventMessage: string;
}
