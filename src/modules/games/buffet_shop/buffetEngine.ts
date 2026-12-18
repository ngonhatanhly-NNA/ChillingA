import {
  readFromStorage,
  writeToStorage,
} from '../../../shared/storage/localStorage';
import {
  createFloatingText,
  drawAmbientLighting,
  drawChibiCharacter,
  drawSoftShadow,
  renderFloatingTexts,
  renderParticles,
  spawnBurstParticles,
  updateFloatingTexts,
  updateParticles,
  type FloatingText,
  type Particle,
} from '../shared/spriteRenderer';
import {
  DECOR_CATALOG,
  GARNISH_CATALOG,
  GARNISH_ORDER,
  SAUCE_CATALOG,
  SAUCE_ORDER,
  STARTER_TOPPINGS,
  TOPPING_CATALOG,
  getDailyGoalCoins,
  getDayStoryInfo,
  getShopTierForDay,
} from './buffetCatalog';
import type {
  BuffetSaveData,
  BuffetShopState,
  CustomerKind,
  CustomerOrder,
  DecorId,
  FryDoneness,
  FryerSlot,
  GarnishId,
  OrderEvaluation,
  SauceId,
  ServingTray,
  ToppingId,
} from './types';

export const BUFFET_STORAGE_KEY = 'chillinga:game_buffet_shop:v1';
export const BUFFET_CANVAS_WIDTH = 740;
export const BUFFET_CANVAS_HEIGHT = 410;
export const DEFAULT_DAY_DURATION_SECONDS = 55;
export const MAX_CUSTOMER_QUEUE = 3;
export const MAX_FRYER_ITEMS = 4;
export const MAX_FRYER_SLOTS = 4;

export const BUFFET_STARTING_COINS = 30;

const CUSTOMER_PROFILES: Array<{
  kind: CustomerKind;
  name: string;
  hairColor: string;
  shirtColor: string;
}> = [
  {
    kind: 'student',
    name: 'Sinh viên An',
    hairColor: '#1c1917',
    shirtColor: '#f8fafc',
  },
  {
    kind: 'shipper',
    name: 'Shipper Tuấn',
    hairColor: '#292524',
    shirtColor: '#10b981',
  },
  {
    kind: 'office',
    name: 'Chị Linh VP',
    hairColor: '#451a03',
    shirtColor: '#6366f1',
  },
  {
    kind: 'regular',
    name: 'Khách quen Bo',
    hairColor: '#7c2d12',
    shirtColor: '#f59e0b',
  },
];

let orderSeq = 1;

export function createEmptyTray(): ServingTray {
  return {
    items: [],
    doneness: null,
    sauces: [],
    garnishes: [],
  };
}

function createInitialFryers(unlockedCount: number): FryerSlot[] {
  const slots: FryerSlot[] = [];
  for (let i = 0; i < MAX_FRYER_SLOTS; i += 1) {
    slots.push({
      id: i,
      unlocked: i < unlockedCount,
      items: [],
      cookProgress: 0,
      doneness: 'raw',
    });
  }
  return slots;
}

/**
 * Determine cooking doneness from numeric progress: < 0.55 raw, 0.55..1.0 golden, > 1.0 burnt.
 */
export function evaluateCookDoneness(progress: number): FryDoneness {
  if (progress > 1.0) {
    return 'burnt';
  }
  if (progress >= 0.55) {
    return 'golden';
  }
  return 'raw';
}

export function getExtraFryerCost(currentUnlockedCount: number): number | null {
  if (currentUnlockedCount >= MAX_FRYER_SLOTS) {
    return null;
  }
  return currentUnlockedCount === 2 ? 65 : 110;
}

export function getFryerSpeedUpgradeCost(currentLevel: number): number | null {
  if (currentLevel >= 3) {
    return null;
  }
  return currentLevel === 1 ? 55 : 95;
}

/**
 * Generate a randomized customer order (specific skewer combo or Buffet Tự Chọn).
 */
export function generateCustomerOrder(
  day: number,
  unlockedToppings: readonly ToppingId[],
  rng: () => number = Math.random,
  hasLanternDecor: boolean = false,
): CustomerOrder {
  const pool =
    unlockedToppings.length > 0 ? unlockedToppings : STARTER_TOPPINGS;
  const profile =
    CUSTOMER_PROFILES[
      Math.min(
        CUSTOMER_PROFILES.length - 1,
        Math.floor(rng() * CUSTOMER_PROFILES.length),
      )
    ];

  const isBuffetCustom = day >= 2 && rng() < 0.25;
  const requestedToppings: Partial<Record<ToppingId, number>> = {};
  let requestedTotalCount = 0;
  let basePrice = 4; // sauce & garnish service base

  if (isBuffetCustom) {
    requestedTotalCount = 3;
    basePrice += 42;
  } else {
    const distinctCount = rng() < 0.5 ? 1 : 2;
    for (let i = 0; i < distinctCount; i += 1) {
      const top =
        pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
      const qty = i === 0 && distinctCount === 1 ? (rng() < 0.5 ? 2 : 3) : 1;
      requestedToppings[top] = (requestedToppings[top] ?? 0) + qty;
    }
    for (const [tid, qty] of Object.entries(requestedToppings)) {
      const count = qty ?? 0;
      requestedTotalCount += count;
      basePrice += TOPPING_CATALOG[tid as ToppingId].sellPrice * count;
    }
  }

  const sauce =
    SAUCE_ORDER[
      Math.min(SAUCE_ORDER.length - 1, Math.floor(rng() * SAUCE_ORDER.length))
    ];
  const garnish =
    GARNISH_ORDER[
      Math.min(
        GARNISH_ORDER.length - 1,
        Math.floor(rng() * GARNISH_ORDER.length),
      )
    ];

  const basePatience = Math.max(20, 32 - Math.min(8, (day - 1) * 1.5));
  const maxPatience = basePatience + (hasLanternDecor ? 2 : 0);

  orderSeq += 1;
  return {
    id: `cust_${day}_${orderSeq}`,
    customerKind: profile.kind,
    customerName: profile.name,
    hairColor: profile.hairColor,
    shirtColor: profile.shirtColor,
    isBuffetCustom,
    requestedToppings,
    requestedTotalCount,
    requestedSauces: [sauce],
    requestedGarnishes: [garnish],
    patience: maxPatience,
    maxPatience,
    basePrice,
    mood: 'happy',
  };
}

export function createDefaultBuffetSaveData(): BuffetSaveData {
  return {
    day: 1,
    coins: BUFFET_STARTING_COINS,
    totalRevenueAllTime: 0,
    rating: 4.5,
    shopTier: 1,
    fryerSlotsCount: 2,
    fryerSpeedLevel: 1,
    unlockedToppings: [...STARTER_TOPPINGS],
    decorUnlocked: [],
    lastSavedAt: new Date().toISOString(),
  };
}

export function loadBuffetSaveData(
  storageKey: string = BUFFET_STORAGE_KEY,
): BuffetSaveData {
  const raw = readFromStorage<Partial<BuffetSaveData> | null>(storageKey, null);
  if (!raw || typeof raw !== 'object') {
    return createDefaultBuffetSaveData();
  }

  const validToppings = new Set<ToppingId>(STARTER_TOPPINGS);
  if (Array.isArray(raw.unlockedToppings)) {
    for (const tid of raw.unlockedToppings) {
      if (typeof tid === 'string' && tid in TOPPING_CATALOG) {
        validToppings.add(tid as ToppingId);
      }
    }
  }

  const validDecor: DecorId[] = [];
  if (Array.isArray(raw.decorUnlocked)) {
    for (const did of raw.decorUnlocked) {
      if (
        typeof did === 'string' &&
        did in DECOR_CATALOG &&
        !validDecor.includes(did as DecorId)
      ) {
        validDecor.push(did as DecorId);
      }
    }
  }

  const day =
    typeof raw.day === 'number' && raw.day >= 1 ? Math.floor(raw.day) : 1;
  const totalRevenue =
    typeof raw.totalRevenueAllTime === 'number' && raw.totalRevenueAllTime >= 0
      ? Math.floor(raw.totalRevenueAllTime)
      : 0;

  return {
    day,
    coins:
      typeof raw.coins === 'number' && raw.coins >= 0
        ? Math.floor(raw.coins)
        : BUFFET_STARTING_COINS,
    totalRevenueAllTime: totalRevenue,
    rating:
      typeof raw.rating === 'number' && raw.rating >= 1 && raw.rating <= 5
        ? Number(raw.rating.toFixed(2))
        : 4.5,
    shopTier:
      raw.shopTier === 1 || raw.shopTier === 2 || raw.shopTier === 3
        ? raw.shopTier
        : getShopTierForDay(day, totalRevenue),
    fryerSlotsCount:
      typeof raw.fryerSlotsCount === 'number' &&
      raw.fryerSlotsCount >= 2 &&
      raw.fryerSlotsCount <= MAX_FRYER_SLOTS
        ? Math.floor(raw.fryerSlotsCount)
        : 2,
    fryerSpeedLevel:
      typeof raw.fryerSpeedLevel === 'number' &&
      raw.fryerSpeedLevel >= 1 &&
      raw.fryerSpeedLevel <= 3
        ? Math.floor(raw.fryerSpeedLevel)
        : 1,
    unlockedToppings: Array.from(validToppings),
    decorUnlocked: validDecor,
    lastSavedAt:
      typeof raw.lastSavedAt === 'string'
        ? raw.lastSavedAt
        : new Date().toISOString(),
  };
}

export function saveBuffetSaveData(
  state: BuffetShopState,
  storageKey: string = BUFFET_STORAGE_KEY,
): boolean {
  const payload: BuffetSaveData = {
    day: state.day,
    coins: state.coins,
    totalRevenueAllTime: state.totalRevenueAllTime,
    rating: state.rating,
    shopTier: state.shopTier,
    fryerSlotsCount: state.fryerSlotsCount,
    fryerSpeedLevel: state.fryerSpeedLevel,
    unlockedToppings: state.unlockedToppings,
    decorUnlocked: state.decorUnlocked,
    lastSavedAt: new Date().toISOString(),
  };
  return writeToStorage(storageKey, payload);
}

export function createInitialBuffetState(
  saveData?: BuffetSaveData,
): BuffetShopState {
  const saved = saveData ?? createDefaultBuffetSaveData();
  const story = getDayStoryInfo(saved.day, saved.shopTier);

  return {
    day: saved.day,
    phase: 'story_intro',
    shopTier: saved.shopTier,
    coins: saved.coins,
    dailyRevenue: 0,
    dailyGoalCoins: getDailyGoalCoins(saved.day),
    totalRevenueAllTime: saved.totalRevenueAllTime,
    rating: saved.rating,
    dayTimeRemaining: DEFAULT_DAY_DURATION_SECONDS,
    dayDuration: DEFAULT_DAY_DURATION_SECONDS,
    selectedFryerId: 0,
    fryerSlotsCount: saved.fryerSlotsCount,
    fryerSpeedLevel: saved.fryerSpeedLevel,
    unlockedToppings: [...saved.unlockedToppings],
    decorUnlocked: [...saved.decorUnlocked],
    fryers: createInitialFryers(saved.fryerSlotsCount),
    tray: createEmptyTray(),
    customers: [],
    spawnTimer: 0.5,
    customersServedToday: 0,
    perfectOrdersToday: 0,
    storyTitle: story.title,
    storyBody: story.body,
    lastEventMessage: 'Sẵn sàng mở quầy chiên viên đêm!',
  };
}

/**
 * Start the open shift after dismissing the Day story intro, spawning the first customer.
 */
export function startDayShift(
  state: BuffetShopState,
  rng: () => number = Math.random,
): BuffetShopState {
  const firstCustomer = generateCustomerOrder(
    state.day,
    state.unlockedToppings,
    rng,
    state.decorUnlocked.includes('lanterns'),
  );
  return {
    ...state,
    phase: 'open',
    customers:
      state.customers.length > 0 ? state.customers : [firstCustomer],
    spawnTimer: 4.5,
    lastEventMessage: `Đã mở quầy Ngày ${state.day}! ${firstCustomer.customerName} vừa ghé gọi món.`,
  };
}

/**
 * Drop a topping into the selected (or next available) unlocked fryer slot.
 */
export function addToppingToFryer(
  state: BuffetShopState,
  toppingId: ToppingId,
  slotIndex: number = state.selectedFryerId,
): { state: BuffetShopState; changed: boolean; message: string } {
  if (!state.unlockedToppings.includes(toppingId)) {
    return {
      state,
      changed: false,
      message: `${TOPPING_CATALOG[toppingId].name} chưa được mở khóa.`,
    };
  }

  let targetSlot = state.fryers[slotIndex];
  if (
    !targetSlot ||
    !targetSlot.unlocked ||
    targetSlot.items.length >= MAX_FRYER_ITEMS ||
    targetSlot.doneness === 'burnt'
  ) {
    const fallback = state.fryers.find(
      (f) =>
        f.unlocked &&
        f.items.length < MAX_FRYER_ITEMS &&
        f.doneness !== 'burnt',
    );
    if (!fallback) {
      return {
        state,
        changed: false,
        message: 'Tất cả nồi chiên đang đầy hoặc có đồ cháy, hãy gắp ra đĩa trước!',
      };
    }
    targetSlot = fallback;
  }

  const topping = TOPPING_CATALOG[toppingId];
  if (state.coins < topping.cost) {
    return {
      state,
      changed: false,
      message: `Cần ${topping.cost}k để nhập nguyên liệu ${topping.name}.`,
    };
  }

  const nextItems = [...targetSlot.items, toppingId];
  // Adding fresh items into an already-cooking batch averages progress slightly
  const nextProgress =
    targetSlot.items.length === 0
      ? 0
      : Math.max(0, targetSlot.cookProgress * 0.78);

  const nextFryers = state.fryers.map((f) =>
    f.id === targetSlot.id
      ? {
          ...f,
          items: nextItems,
          cookProgress: nextProgress,
          doneness: evaluateCookDoneness(nextProgress),
        }
      : f,
  );

  return {
    state: {
      ...state,
      selectedFryerId: targetSlot.id,
      coins: state.coins - topping.cost,
      fryers: nextFryers,
      lastEventMessage: `Đã thả ${topping.name} vào Nồi ${targetSlot.id + 1} (-${topping.cost}k).`,
    },
    changed: true,
    message: `Đã thả ${topping.name} vào Nồi ${targetSlot.id + 1}.`,
  };
}

/**
 * Transfer cooked skewers from a fryer slot onto the serving tray.
 */
export function takeFryerToTray(
  state: BuffetShopState,
  slotIndex: number,
): { state: BuffetShopState; changed: boolean; message: string } {
  const slot = state.fryers[slotIndex];
  if (!slot || !slot.unlocked || slot.items.length === 0) {
    return {
      state,
      changed: false,
      message: 'Nồi này đang trống.',
    };
  }

  if (
    state.tray.items.length > 0 &&
    state.tray.doneness !== slot.doneness
  ) {
    return {
      state,
      changed: false,
      message: 'Đĩa đang có xiên khác độ chín — hãy giao hoặc bỏ đĩa trước!',
    };
  }

  const combinedItems = [...state.tray.items, ...slot.items];
  const nextFryers = state.fryers.map((f) =>
    f.id === slotIndex
      ? { ...f, items: [], cookProgress: 0, doneness: 'raw' as FryDoneness }
      : f,
  );

  const donenessLabel =
    slot.doneness === 'golden'
      ? 'Chín vàng ngon'
      : slot.doneness === 'burnt'
        ? 'Bị cháy'
        : 'Chưa chín';

  return {
    state: {
      ...state,
      fryers: nextFryers,
      tray: {
        ...state.tray,
        items: combinedItems,
        doneness: slot.doneness,
      },
      lastEventMessage: `Đã gắp ${slot.items.length} viên (${donenessLabel}) ra đĩa!`,
    },
    changed: true,
    message: `Đã gắp ${slot.items.length} viên ra đĩa (${donenessLabel}).`,
  };
}

export function discardFryerSlot(
  state: BuffetShopState,
  slotIndex: number,
): BuffetShopState {
  const slot = state.fryers[slotIndex];
  if (!slot || slot.items.length === 0) {
    return state;
  }
  return {
    ...state,
    fryers: state.fryers.map((f) =>
      f.id === slotIndex
        ? { ...f, items: [], cookProgress: 0, doneness: 'raw' as FryDoneness }
        : f,
    ),
    lastEventMessage: `Đã đổ bỏ mẻ chiên ở Nồi ${slotIndex + 1}.`,
  };
}

export function clearServingTray(state: BuffetShopState): BuffetShopState {
  if (
    state.tray.items.length === 0 &&
    state.tray.sauces.length === 0 &&
    state.tray.garnishes.length === 0
  ) {
    return state;
  }
  return {
    ...state,
    tray: createEmptyTray(),
    lastEventMessage: 'Đã dọn sạch đĩa phục vụ.',
  };
}

export function toggleTraySauce(
  state: BuffetShopState,
  sauceId: SauceId,
): BuffetShopState {
  const exists = state.tray.sauces.includes(sauceId);
  const nextSauces = exists
    ? state.tray.sauces.filter((s) => s !== sauceId)
    : [...state.tray.sauces, sauceId];
  return {
    ...state,
    tray: { ...state.tray, sauces: nextSauces },
    lastEventMessage: `${exists ? 'Bỏ' : 'Rưới'} ${SAUCE_CATALOG[sauceId].name}.`,
  };
}

export function toggleTrayGarnish(
  state: BuffetShopState,
  garnishId: GarnishId,
): BuffetShopState {
  const exists = state.tray.garnishes.includes(garnishId);
  const nextGarnishes = exists
    ? state.tray.garnishes.filter((g) => g !== garnishId)
    : [...state.tray.garnishes, garnishId];
  return {
    ...state,
    tray: { ...state.tray, garnishes: nextGarnishes },
    lastEventMessage: `${exists ? 'Bỏ' : 'Thêm'} ${GARNISH_CATALOG[garnishId].name}.`,
  };
}

/**
 * Evaluate accuracy, earned coins, tip, and rating impact of a plated tray against a customer order.
 */
export function evaluateOrderAccuracy(
  order: CustomerOrder,
  tray: ServingTray,
  options: { hasPlasticTables?: boolean; hasNeonSign?: boolean } = {},
): OrderEvaluation {
  if (tray.items.length === 0) {
    return {
      accuracy: 0,
      exactMatch: false,
      isBurnt: false,
      isRaw: false,
      earnedCoins: 0,
      tipCoins: 0,
      ratingDelta: 0,
      feedback: 'Đĩa đang trống! Hãy chiên và gắp viên ra đĩa trước.',
    };
  }

  if (tray.doneness === 'burnt') {
    return {
      accuracy: 0,
      exactMatch: false,
      isBurnt: true,
      isRaw: false,
      earnedCoins: 0,
      tipCoins: 0,
      ratingDelta: -0.35,
      feedback: 'Bị cháy khét rồi! Khách không nhận món cháy.',
    };
  }

  if (tray.doneness === 'raw') {
    return {
      accuracy: 0.25,
      exactMatch: false,
      isBurnt: false,
      isRaw: true,
      earnedCoins: Math.round(order.basePrice * 0.25),
      tipCoins: 0,
      ratingDelta: -0.25,
      feedback: 'Viên vẫn chưa chín vàng, khách hơi thất vọng!',
    };
  }

  // Evaluate toppings match
  let toppingRatio = 0;
  let exactToppings = false;

  if (order.isBuffetCustom) {
    const matched = Math.min(tray.items.length, order.requestedTotalCount);
    toppingRatio = matched / Math.max(1, order.requestedTotalCount);
    exactToppings = tray.items.length === order.requestedTotalCount;
  } else {
    const trayCounts: Partial<Record<ToppingId, number>> = {};
    for (const item of tray.items) {
      trayCounts[item] = (trayCounts[item] ?? 0) + 1;
    }

    let matchedCount = 0;
    for (const [tid, reqQty] of Object.entries(order.requestedToppings)) {
      const target = reqQty ?? 0;
      const got = trayCounts[tid as ToppingId] ?? 0;
      matchedCount += Math.min(got, target);
    }

    const extraItems = Math.max(0, tray.items.length - matchedCount);
    toppingRatio = Math.max(
      0,
      (matchedCount - extraItems * 0.35) / Math.max(1, order.requestedTotalCount),
    );
    exactToppings =
      matchedCount === order.requestedTotalCount &&
      tray.items.length === order.requestedTotalCount;
  }

  const sauceMatches = order.requestedSauces.filter((s) =>
    tray.sauces.includes(s),
  ).length;
  const sauceRatio =
    order.requestedSauces.length === 0
      ? 1
      : sauceMatches / order.requestedSauces.length;

  const garnishMatches = order.requestedGarnishes.filter((g) =>
    tray.garnishes.includes(g),
  ).length;
  const garnishRatio =
    order.requestedGarnishes.length === 0
      ? 1
      : garnishMatches / order.requestedGarnishes.length;

  const accuracy = Number(
    (toppingRatio * 0.65 + sauceRatio * 0.2 + garnishRatio * 0.15).toFixed(2),
  );
  const exactMatch = exactToppings && sauceRatio === 1 && garnishRatio === 1;

  if (exactMatch) {
    const speedTip = order.patience / order.maxPatience >= 0.45 ? 5 : 2;
    const decorTip = options.hasPlasticTables ? 3 : 0;
    const regularTip = order.customerKind === 'regular' ? 4 : 0;
    const tipCoins = speedTip + decorTip + regularTip;
    const ratingBoost = options.hasNeonSign ? 0.18 : 0.14;

    return {
      accuracy: 1,
      exactMatch: true,
      isBurnt: false,
      isRaw: false,
      earnedCoins: order.basePrice,
      tipCoins,
      ratingDelta: ratingBoost,
      feedback: `Ngon xuất sắc! (+${order.basePrice}k + ${tipCoins}k tip)`,
    };
  }

  if (accuracy >= 0.6) {
    const earned = Math.round(order.basePrice * accuracy);
    return {
      accuracy,
      exactMatch: false,
      isBurnt: false,
      isRaw: false,
      earnedCoins: earned,
      tipCoins: 0,
      ratingDelta: 0.02,
      feedback: `Khá ổn, nhưng hơi lệch topping/nước chấm (+${earned}k).`,
    };
  }

  const partial = Math.round(order.basePrice * 0.3);
  return {
    accuracy,
    exactMatch: false,
    isBurnt: false,
    isRaw: false,
    earnedCoins: partial,
    tipCoins: 0,
    ratingDelta: -0.22,
    feedback: 'Giao nhầm món khách gọi rồi!',
  };
}

/**
 * Serve the currently plated tray to a waiting customer at customerIndex.
 */
export function serveCustomer(
  state: BuffetShopState,
  customerIndex: number,
): { state: BuffetShopState; evaluation: OrderEvaluation | null } {
  const customer = state.customers[customerIndex];
  if (!customer) {
    return { state, evaluation: null };
  }

  if (state.tray.items.length === 0) {
    const emptyEval = evaluateOrderAccuracy(customer, state.tray);
    return {
      state: { ...state, lastEventMessage: emptyEval.feedback },
      evaluation: emptyEval,
    };
  }

  const evaluation = evaluateOrderAccuracy(customer, state.tray, {
    hasPlasticTables: state.decorUnlocked.includes('plastic_tables'),
    hasNeonSign: state.decorUnlocked.includes('neon_sign'),
  });

  const totalPayout = evaluation.earnedCoins + evaluation.tipCoins;
  const nextRating = Number(
    Math.max(1, Math.min(5, state.rating + evaluation.ratingDelta)).toFixed(2),
  );

  const nextCustomers = state.customers.filter((_, idx) => idx !== customerIndex);

  return {
    state: {
      ...state,
      coins: state.coins + totalPayout,
      dailyRevenue: state.dailyRevenue + totalPayout,
      totalRevenueAllTime: state.totalRevenueAllTime + totalPayout,
      rating: nextRating,
      customersServedToday: state.customersServedToday + 1,
      perfectOrdersToday:
        state.perfectOrdersToday + (evaluation.exactMatch ? 1 : 0),
      customers: nextCustomers,
      tray: createEmptyTray(),
      lastEventMessage: `${customer.customerName}: ${evaluation.feedback}`,
    },
    evaluation,
  };
}

/**
 * Advance day timer, frying progress, customer patience, customer spawns, and end-of-day transition.
 */
export function stepBuffetSimulation(
  state: BuffetShopState,
  dt: number,
  rng: () => number = Math.random,
): {
  state: BuffetShopState;
  dayEnded: boolean;
  angryLeftCount: number;
} {
  if (state.phase !== 'open' || !Number.isFinite(dt) || dt <= 0) {
    return { state, dayEnded: false, angryLeftCount: 0 };
  }

  const cookRate = 0.145 + (state.fryerSpeedLevel - 1) * 0.05;
  const nextFryers = state.fryers.map((slot) => {
    if (!slot.unlocked || slot.items.length === 0) {
      return slot;
    }
    const deltaProgress =
      slot.cookProgress < 0.55 ? cookRate * dt : cookRate * 0.58 * dt;
    const nextProgress = Math.min(1.2, slot.cookProgress + deltaProgress);
    return {
      ...slot,
      cookProgress: nextProgress,
      doneness: evaluateCookDoneness(nextProgress),
    };
  });

  // Update customer patience & remove any who timed out
  let angryLeftCount = 0;
  const remainingCustomers: CustomerOrder[] = [];
  for (const cust of state.customers) {
    const nextPatience = cust.patience - dt;
    if (nextPatience <= 0) {
      angryLeftCount += 1;
      continue;
    }
    const ratio = nextPatience / cust.maxPatience;
    const mood: CustomerOrder['mood'] =
      ratio >= 0.55 ? 'happy' : ratio >= 0.28 ? 'waiting' : 'annoyed';
    remainingCustomers.push({
      ...cust,
      patience: nextPatience,
      mood,
    });
  }

  let nextRating = Math.max(1, state.rating - angryLeftCount * 0.3);
  nextRating = Number(nextRating.toFixed(2));

  let nextSpawnTimer = state.spawnTimer - dt;
  const spawnedCustomers = [...remainingCustomers];
  if (nextSpawnTimer <= 0 && spawnedCustomers.length < MAX_CUSTOMER_QUEUE) {
    spawnedCustomers.push(
      generateCustomerOrder(
        state.day,
        state.unlockedToppings,
        rng,
        state.decorUnlocked.includes('lanterns'),
      ),
    );
    nextSpawnTimer = Math.max(3.6, 5.8 - (state.day - 1) * 0.35);
  }

  const nextTimeRemaining = Math.max(0, state.dayTimeRemaining - dt);
  if (nextTimeRemaining <= 0) {
    const goalMet = state.dailyRevenue >= state.dailyGoalCoins;
    const goalBonus = goalMet ? 30 : 0;
    const nextCoins = state.coins + goalBonus;
    const nextTotalRev = state.totalRevenueAllTime + goalBonus;
    const nextTier = getShopTierForDay(state.day + 1, nextTotalRev);

    return {
      state: {
        ...state,
        phase: 'day_summary',
        coins: nextCoins,
        totalRevenueAllTime: nextTotalRev,
        shopTier: nextTier,
        rating: nextRating,
        dayTimeRemaining: 0,
        fryers: nextFryers,
        customers: [],
        lastEventMessage: goalMet
          ? `Hết giờ bán! Đạt mục tiêu ngày ${state.day} (+30k thưởng)!`
          : `Hết giờ bán Ngày ${state.day}! Hãy nâng cấp quán chuẩn bị cho ngày mai.`,
      },
      dayEnded: true,
      angryLeftCount,
    };
  }

  return {
    state: {
      ...state,
      rating: nextRating,
      dayTimeRemaining: nextTimeRemaining,
      fryers: nextFryers,
      customers: spawnedCustomers,
      spawnTimer: nextSpawnTimer,
      lastEventMessage:
        angryLeftCount > 0
          ? 'Có khách chờ lâu quá nên đã bỏ đi (-sao đánh giá)!'
          : state.lastEventMessage,
    },
    dayEnded: false,
    angryLeftCount,
  };
}

// --- End-of-Day Shop Upgrades ---

export function unlockTopping(
  state: BuffetShopState,
  toppingId: ToppingId,
): { state: BuffetShopState; changed: boolean; message: string } {
  if (state.unlockedToppings.includes(toppingId)) {
    return {
      state,
      changed: false,
      message: `${TOPPING_CATALOG[toppingId].name} đã được mở khóa.`,
    };
  }
  const def = TOPPING_CATALOG[toppingId];
  if (state.coins < def.unlockCost) {
    return {
      state,
      changed: false,
      message: `Cần ${def.unlockCost}k để mở khóa ${def.name}.`,
    };
  }
  return {
    state: {
      ...state,
      coins: state.coins - def.unlockCost,
      unlockedToppings: [...state.unlockedToppings, toppingId],
      lastEventMessage: `Đã mở khóa món mới: ${def.name}!`,
    },
    changed: true,
    message: `Đã mở khóa ${def.name} (-${def.unlockCost}k)!`,
  };
}

export function buyExtraFryerSlot(state: BuffetShopState): {
  state: BuffetShopState;
  changed: boolean;
  message: string;
} {
  const cost = getExtraFryerCost(state.fryerSlotsCount);
  if (cost === null) {
    return {
      state,
      changed: false,
      message: 'Quầy bếp đã đạt tối đa 4 nồi chiên!',
    };
  }
  if (state.coins < cost) {
    return {
      state,
      changed: false,
      message: `Cần ${cost}k để mua thêm Nồi chiên mới.`,
    };
  }
  const nextCount = state.fryerSlotsCount + 1;
  return {
    state: {
      ...state,
      coins: state.coins - cost,
      fryerSlotsCount: nextCount,
      fryers: state.fryers.map((f, idx) =>
        idx < nextCount ? { ...f, unlocked: true } : f,
      ),
      lastEventMessage: `Đã lắp thêm Nồi chiên số ${nextCount}!`,
    },
    changed: true,
    message: `Mua thêm Nồi chiên ${nextCount} (-${cost}k)!`,
  };
}

export function upgradeFryerSpeed(state: BuffetShopState): {
  state: BuffetShopState;
  changed: boolean;
  message: string;
} {
  const cost = getFryerSpeedUpgradeCost(state.fryerSpeedLevel);
  if (cost === null) {
    return {
      state,
      changed: false,
      message: 'Tốc độ chiên đã đạt cấp tối đa!',
    };
  }
  if (state.coins < cost) {
    return {
      state,
      changed: false,
      message: `Cần ${cost}k để nâng bếp chiên nhanh hơn.`,
    };
  }
  const nextLevel = state.fryerSpeedLevel + 1;
  return {
    state: {
      ...state,
      coins: state.coins - cost,
      fryerSpeedLevel: nextLevel,
      lastEventMessage: `Bếp chiên nâng cấp lên Cấp ${nextLevel}!`,
    },
    changed: true,
    message: `Nâng tốc độ chiên Cấp ${nextLevel} (-${cost}k)!`,
  };
}

export function buyShopDecor(
  state: BuffetShopState,
  decorId: DecorId,
): { state: BuffetShopState; changed: boolean; message: string } {
  if (state.decorUnlocked.includes(decorId)) {
    return {
      state,
      changed: false,
      message: `${DECOR_CATALOG[decorId].name} đã được trang trí sẵn.`,
    };
  }
  const def = DECOR_CATALOG[decorId];
  if (state.coins < def.cost) {
    return {
      state,
      changed: false,
      message: `Cần ${def.cost}k để mua ${def.name}.`,
    };
  }
  return {
    state: {
      ...state,
      coins: state.coins - def.cost,
      decorUnlocked: [...state.decorUnlocked, decorId],
      lastEventMessage: `Đã trang trí thêm ${def.name} cho quán!`,
    },
    changed: true,
    message: `Đã mua ${def.name} (-${def.cost}k)!`,
  };
}

export function startNextDay(state: BuffetShopState): BuffetShopState {
  const nextDay = state.day + 1;
  const nextTier = getShopTierForDay(nextDay, state.totalRevenueAllTime);
  const story = getDayStoryInfo(nextDay, nextTier);

  return {
    ...state,
    day: nextDay,
    phase: 'story_intro',
    shopTier: nextTier,
    dailyRevenue: 0,
    dailyGoalCoins: getDailyGoalCoins(nextDay),
    dayTimeRemaining: state.dayDuration,
    fryers: createInitialFryers(state.fryerSlotsCount),
    tray: createEmptyTray(),
    customers: [],
    customersServedToday: 0,
    perfectOrdersToday: 0,
    storyTitle: story.title,
    storyBody: story.body,
    lastEventMessage: `Chào mừng Ngày ${nextDay}!`,
  };
}

export interface BuffetCanvasEngineOptions {
  storageKey?: string;
  onStateChange?: (state: BuffetShopState) => void;
  rng?: () => number;
}

/**
 * Standalone HTML5 Canvas engine for Tiệm Buffet Viên (night alley, chibi queue, frying pots, particles).
 */
export class BuffetCanvasEngine {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly storageKey?: string;
  private readonly onStateChange?: (state: BuffetShopState) => void;
  private readonly rng: () => number;

  private state: BuffetShopState;
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private animTime = 0;
  private steamAccumulator = 0;
  private uiSyncAccumulator = 0;
  private rafId: number | null = null;
  private lastTimestamp: number | null = null;
  private running = false;

  private readonly handlePointerDown = (event: PointerEvent) => {
    if (this.state.phase !== 'open') {
      return;
    }
    const point = this.clientToLogical(event.clientX, event.clientY);

    // Hit-test customer queue area (y = 95..235)
    for (let i = 0; i < this.state.customers.length; i += 1) {
      const cx = 145 + i * 215;
      if (
        point.x >= cx - 70 &&
        point.x <= cx + 70 &&
        point.y >= 80 &&
        point.y <= 240
      ) {
        this.serveCustomerAt(i);
        return;
      }
    }

    // Hit-test fryer slots on counter (y = 268..370)
    for (let i = 0; i < this.state.fryers.length; i += 1) {
      if (!this.state.fryers[i].unlocked) continue;
      const fx = 66 + i * 118;
      if (
        point.x >= fx &&
        point.x <= fx + 96 &&
        point.y >= 268 &&
        point.y <= 370
      ) {
        if (this.state.fryers[i].items.length > 0) {
          this.plateFromFryer(i);
        } else {
          this.selectFryer(i);
        }
        return;
      }
    }
  };

  constructor(
    canvas: HTMLCanvasElement,
    options: BuffetCanvasEngineOptions = {},
  ) {
    this.canvas = canvas;
    this.canvas.width = BUFFET_CANVAS_WIDTH;
    this.canvas.height = BUFFET_CANVAS_HEIGHT;
    this.ctx = canvas.getContext('2d');
    this.storageKey = options.storageKey;
    this.onStateChange = options.onStateChange;
    this.rng = options.rng ?? Math.random;

    const saveData = loadBuffetSaveData(this.storageKey);
    this.state = createInitialBuffetState(saveData);
  }

  start(): void {
    if (this.running) {
      return;
    }
    this.running = true;
    this.lastTimestamp = null;
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.emitState();
    this.render();
    this.rafId = window.requestAnimationFrame(this.loop);
  }

  stop(): void {
    if (!this.running) {
      return;
    }
    this.running = false;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    saveBuffetSaveData(this.state, this.storageKey);
  }

  getState(): BuffetShopState {
    return this.state;
  }

  beginDay(): void {
    this.state = startDayShift(this.state, this.rng);
    saveBuffetSaveData(this.state, this.storageKey);
    this.emitState();
    this.render();
  }

  selectFryer(slotIndex: number): void {
    if (this.state.fryers[slotIndex]?.unlocked) {
      this.state = { ...this.state, selectedFryerId: slotIndex };
      this.emitState();
    }
  }

  dropTopping(toppingId: ToppingId): void {
    const res = addToppingToFryer(this.state, toppingId);
    this.state = res.state;
    if (res.changed) {
      const fx = 114 + this.state.selectedFryerId * 118;
      this.particles = spawnBurstParticles(this.particles, {
        x: fx,
        y: 318,
        count: 7,
        kind: 'droplet',
        colors: ['#fef08a', '#facc15', '#fb923c'],
        speedMin: 20,
        speedMax: 55,
        gravity: 130,
      });
    }
    this.emitState();
    this.render();
  }

  plateFromFryer(slotIndex: number): void {
    const res = takeFryerToTray(this.state, slotIndex);
    this.state = res.state;
    if (res.changed) {
      this.particles = spawnBurstParticles(this.particles, {
        x: 618,
        y: 325,
        count: 8,
        kind: 'sparkle',
        colors: ['#fef08a', '#fbbf24', '#ffffff'],
        speedMin: 18,
        speedMax: 50,
        gravity: 10,
      });
    }
    this.emitState();
    this.render();
  }

  discardFryer(slotIndex: number): void {
    this.state = discardFryerSlot(this.state, slotIndex);
    this.emitState();
    this.render();
  }

  clearTray(): void {
    this.state = clearServingTray(this.state);
    this.emitState();
    this.render();
  }

  toggleSauce(sauceId: SauceId): void {
    this.state = toggleTraySauce(this.state, sauceId);
    this.emitState();
    this.render();
  }

  toggleGarnish(garnishId: GarnishId): void {
    this.state = toggleTrayGarnish(this.state, garnishId);
    this.emitState();
    this.render();
  }

  serveCustomerAt(customerIndex: number): void {
    const cx = 145 + customerIndex * 215;
    const res = serveCustomer(this.state, customerIndex);
    this.state = res.state;

    if (res.evaluation && res.evaluation.earnedCoins > 0) {
      const total = res.evaluation.earnedCoins + res.evaluation.tipCoins;
      this.particles = spawnBurstParticles(this.particles, {
        x: cx,
        y: 160,
        count: res.evaluation.exactMatch ? 16 : 8,
        kind: 'coin',
        colors: ['#facc15', '#fde047', '#4ade80'],
        speedMin: 35,
        speedMax: 105,
        gravity: 100,
      });
      this.floatingTexts.push(
        createFloatingText(
          cx,
          130,
          res.evaluation.exactMatch ? `+${total}k Ngon!` : `+${total}k`,
          res.evaluation.exactMatch ? '#facc15' : '#cbd5e1',
          1.4,
        ),
      );
    } else if (res.evaluation && res.evaluation.isBurnt) {
      this.floatingTexts.push(
        createFloatingText(cx, 130, 'Cháy rồi!', '#fb7185', 1.3),
      );
    }

    saveBuffetSaveData(this.state, this.storageKey);
    this.emitState();
    this.render();
  }

  buyToppingUnlock(toppingId: ToppingId): void {
    const res = unlockTopping(this.state, toppingId);
    this.state = res.state;
    if (res.changed) saveBuffetSaveData(this.state, this.storageKey);
    this.emitState();
  }

  buyFryerSlot(): void {
    const res = buyExtraFryerSlot(this.state);
    this.state = res.state;
    if (res.changed) saveBuffetSaveData(this.state, this.storageKey);
    this.emitState();
  }

  buyFryerSpeed(): void {
    const res = upgradeFryerSpeed(this.state);
    this.state = res.state;
    if (res.changed) saveBuffetSaveData(this.state, this.storageKey);
    this.emitState();
  }

  buyDecor(decorId: DecorId): void {
    const res = buyShopDecor(this.state, decorId);
    this.state = res.state;
    if (res.changed) saveBuffetSaveData(this.state, this.storageKey);
    this.emitState();
    this.render();
  }

  proceedToNextDay(): void {
    this.state = startNextDay(this.state);
    saveBuffetSaveData(this.state, this.storageKey);
    this.emitState();
    this.render();
  }

  resetShop(): void {
    this.state = createInitialBuffetState(createDefaultBuffetSaveData());
    this.particles = [];
    this.floatingTexts = [];
    saveBuffetSaveData(this.state, this.storageKey);
    this.emitState();
    this.render();
  }

  private emitState(): void {
    this.onStateChange?.(this.state);
  }

  private clientToLogical(
    clientX: number,
    clientY: number,
  ): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return { x: clientX, y: clientY };
    }
    return {
      x: ((clientX - rect.left) / rect.width) * BUFFET_CANVAS_WIDTH,
      y: ((clientY - rect.top) / rect.height) * BUFFET_CANVAS_HEIGHT,
    };
  }

  private readonly loop = (timestamp: number) => {
    if (!this.running) {
      return;
    }

    const dt =
      this.lastTimestamp === null
        ? 0
        : Math.min(0.1, Math.max(0, (timestamp - this.lastTimestamp) / 1000));
    this.lastTimestamp = timestamp;

    if (dt > 0) {
      this.animTime += dt;
      const prevCount = this.state.customers.length;
      const prevPhase = this.state.phase;

      const sim = stepBuffetSimulation(this.state, dt, this.rng);
      this.state = sim.state;

      // Spawn subtle cooking steam & oil bubble particles on active fryers
      this.steamAccumulator += dt;
      if (this.steamAccumulator >= 0.28) {
        this.steamAccumulator = 0;
        for (const fryer of this.state.fryers) {
          if (fryer.unlocked && fryer.items.length > 0) {
            const fx = 114 + fryer.id * 118;
            const isBurnt = fryer.doneness === 'burnt';
            this.particles = spawnBurstParticles(this.particles, {
              x: fx + (this.rng() - 0.5) * 32,
              y: 292,
              count: 1,
              kind: 'smoke',
              colors: isBurnt
                ? ['#334155', '#1e293b']
                : ['rgba(254, 243, 199, 0.55)', 'rgba(226, 232, 240, 0.45)'],
              speedMin: 12,
              speedMax: 26,
              sizeMin: 3,
              sizeMax: 6,
              lifetime: 0.75,
              gravity: -18,
              baseAngle: -Math.PI / 2,
              spread: 0.5,
            });
          }
        }
      }

      this.particles = updateParticles(this.particles, dt);
      this.floatingTexts = updateFloatingTexts(this.floatingTexts, dt);

      if (sim.dayEnded || this.state.phase !== prevPhase || this.state.customers.length !== prevCount) {
        saveBuffetSaveData(this.state, this.storageKey);
        this.emitState();
      } else {
        this.uiSyncAccumulator += dt;
        if (this.uiSyncAccumulator >= 0.12) {
          this.uiSyncAccumulator = 0;
          this.emitState();
        }
      }
    }

    this.render();
    this.rafId = window.requestAnimationFrame(this.loop);
  };

  render(): void {
    const ctx = this.ctx;
    if (!ctx) {
      return;
    }

    const w = BUFFET_CANVAS_WIDTH;
    const h = BUFFET_CANVAS_HEIGHT;

    // Cozy Vietnamese night-alley gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, '#14111c');
    bgGrad.addColorStop(0.65, '#211820');
    bgGrad.addColorStop(1, '#1a151b');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    this.drawAlleyBackdrop(ctx, w);
    this.drawCustomersQueue(ctx);
    this.drawShopCounter(ctx, w);

    renderParticles(ctx, this.particles);
    renderFloatingTexts(ctx, this.floatingTexts);
    drawAmbientLighting(ctx, w, h, {
      mode: 'evening',
      animTime: this.animTime,
    });
  }

  private drawAlleyBackdrop(ctx: CanvasRenderingContext2D, w: number): void {
    // Alley brick wall & warm awning canopy evolving by shopTier
    ctx.fillStyle = '#241d26';
    ctx.fillRect(0, 56, w, 196);

    // Sidewalk plastic tables & stools if decor unlocked
    if (this.state.decorUnlocked.includes('plastic_tables')) {
      for (const tx of [48, w - 74]) {
        ctx.fillStyle = '#1d4ed8';
        ctx.fillRect(tx, 198, 34, 16);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(tx - 10, 212, 10, 10);
        ctx.fillRect(tx + 34, 212, 10, 10);
      }
    }

    // Striped cozy street-food awning
    const stripeW = 37;
    for (let x = 0; x < w; x += stripeW) {
      const even = Math.floor(x / stripeW) % 2 === 0;
      ctx.fillStyle =
        this.state.shopTier >= 3
          ? even
            ? '#b45309'
            : '#fef3c7'
          : even
            ? '#b91c1c'
            : '#fde68a';
      ctx.fillRect(x, 0, stripeW, 56);
    }

    // Warm neon sign
    if (this.state.decorUnlocked.includes('neon_sign')) {
      ctx.save();
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(w / 2 - 110, 16, 220, 32, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 14px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★ TIỆM BUFFET VIÊN ĐÊM ★', w / 2, 37);
      ctx.restore();
    }

    // Swaying lanterns along awning
    const lanternCount = this.state.decorUnlocked.includes('lanterns') ? 7 : 3;
    for (let i = 0; i < lanternCount; i += 1) {
      const lx = (w / (lanternCount + 1)) * (i + 1);
      const sway = Math.sin(this.animTime * 2.2 + i) * 3;
      const ly = 66;

      const glow = ctx.createRadialGradient(lx + sway, ly, 2, lx + sway, ly, 34);
      glow.addColorStop(0, 'rgba(251, 191, 36, 0.32)');
      glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx + sway, ly, 34, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = i % 2 === 0 ? '#ef4444' : '#f59e0b';
      ctx.beginPath();
      ctx.ellipse(lx + sway, ly, 9, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawCustomersQueue(ctx: CanvasRenderingContext2D): void {
    for (let i = 0; i < this.state.customers.length; i += 1) {
      const cust = this.state.customers[i];
      const cx = 145 + i * 215;
      const cy = 204;

      drawChibiCharacter(ctx, {
        x: cx,
        y: cy,
        facing: 'down',
        walkPhase: 0,
        isMoving: false,
        animTime: this.animTime + i,
        bodyColor: cust.shirtColor,
        hatColor:
          cust.customerKind === 'shipper'
            ? '#059669'
            : cust.customerKind === 'regular'
              ? '#f59e0b'
              : cust.hairColor,
        hairColor: cust.hairColor,
      });

      // Mood icon badge beside head
      ctx.fillStyle =
        cust.mood === 'happy'
          ? '#4ade80'
          : cust.mood === 'waiting'
            ? '#facc15'
            : '#fb7185';
      ctx.beginPath();
      ctx.arc(cx + 15, cy - 16, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Speech Bubble with Order details
      const bx = cx - 86;
      const by = 82;
      const bw = 172;
      const bh = 86;

      drawSoftShadow(ctx, cx, by + bh + 4, 70, 5, 0.28);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
      ctx.strokeStyle =
        cust.mood === 'annoyed'
          ? '#fb7185'
          : cust.isBuffetCustom
            ? '#c084fc'
            : '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 12);
      ctx.fill();
      ctx.stroke();

      // Customer name & patience bar
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 11px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(cust.customerName, bx + 10, by + 16);

      const patienceRatio = Math.max(0, cust.patience / cust.maxPatience);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(bx + 10, by + 22, bw - 20, 4);
      ctx.fillStyle =
        patienceRatio > 0.5
          ? '#4ade80'
          : patienceRatio > 0.25
            ? '#facc15'
            : '#ef4444';
      ctx.fillRect(bx + 10, by + 22, (bw - 20) * patienceRatio, 4);

      // Order text lines
      ctx.fillStyle = '#f8fafc';
      ctx.font = '600 11px Inter, sans-serif';
      const itemSummary = cust.isBuffetCustom
        ? `Buffet tự chọn (${cust.requestedTotalCount} viên)`
        : Object.entries(cust.requestedToppings)
            .map(([tid, qty]) => `${qty} ${TOPPING_CATALOG[tid as ToppingId].name}`)
            .join(' + ');
      ctx.fillText(itemSummary.slice(0, 26), bx + 10, by + 42);

      const sauceText = cust.requestedSauces
        .map((s) => SAUCE_CATALOG[s].name)
        .join(', ');
      const garnishText = cust.requestedGarnishes
        .map((g) => GARNISH_CATALOG[g].name)
        .join(', ');
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px Inter, sans-serif';
      ctx.fillText(`Sốt: ${sauceText}`, bx + 10, by + 58);
      ctx.fillText(`Kèm: ${garnishText}`, bx + 10, by + 72);
    }
  }

  private drawShopCounter(ctx: CanvasRenderingContext2D, w: number): void {
    // Warm wooden stall counter
    ctx.fillStyle = '#451a03';
    ctx.fillRect(0, 246, w, 164);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(0, 246, w, 14);

    // 4 Fryer Pot Slots on left-center of counter
    for (let i = 0; i < this.state.fryers.length; i += 1) {
      const fryer = this.state.fryers[i];
      const fx = 66 + i * 118;
      const fy = 274;
      const fw = 96;
      const fh = 88;
      const isSelected = this.state.selectedFryerId === i;

      ctx.fillStyle = fryer.unlocked ? '#1e293b' : '#0f172a';
      ctx.strokeStyle = isSelected ? '#fbbf24' : 'rgba(255,255,255,0.16)';
      ctx.lineWidth = isSelected ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.roundRect(fx, fy, fw, fh, 12);
      ctx.fill();
      ctx.stroke();

      if (!fryer.unlocked) {
        ctx.fillStyle = '#64748b';
        ctx.font = '600 11px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Chưa mở', fx + fw / 2, fy + fh / 2 + 4);
        continue;
      }

      // Simmering golden oil bath
      ctx.fillStyle =
        fryer.doneness === 'burnt' ? '#3f2e21' : '#d97706';
      ctx.beginPath();
      ctx.roundRect(fx + 8, fy + 10, fw - 16, 48, 8);
      ctx.fill();

      // Animated oil bubbles
      for (let b = 0; b < 4; b += 1) {
        const bx = fx + 18 + b * 20 + Math.sin(this.animTime * 5 + b + i) * 3;
        const by = fy + 24 + Math.cos(this.animTime * 6 + b * 2) * 8;
        ctx.fillStyle = 'rgba(254, 240, 138, 0.45)';
        ctx.beginPath();
        ctx.arc(bx, by, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Skewers inside pot
      for (let k = 0; k < fryer.items.length; k += 1) {
        const top = TOPPING_CATALOG[fryer.items[k]];
        const sx = fx + 20 + k * 18;
        const sy = fy + 34 + Math.sin(this.animTime * 4 + k) * 2;
        ctx.fillStyle =
          fryer.doneness === 'burnt' ? '#1c1917' : top.color;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(sx, sy, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Cook progress bar & label
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(fx + 10, fy + 64, fw - 20, 6);
      const barPct = Math.min(1, fryer.cookProgress);
      ctx.fillStyle =
        fryer.doneness === 'burnt'
          ? '#ef4444'
          : fryer.doneness === 'golden'
            ? '#facc15'
            : '#38bdf8';
      ctx.fillRect(fx + 10, fy + 64, (fw - 20) * barPct, 6);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 10px Inter, sans-serif';
      ctx.textAlign = 'center';
      const label =
        fryer.items.length === 0
          ? `Nồi ${i + 1}`
          : fryer.doneness === 'golden'
            ? 'Chín vàng!'
            : fryer.doneness === 'burnt'
              ? 'CHÁY!'
              : 'Đang chiên';
      ctx.fillText(label, fx + fw / 2, fy + 82);
    }

    // Serving Tray on right side of counter
    const trayX = 560;
    const trayY = 274;
    const trayW = 148;
    const trayH = 88;
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(trayX, trayY, trayW, trayH, 14);
    ctx.fill();
    ctx.stroke();

    // Ceramic white plate
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.ellipse(trayX + trayW / 2, trayY + 42, 54, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Plated skewers
    for (let i = 0; i < this.state.tray.items.length; i += 1) {
      const top = TOPPING_CATALOG[this.state.tray.items[i]];
      const px = trayX + 40 + (i % 4) * 20;
      const py = trayY + 34 + Math.floor(i / 4) * 14;
      ctx.fillStyle =
        this.state.tray.doneness === 'burnt' ? '#1c1917' : top.color;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(px, py, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Drizzled sauces & herbs on tray
    for (let s = 0; s < this.state.tray.sauces.length; s += 1) {
      ctx.strokeStyle = SAUCE_CATALOG[this.state.tray.sauces[s]].color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(trayX + 44, trayY + 48 + s * 4);
      ctx.lineTo(trayX + 104, trayY + 46 + s * 4);
      ctx.stroke();
    }
    for (let g = 0; g < this.state.tray.garnishes.length; g += 1) {
      ctx.fillStyle = GARNISH_CATALOG[this.state.tray.garnishes[g]].color;
      ctx.beginPath();
      ctx.arc(trayX + 52 + g * 18, trayY + 52, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#fde68a';
    ctx.font = '600 10px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      this.state.tray.items.length > 0
        ? `Đĩa (${this.state.tray.items.length} viên)`
        : 'Đĩa phục vụ',
      trayX + trayW / 2,
      trayY + 80,
    );
  }
}
