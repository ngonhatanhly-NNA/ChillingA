export type CropType =
  | 'carrot'
  | 'strawberry'
  | 'sunflower'
  | 'tomato'
  | 'pumpkin'
  | 'glow_mushroom';

export type PlotStage = 'empty' | 'planted' | 'sprout' | 'growing' | 'mature';

export type PlotObstacle = 'rock' | 'weed';

export type BuildingType =
  | 'sprinkler'
  | 'coop'
  | 'barn'
  | 'storage'
  | 'lantern'
  | 'stone_path'
  | 'fence';

export type FarmTool = 'smart' | 'till' | 'plant' | 'water' | 'harvest' | 'build' | 'demolish';

export type WeatherType = 'sunny' | 'rainy';

export type StoryChapterId = 1 | 2 | 3;

export interface CropDefinition {
  id: CropType;
  name: string;
  seedCost: number;
  harvestValue: number;
  growthSeconds: number;
  primaryColor: string;
  accentColor: string;
}

export interface BuildingDefinition {
  id: BuildingType;
  name: string;
  description: string;
  cost: number;
  unlockChapter: StoryChapterId;
  category: 'automation' | 'livestock' | 'economy' | 'decor';
  productionSeconds?: number;
  produceName?: string;
  produceValue?: number;
  maxStored?: number;
}

export interface PlacedBuilding {
  type: BuildingType;
  /** Seconds accumulated toward next produce cycle (coop/barn). */
  cycleTimer: number;
  /** Number of eggs/wool ready to collect. */
  readyCount: number;
  /** Sprinkler visual spray burst timer. */
  sprayPulse: number;
}

export interface FarmPlot {
  index: number;
  row: number;
  col: number;
  /** Wild rock or weed blocking this plot until cleared. */
  obstacle: PlotObstacle | null;
  /** Whether the soil has been tilled with a hoe. */
  tilled: boolean;
  /** Optional building or decoration placed on this tile. */
  building: PlacedBuilding | null;
  crop: CropType | null;
  stage: PlotStage;
  /** Growth progress from 0 to 1. */
  growthProgress: number;
  /** Soil moisture from 0 (dry) to 1 (freshly watered). */
  moisture: number;
}

export interface DailyOrder {
  id: string;
  crop: CropType;
  requiredCount: number;
  progressCount: number;
  bonusCoins: number;
}

export type QuestActionKind =
  | 'harvest_crop'
  | 'clear_obstacle'
  | 'build_type'
  | 'collect_produce'
  | 'expand_land';

export interface FarmQuestDefinition {
  id: string;
  chapter: StoryChapterId;
  title: string;
  description: string;
  action: QuestActionKind;
  targetCrop?: CropType;
  targetBuildings?: BuildingType[];
  targetCount: number;
  rewardCoins: number;
  rewardExp: number;
}

export interface StoryModalInfo {
  kind: 'intro' | 'quest_complete' | 'chapter_complete';
  title: string;
  body: string;
  rewardText?: string;
}

export interface StoryProgress {
  chapter: StoryChapterId;
  questIndex: number;
  questProgress: number;
  completedQuestIds: string[];
  hasSeenIntro: boolean;
  exp: number;
  level: number;
  pendingModal: StoryModalInfo | null;
}

export interface FarmState {
  cols: number;
  rows: number;
  plots: FarmPlot[];
  coins: number;
  selectedTool: FarmTool;
  selectedSeed: CropType;
  selectedBuilding: BuildingType;
  wateringTier: 1 | 2;
  weather: WeatherType;
  weatherTimer: number;
  sprinklerTimer: number;
  dailyOrder: DailyOrder;
  ordersCompleted: number;
  story: StoryProgress;
  animalInventory: {
    egg: number;
    wool: number;
  };
  inventory: Record<CropType, number>;
  totalHarvested: number;
  elapsedTime: number;
  lastSavedAt: string;
}

export interface FarmActionOutcome {
  state: FarmState;
  changed: boolean;
  message: string;
  actionPerformed?: 'clear' | 'till' | 'plant' | 'water' | 'harvest' | 'build' | 'collect' | 'demolish';
  earnedCoins?: number;
  harvestedCrop?: CropType;
  orderBonusEarned?: number;
  affectedIndices?: number[];
}
