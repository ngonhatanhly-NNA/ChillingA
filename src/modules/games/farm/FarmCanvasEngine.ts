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
  CROP_CATALOG,
  applyToolToPlot,
  buyLargeWateringCan,
  createInitialFarmState,
  dismissStoryModal,
  expandFarmLand,
  getPlotHoverHint,
  harvestAllMature,
  loadFarmState,
  saveFarmState,
  setFarmWeather,
  setSelectedBuilding,
  setSelectedSeed,
  setSelectedTool,
  stepFarmSimulation,
  waterAllCrops,
} from './farmLogic';
import type {
  BuildingType,
  CropType,
  FarmPlot,
  FarmState,
  FarmTool,
  PlacedBuilding,
  WeatherType,
} from './farmTypes';

export const FARM_CANVAS_WIDTH = 740;
export const FARM_CANVAS_HEIGHT = 500;

interface GridLayout {
  tileSize: number;
  gap: number;
  originX: number;
  originY: number;
}

export interface FarmCanvasEngineOptions {
  initialState?: FarmState;
  storageKey?: string;
  onStateChange?: (state: FarmState) => void;
  onFeedback?: (message: string) => void;
  onHoverHint?: (hint: string | null) => void;
  rng?: () => number;
}

function computeGridLayout(
  width: number,
  height: number,
  cols: number,
  rows: number,
): GridLayout {
  const paddingX = 104;
  const paddingY = 66;
  const gap = 10;
  const maxTileW = Math.floor((width - paddingX * 2 - gap * (cols - 1)) / cols);
  const maxTileH = Math.floor((height - paddingY * 2 - gap * (rows - 1)) / rows);
  const tileSize = Math.max(42, Math.min(maxTileW, maxTileH, 74));

  const gridW = cols * tileSize + (cols - 1) * gap;
  const gridH = rows * tileSize + (rows - 1) * gap;

  return {
    tileSize,
    gap,
    originX: Math.round((width - gridW) / 2),
    originY: Math.round((height - gridH) / 2) + 10,
  };
}

export function getFarmPlotRect(
  plotIndex: number,
  width: number,
  height: number,
  cols: number,
  rows: number,
): { x: number; y: number; size: number } | null {
  if (plotIndex < 0 || plotIndex >= cols * rows) {
    return null;
  }
  const layout = computeGridLayout(width, height, cols, rows);
  const row = Math.floor(plotIndex / cols);
  const col = plotIndex % cols;
  return {
    x: layout.originX + col * (layout.tileSize + layout.gap),
    y: layout.originY + row * (layout.tileSize + layout.gap),
    size: layout.tileSize,
  };
}

export function hitTestFarmPlot(
  x: number,
  y: number,
  width: number,
  height: number,
  cols: number,
  rows: number,
): number | null {
  const layout = computeGridLayout(width, height, cols, rows);
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const tx = layout.originX + col * (layout.tileSize + layout.gap);
      const ty = layout.originY + row * (layout.tileSize + layout.gap);
      if (
        x >= tx &&
        x <= tx + layout.tileSize &&
        y >= ty &&
        y <= ty + layout.tileSize
      ) {
        return row * cols + col;
      }
    }
  }
  return null;
}

/**
 * Standalone HTML5 Canvas engine for Cozy Farm (Stardew-inspired visuals, automation, story, Smart Click).
 */
export class FarmCanvasEngine {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly storageKey?: string;
  private readonly onStateChange?: (state: FarmState) => void;
  private readonly onFeedback?: (message: string) => void;
  private readonly onHoverHint?: (hint: string | null) => void;
  private readonly rng: () => number;

  private state: FarmState;
  private hoveredPlotIndex: number | null = null;
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private farmer = {
    x: 82,
    y: 230,
    targetX: 82,
    targetY: 230,
    facing: 'right' as 'up' | 'down' | 'left' | 'right',
    walkPhase: 0,
    isMoving: false,
    tool: null as 'hoe' | 'water' | 'basket' | null,
    actionTimer: 0,
  };
  private animTime = 0;
  private saveAccumulator = 0;
  private rafId: number | null = null;
  private lastTimestamp: number | null = null;
  private running = false;

  private readonly handlePointerMove = (event: PointerEvent) => {
    const point = this.clientToLogical(event.clientX, event.clientY);
    const nextHover = hitTestFarmPlot(
      point.x,
      point.y,
      FARM_CANVAS_WIDTH,
      FARM_CANVAS_HEIGHT,
      this.state.cols,
      this.state.rows,
    );
    if (nextHover !== this.hoveredPlotIndex) {
      this.hoveredPlotIndex = nextHover;
      this.onHoverHint?.(getPlotHoverHint(this.state, nextHover));
    }
  };

  private readonly handlePointerLeave = () => {
    if (this.hoveredPlotIndex !== null) {
      this.hoveredPlotIndex = null;
      this.onHoverHint?.(null);
    }
  };

  private readonly handlePointerDown = (event: PointerEvent) => {
    const point = this.clientToLogical(event.clientX, event.clientY);
    const index = hitTestFarmPlot(
      point.x,
      point.y,
      FARM_CANVAS_WIDTH,
      FARM_CANVAS_HEIGHT,
      this.state.cols,
      this.state.rows,
    );
    if (index !== null) {
      this.interactWithPlot(index);
    }
  };

  constructor(canvas: HTMLCanvasElement, options: FarmCanvasEngineOptions = {}) {
    this.canvas = canvas;
    this.canvas.width = FARM_CANVAS_WIDTH;
    this.canvas.height = FARM_CANVAS_HEIGHT;
    this.ctx = canvas.getContext('2d');
    this.storageKey = options.storageKey;
    this.onStateChange = options.onStateChange;
    this.onFeedback = options.onFeedback;
    this.onHoverHint = options.onHoverHint;
    this.rng = options.rng ?? Math.random;
    this.state = options.initialState ?? loadFarmState(this.storageKey);
  }

  start(): void {
    if (this.running) {
      return;
    }
    this.running = true;
    this.lastTimestamp = null;
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerleave', this.handlePointerLeave);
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
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerleave', this.handlePointerLeave);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    saveFarmState(this.state, this.storageKey);
  }

  getState(): FarmState {
    return this.state;
  }

  setTool(tool: FarmTool): void {
    this.state = setSelectedTool(this.state, tool);
    saveFarmState(this.state, this.storageKey);
    this.emitState();
  }

  setSeed(seed: CropType): void {
    this.state = setSelectedSeed(this.state, seed);
    saveFarmState(this.state, this.storageKey);
    this.emitState();
  }

  setBuildingChoice(building: BuildingType): void {
    this.state = setSelectedBuilding(this.state, building);
    this.state = setSelectedTool(this.state, 'build');
    saveFarmState(this.state, this.storageKey);
    this.emitState();
  }

  closeStoryModal(): void {
    this.state = dismissStoryModal(this.state);
    saveFarmState(this.state, this.storageKey);
    this.emitState();
  }

  interactWithPlot(plotIndex: number): void {
    const outcome = applyToolToPlot(this.state, plotIndex, this.rng);
    this.state = outcome.state;
    if (outcome.changed) {
      saveFarmState(this.state, this.storageKey);
    }

    const rect = getFarmPlotRect(
      plotIndex,
      FARM_CANVAS_WIDTH,
      FARM_CANVAS_HEIGHT,
      this.state.cols,
      this.state.rows,
    );

    if (rect) {
      const cx = rect.x + rect.size / 2;
      const cy = rect.y + rect.size / 2;

      this.farmer.targetX = Math.max(46, cx - rect.size * 0.42);
      this.farmer.targetY = cy + 6;
      this.farmer.facing = cx >= this.farmer.x ? 'right' : 'left';
      this.farmer.tool =
        outcome.actionPerformed === 'water'
          ? 'water'
          : outcome.actionPerformed === 'harvest' ||
              outcome.actionPerformed === 'collect'
            ? 'basket'
            : 'hoe';
      this.farmer.actionTimer = 0.4;

      if (outcome.changed) {
        const indices = outcome.affectedIndices ?? [plotIndex];
        for (const idx of indices) {
          const r = getFarmPlotRect(
            idx,
            FARM_CANVAS_WIDTH,
            FARM_CANVAS_HEIGHT,
            this.state.cols,
            this.state.rows,
          );
          if (!r) continue;
          const px = r.x + r.size / 2;
          const py = r.y + r.size / 2;

          if (
            outcome.actionPerformed === 'clear' ||
            outcome.actionPerformed === 'till' ||
            outcome.actionPerformed === 'plant' ||
            outcome.actionPerformed === 'build'
          ) {
            this.particles = spawnBurstParticles(this.particles, {
              x: px,
              y: py,
              count: 8,
              kind: 'dust',
              colors: ['#a16207', '#78350f', '#94a3b8'],
              speedMin: 22,
              speedMax: 60,
              gravity: 110,
            });
          } else if (outcome.actionPerformed === 'water') {
            this.particles = spawnBurstParticles(this.particles, {
              x: px,
              y: py - 6,
              count: 10,
              kind: 'droplet',
              colors: ['#38bdf8', '#7dd3fc', '#bae6fd'],
              speedMin: 25,
              speedMax: 75,
              gravity: 160,
            });
          } else if (
            outcome.actionPerformed === 'harvest' ||
            outcome.actionPerformed === 'collect'
          ) {
            this.particles = spawnBurstParticles(this.particles, {
              x: px,
              y: py - 4,
              count: 12,
              kind: 'coin',
              colors: ['#facc15', '#fbbf24', '#fef08a'],
              speedMin: 35,
              speedMax: 95,
              gravity: 130,
            });
            this.particles = spawnBurstParticles(this.particles, {
              x: px,
              y: py - 8,
              count: 8,
              kind: 'sparkle',
              colors: ['#fef08a', '#fde047', '#ffffff'],
              speedMin: 20,
              speedMax: 65,
              gravity: 10,
            });
          }
        }
      }

      const labelText = outcome.earnedCoins
        ? `+${outcome.earnedCoins} xu`
        : outcome.changed
          ? outcome.actionPerformed === 'water'
            ? (outcome.affectedIndices?.length ?? 1) > 1
              ? 'Tưới 3 ô!'
              : 'Đã tưới!'
            : outcome.actionPerformed === 'till'
              ? 'Đã xới đất!'
              : outcome.actionPerformed === 'build'
                ? 'Đã xây!'
                : 'Đã gieo!'
          : outcome.message;
      const labelColor = outcome.earnedCoins
        ? '#facc15'
        : outcome.changed
          ? '#6ee7b7'
          : '#fda4af';

      this.floatingTexts.push(
        createFloatingText(cx, rect.y + 8, labelText, labelColor, 1.3),
      );
    }

    this.onHoverHint?.(getPlotHoverHint(this.state, this.hoveredPlotIndex));
    this.onFeedback?.(outcome.message);
    this.emitState();
    this.render();
  }

  waterAll(): void {
    const outcome = waterAllCrops(this.state);
    this.state = outcome.state;
    if (outcome.changed) {
      saveFarmState(this.state, this.storageKey);
      this.floatingTexts.push(
        createFloatingText(
          FARM_CANVAS_WIDTH / 2,
          64,
          'Tưới mát cả vườn!',
          '#7dd3fc',
        ),
      );
    }
    this.onFeedback?.(outcome.message);
    this.emitState();
    this.render();
  }

  harvestAll(): void {
    const outcome = harvestAllMature(this.state, this.rng);
    this.state = outcome.state;
    if (outcome.changed) {
      saveFarmState(this.state, this.storageKey);
      this.particles = spawnBurstParticles(this.particles, {
        x: FARM_CANVAS_WIDTH / 2,
        y: FARM_CANVAS_HEIGHT / 2,
        count: 18,
        kind: 'coin',
        colors: ['#facc15', '#fde047', '#fbbf24'],
        speedMin: 40,
        speedMax: 120,
      });
      this.floatingTexts.push(
        createFloatingText(
          FARM_CANVAS_WIDTH / 2,
          72,
          `+${outcome.earnedCoins ?? 0} xu`,
          '#facc15',
          1.4,
        ),
      );
    }
    this.onFeedback?.(outcome.message);
    this.emitState();
    this.render();
  }

  buyWateringCanUpgrade(): void {
    const outcome = buyLargeWateringCan(this.state);
    this.state = outcome.state;
    if (outcome.changed) {
      saveFarmState(this.state, this.storageKey);
      this.floatingTexts.push(
        createFloatingText(
          this.farmer.x,
          this.farmer.y - 24,
          'Bình tưới 3 ô!',
          '#7dd3fc',
        ),
      );
    }
    this.onFeedback?.(outcome.message);
    this.emitState();
    this.render();
  }

  buyLandExpansion(): void {
    const outcome = expandFarmLand(this.state);
    this.state = outcome.state;
    if (outcome.changed) {
      saveFarmState(this.state, this.storageKey);
      this.floatingTexts.push(
        createFloatingText(
          FARM_CANVAS_WIDTH / 2,
          64,
          'Mở rộng +5 ô đất!',
          '#86efac',
        ),
      );
    }
    this.onFeedback?.(outcome.message);
    this.emitState();
    this.render();
  }

  setWeather(weather: WeatherType): void {
    this.state = setFarmWeather(this.state, weather);
    saveFarmState(this.state, this.storageKey);
    this.onFeedback?.(
      weather === 'rainy'
        ? 'Trời đổ mưa nhẹ — toàn bộ đất tự động đủ ẩm!'
        : 'Trời hửng nắng ấm áp rồi!',
    );
    this.emitState();
    this.render();
  }

  resetFarm(): void {
    this.state = createInitialFarmState(undefined, undefined, this.rng);
    this.particles = [];
    this.floatingTexts = [];
    saveFarmState(this.state, this.storageKey);
    this.onFeedback?.('Đã khôi phục lại khởi đầu nông trại mới.');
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
      x: ((clientX - rect.left) / rect.width) * FARM_CANVAS_WIDTH,
      y: ((clientY - rect.top) / rect.height) * FARM_CANVAS_HEIGHT,
    };
  }

  private readonly loop = (timestamp: number) => {
    if (!this.running) {
      return;
    }

    const dt =
      this.lastTimestamp === null
        ? 0
        : Math.min(0.25, Math.max(0, (timestamp - this.lastTimestamp) / 1000));
    this.lastTimestamp = timestamp;

    if (dt > 0) {
      this.animTime += dt;
      const prevState = this.state;
      this.state = stepFarmSimulation(this.state, dt, this.rng);

      const dx = this.farmer.targetX - this.farmer.x;
      const dy = this.farmer.targetY - this.farmer.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 2) {
        const moveDist = Math.min(dist, 175 * dt);
        this.farmer.x += (dx / dist) * moveDist;
        this.farmer.y += (dy / dist) * moveDist;
        this.farmer.isMoving = true;
        this.farmer.walkPhase += dt * 7;
      } else {
        this.farmer.x = this.farmer.targetX;
        this.farmer.y = this.farmer.targetY;
        this.farmer.isMoving = false;
      }

      if (this.farmer.actionTimer > 0) {
        this.farmer.actionTimer = Math.max(0, this.farmer.actionTimer - dt);
      }

      this.particles = updateParticles(this.particles, dt);
      this.floatingTexts = updateFloatingTexts(this.floatingTexts, dt);

      this.saveAccumulator += dt;
      if (
        this.state.plots !== prevState.plots ||
        this.state.weather !== prevState.weather
      ) {
        this.emitState();
      }
      if (this.saveAccumulator >= 2.5) {
        this.saveAccumulator = 0;
        saveFarmState(this.state, this.storageKey);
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

    const w = FARM_CANVAS_WIDTH;
    const h = FARM_CANVAS_HEIGHT;

    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, '#193225');
    bgGrad.addColorStop(1, '#11211b');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    this.drawEnvironmentScenery(ctx, w, h);

    const layout = computeGridLayout(w, h, this.state.cols, this.state.rows);
    for (const plot of this.state.plots) {
      this.drawPlot(ctx, plot, layout);
    }

    drawChibiCharacter(ctx, {
      x: this.farmer.x,
      y: this.farmer.y,
      facing: this.farmer.facing,
      walkPhase: this.farmer.walkPhase,
      isMoving: this.farmer.isMoving,
      animTime: this.animTime,
      bodyColor: '#3b82f6',
      hatColor: '#f59e0b',
      hatBrimColor: '#fbbf24',
      hairColor: '#451a03',
      tool: this.farmer.tool,
      actionProgress:
        this.farmer.actionTimer > 0 ? this.farmer.actionTimer / 0.4 : 0,
    });

    renderParticles(ctx, this.particles);
    renderFloatingTexts(ctx, this.floatingTexts);

    drawAmbientLighting(ctx, w, h, {
      mode: this.state.weather === 'rainy' ? 'rainy' : 'sunny',
      animTime: this.animTime,
    });
  }

  private drawEnvironmentScenery(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
  ): void {
    // Cozy Farmhouse cottage in top-left meadow
    drawSoftShadow(ctx, 74, 96, 42, 12, 0.35);
    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.fillRect(38, 52, 72, 42);
    ctx.strokeRect(38, 52, 72, 42);
    // Door & glowing window
    ctx.fillStyle = '#78350f';
    ctx.fillRect(66, 68, 16, 26);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(46, 62, 13, 12);
    ctx.fillRect(88, 62, 13, 12);
    // Red tiled gable roof & chimney
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.moveTo(30, 56);
    ctx.lineTo(74, 24);
    ctx.lineTo(118, 56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wooden shipping bin beside cottage
    ctx.fillStyle = '#92400e';
    ctx.fillRect(42, 108, 30, 20);
    ctx.strokeRect(42, 108, 30, 20);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(40, 104, 34, 6);

    // Cobblestone stepping stones along left & bottom path
    const stoneCoords = [
      [58, 152],
      [64, 208],
      [56, 266],
      [62, 326],
      [58, 386],
      [135, 466],
      [215, 470],
      [295, 466],
    ];
    for (const [sx, sy] of stoneCoords) {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.28)';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 13, 8, 0.15, 0, Math.PI * 2);
      ctx.fill();
    }

    // Shimmering pond at top-right corner with cute duck
    const pondX = w - 72;
    const pondY = 74;
    ctx.fillStyle = '#1e3a5f';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(pondX, pondY, 46, 28, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const ripple = 8 + Math.sin(this.animTime * 2) * 3;
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(pondX, pondY, ripple * 1.6, ripple * 0.8, -0.2, 0, Math.PI * 2);
    ctx.stroke();

    // Duck bobbing in pond
    const duckX = pondX + Math.sin(this.animTime * 0.9) * 14;
    const duckY = pondY + Math.cos(this.animTime * 1.3) * 5;
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.ellipse(duckX, duckY, 6, 4.5, 0, 0, Math.PI * 2);
    ctx.arc(duckX + 4, duckY - 3, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fb923c';
    ctx.fillRect(duckX + 6, duckY - 3.5, 3, 2);

    // Wooden perimeter fence
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, w - 40, h - 40);
    ctx.fillStyle = '#92400e';
    for (let fx = 20; fx <= w - 20; fx += 58) {
      ctx.fillRect(fx - 4, 14, 8, 14);
      ctx.fillRect(fx - 4, h - 28, 8, 14);
    }

    // Flower bushes
    const bushes = [
      [w - 48, h - 44, '#facc15'],
      [48, h - 44, '#fb7185'],
    ] as const;
    for (const [bx, by, petal] of bushes) {
      ctx.fillStyle = '#166534';
      ctx.beginPath();
      ctx.arc(bx, by, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = petal;
      ctx.beginPath();
      ctx.arc(bx - 4, by - 3, 3, 0, Math.PI * 2);
      ctx.arc(bx + 4, by + 2, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawPlot(
    ctx: CanvasRenderingContext2D,
    plot: FarmPlot,
    layout: GridLayout,
  ): void {
    const x = layout.originX + plot.col * (layout.tileSize + layout.gap);
    const y = layout.originY + plot.row * (layout.tileSize + layout.gap);
    const size = layout.tileSize;
    const isHovered = this.hoveredPlotIndex === plot.index;
    const isWatered = plot.moisture > 0;

    drawSoftShadow(ctx, x + size / 2, y + size - 1, size * 0.44, 5, 0.28);

    // Base soil color: wild/untilled vs tilled vs watered
    if (plot.building?.type === 'stone_path') {
      ctx.fillStyle = '#475569';
    } else if (plot.obstacle || !plot.tilled) {
      ctx.fillStyle = '#2b4933';
    } else {
      ctx.fillStyle = isWatered ? '#3b2517' : '#5c3f2b';
    }
    ctx.beginPath();
    ctx.roundRect(x, y, size, size, 11);
    ctx.fill();

    // Tilled soil furrow lines
    if (!plot.obstacle && !plot.building && plot.tilled) {
      ctx.fillStyle = isWatered
        ? 'rgba(56, 189, 248, 0.12)'
        : 'rgba(0, 0, 0, 0.14)';
      for (let fy = 10; fy < size - 10; fy += 11) {
        ctx.fillRect(x + 8, y + fy, size - 16, 4);
      }
    }

    // Tile border highlight
    if (plot.stage === 'mature' || (plot.building?.readyCount ?? 0) > 0) {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.9)';
      ctx.lineWidth = 2.5;
    } else if (isHovered) {
      ctx.strokeStyle = 'rgba(110, 231, 183, 0.92)';
      ctx.lineWidth = 2.2;
    } else {
      ctx.strokeStyle = isWatered
        ? 'rgba(56, 189, 248, 0.42)'
        : 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1.4;
    }
    ctx.beginPath();
    ctx.roundRect(x, y, size, size, 11);
    ctx.stroke();

    if (isWatered && !plot.building && !plot.obstacle) {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(x + size - 10, y + 10, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    if (plot.obstacle) {
      this.drawObstacle(ctx, plot.obstacle, x, y, size);
      return;
    }

    if (plot.building) {
      this.drawBuilding(ctx, plot.building, x, y, size, plot.index);
      return;
    }

    if (plot.crop) {
      this.drawCropFourStages(ctx, plot, x, y, size);
    }
  }

  private drawObstacle(
    ctx: CanvasRenderingContext2D,
    obstacle: 'rock' | 'weed',
    x: number,
    y: number,
    size: number,
  ): void {
    const cx = x + size / 2;
    const cy = y + size / 2;

    ctx.save();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.8;

    if (obstacle === 'rock') {
      drawSoftShadow(ctx, cx, cy + 10, 15, 6, 0.35);
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy + 8);
      ctx.lineTo(cx - 10, cy - 8);
      ctx.lineTo(cx + 3, cy - 12);
      ctx.lineTo(cx + 15, cy - 2);
      ctx.lineTo(cx + 13, cy + 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Rock highlight & moss patch
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy - 5);
      ctx.lineTo(cx + 2, cy - 9);
      ctx.lineTo(cx + 4, cy - 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(cx - 7, cy + 4, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Tangled wild weed tufts
      const sway = Math.sin(this.animTime * 2.5 + cx) * 2;
      ctx.strokeStyle = '#16a34a';
      ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.moveTo(cx + i * 5, cy + 11);
        ctx.lineTo(cx + i * 6 + sway, cy - 9 + Math.abs(i) * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(cx - 4 + sway * 0.5, cy - 5, 2.2, 0, Math.PI * 2);
      ctx.arc(cx + 6 + sway * 0.5, cy - 2, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawBuilding(
    ctx: CanvasRenderingContext2D,
    building: PlacedBuilding,
    x: number,
    y: number,
    size: number,
    plotIndex: number,
  ): void {
    const cx = x + size / 2;
    const cy = y + size / 2;
    const type: BuildingType = building.type;

    ctx.save();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;

    if (type === 'stone_path') {
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.roundRect(x + 8, y + 8, 18, 14, 4);
      ctx.roundRect(x + 28, y + 14, 18, 16, 4);
      ctx.roundRect(x + 12, y + 28, 22, 16, 4);
      ctx.fill();
      ctx.stroke();
    } else if (type === 'fence') {
      ctx.fillStyle = '#92400e';
      ctx.fillRect(x + 6, cy - 6, size - 12, 4);
      ctx.fillRect(x + 6, cy + 4, size - 12, 4);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(x + 10, cy - 14, 7, 28);
      ctx.fillRect(x + size - 17, cy - 14, 7, 28);
      ctx.strokeRect(x + 10, cy - 14, 7, 28);
      ctx.strokeRect(x + size - 17, cy - 14, 7, 28);
    } else if (type === 'lantern') {
      const glow = ctx.createRadialGradient(cx, cy - 4, 2, cx, cy - 4, 46);
      glow.addColorStop(0, 'rgba(253, 224, 71, 0.4)');
      glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy - 4, 46, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#334155';
      ctx.fillRect(cx - 3, cy, 6, 15);
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.roundRect(cx - 8, cy - 13, 16, 14, 4);
      ctx.fill();
      ctx.stroke();
    } else if (type === 'sprinkler') {
      // Rotating sprinkler spray aura
      if (building.sprayPulse > 0) {
        ctx.strokeStyle = `rgba(56, 189, 248, ${(building.sprayPulse * 0.7).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(
          cx,
          cy,
          12 + (1 - building.sprayPulse) * 28,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
      }
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Spinning nozzle arms
      const spin = this.animTime * 3.5 + plotIndex;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(spin) * 12, cy + Math.sin(spin) * 12);
      ctx.lineTo(cx - Math.cos(spin) * 12, cy - Math.sin(spin) * 12);
      ctx.stroke();

      ctx.fillStyle = '#bae6fd';
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'storage') {
      drawSoftShadow(ctx, cx, cy + 14, 18, 5, 0.35);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(cx - 14, cy - 6, 28, 22);
      ctx.strokeRect(cx - 14, cy - 6, 28, 22);
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(cx, cy - 6, 14, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 9px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('+20%', cx, cy + 9);
    } else if (type === 'coop') {
      drawSoftShadow(ctx, cx, cy + 14, 19, 6, 0.36);
      // Cute red-roof coop + pecking white chicken
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(cx - 14, cy - 2, 28, 16);
      ctx.strokeRect(cx - 14, cy - 2, 28, 16);
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(cx - 17, cy);
      ctx.lineTo(cx, cy - 16);
      ctx.lineTo(cx + 17, cy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Little chicken bobbing
      const hop = Math.abs(Math.sin(this.animTime * 4 + plotIndex)) * 2.5;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx + 8, cy + 12 - hop, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(cx + 7, cy + 5 - hop, 3, 2.5);
    } else if (type === 'barn') {
      drawSoftShadow(ctx, cx, cy + 15, 20, 6, 0.38);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(cx - 16, cy - 4, 32, 18);
      ctx.strokeRect(cx - 16, cy - 4, 32, 18);
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.moveTo(cx - 19, cy - 2);
      ctx.lineTo(cx, cy - 18);
      ctx.lineTo(cx + 19, cy - 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Fluffy white sheep
      const hop = Math.abs(Math.sin(this.animTime * 3 + plotIndex)) * 2;
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(cx - 6, cy + 12 - hop, 7, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(cx - 12, cy + 11 - hop, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ready-to-collect produce badge (egg / wool)
    if (building.readyCount > 0) {
      const bobY = Math.sin(this.animTime * 5) * 2.2;
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(x + size - 11, y + 11 + bobY, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 10px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(building.readyCount), x + size - 11, y + 14.5 + bobY);
    }

    ctx.restore();
  }

  private drawCropFourStages(
    ctx: CanvasRenderingContext2D,
    plot: FarmPlot,
    x: number,
    y: number,
    size: number,
  ): void {
    if (!plot.crop) {
      return;
    }
    const crop = CROP_CATALOG[plot.crop];
    const cx = x + size / 2;
    const cy = y + size / 2 + 2;
    const sway = Math.sin(this.animTime * 2.6 + plot.index * 0.9) * 2.2;

    if (plot.stage === 'planted') {
      ctx.fillStyle = '#2b1b10';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 8, 12, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.ellipse(cx - 4, cy + 5, 2.5, 1.8, -0.3, 0, Math.PI * 2);
      ctx.ellipse(cx + 3, cy + 6, 2.5, 1.8, 0.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (plot.stage === 'sprout') {
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 12);
      ctx.lineTo(cx + sway * 0.4, cy);
      ctx.stroke();
      ctx.fillStyle = '#86efac';
      ctx.beginPath();
      ctx.ellipse(cx - 5 + sway * 0.4, cy, 5.5, 3, -0.5, 0, Math.PI * 2);
      ctx.ellipse(cx + 5 + sway * 0.4, cy, 5.5, 3, 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (plot.stage === 'growing') {
      ctx.strokeStyle = '#16a34a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 14);
      ctx.lineTo(cx + sway, cy - 7);
      ctx.stroke();
      ctx.fillStyle = crop.accentColor;
      ctx.beginPath();
      ctx.ellipse(cx - 8 + sway * 0.7, cy - 1, 8, 4, -0.45, 0, Math.PI * 2);
      ctx.ellipse(cx + 8 + sway * 0.7, cy - 3, 8, 4, 0.45, 0, Math.PI * 2);
      ctx.ellipse(cx + sway * 0.9, cy - 9, 6, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const pulse = 0.16 + 0.08 * Math.sin(this.animTime * 4 + plot.index);
      ctx.fillStyle = `rgba(250, 204, 21, ${pulse.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(cx, cy - 2, size * 0.31, 0, Math.PI * 2);
      ctx.fill();

      this.drawMatureCropSprite(
        ctx,
        plot.crop,
        cx,
        cy,
        sway,
        crop.primaryColor,
        crop.accentColor,
      );

      const sparkAlpha = Math.max(0, Math.sin(this.animTime * 5 + plot.index));
      ctx.fillStyle = `rgba(255, 255, 255, ${sparkAlpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(cx + 11, cy - 12, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    const barW = size - 18;
    const barX = x + 9;
    const barY = y + size - 9;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, 3.5, 2);
    ctx.fill();

    ctx.fillStyle = plot.stage === 'mature' ? '#facc15' : '#4ade80';
    ctx.beginPath();
    ctx.roundRect(barX, barY, Math.max(2, barW * plot.growthProgress), 3.5, 2);
    ctx.fill();
  }

  private drawMatureCropSprite(
    ctx: CanvasRenderingContext2D,
    crop: CropType,
    cx: number,
    cy: number,
    sway: number,
    primary: string,
    accent: string,
  ): void {
    ctx.save();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;

    if (crop === 'carrot') {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.ellipse(cx - 4 + sway * 0.3, cy - 10, 4, 6, -0.3, 0, Math.PI * 2);
      ctx.ellipse(cx + 4 + sway * 0.3, cy - 10, 4, 6, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.moveTo(cx - 7, cy - 5);
      ctx.lineTo(cx + 7, cy - 5);
      ctx.lineTo(cx, cy + 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (crop === 'sunflower') {
      ctx.fillStyle = primary;
      for (let i = 0; i < 8; i += 1) {
        const angle = (Math.PI * 2 * i) / 8 + this.animTime * 0.35;
        ctx.beginPath();
        ctx.arc(
          cx + Math.cos(angle) * 10,
          cy - 3 + Math.sin(angle) * 10,
          4.5,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(cx, cy - 3, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (crop === 'glow_mushroom') {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(cx - 4, cy, 8, 10);
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.arc(cx, cy, 12, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(cx - 4, cy - 5, 2.2, 0, Math.PI * 2);
      ctx.arc(cx + 4, cy - 4, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop === 'pumpkin') {
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 1, 13, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.fillRect(cx - 2, cy - 12, 4, 5);
    } else {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.ellipse(cx - 7, cy + 4, 7, 3.5, -0.4, 0, Math.PI * 2);
      ctx.ellipse(cx + 7, cy + 4, 7, 3.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.arc(cx, cy - 1, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fecdd3';
      ctx.beginPath();
      ctx.arc(cx - 3, cy - 4, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
