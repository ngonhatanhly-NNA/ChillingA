import type { MapDefinition, MapId, TileType } from '../types';

export const RPG_TILE_SIZE = 48;

const CHAR_TO_TILE: Record<string, TileType> = {
  '.': 'ground',
  g: 'grass_tall',
  '#': 'wall',
  '~': 'water',
  '=': 'road',
  D: 'door',
  F: 'campfire',
  V: 'vending',
  C: 'chest',
  N: 'npc',
};

function parseTileGrid(rows: string[]): TileType[][] {
  return rows.map((row) =>
    Array.from(row).map((ch) => CHAR_TO_TILE[ch] ?? 'ground'),
  );
}

export const SECTOR_01_MAPS: Record<MapId, MapDefinition> = {
  abandoned_bus_stop: {
    id: 'abandoned_bus_stop',
    name: 'Trạm Xe Buýt Cũ',
    subtitle: 'Vành đai Ngoài · Sector 01',
    width: 20,
    height: 14,
    tileSize: RPG_TILE_SIZE,
    spawnX: 4,
    spawnY: 6,
    ambientTone: 'twilight_rain',
    tiles: parseTileGrid([
      '#########DD#########',
      '#........==........#',
      '#..#####.==........#',
      '#..#...V.==........#',
      '#........==.gggggg.#',
      '#..========.gggggg.#',
      '#..========.gggggg.#',
      '#..======...gggggg.#',
      '#...........gggggg.#',
      '#..C........gggggg.#',
      '#..~~.......gggggg.#',
      '#..~~~.............#',
      '#..................#',
      '####################',
    ]),
    objects: [
      {
        id: 'bus_vending',
        x: 7,
        y: 3,
        type: 'vending',
        label: 'Máy Bán Hàng Tự Động',
        description:
          'Màn hình nhấp nháy ánh sáng xanh lam giữa cơn mưa tro. Hồi phục sức lực và kiểm tra xem còn Med-Patch sót lại không.',
        itemReward: { med_patch: 1 },
        setFlag: 'bus_vending_looted',
        healParty: true,
        solid: true,
      },
      {
        id: 'bus_chest_cores',
        x: 3,
        y: 9,
        type: 'chest',
        label: 'Rương Tiếp Tế Bị Bỏ Quên',
        description: 'Chứa 3 Capture Core dùng để thu phục Bio-Mech hoang dã.',
        itemReward: { capture_core: 3 },
        setFlag: 'looted_bus_stop_chest',
        solid: true,
      },
      {
        id: 'portal_bus_to_highway_left',
        x: 9,
        y: 0,
        type: 'portal',
        label: 'Lên Đại Lộ Đổ Nát',
        leadsToMap: 'ruined_highway',
        spawnX: 9,
        spawnY: 12,
        solid: false,
      },
      {
        id: 'portal_bus_to_highway_right',
        x: 10,
        y: 0,
        type: 'portal',
        label: 'Lên Đại Lộ Đổ Nát',
        leadsToMap: 'ruined_highway',
        spawnX: 10,
        spawnY: 12,
        solid: false,
      },
    ],
    wildEncounters: [
      { enemyId: 'wild_volt_fox', speciesId: 'volt_fox', weight: 55 },
      { enemyId: 'wild_rust_beetle', speciesId: 'rust_beetle', weight: 45 },
    ],
  },

  ruined_highway: {
    id: 'ruined_highway',
    name: 'Đại Lộ Đổ Nát',
    subtitle: 'Cầu Vượt Gãy · Sector 01',
    width: 22,
    height: 14,
    tileSize: RPG_TILE_SIZE,
    spawnX: 9,
    spawnY: 12,
    ambientTone: 'overpass_amber',
    tiles: parseTileGrid([
      '######################',
      '#..#..............#..#',
      '#..#.C......gggggg#..#',
      '#....~~.....gggggg...#',
      '#..####..==#######...#',
      '#........===========.#',
      '#....================D',
      '#....================D',
      '#..####..==#######...#',
      '#..ggggg.==....~~~...#',
      '#..ggggg.==....~~~...#',
      '#..ggggg.==..........#',
      '#........==..........#',
      '#########DD###########',
    ]),
    objects: [
      {
        id: 'highway_supply_crate',
        x: 5,
        y: 2,
        type: 'chest',
        label: 'Thùng Tiếp Tế Bị Bỏ Lại',
        description:
          'Thùng hàng quân sự bọc bạt rách, bên trong vẫn còn Khẩu phần Ấm và Volt Cell.',
        itemReward: { ration_pack: 1, volt_cell: 1 },
        setFlag: 'looted_highway_crate',
        solid: true,
      },
      {
        id: 'kaelen_ambush_trigger_top',
        x: 13,
        y: 5,
        type: 'trigger',
        label: 'Bãi Phục Kích Trên Cầu Vượt',
        dialogueId: 'kaelen_ambush',
        setFlag: 'kaelen_ambush_triggered',
        solid: false,
        triggerOnStep: true,
      },
      {
        id: 'kaelen_ambush_trigger_mid',
        x: 13,
        y: 6,
        type: 'trigger',
        label: 'Bãi Phục Kích Trên Cầu Vượt',
        dialogueId: 'kaelen_ambush',
        setFlag: 'kaelen_ambush_triggered',
        solid: false,
        triggerOnStep: true,
      },
      {
        id: 'kaelen_ambush_trigger_low',
        x: 13,
        y: 7,
        type: 'trigger',
        label: 'Bãi Phục Kích Trên Cầu Vượt',
        dialogueId: 'kaelen_ambush',
        setFlag: 'kaelen_ambush_triggered',
        solid: false,
        triggerOnStep: true,
      },
      {
        id: 'portal_highway_to_bus_left',
        x: 9,
        y: 13,
        type: 'portal',
        label: 'Về Trạm Xe Buýt Cũ',
        leadsToMap: 'abandoned_bus_stop',
        spawnX: 9,
        spawnY: 1,
        solid: false,
      },
      {
        id: 'portal_highway_to_bus_right',
        x: 10,
        y: 13,
        type: 'portal',
        label: 'Về Trạm Xe Buýt Cũ',
        leadsToMap: 'abandoned_bus_stop',
        spawnX: 10,
        spawnY: 1,
        solid: false,
      },
      {
        id: 'portal_highway_to_camp_top',
        x: 21,
        y: 6,
        type: 'portal',
        label: 'Tới Căn Cứ Nhà Kính',
        leadsToMap: 'greenhouse_camp',
        spawnX: 1,
        spawnY: 6,
        solid: false,
      },
      {
        id: 'portal_highway_to_camp_bot',
        x: 21,
        y: 7,
        type: 'portal',
        label: 'Tới Căn Cứ Nhà Kính',
        leadsToMap: 'greenhouse_camp',
        spawnX: 1,
        spawnY: 7,
        solid: false,
      },
    ],
    wildEncounters: [
      { enemyId: 'wild_volt_fox', speciesId: 'volt_fox', weight: 30 },
      { enemyId: 'wild_rust_beetle', speciesId: 'rust_beetle', weight: 35 },
      { enemyId: 'spore_stalker', speciesId: 'moss_tort', weight: 20 },
      { enemyId: 'wild_ember_hound', speciesId: 'ember_hound', weight: 15 },
    ],
  },

  greenhouse_camp: {
    id: 'greenhouse_camp',
    name: 'Căn Cứ Nhà Kính',
    subtitle: 'Trú Ẩn Ấm Áp · Sector 01',
    width: 18,
    height: 14,
    tileSize: RPG_TILE_SIZE,
    spawnX: 1,
    spawnY: 6,
    ambientTone: 'greenhouse_warm',
    tiles: parseTileGrid([
      '########DD########',
      '#.......==.......#',
      '#..~~~..==.......#',
      '#..~~~..==.......#',
      '#.......==.......#',
      '#.......==.N.....#',
      'D========F.......#',
      'D=========.......#',
      '#................#',
      '#...V............#',
      '#...........~~~..#',
      '#...........~~~..#',
      '#................#',
      '##################',
    ]),
    objects: [
      {
        id: 'greenhouse_campfire',
        x: 9,
        y: 6,
        type: 'campfire',
        label: 'Đống Lửa Trại Nhà Kính',
        description:
          'Lưu tiến trình, hồi đầy sinh lực toàn đội và mở các phân đoạn Bond bên ánh lửa.',
        healParty: true,
        saveGame: true,
        solid: true,
      },
      {
        id: 'greenhouse_kaelen_npc',
        x: 11,
        y: 5,
        type: 'npc',
        label: 'Kaelen Vance',
        description: 'Trò chuyện cùng Kaelen bên mái vòm kính.',
        flagRequired: 'kael_joined',
        dialogueId: 'kaelen_camp_chat',
        solid: true,
      },
      {
        id: 'greenhouse_pet_terminal',
        x: 4,
        y: 9,
        type: 'terminal',
        label: 'Thiết Bị Lưu Trữ Bio-Mech',
        description: 'Hoán đổi đồng đội Bio-Mech đang đi theo bạn hoặc nâng cấp Armory.',
        openPetStorage: true,
        solid: true,
      },
      {
        id: 'greenhouse_north_gate_left',
        x: 8,
        y: 0,
        type: 'door',
        label: 'Cổng Bắc Phong Tỏa',
        description: 'Mở khóa ở Chương 2 — Tuyến Tàu Điện Số 7',
        solid: true,
      },
      {
        id: 'greenhouse_north_gate_right',
        x: 9,
        y: 0,
        type: 'door',
        label: 'Cổng Bắc Phong Tỏa',
        description: 'Mở khóa ở Chương 2 — Tuyến Tàu Điện Số 7',
        solid: true,
      },
      {
        id: 'portal_camp_to_highway_top',
        x: 0,
        y: 6,
        type: 'portal',
        label: 'Quay Lại Đại Lộ Đổ Nát',
        leadsToMap: 'ruined_highway',
        spawnX: 20,
        spawnY: 6,
        solid: false,
      },
      {
        id: 'portal_camp_to_highway_bot',
        x: 0,
        y: 7,
        type: 'portal',
        label: 'Quay Lại Đại Lộ Đổ Nát',
        leadsToMap: 'ruined_highway',
        spawnX: 20,
        spawnY: 7,
        solid: false,
      },
    ],
    wildEncounters: [],
  },
};

export function getMapDefinition(mapId: MapId): MapDefinition {
  return SECTOR_01_MAPS[mapId] ?? SECTOR_01_MAPS.abandoned_bus_stop;
}

export function isTileWalkable(
  map: MapDefinition,
  x: number,
  y: number,
  storyFlags: Record<string, boolean>,
): boolean {
  if (x < 0 || y < 0 || x >= map.width || y >= map.height) {
    return false;
  }

  const tile = map.tiles[y]?.[x];
  if (!tile || tile === 'wall' || tile === 'water') {
    return false;
  }

  if (
    tile === 'campfire' ||
    tile === 'vending' ||
    tile === 'chest'
  ) {
    return false;
  }

  if (tile === 'npc') {
    const npcObj = map.objects.find((obj) => obj.x === x && obj.y === y);
    if (!npcObj?.flagRequired || storyFlags[npcObj.flagRequired]) {
      return false;
    }
  }

  const blockingObj = map.objects.find(
    (obj) =>
      obj.x === x &&
      obj.y === y &&
      obj.solid !== false &&
      (!obj.flagRequired || Boolean(storyFlags[obj.flagRequired])),
  );
  if (blockingObj) {
    return false;
  }

  return true;
}
