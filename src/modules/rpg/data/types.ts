export type ElementType = 'kinetic' | 'volt' | 'thermal' | 'bio';

export type OriginId = 'ex_vanguard' | 'scrap_tinker' | 'wasteland_nomad';

export type PetId = 'volt_fox' | 'moss_tort' | 'ember_hound';

export type CreatureSpeciesId = PetId | 'rust_beetle';

export type ItemId = 'capture_core' | 'med_patch' | 'volt_cell' | 'ration_pack';

export type HairStyleId =
  | 'razor_bob'
  | 'cyber_spikes'
  | 'nomad_braid'
  | 'ash_sweep'
  | 'halo_crop'
  | 'hooded_fringe';

export type VisorStyleId =
  | 'cyan_visor'
  | 'amber_optics'
  | 'emerald_scan'
  | 'scar_eye'
  | 'neural_band';

export type ArmorPaletteId =
  | 'moss_ops'
  | 'hazard_amber'
  | 'holo_cyan'
  | 'crimson_ash'
  | 'obsidian_chrome';

export type StatusEffectType = 'burn' | 'shock' | 'guard' | 'overcharge';

export type SkillTargetType =
  | 'single_enemy'
  | 'all_enemies'
  | 'self'
  | 'ally'
  | 'all_allies';

export type TileType =
  | 'ground'
  | 'grass_tall'
  | 'wall'
  | 'water'
  | 'road'
  | 'door'
  | 'campfire'
  | 'vending'
  | 'chest'
  | 'npc';

export type Direction = 'up' | 'down' | 'left' | 'right';

export type MapId = 'abandoned_bus_stop' | 'ruined_highway' | 'greenhouse_camp';

export type PortraitCharacter = 'player' | 'kaelen' | 'pet' | 'system' | 'enemy';

export type PortraitEmotion =
  | 'neutral'
  | 'serious'
  | 'injured'
  | 'blush'
  | 'soft_smile';

export interface MapObject {
  id: string;
  x: number;
  y: number;
  type: TileType | 'portal' | 'trigger' | 'terminal';
  label: string;
  description?: string;
  dialogueId?: string;
  itemReward?: Record<string, number>;
  flagRequired?: string;
  setFlag?: string;
  leadsToMap?: MapId;
  spawnX?: number;
  spawnY?: number;
  solid?: boolean;
  triggerOnStep?: boolean;
  healParty?: boolean;
  saveGame?: boolean;
  openPetStorage?: boolean;
}

export interface WildEncounterEntry {
  enemyId: string;
  speciesId: CreatureSpeciesId;
  weight: number;
}

export interface MapDefinition {
  id: MapId;
  name: string;
  subtitle: string;
  width: number;
  height: number;
  tileSize: number;
  spawnX: number;
  spawnY: number;
  ambientTone: 'twilight_rain' | 'overpass_amber' | 'greenhouse_warm';
  tiles: TileType[][];
  objects: MapObject[];
  wildEncounters: WildEncounterEntry[];
}

export interface UnitBaseStats {
  maxHp: number;
  atk: number;
  def: number;
  spd: number;
}

export interface CustomAvatar {
  name: string;
  originId: OriginId;
  hairStyle: HairStyleId;
  visorStyle: VisorStyleId;
  armorPalette: ArmorPaletteId;
  skinTone: string;
}

export interface Origin {
  id: OriginId;
  name: string;
  title: string;
  lore: string;
  bonusTag: string;
  accentHex: string;
  startingStats: UnitBaseStats;
  startingSkillIds: string[];
}

export interface PetDef {
  id: PetId;
  name: string;
  codename: string;
  element: ElementType;
  role: string;
  description: string;
  passiveName: string;
  passiveDesc: string;
  accentHex: string;
  baseStats: UnitBaseStats;
  skillIds: string[];
}

export interface CreatureSpeciesDef {
  id: CreatureSpeciesId;
  name: string;
  codename: string;
  element: ElementType;
  role: string;
  description: string;
  passiveName: string;
  passiveDesc: string;
  accentHex: string;
  baseStats: UnitBaseStats;
  skillIds: string[];
}

export interface BioMechCreature {
  id: string;
  speciesId: CreatureSpeciesId;
  nickname: string;
  level: number;
  exp: number;
  hp: number;
  maxHp: number;
  element: ElementType;
  skills: string[];
  isWild?: boolean;
}

export interface PartyMember {
  id: 'player' | 'kaelen';
  name: string;
  codename: string;
  title: string;
  role: 'hero' | 'ally';
  element: ElementType;
  unlockedByFlag?: string;
  baseStats: UnitBaseStats;
  skillIds: string[];
}

export interface ItemDef {
  id: ItemId;
  name: string;
  category: 'capture' | 'healing' | 'energy';
  description: string;
  accentHex: string;
  battleUsable: boolean;
  fieldUsable: boolean;
}

export interface SkillDef {
  id: string;
  name: string;
  element: ElementType;
  apCost: number;
  apGain: number;
  power: number;
  breakDamage: number;
  targetType: SkillTargetType;
  description: string;
  statusEffect?: StatusEffectType;
  statusDuration?: number;
  statusPotency?: number;
  shieldAmount?: number;
  healAmount?: number;
  critBonus?: number;
}

export interface EnemyDef {
  id: string;
  name: string;
  title: string;
  isBoss: boolean;
  element: ElementType;
  stats: UnitBaseStats;
  maxShield: number;
  weaknesses: ElementType[];
  expReward: number;
  scrapReward: number;
  skillIds: string[];
  visualArchetype: 'drone' | 'scavenger' | 'stalker' | 'sentinel' | 'beetle' | 'fox';
  lore: string;
  catchSpeciesId?: CreatureSpeciesId;
}

export interface StatusEffectInstance {
  type: StatusEffectType;
  duration: number;
  potency: number;
}

export interface BattleUnit {
  uid: string;
  defId: string;
  name: string;
  side: 'player' | 'enemy';
  role: 'hero' | 'pet' | 'ally' | 'enemy';
  element: ElementType;
  maxHp: number;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  shield: number;
  maxShield: number;
  barrierHp: number;
  isBroken: boolean;
  brokenTurnsRemaining: number;
  weaknesses: ElementType[];
  skillIds: string[];
  statusEffects: StatusEffectInstance[];
  isBoss?: boolean;
  visualArchetype?: EnemyDef['visualArchetype'];
  avatar?: CustomAvatar;
  petId?: CreatureSpeciesId;
  catchSpeciesId?: CreatureSpeciesId;
}

export interface StoryDialogueLine {
  speaker: string;
  speakerTitle?: string;
  portraitType: 'hero' | 'pet' | 'npc' | 'boss' | 'system';
  character?: PortraitCharacter;
  emotion?: PortraitEmotion;
  side?: 'left' | 'right';
  text: string;
}

export interface StoryChoice {
  id: string;
  label: string;
  hint?: string;
  nextNodeId: string;
  grantScrap?: number;
  grantExp?: number;
  bondGain?: number;
  kaelenEmotion?: PortraitEmotion;
  setFlag?: string;
  bondEventId?: string;
  switchPetId?: PetId;
  itemReward?: Record<string, number>;
}

export interface StoryNode {
  id: string;
  day: number;
  title: string;
  location: string;
  backdrop?: 'cryo_vault' | 'rain_bus_stop' | 'ruined_highway' | 'greenhouse_campfire';
  type: 'dialogue' | 'choice' | 'pet_select' | 'battle' | 'unlock';
  lines: StoryDialogueLine[];
  choices?: StoryChoice[];
  nextNodeId?: string;
  battleEnemyIds?: string[];
  battleTitle?: string;
  includeKaelenInBattle?: boolean;
  rewardScrap?: number;
  rewardExp?: number;
  unlockSectorId?: string;
  setFlag?: string;
  bondEventId?: string;
  returnToWorldOnEnd?: boolean;
}

export interface BattleLogEntry {
  id: string;
  turn: number;
  text: string;
  tone: 'info' | 'damage' | 'break' | 'heal' | 'enemy' | 'capture' | 'bond';
}

export interface BattleReward {
  exp: number;
  scrap: number;
}

export interface CaptureAttemptResult {
  caught: boolean;
  shakes: 1 | 2 | 3;
  message: string;
  catchRate: number;
  capturedPet?: BioMechCreature;
}

export interface BattleState {
  id: string;
  encounterTitle: string;
  isWildEncounter: boolean;
  wildSpeciesId?: CreatureSpeciesId;
  canFlee: boolean;
  kaelenSynergyActive: boolean;
  kaelenAssistUsed: boolean;
  bondLevel: number;
  inventory: Record<string, number>;
  capturedPet?: BioMechCreature;
  lastCaptureResult?: CaptureAttemptResult;
  turnNumber: number;
  ap: number;
  maxAp: number;
  units: BattleUnit[];
  turnQueue: string[];
  activeUnitUid: string | null;
  phase: 'player_input' | 'enemy_turn' | 'victory' | 'defeat';
  logs: BattleLogEntry[];
  rewards: BattleReward;
  lastEvent?: {
    type: 'hit' | 'crit' | 'break' | 'heal' | 'buff' | 'capture' | 'assist';
    targetUids: string[];
    amount: number;
    timestamp: number;
  };
}

export interface UpgradeState {
  weaponTier: number;
  armorTier: number;
  coreTier: number;
}

export interface SaveData {
  version: number;
  createdAt: string;
  updatedAt: string;
  avatar: CustomAvatar;
  petId: PetId;
  level: number;
  exp: number;
  scrap: number;
  unlockedSkillIds: string[];
  unlockedAllyIds: string[];
  upgrades: UpgradeState;
  currentDay: number;
  completedStoryNodes: string[];
  unlockedSectors: string[];
  storyFlags: Record<string, boolean>;
  victories: number;
  bondLevel: number;
  bondEventsSeen: string[];
  inventory: Record<string, number>;
  capturedPets: BioMechCreature[];
  activePetIndex: number;
  currentMapId: MapId;
  playerX: number;
  playerY: number;
  playerDir: Direction;
}
