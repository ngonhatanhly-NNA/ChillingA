import {
  createFloatingText,
  drawAmbientLighting,
  drawChibiCharacter,
  drawPixelMatrix,
  drawSoftShadow,
  renderFloatingTexts,
  renderParticles,
  spawnBurstParticles,
  updateFloatingTexts,
  updateParticles,
  type FloatingText,
  type Particle,
} from '../shared/spriteRenderer';
import { CREATURE_PIXEL_SPRITES } from './creatureSprites';
import {
  POCKET_MAP_GRID,
  POCKET_MAP_HEIGHT,
  POCKET_MAP_WIDTH,
  TREASURE_CHESTS,
  attemptCatchCreature,
  boostEncounterWithBerry,
  createInitialPocketMapState,
  fleeEncounter,
  getCreatureById,
  loadPocketMapState,
  movePlayer,
  savePocketMapState,
} from './pocketMapLogic';
import type { Direction, PocketMapState, TileKind } from './pocketMapTypes';

export const POCKET_TILE_SIZE = 40;
export const POCKET_CANVAS_WIDTH = POCKET_MAP_WIDTH * POCKET_TILE_SIZE;
export const POCKET_CANVAS_HEIGHT = POCKET_MAP_HEIGHT * POCKET_TILE_SIZE;

const KEY_TO_DIRECTION: Record<string, Direction> = {
  ArrowUp: 'up',
  KeyW: 'up',
  w: 'up',
  W: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  s: 'down',
  S: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  a: 'left',
  A: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  d: 'right',
  D: 'right',
};

export interface PocketMapEngineOptions {
  initialState?: PocketMapState;
  storageKey?: string;
  onStateChange?: (state: PocketMapState) => void;
  rng?: () => number;
}

/**
 * Standalone HTML5 Canvas engine for Pocket Map (biomes, chibi 4-dir walk, chests, pixel creatures, particles).
 */
export class PocketMapCanvasEngine {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly storageKey?: string;
  private readonly onStateChange?: (state: PocketMapState) => void;
  private readonly rng: () => number;

  private state: PocketMapState;
  private visualX: number;
  private visualY: number;
  private walkPhase = 0;
  private animTime = 0;
  private stepCooldown = 0;
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private readonly heldKeys = new Set<Direction>();
  private rafId: number | null = null;
  private lastTimestamp: number | null = null;
  private running = false;

  private readonly handleKeyDown = (event: KeyboardEvent) => {
    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable)
    ) {
      return;
    }

    const dir =
      KEY_TO_DIRECTION[event.code] ?? KEY_TO_DIRECTION[event.key] ?? null;
    if (!dir) {
      return;
    }

    if (event.key.startsWith('Arrow')) {
      event.preventDefault();
    }

    const alreadyHeld = this.heldKeys.has(dir);
    this.heldKeys.add(dir);

    if (!alreadyHeld && this.stepCooldown <= 0.02) {
      this.step(dir);
      this.stepCooldown = 0.15;
    }
  };

  private readonly handleKeyUp = (event: KeyboardEvent) => {
    const dir =
      KEY_TO_DIRECTION[event.code] ?? KEY_TO_DIRECTION[event.key] ?? null;
    if (dir) {
      this.heldKeys.delete(dir);
      if (this.heldKeys.size === 0) {
        this.stepCooldown = 0;
      }
    }
  };

  private readonly handleBlur = () => {
    this.heldKeys.clear();
    this.stepCooldown = 0;
  };

  constructor(
    canvas: HTMLCanvasElement,
    options: PocketMapEngineOptions = {},
  ) {
    this.canvas = canvas;
    this.canvas.width = POCKET_CANVAS_WIDTH;
    this.canvas.height = POCKET_CANVAS_HEIGHT;
    this.ctx = canvas.getContext('2d');
    this.storageKey = options.storageKey;
    this.onStateChange = options.onStateChange;
    this.rng = options.rng ?? Math.random;
    this.state = options.initialState ?? loadPocketMapState(this.storageKey);
    this.visualX = this.state.player.x;
    this.visualY = this.state.player.y;
  }

  start(): void {
    if (this.running) {
      return;
    }
    this.running = true;
    this.lastTimestamp = null;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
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
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.heldKeys.clear();
    this.stepCooldown = 0;
    savePocketMapState(this.state, this.storageKey);
  }

  getState(): PocketMapState {
    return this.state;
  }

  step(direction: Direction): void {
    const outcome = movePlayer(this.state, direction, this.rng);
    this.state = outcome.state;

    const px = this.state.player.x * POCKET_TILE_SIZE + POCKET_TILE_SIZE / 2;
    const py = this.state.player.y * POCKET_TILE_SIZE + POCKET_TILE_SIZE / 2;

    if (outcome.moved) {
      this.walkPhase += 1;
      this.particles = spawnBurstParticles(this.particles, {
        x: px,
        y: py + 12,
        count: 4,
        kind: 'dust',
        colors: ['#cbd5e1', '#94a3b8', '#a3e635'],
        speedMin: 12,
        speedMax: 32,
        sizeMin: 2,
        sizeMax: 3.5,
        lifetime: 0.4,
        gravity: 20,
      });

      if (outcome.openedChest) {
        this.particles = spawnBurstParticles(this.particles, {
          x: px,
          y: py - 4,
          count: 14,
          kind: 'sparkle',
          colors: ['#facc15', '#fde047', '#38bdf8'],
          speedMin: 30,
          speedMax: 80,
          gravity: 20,
        });
        this.floatingTexts.push(
          createFloatingText(
            px,
            py - 18,
            `+${outcome.openedChest.orbsReward} Bóng · +${outcome.openedChest.treatsReward} Bánh!`,
            '#facc15',
            1.5,
          ),
        );
      }

      if (outcome.encountered) {
        this.particles = spawnBurstParticles(this.particles, {
          x: px,
          y: py - 10,
          count: 12,
          kind: 'sparkle',
          colors: [outcome.encountered.primaryColor, '#ffffff', '#facc15'],
          speedMin: 25,
          speedMax: 75,
          gravity: 10,
        });
        this.floatingTexts.push(
          createFloatingText(
            px,
            py - 22,
            `${outcome.encountered.name}!`,
            outcome.encountered.primaryColor,
          ),
        );
      }
    }

    savePocketMapState(this.state, this.storageKey);
    this.emitState();
    this.render();
  }

  feedBerry(): void {
    const prevBoosted = this.state.activeEncounter?.berryBoosted;
    this.state = boostEncounterWithBerry(this.state);
    if (!prevBoosted && this.state.activeEncounter?.berryBoosted) {
      const px = this.state.player.x * POCKET_TILE_SIZE + POCKET_TILE_SIZE / 2;
      const py = this.state.player.y * POCKET_TILE_SIZE + POCKET_TILE_SIZE / 2;
      this.floatingTexts.push(
        createFloatingText(px, py - 24, '+30% Thân thiện', '#fda4af'),
      );
    }
    savePocketMapState(this.state, this.storageKey);
    this.emitState();
    this.render();
  }

  catchCreature(): void {
    const wasNew =
      this.state.activeEncounter &&
      !this.state.collection[this.state.activeEncounter.creatureId];
    const outcome = attemptCatchCreature(this.state, this.rng);
    this.state = outcome.state;

    const px = this.state.player.x * POCKET_TILE_SIZE + POCKET_TILE_SIZE / 2;
    const py = this.state.player.y * POCKET_TILE_SIZE + POCKET_TILE_SIZE / 2;

    if (outcome.caught && outcome.creature) {
      this.particles = spawnBurstParticles(this.particles, {
        x: px,
        y: py - 10,
        count: 18,
        kind: 'sparkle',
        colors: ['#facc15', outcome.creature.primaryColor, '#ffffff'],
        speedMin: 35,
        speedMax: 100,
        gravity: 30,
      });
      this.floatingTexts.push(
        createFloatingText(
          px,
          py - 24,
          wasNew ? 'Mới! Bắt được!' : 'Bắt được!',
          '#4ade80',
          1.4,
        ),
      );
    } else if (outcome.creature) {
      this.floatingTexts.push(
        createFloatingText(px, py - 22, 'Suýt chút nữa!', '#fbbf24'),
      );
    }

    savePocketMapState(this.state, this.storageKey);
    this.emitState();
    this.render();
  }

  flee(): void {
    this.state = fleeEncounter(this.state);
    savePocketMapState(this.state, this.storageKey);
    this.emitState();
    this.render();
  }

  resetProgress(): void {
    this.state = createInitialPocketMapState();
    this.visualX = this.state.player.x;
    this.visualY = this.state.player.y;
    this.particles = [];
    this.floatingTexts = [];
    savePocketMapState(this.state, this.storageKey);
    this.emitState();
    this.render();
  }

  private emitState(): void {
    this.onStateChange?.(this.state);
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

      if (this.stepCooldown > 0) {
        this.stepCooldown = Math.max(0, this.stepCooldown - dt);
      }

      if (this.heldKeys.size > 0 && this.stepCooldown <= 0) {
        const heldDir = Array.from(this.heldKeys)[this.heldKeys.size - 1];
        this.step(heldDir);
        this.stepCooldown = 0.16;
      }

      const lerpSpeed = Math.min(1, dt * 15);
      this.visualX += (this.state.player.x - this.visualX) * lerpSpeed;
      this.visualY += (this.state.player.y - this.visualY) * lerpSpeed;

      this.particles = updateParticles(this.particles, dt);
      this.floatingTexts = updateFloatingTexts(this.floatingTexts, dt);
    }

    this.render();
    this.rafId = window.requestAnimationFrame(this.loop);
  };

  render(): void {
    const ctx = this.ctx;
    if (!ctx) {
      return;
    }

    ctx.fillStyle = '#0d1915';
    ctx.fillRect(0, 0, POCKET_CANVAS_WIDTH, POCKET_CANVAS_HEIGHT);

    for (let row = 0; row < POCKET_MAP_GRID.length; row += 1) {
      for (let col = 0; col < POCKET_MAP_GRID[row].length; col += 1) {
        this.drawTile(ctx, POCKET_MAP_GRID[row][col], col, row);
      }
    }

    this.drawChests(ctx);
    this.drawPlayer(ctx);
    this.drawEncounterSpotlight(ctx);

    renderParticles(ctx, this.particles);
    renderFloatingTexts(ctx, this.floatingTexts);
    drawAmbientLighting(ctx, POCKET_CANVAS_WIDTH, POCKET_CANVAS_HEIGHT, {
      mode: 'sunny',
      animTime: this.animTime,
    });
  }

  private drawTile(
    ctx: CanvasRenderingContext2D,
    tile: TileKind,
    col: number,
    row: number,
  ): void {
    const x = col * POCKET_TILE_SIZE;
    const y = row * POCKET_TILE_SIZE;
    const s = POCKET_TILE_SIZE;

    // Biome ground base
    if (tile === 'forest_floor' || (row <= 3 && col <= 7 && tile === 'tall_grass')) {
      ctx.fillStyle = (row + col) % 2 === 0 ? '#142a1f' : '#12261c';
    } else {
      ctx.fillStyle = (row + col) % 2 === 0 ? '#1c382a' : '#193326';
    }
    ctx.fillRect(x, y, s, s);

    if (tile === 'forest_floor') {
      ctx.fillStyle = 'rgba(132, 204, 22, 0.14)';
      ctx.beginPath();
      ctx.arc(x + 12, y + 18, 2, 0, Math.PI * 2);
      ctx.arc(x + 28, y + 12, 1.8, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    if (tile === 'path') {
      ctx.fillStyle = '#7c654d';
      ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
      // Cobblestone inlays
      ctx.fillStyle = '#927960';
      ctx.beginPath();
      ctx.roundRect(x + 6, y + 8, 12, 8, 3);
      ctx.roundRect(x + 22, y + 22, 11, 8, 3);
      ctx.fill();
      return;
    }

    if (tile === 'water') {
      ctx.fillStyle = '#0f3f60';
      ctx.fillRect(x, y, s, s);
      const waveOffset = Math.sin(this.animTime * 2.4 + row + col) * 3.2;
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 7 + waveOffset, y + 14);
      ctx.lineTo(x + 22 + waveOffset, y + 14);
      ctx.moveTo(x + 16 - waveOffset, y + 27);
      ctx.lineTo(x + 32 - waveOffset, y + 27);
      ctx.stroke();
      return;
    }

    if (tile === 'tree') {
      drawSoftShadow(ctx, x + s / 2, y + 32, 13, 5, 0.35);
      ctx.fillStyle = '#4a3222';
      ctx.fillRect(x + 16, y + 24, 8, 13);

      // Pine triangles in north-west forest, rounded oaks elsewhere
      if (row <= 4 && col <= 8) {
        ctx.fillStyle = '#0f2b1f';
        ctx.beginPath();
        ctx.moveTo(x + s / 2, y + 4);
        ctx.lineTo(x + 5, y + 29);
        ctx.lineTo(x + s - 5, y + 29);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#1b4b36';
        ctx.beginPath();
        ctx.moveTo(x + s / 2, y + 3);
        ctx.lineTo(x + 9, y + 21);
        ctx.lineTo(x + s - 9, y + 21);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = '#0f281e';
        ctx.beginPath();
        ctx.arc(x + s / 2, y + 19, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1f533e';
        ctx.beginPath();
        ctx.arc(x + s / 2, y + 16, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#34d399';
        ctx.globalAlpha = 0.22;
        ctx.beginPath();
        ctx.arc(x + s / 2 - 3, y + 12, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      return;
    }

    if (tile === 'house') {
      drawSoftShadow(ctx, x + s / 2, y + 36, 17, 5, 0.4);
      // Cottage wall + door + lit window
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.fillRect(x + 5, y + 18, s - 10, 18);
      ctx.strokeRect(x + 5, y + 18, s - 10, 18);

      ctx.fillStyle = '#78350f';
      ctx.fillRect(x + 16, y + 25, 8, 11);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(x + 8, y + 22, 5, 5);

      // Cozy red tiled roof
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(x + 2, y + 20);
      ctx.lineTo(x + s / 2, y + 4);
      ctx.lineTo(x + s - 2, y + 20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      return;
    }

    if (tile === 'tall_grass') {
      ctx.fillStyle = '#13422b';
      ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
      const sway = Math.sin(this.animTime * 2.8 + col * 0.7 + row) * 2.4;
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 3; i += 1) {
        const bx = x + 10 + i * 10;
        ctx.beginPath();
        ctx.moveTo(bx, y + 32);
        ctx.lineTo(bx + sway - 2, y + 15);
        ctx.moveTo(bx + 3, y + 32);
        ctx.lineTo(bx + 4 + sway, y + 13);
        ctx.stroke();
      }
      return;
    }

    if (tile === 'flower') {
      const colors = ['#facc15', '#fb7185', '#93c5fd'];
      const color = colors[(row + col) % colors.length];
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x + 13, y + 15, 3.4, 0, Math.PI * 2);
      ctx.arc(x + 26, y + 25, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(x + 13, y + 15, 1.3, 0, Math.PI * 2);
      ctx.arc(x + 26, y + 25, 1.3, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    if (tile === 'shrine') {
      const pulse = 0.24 + 0.1 * Math.sin(this.animTime * 3);
      ctx.fillStyle = `rgba(251, 191, 36, ${pulse.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(x + s / 2, y + s / 2, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#64748b';
      ctx.fillRect(x + 13, y + 24, 14, 10);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(x + 15, y + 13, 10, 11);
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(x + 10, y + 14);
      ctx.lineTo(x + 20, y + 6);
      ctx.lineTo(x + 30, y + 14);
      ctx.closePath();
      ctx.fill();
    }
  }

  private drawChests(ctx: CanvasRenderingContext2D): void {
    for (const chest of TREASURE_CHESTS) {
      const opened = this.state.openedChestIds.includes(chest.id);
      const cx = chest.x * POCKET_TILE_SIZE + POCKET_TILE_SIZE / 2;
      const cy = chest.y * POCKET_TILE_SIZE + POCKET_TILE_SIZE / 2;

      if (!opened) {
        const glow = 0.18 + 0.1 * Math.sin(this.animTime * 4);
        ctx.fillStyle = `rgba(250, 204, 21, ${glow.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(cx, cy, 15, 0, Math.PI * 2);
        ctx.fill();
      }

      drawSoftShadow(ctx, cx, cy + 9, 10, 3.5, 0.3);
      ctx.fillStyle = opened ? '#57534e' : '#b45309';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(cx - 9, cy - 6, 18, 13, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = opened ? '#78716c' : '#facc15';
      ctx.fillRect(cx - 2, cy - 2, 4, 4);
    }
  }

  private drawPlayer(ctx: CanvasRenderingContext2D): void {
    const cx = this.visualX * POCKET_TILE_SIZE + POCKET_TILE_SIZE / 2;
    const cy = this.visualY * POCKET_TILE_SIZE + POCKET_TILE_SIZE / 2;
    const isMoving =
      Math.abs(this.visualX - this.state.player.x) +
        Math.abs(this.visualY - this.state.player.y) >
      0.04;

    drawChibiCharacter(ctx, {
      x: cx,
      y: cy,
      facing: this.state.player.facing,
      walkPhase: this.walkPhase,
      isMoving,
      animTime: this.animTime,
      bodyColor: '#0ea5e9',
      hatColor: '#f59e0b',
      hatBrimColor: '#fbbf24',
      hairColor: '#292524',
      backpackColor: '#b45309',
    });
  }

  private drawEncounterSpotlight(ctx: CanvasRenderingContext2D): void {
    if (!this.state.activeEncounter) {
      return;
    }
    const creature = getCreatureById(this.state.activeEncounter.creatureId);
    if (!creature) {
      return;
    }
    const sprite = CREATURE_PIXEL_SPRITES[creature.id];
    const cx = this.visualX * POCKET_TILE_SIZE + POCKET_TILE_SIZE / 2;
    const cy = Math.max(
      36,
      this.visualY * POCKET_TILE_SIZE - 16,
    );

    // Rarity aura badge floating above explorer
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.strokeStyle =
      creature.rarity === 'Huyền thoại'
        ? '#c084fc'
        : creature.rarity === 'Hiếm'
          ? '#38bdf8'
          : '#4ade80';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (sprite) {
      drawPixelMatrix(ctx, cx, cy, 3, sprite.matrix, sprite.palette);
    }
    ctx.restore();
  }
}
