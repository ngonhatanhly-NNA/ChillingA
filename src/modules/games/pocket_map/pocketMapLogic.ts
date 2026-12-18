import {
  readFromStorage,
  writeToStorage,
} from '../../../shared/storage/localStorage';
import type {
  BiomeZone,
  CatchOutcome,
  CollectionEntry,
  CreatureDefinition,
  Direction,
  MoveOutcome,
  PocketMapState,
  TileKind,
  TreasureChest,
} from './pocketMapTypes';

export const POCKET_MAP_STORAGE_KEY = 'chillinga:game_pocket_map:v1';
export const POCKET_MAP_WIDTH = 16;
export const POCKET_MAP_HEIGHT = 11;
export const TALL_GRASS_ENCOUNTER_RATE = 0.35;

/**
 * 16x11 multi-biome tile map legend:
 * T = tree (solid), H = red-roof house (solid), W = water (solid),
 * L = forest_floor (walkable), . = grass (walkable), P = path (walkable),
 * G = tall_grass (walkable + encounter), F = flower (walkable), S = shrine (walkable)
 */
const MAP_TEMPLATE: readonly string[] = [
  'TTTTTTTTTTTTTTTT',
  'TLLGGGG..PPHH..T',
  'TLGGGGGG.PP..GGT',
  'TLLGGGG..PP.GGGT',
  'T.FF..PPPPPP..TT',
  'T....PP....PP.HT',
  'T.PPPPP.WW.PPP.T',
  'T.GGG.P.WW..SP.T',
  'T.GGG.PPPPPPP..T',
  'T..FF....GGGG..T',
  'TTTTTTTTTTTTTTTT',
];

const CHAR_TO_TILE: Record<string, TileKind> = {
  T: 'tree',
  H: 'house',
  W: 'water',
  L: 'forest_floor',
  '.': 'grass',
  P: 'path',
  G: 'tall_grass',
  F: 'flower',
  S: 'shrine',
};

export const POCKET_MAP_GRID: TileKind[][] = MAP_TEMPLATE.map((row) =>
  row.split('').map((ch) => CHAR_TO_TILE[ch] ?? 'grass'),
);

export const TREASURE_CHESTS: TreasureChest[] = [
  {
    id: 'chest_pine',
    x: 2,
    y: 1,
    orbsReward: 4,
    treatsReward: 2,
    label: 'Rương Rừng Thông',
  },
  {
    id: 'chest_east_grove',
    x: 13,
    y: 1,
    orbsReward: 3,
    treatsReward: 3,
    label: 'Rương Mái Ngói',
  },
  {
    id: 'chest_shrine',
    x: 12,
    y: 7,
    orbsReward: 5,
    treatsReward: 2,
    label: 'Rương Đền Cổ',
  },
  {
    id: 'chest_south',
    x: 3,
    y: 9,
    orbsReward: 3,
    treatsReward: 2,
    label: 'Rương Vườn Hoa',
  },
];

export const DEFAULT_SPAWN = {
  x: 4,
  y: 5,
  facing: 'down' as Direction,
};

export const CREATURE_DEX: CreatureDefinition[] = [
  {
    id: 'mam_xanh',
    name: 'Mầm Xanh',
    element: 'Lá',
    rarity: 'Thường',
    habitat: 'meadow',
    catchRate: 0.85,
    maxHp: 100,
    primaryColor: '#4ade80',
    accentColor: '#166534',
    description: 'Sinh vật nhỏ thích tắm nắng sớm trên đồng cỏ xanh.',
  },
  {
    id: 'giot_suong',
    name: 'Giọt Sương',
    element: 'Nước',
    rarity: 'Thường',
    habitat: 'lake',
    catchRate: 0.82,
    maxHp: 100,
    primaryColor: '#38bdf8',
    accentColor: '#075985',
    description: 'Thường xuất hiện gần bờ hồ yên bình buổi chiều.',
  },
  {
    id: 'dom_nang',
    name: 'Đốm Nắng',
    element: 'Lửa',
    rarity: 'Thường',
    habitat: 'meadow',
    catchRate: 0.8,
    maxHp: 100,
    primaryColor: '#fb923c',
    accentColor: '#9a3412',
    description: 'Chiếc đuôi tỏa hơi ấm dịu như đèn lồng mini.',
  },
  {
    id: 'cao_gio',
    name: 'Cáo Gió',
    element: 'Gió',
    rarity: 'Thường',
    habitat: 'forest',
    catchRate: 0.78,
    maxHp: 100,
    primaryColor: '#6ee7b7',
    accentColor: '#047857',
    description: 'Di chuyển nhẹ nhàng giữa các bụi cỏ cao.',
  },
  {
    id: 'rua_reu',
    name: 'Rùa Rêu',
    element: 'Lá',
    rarity: 'Hiếm',
    habitat: 'forest',
    catchRate: 0.65,
    maxHp: 120,
    primaryColor: '#84cc16',
    accentColor: '#3f6212',
    description: 'Trên mai mọc khu vườn rêu xanh tí hon trong rừng thông.',
  },
  {
    id: 'ho_ly_bang',
    name: 'Hồ Ly Băng',
    element: 'Nước',
    rarity: 'Hiếm',
    habitat: 'lake',
    catchRate: 0.62,
    maxHp: 120,
    primaryColor: '#67e8f9',
    accentColor: '#155e75',
    description: 'Mang theo làn sương mát lạnh dọc bờ hồ.',
  },
  {
    id: 'cu_rung',
    name: 'Cú Rừng',
    element: 'Gió',
    rarity: 'Hiếm',
    habitat: 'forest',
    catchRate: 0.64,
    maxHp: 110,
    primaryColor: '#d97706',
    accentColor: '#78350f',
    description: 'Đôi mắt vàng sáng rực canh giữ tán thông cổ thụ.',
  },
  {
    id: 'ech_sen',
    name: 'Ếch Sen',
    element: 'Nước',
    rarity: 'Hiếm',
    habitat: 'lake',
    catchRate: 0.66,
    maxHp: 110,
    primaryColor: '#10b981',
    accentColor: '#f472b6',
    description: 'Đội bông sen hồng, thích ca hát mỗi tối bên hồ.',
  },
  {
    id: 'sao_dem',
    name: 'Sao Đêm',
    element: 'Ánh sáng',
    rarity: 'Huyền thoại',
    habitat: 'meadow',
    catchRate: 0.5,
    maxHp: 150,
    primaryColor: '#facc15',
    accentColor: '#854d0e',
    description: 'Phát sáng dịu nhẹ như ngôi sao rơi xuống thung lũng.',
  },
  {
    id: 'lan_anh_trang',
    name: 'Lân Ánh Trăng',
    element: 'Ánh sáng',
    rarity: 'Huyền thoại',
    habitat: 'forest',
    catchRate: 0.45,
    maxHp: 160,
    primaryColor: '#c084fc',
    accentColor: '#581c87',
    description: 'Linh thú huyền thoại ẩn mình nơi rừng thông và đền cổ.',
  },
];

const CREATURE_BY_ID: Record<string, CreatureDefinition> = Object.fromEntries(
  CREATURE_DEX.map((c) => [c.id, c]),
);

export function getCreatureById(id: string): CreatureDefinition | null {
  return CREATURE_BY_ID[id] ?? null;
}

export function getTileAt(
  x: number,
  y: number,
  grid: readonly (readonly TileKind[])[] = POCKET_MAP_GRID,
): TileKind | null {
  if (y < 0 || y >= grid.length) {
    return null;
  }
  const row = grid[y];
  if (!row || x < 0 || x >= row.length) {
    return null;
  }
  return row[x];
}

export function isTileWalkable(tile: TileKind | null): boolean {
  if (!tile) {
    return false;
  }
  return tile !== 'tree' && tile !== 'water' && tile !== 'house';
}

/**
 * Determine which biome a tile coordinate belongs to for rarity/habitat encounters.
 */
export function getBiomeAt(x: number, y: number): BiomeZone {
  if (x <= 7 && y <= 3) {
    return 'forest';
  }
  if (x >= 7 && y >= 4 && y <= 8) {
    return 'lake';
  }
  if (x >= 11 && y <= 3) {
    return 'lake';
  }
  return 'meadow';
}

export function createInitialPocketMapState(): PocketMapState {
  return {
    mapWidth: POCKET_MAP_WIDTH,
    mapHeight: POCKET_MAP_HEIGHT,
    player: { ...DEFAULT_SPAWN },
    stepsCount: 0,
    bag: {
      orbs: 10,
      treats: 5,
    },
    openedChestIds: [],
    activeEncounter: null,
    collection: {},
    lastMessage:
      'Dùng WASD hoặc mũi tên khám phá 3 vùng sinh thái, nhặt rương và gặp 10 loài sinh vật!',
    lastSavedAt: new Date().toISOString(),
  };
}

/**
 * Pick a wild creature weighted by rarity tier and local biome habitat.
 */
export function pickEncounterCreature(
  rng: () => number = Math.random,
  biome: BiomeZone = 'meadow',
): CreatureDefinition {
  const roll = rng();
  const rarity: CreatureDefinition['rarity'] =
    roll < 0.56 ? 'Thường' : roll < 0.88 ? 'Hiếm' : 'Huyền thoại';

  const biomeMatches = CREATURE_DEX.filter(
    (c) => c.rarity === rarity && c.habitat === biome,
  );
  const tierMatches = CREATURE_DEX.filter((c) => c.rarity === rarity);
  const pool =
    biomeMatches.length > 0
      ? biomeMatches
      : tierMatches.length > 0
        ? tierMatches
        : CREATURE_DEX;

  const index = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
  return pool[index];
}

const DIRECTION_DELTAS: Record<Direction, { dx: number; dy: number }> = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
};

/**
 * Move the player 1 tile, checking collisions, treasure chests, and tall-grass encounters.
 */
export function movePlayer(
  state: PocketMapState,
  direction: Direction,
  rng: () => number = Math.random,
  grid: readonly (readonly TileKind[])[] = POCKET_MAP_GRID,
): MoveOutcome {
  if (state.activeEncounter) {
    return {
      state,
      moved: false,
      encountered: null,
      openedChest: null,
      blockedBy: 'encounter',
    };
  }

  const delta = DIRECTION_DELTAS[direction];
  const nextX = state.player.x + delta.dx;
  const nextY = state.player.y + delta.dy;
  const targetTile = getTileAt(nextX, nextY, grid);

  if (!isTileWalkable(targetTile)) {
    return {
      state: {
        ...state,
        player: {
          ...state.player,
          facing: direction,
        },
        lastMessage:
          targetTile === 'water'
            ? 'Phía trước là bờ hồ gợn sóng, không thể đi qua.'
            : targetTile === 'house'
              ? 'Ngôi nhà mái ngói đỏ ấm áp — cửa đang khóa.'
              : targetTile === 'tree'
                ? 'Hàng cây thông chắn lối rồi!'
                : 'Đã tới rìa khu rừng.',
      },
      moved: false,
      encountered: null,
      openedChest: null,
      blockedBy: targetTile ?? 'boundary',
    };
  }

  // Check unopened treasure chest at destination
  const foundChest = TREASURE_CHESTS.find(
    (chest) =>
      chest.x === nextX &&
      chest.y === nextY &&
      !state.openedChestIds.includes(chest.id),
  );

  let nextBag = state.bag;
  let nextOpenedChests = state.openedChestIds;
  if (foundChest) {
    nextBag = {
      orbs: state.bag.orbs + foundChest.orbsReward,
      treats: state.bag.treats + foundChest.treatsReward,
    };
    nextOpenedChests = [...state.openedChestIds, foundChest.id];
  }

  // Encounter check in tall grass (skip if opening a chest on the same step)
  let encountered: CreatureDefinition | null = null;
  if (
    !foundChest &&
    targetTile === 'tall_grass' &&
    rng() < TALL_GRASS_ENCOUNTER_RATE
  ) {
    encountered = pickEncounterCreature(rng, getBiomeAt(nextX, nextY));
  }

  const nextMessage = foundChest
    ? `Mở ${foundChest.label}! Nhận +${foundChest.orbsReward} Bóng & +${foundChest.treatsReward} Bánh!`
    : encountered
      ? `Một ${encountered.name} (${encountered.rarity}) vừa xuất hiện!`
      : targetTile === 'shrine'
        ? 'Ánh đèn đền cổ hồi phục năng lượng thư giãn.'
        : targetTile === 'tall_grass'
          ? 'Bước vào bụi cỏ cao rậm rạp...'
          : targetTile === 'forest_floor'
            ? 'Đang đi dưới tán rừng thông mát rượi.'
            : 'Đang dạo bước quanh thung lũng Pocket.';

  return {
    state: {
      ...state,
      player: {
        x: nextX,
        y: nextY,
        facing: direction,
      },
      stepsCount: state.stepsCount + 1,
      bag: nextBag,
      openedChestIds: nextOpenedChests,
      activeEncounter: encountered
        ? {
            creatureId: encountered.id,
            hp: encountered.maxHp,
            maxHp: encountered.maxHp,
            berryBoosted: false,
            attempts: 0,
          }
        : null,
      lastMessage: nextMessage,
    },
    moved: true,
    encountered,
    openedChest: foundChest ?? null,
  };
}

/**
 * Compute effective capture chance (0..1) factoring berry/treat, HP reduction, and retry bonus.
 */
export function getEffectiveCatchRate(
  creature: CreatureDefinition,
  berryBoosted: boolean,
  attempts: number,
  hpRatio: number = 1,
): number {
  const berryBonus = berryBoosted ? 0.3 : 0;
  const retryBonus = Math.max(0, attempts) * 0.15;
  const hpBonus = (1 - Math.max(0.2, Math.min(1, hpRatio))) * 0.3;
  return Math.min(
    1,
    Number((creature.catchRate + berryBonus + retryBonus + hpBonus).toFixed(2)),
  );
}

/**
 * Feed a treat/berry to calm the wild creature and boost capture probability (+30%).
 */
export function boostEncounterWithBerry(state: PocketMapState): PocketMapState {
  if (!state.activeEncounter) {
    return state;
  }
  if (state.activeEncounter.berryBoosted) {
    return {
      ...state,
      lastMessage: 'Bạn đã cho sinh vật ăn bánh rồi, nó đang rất thân thiện!',
    };
  }
  if (state.bag.treats <= 0) {
    return {
      ...state,
      lastMessage: 'Hết bánh rồi! Hãy tìm rương kho báu trên bản đồ để nhặt thêm.',
    };
  }

  const creature = getCreatureById(state.activeEncounter.creatureId);
  const nextHp = Math.max(
    Math.round(state.activeEncounter.maxHp * 0.6),
    state.activeEncounter.hp - 25,
  );
  return {
    ...state,
    bag: {
      ...state.bag,
      treats: state.bag.treats - 1,
    },
    activeEncounter: {
      ...state.activeEncounter,
      hp: nextHp,
      berryBoosted: true,
    },
    lastMessage: `${creature?.name ?? 'Sinh vật'} rất thích bánh! Tỉ lệ bắt tăng +30%.`,
  };
}

/**
 * Throw a Cozy Orb to capture the encountered creature and record it in the Pokédex.
 */
export function attemptCatchCreature(
  state: PocketMapState,
  rng: () => number = Math.random,
): CatchOutcome {
  if (!state.activeEncounter) {
    return {
      state,
      caught: false,
      creature: null,
      message: 'Hiện không có sinh vật nào để bắt.',
    };
  }

  const creature = getCreatureById(state.activeEncounter.creatureId);
  if (!creature) {
    return {
      state: { ...state, activeEncounter: null },
      caught: false,
      creature: null,
      message: 'Sinh vật đã rời đi.',
    };
  }

  // Ensure no soft-lock if player runs out of orbs
  const orbsAvailable = state.bag.orbs > 0 ? state.bag.orbs : 3;
  const replenished = state.bag.orbs <= 0;

  const hpRatio = state.activeEncounter.hp / state.activeEncounter.maxHp;
  const rate = getEffectiveCatchRate(
    creature,
    state.activeEncounter.berryBoosted,
    state.activeEncounter.attempts,
    hpRatio,
  );

  const remainingOrbs = orbsAvailable - 1;

  if (rng() <= rate) {
    const existing = state.collection[creature.id];
    const nextEntry: CollectionEntry = existing
      ? {
          ...existing,
          caughtCount: existing.caughtCount + 1,
        }
      : {
          creatureId: creature.id,
          caughtCount: 1,
          firstCaughtAt: new Date().toISOString(),
        };

    const message = existing
      ? `Bắt được thêm ${creature.name} (Tổng: ${nextEntry.caughtCount})!`
      : `Mới! Đã thêm ${creature.name} vào Pokédex mini!`;

    return {
      state: {
        ...state,
        bag: { ...state.bag, orbs: remainingOrbs },
        activeEncounter: null,
        collection: {
          ...state.collection,
          [creature.id]: nextEntry,
        },
        lastMessage: replenished
          ? `${message} (Nhận tiếp tế +3 Bóng)`
          : message,
      },
      caught: true,
      creature,
      message,
    };
  }

  const nextAttempts = state.activeEncounter.attempts + 1;
  const nextHp = Math.max(
    Math.round(state.activeEncounter.maxHp * 0.25),
    state.activeEncounter.hp - 30,
  );
  const message = `${creature.name} vẫn còn khỏe! Thử ném bóng lại nhé (+tỉ lệ).`;

  return {
    state: {
      ...state,
      bag: { ...state.bag, orbs: remainingOrbs },
      activeEncounter: {
        ...state.activeEncounter,
        hp: nextHp,
        attempts: nextAttempts,
      },
      lastMessage: message,
    },
    caught: false,
    creature,
    message,
  };
}

export function fleeEncounter(state: PocketMapState): PocketMapState {
  if (!state.activeEncounter) {
    return state;
  }
  const creature = getCreatureById(state.activeEncounter.creatureId);
  return {
    ...state,
    activeEncounter: null,
    lastMessage: `Đã vẫy tay tạm biệt ${creature?.name ?? 'sinh vật'} và tiếp tục khám phá.`,
  };
}

function isValidDirection(val: unknown): val is Direction {
  return val === 'up' || val === 'down' || val === 'left' || val === 'right';
}

export function serializePocketMapState(state: PocketMapState): string {
  return JSON.stringify({
    ...state,
    lastSavedAt: new Date().toISOString(),
  });
}

export function deserializePocketMapState(raw: string | null): PocketMapState {
  if (!raw) {
    return createInitialPocketMapState();
  }

  try {
    const parsed = JSON.parse(raw) as Partial<PocketMapState>;
    const base = createInitialPocketMapState();

    const px =
      typeof parsed.player?.x === 'number'
        ? Math.floor(parsed.player.x)
        : DEFAULT_SPAWN.x;
    const py =
      typeof parsed.player?.y === 'number'
        ? Math.floor(parsed.player.y)
        : DEFAULT_SPAWN.y;
    const tile = getTileAt(px, py);
    const validPos = isTileWalkable(tile)
      ? { x: px, y: py }
      : { x: DEFAULT_SPAWN.x, y: DEFAULT_SPAWN.y };

    const facing = isValidDirection(parsed.player?.facing)
      ? parsed.player.facing
      : DEFAULT_SPAWN.facing;

    const collection: Record<string, CollectionEntry> = {};
    if (parsed.collection && typeof parsed.collection === 'object') {
      for (const [id, entry] of Object.entries(parsed.collection)) {
        if (
          CREATURE_BY_ID[id] &&
          entry &&
          typeof entry.caughtCount === 'number' &&
          entry.caughtCount > 0
        ) {
          collection[id] = {
            creatureId: id,
            caughtCount: Math.floor(entry.caughtCount),
            firstCaughtAt:
              typeof entry.firstCaughtAt === 'string'
                ? entry.firstCaughtAt
                : new Date().toISOString(),
          };
        }
      }
    }

    const rawEncounter = parsed.activeEncounter as
      | Partial<PocketMapState['activeEncounter']>
      | undefined;
    const encounterCreature =
      rawEncounter && typeof rawEncounter.creatureId === 'string'
        ? CREATURE_BY_ID[rawEncounter.creatureId]
        : null;

    const activeEncounter =
      rawEncounter && encounterCreature
        ? {
            creatureId: encounterCreature.id,
            hp:
              typeof rawEncounter.hp === 'number' && rawEncounter.hp > 0
                ? Math.min(encounterCreature.maxHp, Math.floor(rawEncounter.hp))
                : encounterCreature.maxHp,
            maxHp: encounterCreature.maxHp,
            berryBoosted: Boolean(rawEncounter.berryBoosted),
            attempts:
              typeof rawEncounter.attempts === 'number' &&
              rawEncounter.attempts >= 0
                ? Math.floor(rawEncounter.attempts)
                : 0,
          }
        : null;

    const openedChestIds = Array.isArray(parsed.openedChestIds)
      ? parsed.openedChestIds.filter((id): id is string => typeof id === 'string')
      : [];

    const bag = {
      orbs:
        typeof parsed.bag?.orbs === 'number' && parsed.bag.orbs >= 0
          ? Math.floor(parsed.bag.orbs)
          : base.bag.orbs,
      treats:
        typeof parsed.bag?.treats === 'number' && parsed.bag.treats >= 0
          ? Math.floor(parsed.bag.treats)
          : base.bag.treats,
    };

    return {
      ...base,
      player: {
        x: validPos.x,
        y: validPos.y,
        facing,
      },
      stepsCount:
        typeof parsed.stepsCount === 'number' && parsed.stepsCount >= 0
          ? Math.floor(parsed.stepsCount)
          : 0,
      bag,
      openedChestIds,
      activeEncounter,
      collection,
      lastMessage:
        typeof parsed.lastMessage === 'string'
          ? parsed.lastMessage
          : base.lastMessage,
      lastSavedAt:
        typeof parsed.lastSavedAt === 'string'
          ? parsed.lastSavedAt
          : base.lastSavedAt,
    };
  } catch {
    return createInitialPocketMapState();
  }
}

export function loadPocketMapState(
  storageKey: string = POCKET_MAP_STORAGE_KEY,
): PocketMapState {
  const saved = readFromStorage<PocketMapState | null>(storageKey, null);
  if (!saved) {
    return createInitialPocketMapState();
  }
  return deserializePocketMapState(JSON.stringify(saved));
}

export function savePocketMapState(
  state: PocketMapState,
  storageKey: string = POCKET_MAP_STORAGE_KEY,
): boolean {
  return writeToStorage(storageKey, {
    ...state,
    lastSavedAt: new Date().toISOString(),
  });
}
