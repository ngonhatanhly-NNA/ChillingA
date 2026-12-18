import { beforeEach, describe, expect, it } from 'vitest';
import {
  FARM_CANVAS_HEIGHT,
  FARM_CANVAS_WIDTH,
  getFarmPlotRect,
  hitTestFarmPlot,
} from './FarmCanvasEngine';
import {
  BUILDING_CATALOG,
  CROP_CATALOG,
  CROP_ORDER,
  DEFAULT_FARM_COLS,
  DEFAULT_FARM_ROWS,
  LARGE_WATERING_CAN_COST,
  SPRINKLER_PULSE_INTERVAL,
  STARTING_COINS,
  WATER_MOISTURE_DURATION_SECONDS,
  applySmartClickToPlot,
  applyToolToPlot,
  buyLargeWateringCan,
  collectBuildingProduce,
  createInitialFarmState,
  demolishBuilding,
  deserializeFarmState,
  dismissStoryModal,
  expandFarmLand,
  getLandExpansionCost,
  getPlotHoverHint,
  harvestAllMature,
  harvestPlot,
  loadFarmState,
  placeBuilding,
  plantPlot,
  saveFarmState,
  serializeFarmState,
  setFarmWeather,
  setSelectedSeed,
  setSelectedTool,
  stepFarmSimulation,
  waterAllCrops,
  waterPlot,
} from './farmLogic';

describe('Cozy Farm logic', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('creates initial 5x4 farm state with 6 crops, sunny weather, story intro, and wild obstacles', () => {
    const state = createInitialFarmState(
      DEFAULT_FARM_COLS,
      DEFAULT_FARM_ROWS,
      () => 0,
    );

    expect(CROP_ORDER).toHaveLength(6);
    expect(state.cols).toBe(DEFAULT_FARM_COLS);
    expect(state.rows).toBe(DEFAULT_FARM_ROWS);
    expect(state.plots).toHaveLength(20);
    expect(state.coins).toBe(STARTING_COINS);
    expect(state.weather).toBe('sunny');
    expect(state.wateringTier).toBe(1);
    expect(state.dailyOrder.crop).toBe('carrot');
    expect(state.story.chapter).toBe(1);
    expect(state.story.pendingModal?.kind).toBe('intro');
    expect(state.plots.every((p) => p.stage === 'empty' && p.crop === null)).toBe(
      true,
    );
    // Row 3 (indices 15..19) starts overgrown with rocks & weeds
    expect(state.plots[15].obstacle).toBe('rock');
    expect(state.plots[16].obstacle).toBe('weed');
  });

  it('plants seeds, blocks duplicate planting, obstacles, and insufficient coins', () => {
    const state = createInitialFarmState();

    const planted = plantPlot(state, 0, 'carrot');
    expect(planted.changed).toBe(true);
    expect(planted.state.coins).toBe(
      STARTING_COINS - CROP_CATALOG.carrot.seedCost,
    );
    expect(planted.state.plots[0].stage).toBe('planted');
    expect(planted.state.plots[0].crop).toBe('carrot');

    // Unripe crop cannot be harvested directly
    const unripe = plantPlot(state, 0, 'carrot').state;
    expect(harvestPlot(unripe, 0).changed).toBe(false);

    // Cannot plant on obstacle plot before clearing
    const blocked = plantPlot(state, 15, 'carrot');
    expect(blocked.changed).toBe(false);

    // Cannot plant twice on occupied plot
    const duplicate = plantPlot(planted.state, 0, 'carrot');
    expect(duplicate.changed).toBe(false);

    // Cannot plant with insufficient coins
    const brokeState = { ...state, coins: 2 };
    const failed = plantPlot(brokeState, 1, 'carrot');
    expect(failed.changed).toBe(false);
    expect(failed.state.plots[1].stage).toBe('empty');
  });

  it('progresses through all 4 crop stages (planted -> sprout -> growing -> mature) when watered', () => {
    let state = createInitialFarmState();
    state = plantPlot(state, 2, 'carrot').state;

    state = stepFarmSimulation(state, 4, () => 0.9);
    expect(state.plots[2].growthProgress).toBe(0);
    expect(state.plots[2].stage).toBe('planted');

    state = waterPlot(state, 2).state;
    expect(state.plots[2].moisture).toBe(1);
    state = stepFarmSimulation(state, 1.8, () => 0.9);
    expect(state.plots[2].growthProgress).toBeCloseTo(0.3);
    expect(state.plots[2].stage).toBe('sprout');

    state = stepFarmSimulation(state, 1.2, () => 0.9);
    expect(state.plots[2].growthProgress).toBeCloseTo(0.5);
    expect(state.plots[2].stage).toBe('growing');
    expect(state.plots[2].moisture).toBeCloseTo(
      1 - 3 / WATER_MOISTURE_DURATION_SECONDS,
    );

    state = stepFarmSimulation(state, 3, () => 0.9);
    expect(state.plots[2].growthProgress).toBe(1);
    expect(state.plots[2].stage).toBe('mature');
  });

  it('automatically hydrates and grows crops during rainy weather', () => {
    let state = createInitialFarmState();
    state = plantPlot(state, 0, 'carrot').state;
    expect(state.plots[0].moisture).toBe(0);

    state = setFarmWeather(state, 'rainy');
    expect(state.weather).toBe('rainy');
    expect(state.plots[0].moisture).toBe(1);

    state = stepFarmSimulation(
      state,
      CROP_CATALOG.carrot.growthSeconds,
      () => 0.1,
    );
    expect(state.plots[0].stage).toBe('mature');
    expect(state.plots[0].moisture).toBe(1);
  });

  it('executes Smart Click sequence: Clear obstacle -> Till -> Plant -> Water -> Harvest', () => {
    let state = createInitialFarmState();
    state = dismissStoryModal(state);

    // Plot 15 has a rock -> Smart Click clears it & rewards coins/EXP
    const cleared = applySmartClickToPlot(state, 15);
    expect(cleared.changed).toBe(true);
    expect(cleared.actionPerformed).toBe('clear');
    expect(cleared.state.plots[15].obstacle).toBeNull();
    expect(cleared.state.plots[15].tilled).toBe(false);
    expect(cleared.state.coins).toBe(STARTING_COINS + 2);

    // Next Smart Click on untilled soil -> tills it
    const tilled = applySmartClickToPlot(cleared.state, 15);
    expect(tilled.changed).toBe(true);
    expect(tilled.actionPerformed).toBe('till');
    expect(tilled.state.plots[15].tilled).toBe(true);

    // Next Smart Click on tilled empty soil -> plants selected seed (carrot)
    const planted = applySmartClickToPlot(tilled.state, 15);
    expect(planted.changed).toBe(true);
    expect(planted.actionPerformed).toBe('plant');
    expect(planted.state.plots[15].crop).toBe('carrot');

    // Next Smart Click on dry crop -> waters it
    const watered = applySmartClickToPlot(planted.state, 15);
    expect(watered.changed).toBe(true);
    expect(watered.actionPerformed).toBe('water');
    expect(watered.state.plots[15].moisture).toBe(1);

    // Grow to maturity and Smart Click -> harvests it
    const grown = stepFarmSimulation(
      watered.state,
      CROP_CATALOG.carrot.growthSeconds,
      () => 0.9,
    );
    const harvested = applySmartClickToPlot(grown, 15);
    expect(harvested.changed).toBe(true);
    expect(harvested.actionPerformed).toBe('harvest');
    expect(harvested.state.totalHarvested).toBe(1);

    // Hover hint responds to plot state
    expect(getPlotHoverHint(state, 15)).toContain('Đá tảng');
    expect(getPlotHoverHint(grown, 15)).toContain('chín');
  });

  it('advances Story Quests across Chapter 1 -> Chapter 2 and unlocks Coop & Storage', () => {
    let state = dismissStoryModal(
      createInitialFarmState(DEFAULT_FARM_COLS, DEFAULT_FARM_ROWS, () => 0),
    );
    expect(state.story.chapter).toBe(1);

    // Cannot place Chapter 2 Coop while still in Chapter 1
    const lockedCoop = placeBuilding({ ...state, coins: 200 }, 10, 'coop');
    expect(lockedCoop.changed).toBe(false);
    expect(lockedCoop.message).toContain('Chương 2');

    // Quest 1: Harvest 3 Carrots
    for (let i = 0; i < 3; i += 1) {
      state = plantPlot(state, i, 'carrot').state;
      state = waterPlot(state, i).state;
    }
    state = stepFarmSimulation(state, CROP_CATALOG.carrot.growthSeconds, () => 0.9);
    state = harvestAllMature(state, () => 0.4).state;
    expect(state.story.completedQuestIds).toContain('q1_carrot');
    expect(state.story.pendingModal?.kind).toBe('quest_complete');

    // Quest 2: Clear 2 wild plots (indices 15, 16)
    state = applySmartClickToPlot(state, 15).state;
    state = applySmartClickToPlot(state, 16).state;
    expect(state.story.completedQuestIds).toContain('q1_clear');

    // Quest 3: Build 1 Lantern -> unlocks Chapter 2!
    state = placeBuilding(state, 10, 'lantern').state;
    expect(state.story.completedQuestIds).toContain('q1_decor');
    expect(state.story.chapter).toBe(2);
    expect(state.story.pendingModal?.kind).toBe('chapter_complete');
  });

  it('supports Sprinkler auto-watering, Chicken Coop production, Storage sell bonus, and demolish refund', () => {
    let state = {
      ...createInitialFarmState(),
      coins: 300,
    };
    state.story = { ...state.story, chapter: 2 };

    // Place Sprinkler at center (row 1, col 2 = index 7) -> waters 8 neighbors
    const builtSprinkler = placeBuilding(state, 7, 'sprinkler');
    expect(builtSprinkler.changed).toBe(true);
    expect(builtSprinkler.state.plots[2].moisture).toBe(1);
    expect(builtSprinkler.state.plots[8].moisture).toBe(1);
    expect(builtSprinkler.state.plots[12].moisture).toBe(1);

    // Dry a neighbor and advance past SPRINKLER_PULSE_INTERVAL -> auto-watered again
    let simState = builtSprinkler.state;
    simState = {
      ...simState,
      plots: simState.plots.map((p, idx) =>
        idx === 2 ? { ...p, moisture: 0 } : p,
      ),
    };
    simState = stepFarmSimulation(simState, SPRINKLER_PULSE_INTERVAL + 0.1, () => 0.9);
    expect(simState.plots[2].moisture).toBeGreaterThan(0.9);

    // Place Storage (+20% sell bonus) and Chicken Coop
    simState = placeBuilding(simState, 10, 'storage').state;
    simState = placeBuilding(simState, 11, 'coop').state;

    // Advance 9s -> Chicken Coop lays 1 egg
    simState = stepFarmSimulation(
      simState,
      BUILDING_CATALOG.coop.productionSeconds!,
      () => 0.9,
    );
    expect(simState.plots[11].building?.readyCount).toBe(1);

    const coinsBeforeCollect = simState.coins;
    const collected = collectBuildingProduce(simState, 11);
    expect(collected.changed).toBe(true);
    const expectedEggPrice = Math.round(BUILDING_CATALOG.coop.produceValue! * 1.2);
    expect(collected.earnedCoins).toBe(expectedEggPrice);
    expect(collected.state.coins).toBe(coinsBeforeCollect + expectedEggPrice);
    expect(collected.state.animalInventory.egg).toBe(1);

    // Demolish Storage -> refunds 50% cost
    const coinsBeforeDemolish = collected.state.coins;
    const demolished = demolishBuilding(collected.state, 10);
    expect(demolished.changed).toBe(true);
    expect(demolished.state.plots[10].building).toBeNull();
    expect(demolished.state.coins).toBe(
      coinsBeforeDemolish + Math.floor(BUILDING_CATALOG.storage.cost * 0.5),
    );
  });

  it('supports shop upgrades, waterAllCrops, serialization, and canvas hit-testing', () => {
    let state = { ...createInitialFarmState(), coins: 200 };

    const canUpgrade = buyLargeWateringCan(state);
    expect(canUpgrade.changed).toBe(true);
    expect(canUpgrade.state.coins).toBe(200 - LARGE_WATERING_CAN_COST);
    expect(canUpgrade.state.wateringTier).toBe(2);

    const watered = waterPlot(canUpgrade.state, 2);
    expect(watered.affectedIndices).toEqual([1, 2, 3]);

    const expCost = getLandExpansionCost(watered.state.rows)!;
    const expanded = expandFarmLand(watered.state);
    expect(expanded.changed).toBe(true);
    expect(expanded.state.rows).toBe(5);
    expect(expanded.state.plots).toHaveLength(25);
    expect(expanded.state.coins).toBe(watered.state.coins - expCost);

    let seedState = setSelectedSeed(expanded.state, 'glow_mushroom');
    seedState = setSelectedTool(seedState, 'plant');
    seedState = applyToolToPlot(seedState, 0).state;
    const allWatered = waterAllCrops(seedState);
    expect(allWatered.changed).toBe(true);

    const json = serializeFarmState(allWatered.state);
    const restored = deserializeFarmState(json);
    expect(restored.plots[0].crop).toBe('glow_mushroom');

    expect(saveFarmState(allWatered.state)).toBe(true);
    expect(loadFarmState().plots[0].crop).toBe('glow_mushroom');

    const rect7 = getFarmPlotRect(
      7,
      FARM_CANVAS_WIDTH,
      FARM_CANVAS_HEIGHT,
      5,
      4,
    );
    expect(rect7).not.toBeNull();
    expect(
      hitTestFarmPlot(
        rect7!.x + rect7!.size / 2,
        rect7!.y + rect7!.size / 2,
        FARM_CANVAS_WIDTH,
        FARM_CANVAS_HEIGHT,
        5,
        4,
      ),
    ).toBe(7);
  });
});
