import { beforeEach, describe, expect, it } from 'vitest';
import { STARTER_TOPPINGS, TOPPING_CATALOG } from './buffetCatalog';
import {
  BUFFET_STARTING_COINS,
  BUFFET_STORAGE_KEY,
  addToppingToFryer,
  buyExtraFryerSlot,
  buyShopDecor,
  createInitialBuffetState,
  discardFryerSlot,
  evaluateCookDoneness,
  evaluateOrderAccuracy,
  generateCustomerOrder,
  loadBuffetSaveData,
  saveBuffetSaveData,
  serveCustomer,
  startDayShift,
  startNextDay,
  stepBuffetSimulation,
  takeFryerToTray,
  toggleTrayGarnish,
  toggleTraySauce,
  unlockTopping,
  upgradeFryerSpeed,
} from './buffetEngine';
import type { CustomerOrder } from './types';

describe('Tiệm Buffet Viên engine logic', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('initializes Day 1 state with starter toppings, 2 unlocked fryers, and story intro', () => {
    const state = createInitialBuffetState();

    expect(state.day).toBe(1);
    expect(state.phase).toBe('story_intro');
    expect(state.coins).toBe(BUFFET_STARTING_COINS);
    expect(state.unlockedToppings).toEqual(STARTER_TOPPINGS);
    expect(state.fryers.filter((f) => f.unlocked)).toHaveLength(2);
    expect(evaluateCookDoneness(0.3)).toBe('raw');
    expect(evaluateCookDoneness(0.55)).toBe('golden');
    expect(evaluateCookDoneness(1.01)).toBe('burnt');
  });

  it('generates specific and Buffet Tự Chọn orders with lantern patience bonus', () => {
    const specific = generateCustomerOrder(1, STARTER_TOPPINGS, () => 0.6, false);
    expect(specific.isBuffetCustom).toBe(false);
    expect(specific.requestedTotalCount).toBeGreaterThanOrEqual(2);

    const customBuffet = generateCustomerOrder(
      2,
      STARTER_TOPPINGS,
      () => 0.1,
      true,
    );
    expect(customBuffet.isBuffetCustom).toBe(true);
    expect(customBuffet.requestedTotalCount).toBe(3);
    expect(customBuffet.maxPatience).toBeGreaterThan(specific.maxPatience);
  });

  it('fries skewers through raw -> golden -> burnt, plates to tray, and discards burnt batches', () => {
    let state = startDayShift(createInitialBuffetState(), () => 0.6);

    const added = addToppingToFryer(state, 'fish_ball', 0);
    expect(added.changed).toBe(true);
    expect(added.state.coins).toBe(
      BUFFET_STARTING_COINS - TOPPING_CATALOG.fish_ball.cost,
    );
    expect(added.state.fryers[0].doneness).toBe('raw');

    // Advance ~4.2 seconds -> reaches golden zone (0.55..1.0)
    state = stepBuffetSimulation(added.state, 4.2, () => 0.6).state;
    expect(state.fryers[0].doneness).toBe('golden');

    // Plate golden skewers onto serving tray
    const plated = takeFryerToTray(state, 0);
    expect(plated.changed).toBe(true);
    expect(plated.state.tray.items).toEqual(['fish_ball']);
    expect(plated.state.tray.doneness).toBe('golden');
    expect(plated.state.fryers[0].items).toHaveLength(0);

    // Overcooking turns skewers burnt and allows discarding
    let burntState = addToppingToFryer(plated.state, 'beef_ball', 1).state;
    burntState = stepBuffetSimulation(burntState, 12, () => 0.6).state;
    expect(burntState.fryers[1].doneness).toBe('burnt');
    const cleared = discardFryerSlot(burntState, 1);
    expect(cleared.fryers[1].items).toHaveLength(0);
  });

  it('evaluates exact matches with tip, rejects burnt dishes, and penalizes raw dishes', () => {
    let state = startDayShift(createInitialBuffetState(), () => 0.6);
    const fixedOrder: CustomerOrder = {
      id: 'cust_test',
      customerKind: 'regular',
      customerName: 'Khách quen Bo',
      hairColor: '#000',
      shirtColor: '#fff',
      isBuffetCustom: false,
      requestedToppings: { fish_ball: 2 },
      requestedTotalCount: 2,
      requestedSauces: ['chili'],
      requestedGarnishes: ['cucumber'],
      patience: 25,
      maxPatience: 30,
      basePrice: 28,
      mood: 'happy',
    };
    state = { ...state, customers: [fixedOrder], spawnTimer: 20, coins: 100 };

    // Drop 2 fish balls, cook to golden, plate, add chili sauce & cucumber
    state = addToppingToFryer(state, 'fish_ball', 0).state;
    state = addToppingToFryer(state, 'fish_ball', 0).state;
    state = stepBuffetSimulation(state, 5.0, () => 0.6).state;
    expect(state.fryers[0].doneness).toBe('golden');

    state = takeFryerToTray(state, 0).state;
    state = toggleTraySauce(state, 'chili');
    state = toggleTrayGarnish(state, 'cucumber');

    const served = serveCustomer(state, 0);
    expect(served.evaluation?.exactMatch).toBe(true);
    expect(served.evaluation?.tipCoins).toBeGreaterThan(0);
    expect(served.state.dailyRevenue).toBe(
      fixedOrder.basePrice + served.evaluation!.tipCoins,
    );
    expect(served.state.customers.find((c) => c.id === 'cust_test')).toBeUndefined();
    expect(served.state.tray.items).toHaveLength(0);

    // Burnt evaluation gives 0 coins and lowers rating
    const burntEval = evaluateOrderAccuracy(fixedOrder, {
      items: ['fish_ball', 'fish_ball'],
      doneness: 'burnt',
      sauces: ['chili'],
      garnishes: ['cucumber'],
    });
    expect(burntEval.isBurnt).toBe(true);
    expect(burntEval.earnedCoins).toBe(0);
    expect(burntEval.ratingDelta).toBeLessThan(0);

    // Raw evaluation gives partial coins and lowers rating
    const rawEval = evaluateOrderAccuracy(fixedOrder, {
      items: ['fish_ball', 'fish_ball'],
      doneness: 'raw',
      sauces: ['chili'],
      garnishes: ['cucumber'],
    });
    expect(rawEval.isRaw).toBe(true);
    expect(rawEval.ratingDelta).toBeLessThan(0);
  });

  it('transitions to day_summary at end of day, supports shop upgrades, and persists to localStorage', () => {
    let state = startDayShift(createInitialBuffetState(), () => 0.6);
    state = {
      ...state,
      coins: 300,
      dailyRevenue: state.dailyGoalCoins + 20,
      dayTimeRemaining: 1,
    };

    const endResult = stepBuffetSimulation(state, 1.5, () => 0.6);
    expect(endResult.dayEnded).toBe(true);
    expect(endResult.state.phase).toBe('day_summary');
    // +30k goal bonus awarded
    expect(endResult.state.coins).toBe(330);

    // Buy upgrades in End-of-Day shop
    let upgraded = unlockTopping(endResult.state, 'shrimp_ball').state;
    expect(upgraded.unlockedToppings).toContain('shrimp_ball');

    upgraded = buyExtraFryerSlot(upgraded).state;
    expect(upgraded.fryerSlotsCount).toBe(3);
    expect(upgraded.fryers[2].unlocked).toBe(true);

    upgraded = upgradeFryerSpeed(upgraded).state;
    expect(upgraded.fryerSpeedLevel).toBe(2);

    upgraded = buyShopDecor(upgraded, 'neon_sign').state;
    expect(upgraded.decorUnlocked).toContain('neon_sign');

    const day2 = startNextDay(upgraded);
    expect(day2.day).toBe(2);
    expect(day2.phase).toBe('story_intro');

    expect(saveBuffetSaveData(day2)).toBe(true);
    const loaded = loadBuffetSaveData(BUFFET_STORAGE_KEY);
    expect(loaded.day).toBe(2);
    expect(loaded.fryerSlotsCount).toBe(3);
    expect(loaded.unlockedToppings).toContain('shrimp_ball');
    expect(loaded.decorUnlocked).toContain('neon_sign');
  });
});
