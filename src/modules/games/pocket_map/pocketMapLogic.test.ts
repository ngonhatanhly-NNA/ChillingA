import { beforeEach, describe, expect, it } from 'vitest';
import {
  CREATURE_DEX,
  DEFAULT_SPAWN,
  POCKET_MAP_GRID,
  TREASURE_CHESTS,
  attemptCatchCreature,
  boostEncounterWithBerry,
  createInitialPocketMapState,
  deserializePocketMapState,
  fleeEncounter,
  getBiomeAt,
  getEffectiveCatchRate,
  getTileAt,
  isTileWalkable,
  loadPocketMapState,
  movePlayer,
  pickEncounterCreature,
  savePocketMapState,
  serializePocketMapState,
} from './pocketMapLogic';
import { CREATURE_PIXEL_SPRITES } from './creatureSprites';

describe('Pocket Map logic', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('defines 10 creatures across Common/Rare/Legendary with pixel-art sprites and biome walkability', () => {
    expect(CREATURE_DEX).toHaveLength(10);
    const rarities = new Set(CREATURE_DEX.map((c) => c.rarity));
    expect(rarities).toEqual(new Set(['Thường', 'Hiếm', 'Huyền thoại']));

    for (const creature of CREATURE_DEX) {
      expect(CREATURE_PIXEL_SPRITES[creature.id]).toBeDefined();
    }

    expect(getTileAt(0, 0)).toBe('tree');
    expect(isTileWalkable(getTileAt(0, 0))).toBe(false);
    expect(getTileAt(8, 6)).toBe('water');
    expect(isTileWalkable(getTileAt(8, 6))).toBe(false);
    expect(getTileAt(11, 1)).toBe('house');
    expect(isTileWalkable(getTileAt(11, 1))).toBe(false);
    expect(isTileWalkable(getTileAt(-1, 5))).toBe(false);

    expect(getTileAt(4, 5)).toBe('grass');
    expect(isTileWalkable(getTileAt(4, 5))).toBe(true);
    expect(getTileAt(1, 1)).toBe('forest_floor');
    expect(isTileWalkable(getTileAt(1, 1))).toBe(true);
    expect(getTileAt(4, 7)).toBe('tall_grass');
    expect(isTileWalkable(getTileAt(4, 7))).toBe(true);
  });

  it('moves player, opens treasure chests for orbs & treats, and blocks walls/water/houses', () => {
    let state = createInitialPocketMapState();
    expect(state.player).toEqual(DEFAULT_SPAWN);

    // Move right from (4, 5) to (5, 5) path
    const step1 = movePlayer(state, 'right', () => 0.9);
    expect(step1.moved).toBe(true);
    expect(step1.state.player).toEqual({ x: 5, y: 5, facing: 'right' });

    // Water collision at (8, 6)
    state = { ...step1.state, player: { x: 7, y: 6, facing: 'right' } };
    const waterBlocked = movePlayer(state, 'right', () => 0.9);
    expect(waterBlocked.moved).toBe(false);
    expect(waterBlocked.blockedBy).toBe('water');

    // House collision at (14, 5) from (13, 5)
    state = { ...state, player: { x: 13, y: 5, facing: 'down' } };
    const houseBlocked = movePlayer(state, 'right', () => 0.9);
    expect(houseBlocked.moved).toBe(false);
    expect(houseBlocked.blockedBy).toBe('house');

    // Open treasure chest at (2, 1) by stepping from (1, 1)
    const pineChest = TREASURE_CHESTS.find((c) => c.id === 'chest_pine')!;
    const beforeChest = {
      ...createInitialPocketMapState(),
      player: { x: pineChest.x - 1, y: pineChest.y, facing: 'right' as const },
    };
    const chestOpen = movePlayer(beforeChest, 'right', () => 0.1);
    expect(chestOpen.moved).toBe(true);
    expect(chestOpen.openedChest?.id).toBe('chest_pine');
    expect(chestOpen.state.bag.orbs).toBe(
      beforeChest.bag.orbs + pineChest.orbsReward,
    );
    expect(chestOpen.state.bag.treats).toBe(
      beforeChest.bag.treats + pineChest.treatsReward,
    );
    expect(chestOpen.state.openedChestIds).toContain('chest_pine');

    // Stepping back onto already opened chest does not double-reward
    const revisit = movePlayer(
      { ...chestOpen.state, player: { x: pineChest.x - 1, y: pineChest.y, facing: 'right' } },
      'right',
      () => 0.9,
    );
    expect(revisit.openedChest).toBeNull();
    expect(revisit.state.bag.orbs).toBe(chestOpen.state.bag.orbs);
    expect(POCKET_MAP_GRID[0][4]).toBe('tree');
  });

  it('triggers biome-aware encounters, supports treats/HP reduction, catching, and fleeing', () => {
    // Biome helper picks aquatic/forest/legendary tiers
    expect(getBiomeAt(2, 2)).toBe('forest');
    expect(getBiomeAt(8, 5)).toBe('lake');
    expect(pickEncounterCreature(() => 0.95, 'forest').rarity).toBe('Huyền thoại');
    expect(pickEncounterCreature(() => 0.7, 'lake').habitat).toBe('lake');

    let state = createInitialPocketMapState();
    state = movePlayer(state, 'down', () => 0.9).state;
    const encounterMove = movePlayer(state, 'down', () => 0.1);

    expect(encounterMove.moved).toBe(true);
    expect(encounterMove.encountered).not.toBeNull();
    expect(encounterMove.state.activeEncounter?.hp).toBe(
      encounterMove.encountered!.maxHp,
    );

    const pausedMove = movePlayer(encounterMove.state, 'up', () => 0.9);
    expect(pausedMove.moved).toBe(false);
    expect(pausedMove.blockedBy).toBe('encounter');

    // Feed treat: consumes 1 treat, drops HP, boosts catch chance
    const boosted = boostEncounterWithBerry(encounterMove.state);
    expect(boosted.activeEncounter?.berryBoosted).toBe(true);
    expect(boosted.bag.treats).toBe(encounterMove.state.bag.treats - 1);
    expect(boosted.activeEncounter!.hp).toBeLessThan(
      encounterMove.state.activeEncounter!.hp,
    );
    expect(
      getEffectiveCatchRate(encounterMove.encountered!, true, 0),
    ).toBeGreaterThan(
      getEffectiveCatchRate(encounterMove.encountered!, false, 0),
    );

    // Missed throw lowers HP and consumes 1 orb
    const missed = attemptCatchCreature(encounterMove.state, () => 0.99);
    expect(missed.caught).toBe(false);
    expect(missed.state.activeEncounter?.attempts).toBe(1);
    expect(missed.state.bag.orbs).toBe(encounterMove.state.bag.orbs - 1);

    // Catch succeeds and updates Pokédex
    const caught = attemptCatchCreature(boosted, () => 0.05);
    expect(caught.caught).toBe(true);
    expect(caught.state.activeEncounter).toBeNull();
    expect(
      caught.state.collection[encounterMove.encountered!.id].caughtCount,
    ).toBe(1);

    const fled = fleeEncounter(encounterMove.state);
    expect(fled.activeEncounter).toBeNull();
  });

  it('serializes, persists chest & bag progress to localStorage, and sanitizes invalid positions', () => {
    let state = createInitialPocketMapState();
    state = movePlayer(state, 'down', () => 0.9).state;
    state = movePlayer(state, 'down', () => 0.1).state;
    state = attemptCatchCreature(state, () => 0.05).state;

    const json = serializePocketMapState(state);
    const restored = deserializePocketMapState(json);
    expect(restored.player).toEqual(state.player);
    expect(restored.bag.orbs).toBe(state.bag.orbs);
    expect(Object.keys(restored.collection)).toHaveLength(1);

    expect(savePocketMapState(state)).toBe(true);
    const loaded = loadPocketMapState();
    expect(loaded.stepsCount).toBe(2);

    const invalidWallSave = JSON.stringify({
      ...state,
      player: { x: 0, y: 0, facing: 'up' },
    });
    expect(deserializePocketMapState(invalidWallSave).player).toEqual({
      ...DEFAULT_SPAWN,
      facing: 'up',
    });
    expect(deserializePocketMapState('{invalid').player).toEqual(DEFAULT_SPAWN);
  });
});
