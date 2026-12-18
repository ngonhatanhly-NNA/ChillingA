export type TileKind =
  | 'path'
  | 'grass'
  | 'forest_floor'
  | 'tall_grass'
  | 'tree'
  | 'water'
  | 'flower'
  | 'shrine'
  | 'house';

export type Direction = 'up' | 'down' | 'left' | 'right';

export type CreatureRarity = 'Thường' | 'Hiếm' | 'Huyền thoại';

export type BiomeZone = 'meadow' | 'forest' | 'lake';

export interface CreatureDefinition {
  id: string;
  name: string;
  element: 'Lá' | 'Nước' | 'Lửa' | 'Gió' | 'Ánh sáng';
  rarity: CreatureRarity;
  habitat: BiomeZone;
  catchRate: number;
  maxHp: number;
  primaryColor: string;
  accentColor: string;
  description: string;
}

export interface TreasureChest {
  id: string;
  x: number;
  y: number;
  orbsReward: number;
  treatsReward: number;
  label: string;
}

export interface ActiveEncounter {
  creatureId: string;
  hp: number;
  maxHp: number;
  berryBoosted: boolean;
  attempts: number;
}

export interface CollectionEntry {
  creatureId: string;
  caughtCount: number;
  firstCaughtAt: string;
}

export interface PlayerPosition {
  x: number;
  y: number;
  facing: Direction;
}

export interface BagInventory {
  orbs: number;
  treats: number;
}

export interface PocketMapState {
  mapWidth: number;
  mapHeight: number;
  player: PlayerPosition;
  stepsCount: number;
  bag: BagInventory;
  openedChestIds: string[];
  activeEncounter: ActiveEncounter | null;
  collection: Record<string, CollectionEntry>;
  lastMessage: string;
  lastSavedAt: string;
}

export interface MoveOutcome {
  state: PocketMapState;
  moved: boolean;
  encountered: CreatureDefinition | null;
  openedChest: TreasureChest | null;
  blockedBy?: TileKind | 'boundary' | 'encounter';
}

export interface CatchOutcome {
  state: PocketMapState;
  caught: boolean;
  creature: CreatureDefinition | null;
  message: string;
}
