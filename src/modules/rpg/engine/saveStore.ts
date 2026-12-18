import {
  readFromStorage,
  writeToStorage,
} from '../../../shared/storage/localStorage';
import {
  ORIGINS,
  createDefaultAvatar,
} from '../data/customization';
import { createBioMechCreature } from '../data/pets';
import { DAY_01_START_NODE_ID } from '../data/story/day01_awakening';
import type {
  BioMechCreature,
  CreatureSpeciesId,
  CustomAvatar,
  Direction,
  MapId,
  PetId,
  SaveData,
} from '../data/types';

export const RPG_SAVE_STORAGE_KEY = 'chillinga:ashes_of_aether:save:v1';
export const CURRENT_RPG_SAVE_VERSION = 2;

export function expRequiredForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return 80 + (safeLevel - 1) * 45;
}

export function getArmoryUpgradeCost(currentTier: number): number {
  const safeTier = Math.max(0, Math.floor(currentTier));
  return 45 + safeTier * 40;
}

export function getDefaultInventory(): Record<string, number> {
  return {
    capture_core: 2,
    med_patch: 2,
    volt_cell: 1,
    ration_pack: 1,
  };
}

export function getActivePetCreature(save: SaveData): BioMechCreature {
  if (save.capturedPets.length > 0) {
    const safeIdx = Math.max(
      0,
      Math.min(save.capturedPets.length - 1, save.activePetIndex),
    );
    return save.capturedPets[safeIdx];
  }
  return createBioMechCreature(save.petId, {
    level: save.level,
    uidSuffix: 'starter',
  });
}

export function createNewSave(
  avatar: CustomAvatar,
  petId: PetId,
): SaveData {
  const now = new Date().toISOString();
  const origin = ORIGINS[avatar.originId] ?? ORIGINS.ex_vanguard;
  const starterPet = createBioMechCreature(petId, {
    level: 1,
    uidSuffix: 'starter',
  });

  return {
    version: CURRENT_RPG_SAVE_VERSION,
    createdAt: now,
    updatedAt: now,
    avatar: {
      ...avatar,
      name: avatar.name.trim() || 'Kaelen',
    },
    petId,
    level: 1,
    exp: 0,
    scrap: 40,
    unlockedSkillIds: [...origin.startingSkillIds],
    unlockedAllyIds: [],
    upgrades: {
      weaponTier: 0,
      armorTier: 0,
      coreTier: 0,
    },
    currentDay: 1,
    completedStoryNodes: [],
    unlockedSectors: ['sector_01'],
    storyFlags: {},
    victories: 0,
    bondLevel: 0,
    bondEventsSeen: [],
    inventory: getDefaultInventory(),
    capturedPets: [starterPet],
    activePetIndex: 0,
    currentMapId: 'abandoned_bus_stop',
    playerX: 4,
    playerY: 6,
    playerDir: 'right',
  };
}

function sanitizeMapId(raw: unknown): MapId {
  if (
    raw === 'abandoned_bus_stop' ||
    raw === 'ruined_highway' ||
    raw === 'greenhouse_camp'
  ) {
    return raw;
  }
  return 'abandoned_bus_stop';
}

function sanitizeDirection(raw: unknown): Direction {
  if (raw === 'up' || raw === 'down' || raw === 'left' || raw === 'right') {
    return raw;
  }
  return 'right';
}

function sanitizeSpeciesId(raw: unknown, fallback: PetId): CreatureSpeciesId {
  if (
    raw === 'volt_fox' ||
    raw === 'moss_tort' ||
    raw === 'ember_hound' ||
    raw === 'rust_beetle'
  ) {
    return raw;
  }
  return fallback;
}

/**
 * Migrate and validate raw save payloads from older schema versions safely.
 */
export function migrateRpgSave(raw: unknown): SaveData | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }

  const candidate = raw as Partial<SaveData>;
  if (!candidate.avatar || typeof candidate.avatar !== 'object') {
    return null;
  }

  const defaultAvatar = createDefaultAvatar();
  const rawAvatar = candidate.avatar as Partial<CustomAvatar>;
  const originId =
    rawAvatar.originId && rawAvatar.originId in ORIGINS
      ? rawAvatar.originId
      : defaultAvatar.originId;

  const avatar: CustomAvatar = {
    name:
      typeof rawAvatar.name === 'string' && rawAvatar.name.trim()
        ? rawAvatar.name.trim()
        : defaultAvatar.name,
    originId,
    hairStyle: rawAvatar.hairStyle ?? defaultAvatar.hairStyle,
    visorStyle: rawAvatar.visorStyle ?? defaultAvatar.visorStyle,
    armorPalette: rawAvatar.armorPalette ?? defaultAvatar.armorPalette,
    skinTone:
      typeof rawAvatar.skinTone === 'string'
        ? rawAvatar.skinTone
        : defaultAvatar.skinTone,
  };

  const petId: PetId =
    candidate.petId === 'volt_fox' ||
    candidate.petId === 'moss_tort' ||
    candidate.petId === 'ember_hound'
      ? candidate.petId
      : 'volt_fox';

  const origin = ORIGINS[originId];
  const level =
    typeof candidate.level === 'number' && candidate.level >= 1
      ? Math.floor(candidate.level)
      : 1;

  const rawPets = Array.isArray(candidate.capturedPets)
    ? candidate.capturedPets
    : [];
  const capturedPets: BioMechCreature[] = rawPets
    .filter((p): p is BioMechCreature => Boolean(p && typeof p === 'object'))
    .map((p, idx) => {
      const speciesId = sanitizeSpeciesId(p.speciesId, petId);
      const base = createBioMechCreature(speciesId, {
        level: typeof p.level === 'number' && p.level >= 1 ? Math.floor(p.level) : 1,
        nickname: typeof p.nickname === 'string' && p.nickname.trim() ? p.nickname : undefined,
        isWild: Boolean(p.isWild),
        uidSuffix: `m${idx}`,
      });
      return {
        ...base,
        id: typeof p.id === 'string' && p.id ? p.id : base.id,
        exp: typeof p.exp === 'number' && p.exp >= 0 ? Math.floor(p.exp) : 0,
        maxHp: typeof p.maxHp === 'number' && p.maxHp > 0 ? Math.floor(p.maxHp) : base.maxHp,
        hp:
          typeof p.hp === 'number' && p.hp >= 0
            ? Math.min(
                typeof p.maxHp === 'number' && p.maxHp > 0 ? Math.floor(p.maxHp) : base.maxHp,
                Math.floor(p.hp),
              )
            : base.maxHp,
      };
    });

  if (capturedPets.length === 0) {
    capturedPets.push(
      createBioMechCreature(petId, { level, uidSuffix: 'starter' }),
    );
  }

  const activePetIndex =
    typeof candidate.activePetIndex === 'number' &&
    candidate.activePetIndex >= 0 &&
    candidate.activePetIndex < capturedPets.length
      ? Math.floor(candidate.activePetIndex)
      : 0;

  const rawInv =
    candidate.inventory && typeof candidate.inventory === 'object'
      ? candidate.inventory
      : null;
  const inventory: Record<string, number> = rawInv
    ? Object.entries(rawInv).reduce<Record<string, number>>((acc, [key, val]) => {
        if (typeof val === 'number' && val >= 0) {
          acc[key] = Math.floor(val);
        }
        return acc;
      }, {})
    : getDefaultInventory();

  return {
    version: CURRENT_RPG_SAVE_VERSION,
    createdAt:
      typeof candidate.createdAt === 'string'
        ? candidate.createdAt
        : new Date().toISOString(),
    updatedAt:
      typeof candidate.updatedAt === 'string'
        ? candidate.updatedAt
        : new Date().toISOString(),
    avatar,
    petId,
    level,
    exp:
      typeof candidate.exp === 'number' && candidate.exp >= 0
        ? Math.floor(candidate.exp)
        : 0,
    scrap:
      typeof candidate.scrap === 'number' && candidate.scrap >= 0
        ? Math.floor(candidate.scrap)
        : 0,
    unlockedSkillIds:
      Array.isArray(candidate.unlockedSkillIds) &&
      candidate.unlockedSkillIds.length > 0
        ? candidate.unlockedSkillIds.filter(
            (id): id is string => typeof id === 'string',
          )
        : [...origin.startingSkillIds],
    unlockedAllyIds: Array.isArray(candidate.unlockedAllyIds)
      ? candidate.unlockedAllyIds.filter(
          (id): id is string => typeof id === 'string',
        )
      : [],
    upgrades: {
      weaponTier:
        typeof candidate.upgrades?.weaponTier === 'number'
          ? Math.max(0, Math.floor(candidate.upgrades.weaponTier))
          : 0,
      armorTier:
        typeof candidate.upgrades?.armorTier === 'number'
          ? Math.max(0, Math.floor(candidate.upgrades.armorTier))
          : 0,
      coreTier:
        typeof candidate.upgrades?.coreTier === 'number'
          ? Math.max(0, Math.floor(candidate.upgrades.coreTier))
          : 0,
    },
    currentDay:
      typeof candidate.currentDay === 'number' && candidate.currentDay >= 1
        ? Math.floor(candidate.currentDay)
        : 1,
    completedStoryNodes: Array.isArray(candidate.completedStoryNodes)
      ? candidate.completedStoryNodes.filter(
          (id): id is string => typeof id === 'string',
        )
      : [],
    unlockedSectors:
      Array.isArray(candidate.unlockedSectors) &&
      candidate.unlockedSectors.length > 0
        ? candidate.unlockedSectors.filter(
            (id): id is string => typeof id === 'string',
          )
        : ['sector_01'],
    storyFlags:
      candidate.storyFlags && typeof candidate.storyFlags === 'object'
        ? { ...candidate.storyFlags }
        : {},
    victories:
      typeof candidate.victories === 'number' && candidate.victories >= 0
        ? Math.floor(candidate.victories)
        : 0,
    bondLevel:
      typeof candidate.bondLevel === 'number' && candidate.bondLevel >= 0
        ? Math.floor(candidate.bondLevel)
        : 0,
    bondEventsSeen: Array.isArray(candidate.bondEventsSeen)
      ? candidate.bondEventsSeen.filter(
          (id): id is string => typeof id === 'string',
        )
      : [],
    inventory,
    capturedPets,
    activePetIndex,
    currentMapId: sanitizeMapId(candidate.currentMapId),
    playerX:
      typeof candidate.playerX === 'number' && candidate.playerX >= 0
        ? Math.floor(candidate.playerX)
        : 4,
    playerY:
      typeof candidate.playerY === 'number' && candidate.playerY >= 0
        ? Math.floor(candidate.playerY)
        : 6,
    playerDir: sanitizeDirection(candidate.playerDir),
  };
}

export function loadRpgSave(
  storageKey: string = RPG_SAVE_STORAGE_KEY,
): SaveData | null {
  const raw = readFromStorage<unknown>(storageKey, null);
  return migrateRpgSave(raw);
}

export function saveRpgData(
  save: SaveData,
  storageKey: string = RPG_SAVE_STORAGE_KEY,
): boolean {
  const stamped: SaveData = {
    ...save,
    version: CURRENT_RPG_SAVE_VERSION,
    updatedAt: new Date().toISOString(),
  };
  return writeToStorage(storageKey, stamped);
}

export function clearRpgSave(
  storageKey: string = RPG_SAVE_STORAGE_KEY,
): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.removeItem(storageKey);
  } catch {
    // Ignore storage removal errors
  }
}

export function addItemsToInventory(
  inventory: Record<string, number>,
  reward: Record<string, number>,
): Record<string, number> {
  const next = { ...inventory };
  for (const [itemId, qty] of Object.entries(reward)) {
    if (qty > 0) {
      next[itemId] = (next[itemId] ?? 0) + Math.floor(qty);
    }
  }
  return next;
}

export function applyRewardsToSave(
  save: SaveData,
  rewards: { exp: number; scrap: number; countVictory?: boolean },
): { nextSave: SaveData; leveledUp: boolean } {
  let level = save.level;
  let exp = save.exp + Math.max(0, Math.round(rewards.exp));
  let leveledUp = false;

  while (exp >= expRequiredForLevel(level)) {
    exp -= expRequiredForLevel(level);
    level += 1;
    leveledUp = true;
  }

  return {
    nextSave: {
      ...save,
      level,
      exp,
      scrap: save.scrap + Math.max(0, Math.round(rewards.scrap)),
      victories: rewards.countVictory ? save.victories + 1 : save.victories,
    },
    leveledUp,
  };
}

export function purchaseArmoryUpgrade(
  save: SaveData,
  slot: 'weapon' | 'armor' | 'core',
): { nextSave: SaveData; upgraded: boolean } {
  const currentTier =
    slot === 'weapon'
      ? save.upgrades.weaponTier
      : slot === 'armor'
        ? save.upgrades.armorTier
        : save.upgrades.coreTier;

  const cost = getArmoryUpgradeCost(currentTier);
  if (save.scrap < cost) {
    return { nextSave: save, upgraded: false };
  }

  const nextUpgrades = { ...save.upgrades };
  if (slot === 'weapon') {
    nextUpgrades.weaponTier += 1;
  } else if (slot === 'armor') {
    nextUpgrades.armorTier += 1;
  } else {
    nextUpgrades.coreTier += 1;
  }

  return {
    nextSave: {
      ...save,
      scrap: save.scrap - cost,
      upgrades: nextUpgrades,
    },
    upgraded: true,
  };
}

export function getNextDay1StoryNodeId(save: SaveData): string {
  const completed = new Set(save.completedStoryNodes);
  if (!completed.has(DAY_01_START_NODE_ID)) {
    return DAY_01_START_NODE_ID;
  }
  const order = [
    'd01_awakening',
    'd01_pet_bond',
    'd01_sector_01_explore',
    'd01_patrol_skirmish',
    'intro_bus_stop',
    'd01_boss_gate',
    'd01_hub_unlock',
  ];
  for (const id of order) {
    if (!completed.has(id)) {
      return id;
    }
  }
  return 'd01_hub_unlock';
}
