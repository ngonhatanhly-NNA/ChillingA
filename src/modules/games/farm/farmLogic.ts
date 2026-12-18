import {
  readFromStorage,
  writeToStorage,
} from '../../../shared/storage/localStorage';
import {
  advanceStoryQuest,
  computeFarmerLevel,
  createInitialStoryProgress,
} from './farmStory';
import type {
  BuildingDefinition,
  BuildingType,
  CropDefinition,
  CropType,
  DailyOrder,
  FarmActionOutcome,
  FarmPlot,
  FarmState,
  FarmTool,
  PlotObstacle,
  PlotStage,
  StoryProgress,
  WeatherType,
} from './farmTypes';

export const FARM_STORAGE_KEY = 'chillinga:game_farm:v1';
export const DEFAULT_FARM_COLS = 5;
export const DEFAULT_FARM_ROWS = 4;
export const MAX_FARM_ROWS = 6;
export const STARTING_COINS = 40;
export const WATER_MOISTURE_DURATION_SECONDS = 18;
export const LARGE_WATERING_CAN_COST = 45;
export const EXPAND_ROW_BASE_COST = 55;
export const WEATHER_CYCLE_SECONDS = 26;
export const SPRINKLER_PULSE_INTERVAL = 3;

export const CROP_CATALOG: Record<CropType, CropDefinition> = {
  carrot: {
    id: 'carrot',
    name: 'Cà rốt',
    seedCost: 5,
    harvestValue: 12,
    growthSeconds: 6,
    primaryColor: '#fb923c',
    accentColor: '#4ade80',
  },
  strawberry: {
    id: 'strawberry',
    name: 'Dâu tây',
    seedCost: 10,
    harvestValue: 22,
    growthSeconds: 10,
    primaryColor: '#fb7185',
    accentColor: '#34d399',
  },
  sunflower: {
    id: 'sunflower',
    name: 'Hướng dương',
    seedCost: 15,
    harvestValue: 34,
    growthSeconds: 14,
    primaryColor: '#facc15',
    accentColor: '#a16207',
  },
  tomato: {
    id: 'tomato',
    name: 'Cà chua',
    seedCost: 18,
    harvestValue: 42,
    growthSeconds: 16,
    primaryColor: '#ef4444',
    accentColor: '#22c55e',
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Bí ngô',
    seedCost: 24,
    harvestValue: 56,
    growthSeconds: 20,
    primaryColor: '#f97316',
    accentColor: '#16a34a',
  },
  glow_mushroom: {
    id: 'glow_mushroom',
    name: 'Nấm phát sáng',
    seedCost: 30,
    harvestValue: 75,
    growthSeconds: 24,
    primaryColor: '#38bdf8',
    accentColor: '#c084fc',
  },
};

export const CROP_ORDER: CropType[] = [
  'carrot',
  'strawberry',
  'sunflower',
  'tomato',
  'pumpkin',
  'glow_mushroom',
];

export const BUILDING_CATALOG: Record<BuildingType, BuildingDefinition> = {
  stone_path: {
    id: 'stone_path',
    name: 'Đường đá',
    description: 'Lát lối đi đá cuội trang trí sân vườn.',
    cost: 8,
    unlockChapter: 1,
    category: 'decor',
  },
  fence: {
    id: 'fence',
    name: 'Hàng rào gỗ',
    description: 'Rào gỗ ấm áp phân chia khu đất.',
    cost: 10,
    unlockChapter: 1,
    category: 'decor',
  },
  lantern: {
    id: 'lantern',
    name: 'Đèn lồng vườn',
    description: 'Thắp ánh sáng vàng ấm lung linh quanh vườn.',
    cost: 15,
    unlockChapter: 1,
    category: 'decor',
  },
  sprinkler: {
    id: 'sprinkler',
    name: 'Vòi phun nước',
    description: 'Tự động tưới ẩm 8 ô xung quanh mỗi 3 giây.',
    cost: 35,
    unlockChapter: 1,
    category: 'automation',
  },
  coop: {
    id: 'coop',
    name: 'Chuồng gà',
    description: 'Cứ 9s đẻ 1 Trứng gà tươi (bán +28 xu).',
    cost: 55,
    unlockChapter: 2,
    category: 'livestock',
    productionSeconds: 9,
    produceName: 'Trứng gà',
    produceValue: 28,
    maxStored: 3,
  },
  storage: {
    id: 'storage',
    name: 'Kho chứa',
    description: 'Tăng +20% giá bán nông sản & trứng/len (tối đa +60%).',
    cost: 65,
    unlockChapter: 2,
    category: 'economy',
  },
  barn: {
    id: 'barn',
    name: 'Chuồng cừu',
    description: 'Cứ 12s tạo 1 Cuộn len cừu cao cấp (bán +55 xu).',
    cost: 95,
    unlockChapter: 3,
    category: 'livestock',
    productionSeconds: 12,
    produceName: 'Len cừu',
    produceValue: 55,
    maxStored: 3,
  },
};

export const BUILDING_ORDER: BuildingType[] = [
  'sprinkler',
  'coop',
  'barn',
  'storage',
  'lantern',
  'stone_path',
  'fence',
];

function createEmptyInventory(): Record<CropType, number> {
  return {
    carrot: 0,
    strawberry: 0,
    sunflower: 0,
    tomato: 0,
    pumpkin: 0,
    glow_mushroom: 0,
  };
}

function createInitialPlots(cols: number, rows: number): FarmPlot[] {
  const plots: FarmPlot[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const index = row * cols + col;
      // Last initial row (row 3) starts overgrown with rocks/weeds to clear & restore
      let obstacle: PlotObstacle | null = null;
      if (row === DEFAULT_FARM_ROWS - 1) {
        obstacle = col % 2 === 0 ? 'rock' : 'weed';
      }
      plots.push({
        index,
        row,
        col,
        obstacle,
        tilled: row < 2,
        building: null,
        crop: null,
        stage: 'empty',
        growthProgress: 0,
        moisture: 0,
      });
    }
  }
  return plots;
}

export function generateDailyOrder(
  rng: () => number = Math.random,
  orderSequence: number = 1,
): DailyOrder {
  const availablePool = CROP_ORDER.slice(
    0,
    Math.min(CROP_ORDER.length, 3 + orderSequence),
  );
  const idx = Math.min(
    availablePool.length - 1,
    Math.floor(rng() * availablePool.length),
  );
  const crop = availablePool[idx];
  const requiredCount = crop === 'carrot' || crop === 'strawberry' ? 3 : 2;
  const cropDef = CROP_CATALOG[crop];
  const bonusCoins = Math.round(cropDef.harvestValue * requiredCount * 0.65) + 15;

  return {
    id: `order_${orderSequence}_${crop}`,
    crop,
    requiredCount,
    progressCount: 0,
    bonusCoins,
  };
}

/**
 * Create a fresh Cozy Farm state with story progression, starter soil, and wild plots to restore.
 */
export function createInitialFarmState(
  cols: number = DEFAULT_FARM_COLS,
  rows: number = DEFAULT_FARM_ROWS,
  rng: () => number = Math.random,
): FarmState {
  return {
    cols,
    rows,
    plots: createInitialPlots(cols, rows),
    coins: STARTING_COINS,
    selectedTool: 'smart',
    selectedSeed: 'carrot',
    selectedBuilding: 'lantern',
    wateringTier: 1,
    weather: 'sunny',
    weatherTimer: WEATHER_CYCLE_SECONDS,
    sprinklerTimer: SPRINKLER_PULSE_INTERVAL,
    dailyOrder: generateDailyOrder(rng, 1),
    ordersCompleted: 0,
    story: createInitialStoryProgress(),
    animalInventory: {
      egg: 0,
      wool: 0,
    },
    inventory: createEmptyInventory(),
    totalHarvested: 0,
    elapsedTime: 0,
    lastSavedAt: new Date().toISOString(),
  };
}

export function computeStageFromProgress(progress: number): PlotStage {
  if (progress >= 1) {
    return 'mature';
  }
  if (progress >= 0.5) {
    return 'growing';
  }
  if (progress >= 0.22) {
    return 'sprout';
  }
  return 'planted';
}

function isAnyCropActive(plots: readonly FarmPlot[]): boolean {
  return plots.some((plot) => plot.crop !== null);
}

export function getStorageSellMultiplier(state: FarmState): number {
  const storageCount = state.plots.filter(
    (plot) => plot.building?.type === 'storage',
  ).length;
  return 1 + Math.min(3, storageCount) * 0.2;
}

export function getLandExpansionCost(currentRows: number): number | null {
  if (currentRows >= MAX_FARM_ROWS) {
    return null;
  }
  return EXPAND_ROW_BASE_COST + (currentRows - DEFAULT_FARM_ROWS) * 35;
}

function awardXpAndQuest(
  state: FarmState,
  baseExp: number,
  questEvent: Parameters<typeof advanceStoryQuest>[1],
): { story: StoryProgress; questBonusCoins: number } {
  const nextExp = state.story.exp + baseExp;
  const withBaseXp: StoryProgress = {
    ...state.story,
    exp: nextExp,
    level: computeFarmerLevel(nextExp),
  };
  const questOutcome = advanceStoryQuest(withBaseXp, questEvent);
  return {
    story: questOutcome.story,
    questBonusCoins: questOutcome.rewardCoins,
  };
}

/**
 * Clear a wild rock or weed obstacle from a plot, granting +2 xu and +5 EXP.
 */
export function clearPlotObstacle(
  state: FarmState,
  plotIndex: number,
): FarmActionOutcome {
  const plot = state.plots[plotIndex];
  if (!plot) {
    return { state, changed: false, message: 'Ô đất không hợp lệ.' };
  }
  if (!plot.obstacle) {
    return { state, changed: false, message: 'Ô đất này đã được dọn sạch.' };
  }

  const wasRock = plot.obstacle === 'rock';
  const nextPlots = state.plots.map((item, idx) =>
    idx === plotIndex ? { ...item, obstacle: null, tilled: false } : item,
  );

  const { story, questBonusCoins } = awardXpAndQuest(state, 5, {
    kind: 'clear_obstacle',
  });
  const totalCoins = 2 + questBonusCoins;

  return {
    state: {
      ...state,
      coins: state.coins + totalCoins,
      story,
      plots: nextPlots,
    },
    changed: true,
    actionPerformed: 'clear',
    earnedCoins: totalCoins,
    affectedIndices: [plotIndex],
    message: wasRock
      ? `Đã đập sạch đá tảng (+${totalCoins} xu · +5 EXP)!`
      : `Đã nhổ sạch cỏ dại (+${totalCoins} xu · +5 EXP)!`,
  };
}

/**
 * Till bare soil using the hoe so it is ready for planting.
 */
export function tillPlot(
  state: FarmState,
  plotIndex: number,
): FarmActionOutcome {
  const plot = state.plots[plotIndex];
  if (!plot) {
    return { state, changed: false, message: 'Ô đất không hợp lệ.' };
  }
  if (plot.obstacle) {
    return {
      state,
      changed: false,
      message: 'Cần dọn đá/cỏ dại trước khi xới đất.',
    };
  }
  if (plot.building) {
    return {
      state,
      changed: false,
      message: 'Ô này đang đặt công trình.',
    };
  }
  if (plot.tilled) {
    return { state, changed: false, message: 'Ô đất này đã được xới rồi.' };
  }

  const nextPlots = state.plots.map((item, idx) =>
    idx === plotIndex ? { ...item, tilled: true } : item,
  );

  return {
    state: {
      ...state,
      plots: nextPlots,
    },
    changed: true,
    actionPerformed: 'till',
    affectedIndices: [plotIndex],
    message: 'Đã xới tơi đất! Sẵn sàng gieo hạt.',
  };
}

/**
 * Plant a seed on a clear plot (automatically tilling if bare) when the player has enough coins.
 */
export function plantPlot(
  state: FarmState,
  plotIndex: number,
  cropType: CropType = state.selectedSeed,
): FarmActionOutcome {
  const plot = state.plots[plotIndex];
  if (!plot) {
    return { state, changed: false, message: 'Ô đất không hợp lệ.' };
  }
  if (plot.obstacle) {
    return {
      state,
      changed: false,
      message: 'Hãy dọn đá/cỏ dại trên ô đất này trước!',
    };
  }
  if (plot.building) {
    return {
      state,
      changed: false,
      message: 'Ô này đang có công trình, không thể trồng cây.',
    };
  }
  if (plot.crop !== null) {
    return { state, changed: false, message: 'Ô đất này đã có cây trồng.' };
  }

  const cropDef = CROP_CATALOG[cropType];
  if (state.coins < cropDef.seedCost) {
    return {
      state,
      changed: false,
      message: `Cần ${cropDef.seedCost} xu để mua hạt ${cropDef.name}.`,
    };
  }

  const nextPlots = state.plots.map((item, idx) =>
    idx === plotIndex
      ? {
          ...item,
          tilled: true,
          crop: cropType,
          stage: 'planted' as PlotStage,
          growthProgress: 0,
          moisture: state.weather === 'rainy' ? 1 : item.moisture,
        }
      : item,
  );

  return {
    state: {
      ...state,
      coins: state.coins - cropDef.seedCost,
      plots: nextPlots,
    },
    changed: true,
    actionPerformed: 'plant',
    affectedIndices: [plotIndex],
    message: `Đã gieo ${cropDef.name} (-${cropDef.seedCost} xu).`,
  };
}

/**
 * Water plot(s). With Tier 2 Large Watering Can, waters up to 3 horizontally adjacent plots on the same row.
 */
export function waterPlot(
  state: FarmState,
  plotIndex: number,
): FarmActionOutcome {
  const plot = state.plots[plotIndex];
  if (!plot) {
    return { state, changed: false, message: 'Ô đất không hợp lệ.' };
  }
  if (plot.obstacle || plot.building) {
    return {
      state,
      changed: false,
      message: 'Không thể tưới lên đá/cỏ hoặc công trình.',
    };
  }

  const targetIndices =
    state.wateringTier >= 2
      ? [plotIndex - 1, plotIndex, plotIndex + 1].filter((idx) => {
          const candidate = state.plots[idx];
          return (
            candidate !== undefined &&
            candidate.row === plot.row &&
            !candidate.obstacle &&
            !candidate.building
          );
        })
      : [plotIndex];

  const needsWater = targetIndices.filter(
    (idx) => state.plots[idx].moisture < 0.99,
  );

  if (needsWater.length === 0) {
    return { state, changed: false, message: 'Ô đất này đã đủ ẩm rồi.' };
  }

  const waterSet = new Set(needsWater);
  const nextPlots = state.plots.map((item, idx) =>
    waterSet.has(idx) ? { ...item, moisture: 1 } : item,
  );

  const msg =
    needsWater.length > 1
      ? `Bình tưới lớn đã làm ẩm ${needsWater.length} ô đất cùng lúc!`
      : plot.crop === null
        ? 'Đã tưới ẩm ô đất.'
        : `Đã tưới nước cho ${CROP_CATALOG[plot.crop].name}.`;

  return {
    state: {
      ...state,
      plots: nextPlots,
    },
    changed: true,
    actionPerformed: 'water',
    affectedIndices: needsWater,
    message: msg,
  };
}

/**
 * Harvest a mature crop from a plot, applying Storage bonus, Daily Order bonus, and Story Quest progress.
 */
export function harvestPlot(
  state: FarmState,
  plotIndex: number,
  rng: () => number = Math.random,
): FarmActionOutcome {
  const plot = state.plots[plotIndex];
  if (!plot) {
    return { state, changed: false, message: 'Ô đất không hợp lệ.' };
  }
  if (!plot.crop || plot.stage !== 'mature') {
    return {
      state,
      changed: false,
      message: plot.crop
        ? 'Cây chưa chín, hãy tưới nước và chờ thêm.'
        : 'Ô đất đang trống.',
    };
  }

  const cropId = plot.crop;
  const cropDef = CROP_CATALOG[cropId];
  const sellMultiplier = getStorageSellMultiplier(state);
  const cropIncome = Math.round(cropDef.harvestValue * sellMultiplier);

  const nextPlots = state.plots.map((item, idx) =>
    idx === plotIndex
      ? {
          ...item,
          crop: null,
          stage: 'empty' as PlotStage,
          growthProgress: 0,
          moisture:
            state.weather === 'rainy'
              ? 1
              : Math.max(0, Number((item.moisture * 0.4).toFixed(2))),
        }
      : item,
  );

  let nextOrder = state.dailyOrder;
  let nextOrdersCompleted = state.ordersCompleted;
  let orderBonusEarned = 0;

  if (nextOrder.crop === cropId) {
    const nextProgress = nextOrder.progressCount + 1;
    if (nextProgress >= nextOrder.requiredCount) {
      orderBonusEarned = nextOrder.bonusCoins;
      nextOrdersCompleted += 1;
      nextOrder = generateDailyOrder(rng, nextOrdersCompleted + 1);
    } else {
      nextOrder = {
        ...nextOrder,
        progressCount: nextProgress,
      };
    }
  }

  const { story, questBonusCoins } = awardXpAndQuest(state, 8, {
    kind: 'harvest_crop',
    crop: cropId,
  });

  const totalEarned = cropIncome + orderBonusEarned + questBonusCoins;
  const message =
    questBonusCoins > 0
      ? `Hoàn thành nhiệm vụ! Thu ${cropDef.name} (+${cropIncome} xu) & thưởng +${questBonusCoins} xu!`
      : orderBonusEarned > 0
        ? `Hoàn thành đơn nhanh! Thu ${cropDef.name} (+${cropIncome} xu) & thưởng +${orderBonusEarned} xu!`
        : `Thu hoạch ${cropDef.name} (+${cropIncome} xu)!`;

  return {
    state: {
      ...state,
      coins: state.coins + totalEarned,
      totalHarvested: state.totalHarvested + 1,
      ordersCompleted: nextOrdersCompleted,
      dailyOrder: nextOrder,
      story,
      inventory: {
        ...state.inventory,
        [cropId]: (state.inventory[cropId] ?? 0) + 1,
      },
      plots: nextPlots,
    },
    changed: true,
    actionPerformed: 'harvest',
    earnedCoins: totalEarned,
    orderBonusEarned,
    harvestedCrop: cropId,
    affectedIndices: [plotIndex],
    message,
  };
}

/**
 * Water the 8 plots surrounding a sprinkler at plotIndex.
 */
function applySprinklerAura(
  plots: FarmPlot[],
  sprinklerIndex: number,
  cols: number,
): number[] {
  const center = plots[sprinklerIndex];
  if (!center) {
    return [];
  }
  const watered: number[] = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const r = center.row + dr;
      const c = center.col + dc;
      if (r < 0 || c < 0 || c >= cols) continue;
      const idx = r * cols + c;
      const target = plots[idx];
      if (target && !target.obstacle && !target.building && target.moisture < 1) {
        plots[idx] = { ...target, moisture: 1 };
        watered.push(idx);
      }
    }
  }
  return watered;
}

/**
 * Purchase and place a building or decoration onto a clean empty plot.
 */
export function placeBuilding(
  state: FarmState,
  plotIndex: number,
  buildingType: BuildingType = state.selectedBuilding,
): FarmActionOutcome {
  const plot = state.plots[plotIndex];
  if (!plot) {
    return { state, changed: false, message: 'Ô đất không hợp lệ.' };
  }

  const def = BUILDING_CATALOG[buildingType];
  if (state.story.chapter < def.unlockChapter) {
    return {
      state,
      changed: false,
      message: `${def.name} mở khóa ở Chương ${def.unlockChapter}. Hãy hoàn thành nhiệm vụ hiện tại!`,
    };
  }
  if (plot.obstacle) {
    return {
      state,
      changed: false,
      message: 'Cần dọn đá/cỏ hoang trên ô đất này trước khi xây.',
    };
  }
  if (plot.building) {
    return {
      state,
      changed: false,
      message: 'Ô này đã có công trình rồi.',
    };
  }
  if (plot.crop !== null) {
    return {
      state,
      changed: false,
      message: 'Ô đang trồng cây, hãy thu hoạch trước khi xây công trình.',
    };
  }
  if (state.coins < def.cost) {
    return {
      state,
      changed: false,
      message: `Cần ${def.cost} xu để xây ${def.name}.`,
    };
  }

  const nextPlots = state.plots.map((item, idx) =>
    idx === plotIndex
      ? {
          ...item,
          tilled: false,
          moisture: 0,
          building: {
            type: buildingType,
            cycleTimer: 0,
            readyCount: 0,
            sprayPulse: buildingType === 'sprinkler' ? 1 : 0,
          },
        }
      : item,
  );

  let affected = [plotIndex];
  if (buildingType === 'sprinkler') {
    const sprinkled = applySprinklerAura(nextPlots, plotIndex, state.cols);
    affected = [plotIndex, ...sprinkled];
  }

  const { story, questBonusCoins } = awardXpAndQuest(state, 12, {
    kind: 'build_type',
    building: buildingType,
  });

  return {
    state: {
      ...state,
      coins: state.coins - def.cost + questBonusCoins,
      story,
      plots: nextPlots,
    },
    changed: true,
    actionPerformed: 'build',
    earnedCoins: questBonusCoins > 0 ? questBonusCoins : undefined,
    affectedIndices: affected,
    message:
      questBonusCoins > 0
        ? `Đã xây ${def.name} (-${def.cost} xu) & thưởng nhiệm vụ +${questBonusCoins} xu!`
        : `Đã xây ${def.name} (-${def.cost} xu)!`,
  };
}

/**
 * Collect ready eggs/wool from a Coop or Sheep Barn.
 */
export function collectBuildingProduce(
  state: FarmState,
  plotIndex: number,
): FarmActionOutcome {
  const plot = state.plots[plotIndex];
  if (!plot || !plot.building) {
    return { state, changed: false, message: 'Không có công trình ở ô này.' };
  }

  const def = BUILDING_CATALOG[plot.building.type];
  if (def.category !== 'livestock' || !def.produceValue || !def.produceName) {
    return {
      state,
      changed: false,
      message: `${def.name}: ${def.description}`,
    };
  }

  if (plot.building.readyCount <= 0) {
    return {
      state,
      changed: false,
      message: `${def.name} đang sản xuất ${def.produceName}, chờ thêm chút nhé!`,
    };
  }

  const collected = plot.building.readyCount;
  const multiplier = getStorageSellMultiplier(state);
  const saleCoins = Math.round(collected * def.produceValue * multiplier);

  const nextPlots = state.plots.map((item, idx) =>
    idx === plotIndex && item.building
      ? {
          ...item,
          building: { ...item.building, readyCount: 0 },
        }
      : item,
  );

  const { story, questBonusCoins } = awardXpAndQuest(state, 10 * collected, {
    kind: 'collect_produce',
    amount: collected,
  });

  const isEgg = plot.building.type === 'coop';
  const totalEarned = saleCoins + questBonusCoins;

  return {
    state: {
      ...state,
      coins: state.coins + totalEarned,
      story,
      animalInventory: {
        ...state.animalInventory,
        egg: state.animalInventory.egg + (isEgg ? collected : 0),
        wool: state.animalInventory.wool + (isEgg ? 0 : collected),
      },
      plots: nextPlots,
    },
    changed: true,
    actionPerformed: 'collect',
    earnedCoins: totalEarned,
    affectedIndices: [plotIndex],
    message: `Thu hoạch ${collected} ${def.produceName} (+${totalEarned} xu)!`,
  };
}

/**
 * Demolish a placed building and refund 50% of its build cost.
 */
export function demolishBuilding(
  state: FarmState,
  plotIndex: number,
): FarmActionOutcome {
  const plot = state.plots[plotIndex];
  if (!plot || !plot.building) {
    return { state, changed: false, message: 'Ô này không có công trình để tháo dỡ.' };
  }

  const def = BUILDING_CATALOG[plot.building.type];
  const refund = Math.floor(def.cost * 0.5);

  const nextPlots = state.plots.map((item, idx) =>
    idx === plotIndex ? { ...item, building: null } : item,
  );

  return {
    state: {
      ...state,
      coins: state.coins + refund,
      plots: nextPlots,
    },
    changed: true,
    actionPerformed: 'demolish',
    earnedCoins: refund,
    affectedIndices: [plotIndex],
    message: `Đã tháo dỡ ${def.name} (hoàn +${refund} xu).`,
  };
}

/**
 * Smart Click automatically picks the best action for a plot:
 * Collect Produce -> Clear Rock/Weed -> Till Soil -> Plant Seed -> Harvest Mature -> Water Dry.
 */
export function applySmartClickToPlot(
  state: FarmState,
  plotIndex: number,
  rng: () => number = Math.random,
): FarmActionOutcome {
  const plot = state.plots[plotIndex];
  if (!plot) {
    return { state, changed: false, message: 'Ô đất không hợp lệ.' };
  }

  if (plot.building) {
    return collectBuildingProduce(state, plotIndex);
  }
  if (plot.obstacle) {
    return clearPlotObstacle(state, plotIndex);
  }
  if (!plot.tilled) {
    return tillPlot(state, plotIndex);
  }
  if (plot.crop === null) {
    return plantPlot(state, plotIndex, state.selectedSeed);
  }
  if (plot.stage === 'mature') {
    return harvestPlot(state, plotIndex, rng);
  }
  if (plot.moisture < 0.99) {
    return waterPlot(state, plotIndex);
  }

  const cropName = CROP_CATALOG[plot.crop].name;
  const pct = Math.round(plot.growthProgress * 100);
  return {
    state,
    changed: false,
    message: `${cropName} đã đủ ẩm (${pct}%), chờ thêm chút để thu hoạch!`,
  };
}

/**
 * Apply the currently selected tool to a plot; also prevents coin soft-lock.
 */
export function applyToolToPlot(
  state: FarmState,
  plotIndex: number,
  rng: () => number = Math.random,
): FarmActionOutcome {
  let outcome: FarmActionOutcome;

  if (state.selectedTool === 'smart') {
    outcome = applySmartClickToPlot(state, plotIndex, rng);
  } else if (state.selectedTool === 'till') {
    outcome = tillPlot(state, plotIndex);
  } else if (state.selectedTool === 'plant') {
    outcome = plantPlot(state, plotIndex, state.selectedSeed);
  } else if (state.selectedTool === 'water') {
    outcome = waterPlot(state, plotIndex);
  } else if (state.selectedTool === 'harvest') {
    outcome = harvestPlot(state, plotIndex, rng);
  } else if (state.selectedTool === 'build') {
    outcome = placeBuilding(state, plotIndex, state.selectedBuilding);
  } else {
    outcome = demolishBuilding(state, plotIndex);
  }

  return ensureNoSoftLock(outcome);
}

function ensureNoSoftLock(outcome: FarmActionOutcome): FarmActionOutcome {
  const minSeedCost = CROP_CATALOG.carrot.seedCost;
  const hasReadyProduce = outcome.state.plots.some(
    (p) => (p.building?.readyCount ?? 0) > 0,
  );
  if (
    outcome.state.coins < minSeedCost &&
    !isAnyCropActive(outcome.state.plots) &&
    !hasReadyProduce
  ) {
    return {
      ...outcome,
      state: {
        ...outcome.state,
        coins: outcome.state.coins + minSeedCost * 2,
      },
      message: `${outcome.message} (Hội nông dân tặng thêm ${minSeedCost * 2} xu khởi nghiệp!)`,
    };
  }
  return outcome;
}

/**
 * Return a crisp 1-line hover hint for any plot tile.
 */
export function getPlotHoverHint(
  state: FarmState,
  plotIndex: number | null,
): string | null {
  if (plotIndex === null) {
    return null;
  }
  const plot = state.plots[plotIndex];
  if (!plot) {
    return null;
  }

  if (state.selectedTool === 'build') {
    const def = BUILDING_CATALOG[state.selectedBuilding];
    if (plot.obstacle) {
      return `Ô đang có ${plot.obstacle === 'rock' ? 'đá' : 'cỏ dại'} — hãy dọn sạch trước khi xây ${def.name}.`;
    }
    if (plot.building || plot.crop) {
      return `Ô này đã có vật thể — chọn ô đất trống để xây ${def.name} (${def.cost} xu).`;
    }
    return `Click để xây ${def.name} (-${def.cost} xu): ${def.description}`;
  }

  if (plot.building) {
    const def = BUILDING_CATALOG[plot.building.type];
    if (def.category === 'livestock') {
      if (plot.building.readyCount > 0) {
        return `${def.name}: Có ${plot.building.readyCount} ${def.produceName} sẵn sàng — Click để thu bán!`;
      }
      const pct = Math.min(
        99,
        Math.round(
          (plot.building.cycleTimer / (def.productionSeconds ?? 10)) * 100,
        ),
      );
      return `${def.name}: Đang tạo ${def.produceName} (${pct}%).`;
    }
    return `${def.name} — ${def.description}`;
  }

  if (plot.obstacle === 'rock') {
    return 'Đá tảng che đất — Click để đập đá nhận +2 xu & +5 EXP!';
  }
  if (plot.obstacle === 'weed') {
    return 'Cỏ dại mọc hoang — Click để dọn cỏ nhận +2 xu & +5 EXP!';
  }
  if (!plot.tilled) {
    return 'Đất chưa xới — Smart Click hoặc dùng Cuốc để xới đất.';
  }
  if (!plot.crop) {
    const seed = CROP_CATALOG[state.selectedSeed];
    return `Đất sạch đã xới — Click để gieo ${seed.name} (${seed.seedCost} xu).`;
  }
  const crop = CROP_CATALOG[plot.crop];
  if (plot.stage === 'mature') {
    return `${crop.name} đã chín lấp lánh! Click để thu hoạch (+${crop.harvestValue} xu).`;
  }
  const pct = Math.round(plot.growthProgress * 100);
  return plot.moisture > 0
    ? `${crop.name} đang lớn (${pct}%) — Đất đủ ẩm.`
    : `${crop.name} đang khát nước (${pct}%) — Hãy tưới nước để cây lớn!`;
}

export function buyLargeWateringCan(state: FarmState): FarmActionOutcome {
  if (state.wateringTier >= 2) {
    return {
      state,
      changed: false,
      message: 'Bạn đã sở hữu Bình tưới lớn (tưới 3 ô).',
    };
  }
  if (state.coins < LARGE_WATERING_CAN_COST) {
    return {
      state,
      changed: false,
      message: `Cần ${LARGE_WATERING_CAN_COST} xu để nâng cấp Bình tưới lớn.`,
    };
  }
  return {
    state: {
      ...state,
      coins: state.coins - LARGE_WATERING_CAN_COST,
      wateringTier: 2,
    },
    changed: true,
    message: `Đã mua Bình tưới lớn (-${LARGE_WATERING_CAN_COST} xu)! Tưới nước giờ phủ 3 ô liền kề.`,
  };
}

export function expandFarmLand(state: FarmState): FarmActionOutcome {
  const cost = getLandExpansionCost(state.rows);
  if (cost === null) {
    return {
      state,
      changed: false,
      message: 'Nông trại đã đạt diện tích tối đa!',
    };
  }
  if (state.coins < cost) {
    return {
      state,
      changed: false,
      message: `Cần ${cost} xu để mở rộng thêm 1 hàng đất (${state.cols} ô).`,
    };
  }

  const newRow = state.rows;
  const addedPlots: FarmPlot[] = [];
  for (let col = 0; col < state.cols; col += 1) {
    addedPlots.push({
      index: newRow * state.cols + col,
      row: newRow,
      col,
      obstacle: null,
      tilled: false,
      building: null,
      crop: null,
      stage: 'empty',
      growthProgress: 0,
      moisture: state.weather === 'rainy' ? 1 : 0,
    });
  }

  const { story, questBonusCoins } = awardXpAndQuest(state, 15, {
    kind: 'expand_land',
  });

  return {
    state: {
      ...state,
      coins: state.coins - cost + questBonusCoins,
      rows: state.rows + 1,
      story,
      plots: [...state.plots, ...addedPlots],
    },
    changed: true,
    message: `Đã mở rộng thêm ${state.cols} ô đất mới (-${cost} xu)!`,
  };
}

export function waterAllCrops(state: FarmState): FarmActionOutcome {
  let wateredCount = 0;
  const nextPlots = state.plots.map((plot) => {
    if (
      !plot.obstacle &&
      !plot.building &&
      plot.crop !== null &&
      plot.stage !== 'mature' &&
      plot.moisture < 0.99
    ) {
      wateredCount += 1;
      return { ...plot, moisture: 1 };
    }
    return plot;
  });

  if (wateredCount === 0) {
    return {
      state,
      changed: false,
      message: 'Không có cây đang lớn nào cần tưới thêm nước.',
    };
  }

  return {
    state: {
      ...state,
      plots: nextPlots,
    },
    changed: true,
    message: `Đã tưới nước cho ${wateredCount} ô cây trồng.`,
  };
}

export function harvestAllMature(
  state: FarmState,
  rng: () => number = Math.random,
): FarmActionOutcome {
  let current = state;
  let totalCoins = 0;
  let totalBonus = 0;
  let count = 0;

  for (let i = 0; i < current.plots.length; i += 1) {
    if (current.plots[i].stage === 'mature') {
      const result = harvestPlot(current, i, rng);
      if (result.changed) {
        current = result.state;
        totalCoins += result.earnedCoins ?? 0;
        totalBonus += result.orderBonusEarned ?? 0;
        count += 1;
      }
    }
  }

  if (count === 0) {
    return {
      state,
      changed: false,
      message: 'Chưa có cây nào chín để thu hoạch.',
    };
  }

  const msg =
    totalBonus > 0
      ? `Thu hoạch ${count} cây (+${totalCoins} xu, gồm +${totalBonus} xu thưởng đơn)!`
      : `Thu hoạch ${count} cây (+${totalCoins} xu)!`;

  return {
    state: current,
    changed: true,
    earnedCoins: totalCoins,
    orderBonusEarned: totalBonus,
    message: msg,
  };
}

export function setFarmWeather(
  state: FarmState,
  weather: WeatherType,
): FarmState {
  const nextPlots =
    weather === 'rainy'
      ? state.plots.map((plot) =>
          !plot.obstacle && !plot.building ? { ...plot, moisture: 1 } : plot,
        )
      : state.plots;

  return {
    ...state,
    weather,
    weatherTimer: WEATHER_CYCLE_SECONDS,
    plots: nextPlots,
  };
}

export function dismissStoryModal(state: FarmState): FarmState {
  return {
    ...state,
    story: {
      ...state.story,
      hasSeenIntro: true,
      pendingModal: null,
    },
  };
}

/**
 * Advance farm simulation: weather cycle, automated sprinklers, animal production, and crop growth.
 */
export function stepFarmSimulation(
  state: FarmState,
  deltaSeconds: number,
  rng: () => number = Math.random,
): FarmState {
  if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) {
    return state;
  }

  let nextWeather = state.weather;
  let nextWeatherTimer = state.weatherTimer - deltaSeconds;
  if (nextWeatherTimer <= 0) {
    nextWeather = rng() < 0.38 ? 'rainy' : 'sunny';
    nextWeatherTimer = WEATHER_CYCLE_SECONDS;
  }

  let nextSprinklerTimer = state.sprinklerTimer - deltaSeconds;
  const triggerSprinklers = nextSprinklerTimer <= 0;
  if (triggerSprinklers) {
    nextSprinklerTimer = SPRINKLER_PULSE_INTERVAL;
  }

  const isRaining = nextWeather === 'rainy';
  let anyPlotChanged = false;

  const workingPlots = state.plots.map((plot) => {
    if (plot.building) {
      const def = BUILDING_CATALOG[plot.building.type];
      let nextBuilding = plot.building;
      let buildingChanged = false;

      if (
        def.category === 'livestock' &&
        def.productionSeconds &&
        def.maxStored &&
        plot.building.readyCount < def.maxStored
      ) {
        let timer = plot.building.cycleTimer + deltaSeconds;
        let ready = plot.building.readyCount;
        while (timer >= def.productionSeconds && ready < def.maxStored) {
          timer -= def.productionSeconds;
          ready += 1;
        }
        nextBuilding = {
          ...nextBuilding,
          cycleTimer: ready >= def.maxStored ? 0 : timer,
          readyCount: ready,
        };
        buildingChanged = true;
      }

      if (plot.building.type === 'sprinkler') {
        const pulse = triggerSprinklers
          ? 1
          : Math.max(0, plot.building.sprayPulse - deltaSeconds * 1.4);
        if (pulse !== plot.building.sprayPulse) {
          nextBuilding = { ...nextBuilding, sprayPulse: pulse };
          buildingChanged = true;
        }
      }

      if (buildingChanged) {
        anyPlotChanged = true;
        return { ...plot, building: nextBuilding };
      }
      return plot;
    }

    if (plot.obstacle) {
      return plot;
    }

    const startMoisture = isRaining ? 1 : plot.moisture;
    if (
      startMoisture <= 0 &&
      (plot.crop === null || plot.stage === 'mature') &&
      plot.moisture === startMoisture
    ) {
      return plot;
    }

    let nextMoisture = startMoisture;
    let nextProgress = plot.growthProgress;
    let nextStage = plot.stage;

    if (plot.crop !== null && plot.stage !== 'mature' && startMoisture > 0) {
      const cropDef = CROP_CATALOG[plot.crop];
      const hydratedSeconds = isRaining
        ? deltaSeconds
        : Math.min(deltaSeconds, startMoisture * WATER_MOISTURE_DURATION_SECONDS);
      const progressDelta = hydratedSeconds / cropDef.growthSeconds;
      nextProgress = Math.min(1, plot.growthProgress + progressDelta);
      nextStage = computeStageFromProgress(nextProgress);
    }

    if (!isRaining && startMoisture > 0) {
      nextMoisture = Math.max(
        0,
        startMoisture - deltaSeconds / WATER_MOISTURE_DURATION_SECONDS,
      );
    }

    if (
      nextMoisture !== plot.moisture ||
      nextProgress !== plot.growthProgress ||
      nextStage !== plot.stage
    ) {
      anyPlotChanged = true;
      return {
        ...plot,
        moisture: nextMoisture,
        growthProgress: nextProgress,
        stage: nextStage,
      };
    }
    return plot;
  });

  // Trigger automated sprinkler watering on surrounding 8 tiles
  if (triggerSprinklers) {
    for (let i = 0; i < workingPlots.length; i += 1) {
      if (workingPlots[i].building?.type === 'sprinkler') {
        const watered = applySprinklerAura(workingPlots, i, state.cols);
        if (watered.length > 0) {
          anyPlotChanged = true;
        }
      }
    }
  }

  return {
    ...state,
    weather: nextWeather,
    weatherTimer: nextWeatherTimer,
    sprinklerTimer: nextSprinklerTimer,
    elapsedTime: state.elapsedTime + deltaSeconds,
    plots: anyPlotChanged ? workingPlots : state.plots,
  };
}

export function setSelectedTool(state: FarmState, tool: FarmTool): FarmState {
  return { ...state, selectedTool: tool };
}

export function setSelectedSeed(state: FarmState, seed: CropType): FarmState {
  return { ...state, selectedSeed: seed };
}

export function setSelectedBuilding(
  state: FarmState,
  building: BuildingType,
): FarmState {
  return { ...state, selectedBuilding: building };
}

function isValidCrop(value: unknown): value is CropType {
  return typeof value === 'string' && value in CROP_CATALOG;
}

function isValidBuilding(value: unknown): value is BuildingType {
  return typeof value === 'string' && value in BUILDING_CATALOG;
}

function isValidTool(value: unknown): value is FarmTool {
  return (
    value === 'smart' ||
    value === 'till' ||
    value === 'plant' ||
    value === 'water' ||
    value === 'harvest' ||
    value === 'build' ||
    value === 'demolish'
  );
}

export function serializeFarmState(state: FarmState): string {
  return JSON.stringify({
    ...state,
    lastSavedAt: new Date().toISOString(),
  });
}

export function deserializeFarmState(raw: string | null): FarmState {
  if (!raw) {
    return createInitialFarmState();
  }

  try {
    const parsed = JSON.parse(raw) as Partial<FarmState>;
    const cols =
      typeof parsed.cols === 'number' && parsed.cols > 0
        ? parsed.cols
        : DEFAULT_FARM_COLS;
    const rows =
      typeof parsed.rows === 'number' &&
      parsed.rows >= DEFAULT_FARM_ROWS &&
      parsed.rows <= MAX_FARM_ROWS
        ? parsed.rows
        : DEFAULT_FARM_ROWS;
    const basePlots = createInitialPlots(cols, rows);

    const plots = basePlots.map((defaultPlot, idx) => {
      const candidate = Array.isArray(parsed.plots)
        ? (parsed.plots[idx] as Partial<FarmPlot> | undefined)
        : undefined;
      if (!candidate) {
        return defaultPlot;
      }

      const obstacle: PlotObstacle | null =
        candidate.obstacle === 'rock' || candidate.obstacle === 'weed'
          ? candidate.obstacle
          : null;

      const rawBuilding = candidate.building;
      const building =
        rawBuilding && isValidBuilding(rawBuilding.type)
          ? {
              type: rawBuilding.type,
              cycleTimer:
                typeof rawBuilding.cycleTimer === 'number'
                  ? Math.max(0, rawBuilding.cycleTimer)
                  : 0,
              readyCount:
                typeof rawBuilding.readyCount === 'number'
                  ? Math.max(0, Math.floor(rawBuilding.readyCount))
                  : 0,
              sprayPulse: 0,
            }
          : null;

      const crop =
        !obstacle && !building && isValidCrop(candidate.crop)
          ? candidate.crop
          : null;
      const growthProgress =
        crop && typeof candidate.growthProgress === 'number'
          ? Math.max(0, Math.min(1, candidate.growthProgress))
          : 0;
      const stage: PlotStage = crop
        ? computeStageFromProgress(growthProgress)
        : 'empty';
      const moisture =
        !obstacle && !building && typeof candidate.moisture === 'number'
          ? Math.max(0, Math.min(1, candidate.moisture))
          : 0;

      return {
        ...defaultPlot,
        obstacle,
        tilled: typeof candidate.tilled === 'boolean' ? candidate.tilled : defaultPlot.tilled,
        building,
        crop,
        stage,
        growthProgress,
        moisture,
      };
    });

    const inventory = createEmptyInventory();
    if (parsed.inventory && typeof parsed.inventory === 'object') {
      for (const cropKey of CROP_ORDER) {
        const val = (parsed.inventory as Record<string, unknown>)[cropKey];
        if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
          inventory[cropKey] = Math.floor(val);
        }
      }
    }

    const rawOrder = parsed.dailyOrder as Partial<DailyOrder> | undefined;
    const dailyOrder: DailyOrder =
      rawOrder &&
      isValidCrop(rawOrder.crop) &&
      typeof rawOrder.requiredCount === 'number' &&
      rawOrder.requiredCount > 0
        ? {
            id: typeof rawOrder.id === 'string' ? rawOrder.id : 'order_1',
            crop: rawOrder.crop,
            requiredCount: Math.floor(rawOrder.requiredCount),
            progressCount:
              typeof rawOrder.progressCount === 'number' &&
              rawOrder.progressCount >= 0
                ? Math.floor(rawOrder.progressCount)
                : 0,
            bonusCoins:
              typeof rawOrder.bonusCoins === 'number' && rawOrder.bonusCoins > 0
                ? Math.floor(rawOrder.bonusCoins)
                : 35,
          }
        : generateDailyOrder(() => 0, 1);

    const rawStory = parsed.story as Partial<StoryProgress> | undefined;
    const baseStory = createInitialStoryProgress();
    const story: StoryProgress =
      rawStory && typeof rawStory === 'object'
        ? {
            chapter:
              rawStory.chapter === 1 ||
              rawStory.chapter === 2 ||
              rawStory.chapter === 3
                ? rawStory.chapter
                : 1,
            questIndex:
              typeof rawStory.questIndex === 'number' && rawStory.questIndex >= 0
                ? Math.floor(rawStory.questIndex)
                : 0,
            questProgress:
              typeof rawStory.questProgress === 'number' &&
              rawStory.questProgress >= 0
                ? Math.floor(rawStory.questProgress)
                : 0,
            completedQuestIds: Array.isArray(rawStory.completedQuestIds)
              ? rawStory.completedQuestIds.filter(
                  (id): id is string => typeof id === 'string',
                )
              : [],
            hasSeenIntro: Boolean(rawStory.hasSeenIntro),
            exp:
              typeof rawStory.exp === 'number' && rawStory.exp >= 0
                ? Math.floor(rawStory.exp)
                : 0,
            level: computeFarmerLevel(
              typeof rawStory.exp === 'number' && rawStory.exp >= 0
                ? Math.floor(rawStory.exp)
                : 0,
            ),
            pendingModal: rawStory.hasSeenIntro ? null : baseStory.pendingModal,
          }
        : baseStory;

    return {
      cols,
      rows,
      plots,
      coins:
        typeof parsed.coins === 'number' &&
        Number.isFinite(parsed.coins) &&
        parsed.coins >= 0
          ? Math.floor(parsed.coins)
          : STARTING_COINS,
      selectedTool: isValidTool(parsed.selectedTool)
        ? parsed.selectedTool
        : 'smart',
      selectedSeed: isValidCrop(parsed.selectedSeed)
        ? parsed.selectedSeed
        : 'carrot',
      selectedBuilding: isValidBuilding(parsed.selectedBuilding)
        ? parsed.selectedBuilding
        : 'lantern',
      wateringTier: parsed.wateringTier === 2 ? 2 : 1,
      weather: parsed.weather === 'rainy' ? 'rainy' : 'sunny',
      weatherTimer:
        typeof parsed.weatherTimer === 'number' && parsed.weatherTimer > 0
          ? parsed.weatherTimer
          : WEATHER_CYCLE_SECONDS,
      sprinklerTimer:
        typeof parsed.sprinklerTimer === 'number' && parsed.sprinklerTimer > 0
          ? parsed.sprinklerTimer
          : SPRINKLER_PULSE_INTERVAL,
      dailyOrder,
      ordersCompleted:
        typeof parsed.ordersCompleted === 'number' && parsed.ordersCompleted >= 0
          ? Math.floor(parsed.ordersCompleted)
          : 0,
      story,
      animalInventory: {
        egg:
          typeof parsed.animalInventory?.egg === 'number'
            ? Math.max(0, Math.floor(parsed.animalInventory.egg))
            : 0,
        wool:
          typeof parsed.animalInventory?.wool === 'number'
            ? Math.max(0, Math.floor(parsed.animalInventory.wool))
            : 0,
      },
      inventory,
      totalHarvested:
        typeof parsed.totalHarvested === 'number' && parsed.totalHarvested >= 0
          ? Math.floor(parsed.totalHarvested)
          : 0,
      elapsedTime:
        typeof parsed.elapsedTime === 'number' && parsed.elapsedTime >= 0
          ? parsed.elapsedTime
          : 0,
      lastSavedAt:
        typeof parsed.lastSavedAt === 'string'
          ? parsed.lastSavedAt
          : new Date().toISOString(),
    };
  } catch {
    return createInitialFarmState();
  }
}

export function loadFarmState(
  storageKey: string = FARM_STORAGE_KEY,
): FarmState {
  const saved = readFromStorage<FarmState | null>(storageKey, null);
  if (!saved) {
    return createInitialFarmState();
  }
  return deserializeFarmState(JSON.stringify(saved));
}

export function saveFarmState(
  state: FarmState,
  storageKey: string = FARM_STORAGE_KEY,
): boolean {
  return writeToStorage(storageKey, {
    ...state,
    lastSavedAt: new Date().toISOString(),
  });
}
