import {
  ARMOR_PALETTE_OPTIONS,
  VISOR_STYLE_OPTIONS,
} from '../data/customization';
import type {
  CreatureSpeciesId,
  CustomAvatar,
  Direction,
  MapDefinition,
  MapObject,
} from '../data/types';

export interface RenderPoint {
  x: number;
  y: number;
  dir: Direction;
  moving: boolean;
  walkPhase: number;
}

export interface GrassBurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface AmbientSpore {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  hue: 'amber' | 'cyan' | 'rose' | 'emerald';
}

export interface WorldRenderInput {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  time: number;
  map: MapDefinition;
  player: RenderPoint;
  pet: RenderPoint | null;
  kaelenFollower: RenderPoint | null;
  avatar: CustomAvatar;
  petSpeciesId: CreatureSpeciesId;
  storyFlags: Record<string, boolean>;
  facingObject: MapObject | null;
  grassParticles: GrassBurstParticle[];
  ambientSpores: AmbientSpore[];
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawTile(
  ctx: CanvasRenderingContext2D,
  map: MapDefinition,
  tx: number,
  ty: number,
  px: number,
  py: number,
  ts: number,
  time: number,
  storyFlags: Record<string, boolean>,
  playerX: number,
  playerY: number,
) {
  const tile = map.tiles[ty][tx];
  const hash = ((tx * 73856093) ^ (ty * 19349663)) >>> 0;

  // Base ground for every tile so transparent overlays blend naturally
  ctx.fillStyle = map.ambientTone === 'greenhouse_warm' ? '#101B1C' : '#0E1420';
  ctx.fillRect(px, py, ts, ts);

  if (tile === 'ground') {
    // Organic moss flecks & subtle pebbles
    if (hash % 3 === 0) {
      ctx.fillStyle = 'rgba(16, 185, 129, 0.08)';
      ctx.beginPath();
      ctx.arc(px + (hash % 24) + 12, py + ((hash >> 3) % 24) + 12, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    if (hash % 5 === 0) {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.fillRect(px + (hash % 30) + 8, py + ((hash >> 4) % 30) + 8, 3, 2);
    }
    return;
  }

  if (tile === 'road') {
    ctx.fillStyle = '#1B2230';
    ctx.fillRect(px, py, ts, ts);
    // Subtle asphalt grain & edge kerb
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.fillRect(px, py, ts, 2);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(px, py + ts - 2, ts, 2);
    if ((tx + ty) % 2 === 0) {
      ctx.fillStyle = 'rgba(245, 158, 11, 0.25)';
      ctx.fillRect(px + ts * 0.42, py + ts * 0.47, ts * 0.18, 3);
    }
    return;
  }

  if (tile === 'water') {
    const grad = ctx.createLinearGradient(px, py, px, py + ts);
    grad.addColorStop(0, '#0E243B');
    grad.addColorStop(1, '#14364E');
    ctx.fillStyle = grad;
    ctx.fillRect(px, py, ts, ts);

    // Shinkai sky reflection shimmer
    const wave = Math.sin(time * 0.0028 + tx * 0.8 + ty * 0.5);
    ctx.fillStyle = 'rgba(103, 232, 249, 0.2)';
    ctx.fillRect(px + 8 + wave * 4, py + 12, 18, 2);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.14)';
    ctx.fillRect(px + 14 - wave * 3, py + 28, 14, 2);

    // Raindrop ripple ring
    const rippleProgress = ((time * 0.0012 + (hash % 10) * 0.1) % 1);
    if (hash % 2 === 0) {
      ctx.strokeStyle = `rgba(165, 243, 252, ${0.32 * (1 - rippleProgress)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(
        px + ts * 0.5,
        py + ts * 0.55,
        4 + rippleProgress * 12,
        2 + rippleProgress * 6,
        0,
        0,
        Math.PI * 2,
      );
      ctx.stroke();
    }
    return;
  }

  if (tile === 'grass_tall') {
    // Rich mossy patch floor
    ctx.fillStyle = '#0A2220';
    ctx.fillRect(px, py, ts, ts);

    const dist = Math.hypot(playerX - tx, playerY - ty);
    const stepBend = dist < 0.85 ? Math.sin(time * 0.02) * 5 : 0;

    // Draw 5 layered bioluminescent blades
    for (let i = 0; i < 5; i += 1) {
      const bx = px + 6 + i * 8 + (hash % 3);
      const by = py + ts - 6 - ((i % 2) * 6);
      const sway =
        Math.sin(time * 0.0032 + tx * 0.7 + ty * 0.5 + i) * 3.2 + stepBend;

      ctx.strokeStyle = i % 2 === 0 ? '#10B981' : '#0D9488';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + sway * 0.5, by - 11, bx + sway, by - 21);
      ctx.stroke();

      // Bioluminescent tip dot
      ctx.fillStyle = i % 3 === 0 ? '#67E8F9' : '#6EE7B7';
      ctx.beginPath();
      ctx.arc(bx + sway, by - 21, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (tile === 'wall') {
    // Context-aware wall style
    const isGlasshouse = map.ambientTone === 'greenhouse_warm';
    const isHighway = map.ambientTone === 'overpass_amber';

    ctx.fillStyle = isGlasshouse ? '#172932' : isHighway ? '#262C38' : '#1E2533';
    ctx.fillRect(px, py, ts, ts);

    // Top specular ledge
    ctx.fillStyle = isGlasshouse
      ? 'rgba(103, 232, 249, 0.25)'
      : isHighway
        ? 'rgba(245, 158, 11, 0.22)'
        : 'rgba(148, 163, 184, 0.22)';
    ctx.fillRect(px, py, ts, 5);

    // Structural panel line
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 2.5, py + 6.5, ts - 5, ts - 12);

    // South drop shadow edge
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.fillRect(px, py + ts - 6, ts, 6);
    return;
  }

  if (tile === 'door') {
    const obj = map.objects.find((o) => o.x === tx && o.y === ty);
    const isLockedGate = Boolean(obj && obj.solid);
    if (isLockedGate) {
      ctx.fillStyle = '#1E1B24';
      ctx.fillRect(px, py, ts, ts);
      const pulse = 0.55 + Math.sin(time * 0.005) * 0.25;
      ctx.strokeStyle = `rgba(244, 63, 94, ${pulse})`;
      ctx.lineWidth = 2.5;
      for (let lineY = 12; lineY <= 36; lineY += 12) {
        ctx.beginPath();
        ctx.moveTo(px + 4, py + lineY);
        ctx.lineTo(px + ts - 4, py + lineY);
        ctx.stroke();
      }
      ctx.fillStyle = '#FDA4AF';
      ctx.fillRect(px + ts / 2 - 4, py + ts / 2 - 4, 8, 8);
    } else {
      ctx.fillStyle = '#162435';
      ctx.fillRect(px, py, ts, ts);
      const pulse = 0.5 + Math.sin(time * 0.006) * 0.35;
      ctx.fillStyle = `rgba(6, 182, 212, ${0.22 * pulse})`;
      drawRoundedRect(ctx, px + 6, py + 6, ts - 12, ts - 12, 8);
      ctx.fill();
      ctx.strokeStyle = `rgba(103, 232, 249, ${0.7 * pulse})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    return;
  }

  if (tile === 'campfire') {
    // Stone circle & charred wood
    ctx.fillStyle = '#334155';
    for (let a = 0; a < 6; a += 1) {
      const ang = (a / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(
        px + ts / 2 + Math.cos(ang) * 14,
        py + ts / 2 + Math.sin(ang) * 11 + 4,
        4.5,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.strokeStyle = '#573B26';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(px + 14, py + 30);
    ctx.lineTo(px + 34, py + 24);
    ctx.moveTo(px + 14, py + 24);
    ctx.lineTo(px + 34, py + 30);
    ctx.stroke();

    // Multi-layered flickering flame
    const flicker = Math.sin(time * 0.015) * 2.2;
    ctx.fillStyle = 'rgba(249, 115, 22, 0.9)';
    ctx.beginPath();
    ctx.moveTo(px + 17, py + 28);
    ctx.quadraticCurveTo(px + 24 + flicker, py + 4, px + 31, py + 28);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(251, 191, 36, 0.95)';
    ctx.beginPath();
    ctx.moveTo(px + 20, py + 28);
    ctx.quadraticCurveTo(px + 24 - flicker * 0.7, py + 11, px + 28, py + 28);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FEF3C7';
    ctx.beginPath();
    ctx.arc(px + 24, py + 24, 3, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (tile === 'vending') {
    const isTerminal = Boolean(
      map.objects.find((o) => o.x === tx && o.y === ty && o.openPetStorage),
    );
    drawRoundedRect(ctx, px + 7, py + 4, ts - 14, ts - 8, 6);
    ctx.fillStyle = isTerminal ? '#142634' : '#1E293B';
    ctx.fill();
    ctx.strokeStyle = isTerminal ? '#34D399' : '#38BDF8';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Flickering display screen
    const flicker = Math.sin(time * 0.011 + tx) > -0.75 ? 0.92 : 0.35;
    ctx.fillStyle = isTerminal
      ? `rgba(16, 185, 129, ${flicker})`
      : `rgba(6, 182, 212, ${flicker})`;
    drawRoundedRect(ctx, px + 12, py + 10, ts - 24, 15, 3);
    ctx.fill();
    ctx.fillStyle = '#07090F';
    ctx.fillRect(px + 13, py + 30, ts - 26, 6);
    return;
  }

  if (tile === 'chest') {
    const obj = map.objects.find((o) => o.x === tx && o.y === ty);
    const looted = Boolean(obj?.setFlag && storyFlags[obj.setFlag]);
    drawRoundedRect(ctx, px + 8, py + 12, ts - 16, ts - 20, 5);
    ctx.fillStyle = looted ? '#1C222D' : '#312A22';
    ctx.fill();
    ctx.strokeStyle = looted ? '#475569' : '#F59E0B';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = looted ? '#475569' : '#FBBF24';
    ctx.fillRect(px + 8, py + 21, ts - 16, 3);
    ctx.fillRect(px + ts / 2 - 3, py + 19, 6, 8);
  }
}

function drawPlayerSprite(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  dir: Direction,
  walkPhase: number,
  moving: boolean,
  avatar: CustomAvatar,
) {
  const palette =
    ARMOR_PALETTE_OPTIONS.find((p) => p.id === avatar.armorPalette) ??
    ARMOR_PALETTE_OPTIONS[2];
  const visor =
    VISOR_STYLE_OPTIONS.find((v) => v.id === avatar.visorStyle) ??
    VISOR_STYLE_OPTIONS[0];

  const bob = moving ? Math.abs(Math.sin(walkPhase * Math.PI * 2)) * 3.5 : 0;

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 16, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  const stride = moving ? Math.sin(walkPhase * Math.PI * 2) * 3.5 : 0;
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(cx - 6, cy + 6 + stride * 0.4, 5, 9);
  ctx.fillRect(cx + 1, cy + 6 - stride * 0.4, 5, 9);

  // Coat / Armor Torso
  drawRoundedRect(ctx, cx - 10, cy - 6 - bob, 20, 16, 5);
  ctx.fillStyle = palette.primaryHex;
  ctx.fill();
  ctx.strokeStyle = palette.trimHex;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Core badge
  ctx.fillStyle = palette.trimHex;
  ctx.beginPath();
  ctx.arc(cx, cy + 1 - bob, 2.4, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.fillStyle = avatar.skinTone;
  ctx.beginPath();
  ctx.arc(cx, cy - 13 - bob, 9.5, 0, Math.PI * 2);
  ctx.fill();

  // Hair cap
  ctx.fillStyle = avatar.hairStyle === 'ash_sweep' ? '#CBD5E1' : '#1E293B';
  ctx.beginPath();
  ctx.arc(cx, cy - 15 - bob, 10, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();

  // Directional Visor
  if (dir !== 'up') {
    const visorX = dir === 'left' ? cx - 8 : dir === 'right' ? cx + 1 : cx - 6;
    const visorW = dir === 'left' || dir === 'right' ? 7 : 12;
    ctx.fillStyle = visor.lensHex;
    drawRoundedRect(ctx, visorX, cy - 14 - bob, visorW, 3.5, 1.5);
    ctx.fill();
  }
}

function drawPetSprite(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  dir: Direction,
  walkPhase: number,
  moving: boolean,
  speciesId: CreatureSpeciesId,
  time: number,
) {
  const bob = moving
    ? Math.abs(Math.sin(walkPhase * Math.PI * 2)) * 3
    : Math.sin(time * 0.004) * 1.2;

  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 13, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  const faceOffset = dir === 'left' ? -3 : dir === 'right' ? 3 : 0;

  if (speciesId === 'moss_tort') {
    // Mossy shell dome
    ctx.fillStyle = '#0F2E24';
    ctx.strokeStyle = '#10B981';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2 - bob, 11, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#34D399';
    ctx.beginPath();
    ctx.arc(cx - 2, cy - 1 - bob, 3, 0, Math.PI * 2);
    ctx.fill();

    // Mech head
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(cx + faceOffset * 2.5, cy + 4 - bob, 4.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (speciesId === 'rust_beetle') {
    ctx.fillStyle = '#2B1F16';
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 1 - bob, 9.5, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Beetle horn
    ctx.fillStyle = '#FBBF24';
    ctx.beginPath();
    ctx.moveTo(cx + faceOffset, cy - 13 - bob);
    ctx.lineTo(cx - 3, cy - 6 - bob);
    ctx.lineTo(cx + 3, cy - 6 - bob);
    ctx.closePath();
    ctx.fill();
    return;
  }

  const isHound = speciesId === 'ember_hound';
  const accent = isHound ? '#F59E0B' : '#06B6D4';
  const bodyColor = isHound ? '#2A1D17' : '#13263B';

  // Tail flicker
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - faceOffset * 2, cy + 4 - bob);
  ctx.quadraticCurveTo(
    cx - faceOffset * 3 - 6,
    cy - 6 - bob + Math.sin(time * 0.01) * 2,
    cx - faceOffset * 2 - 8,
    cy - 10 - bob,
  );
  ctx.stroke();

  // Body
  drawRoundedRect(ctx, cx - 8, cy - 3 - bob, 16, 12, 5);
  ctx.fillStyle = bodyColor;
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Ears
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(cx - 6 + faceOffset, cy - 7 - bob);
  ctx.lineTo(cx - 3 + faceOffset, cy - 15 - bob);
  ctx.lineTo(cx + faceOffset, cy - 7 - bob);
  ctx.moveTo(cx + 1 + faceOffset, cy - 7 - bob);
  ctx.lineTo(cx + 5 + faceOffset, cy - 15 - bob);
  ctx.lineTo(cx + 7 + faceOffset, cy - 7 - bob);
  ctx.fill();

  // Head
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.arc(cx + faceOffset, cy - 6 - bob, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Glowing eyes
  if (dir !== 'up') {
    ctx.fillStyle = isHound ? '#FDE68A' : '#67E8F9';
    ctx.fillRect(cx + faceOffset - 4, cy - 7 - bob, 3, 2);
    ctx.fillRect(cx + faceOffset + 1, cy - 7 - bob, 3, 2);
  }
}

function drawKaelenSprite(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  dir: Direction,
  walkPhase: number,
  moving: boolean,
  injuredPose = false,
) {
  const bob = moving ? Math.abs(Math.sin(walkPhase * Math.PI * 2)) * 3.2 : 0;

  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 16, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Charcoal scout coat
  drawRoundedRect(ctx, cx - 10, cy - 7 - bob, 20, 18, 5);
  ctx.fillStyle = '#1E2433';
  ctx.fill();
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Shoulder white bandage detail
  ctx.fillStyle = injuredPose ? '#FECACA' : '#E2E8F0';
  ctx.fillRect(cx - 10, cy - 6 - bob, 6, 5);

  // Glowing tactical cyan collar
  ctx.strokeStyle = '#06B6D4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 6, cy - 7 - bob);
  ctx.lineTo(cx + 6, cy - 7 - bob);
  ctx.stroke();

  // Head
  ctx.fillStyle = '#E6C6B1';
  ctx.beginPath();
  ctx.arc(cx, cy - 14 - bob, 9.2, 0, Math.PI * 2);
  ctx.fill();

  // Raven dark swept hair
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(cx, cy - 16 - bob, 10, Math.PI * 0.85, Math.PI * 2.15);
  ctx.fill();

  if (dir !== 'up') {
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(cx - 4, cy - 14 - bob, 2.5, 2.2);
    ctx.fillRect(cx + 2, cy - 14 - bob, 2.5, 2.2);
  }
}

function drawDroneSprite(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  time: number,
) {
  const hover = Math.sin(time * 0.008 + cx) * 3;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 14, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = '#F43F5E';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy - 4 + hover, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FB7185';
  ctx.beginPath();
  ctx.arc(cx, cy - 4 + hover, 3.2, 0, Math.PI * 2);
  ctx.fill();
}

export function renderExplorationScene(input: WorldRenderInput): void {
  const {
    ctx,
    width,
    height,
    time,
    map,
    player,
    pet,
    kaelenFollower,
    avatar,
    petSpeciesId,
    storyFlags,
    facingObject,
    grassParticles,
    ambientSpores,
  } = input;

  const ts = map.tileSize;
  const mapPixelW = map.width * ts;
  const mapPixelH = map.height * ts;

  const playerPx = (player.x + 0.5) * ts;
  const playerPy = (player.y + 0.5) * ts;

  const camX =
    mapPixelW <= width
      ? -(width - mapPixelW) / 2
      : Math.max(0, Math.min(mapPixelW - width, playerPx - width / 2));
  const camY =
    mapPixelH <= height
      ? -(height - mapPixelH) / 2
      : Math.max(0, Math.min(mapPixelH - height, playerPy - height / 2));

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#07090F';
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.translate(-Math.round(camX), -Math.round(camY));

  // 1. Tile Map
  for (let ty = 0; ty < map.height; ty += 1) {
    for (let tx = 0; tx < map.width; tx += 1) {
      drawTile(
        ctx,
        map,
        tx,
        ty,
        tx * ts,
        ty * ts,
        ts,
        time,
        storyFlags,
        player.x,
        player.y,
      );
    }
  }

  // 2. Dynamic Warm Light Pools (Campfire & Vending Machine)
  for (const obj of map.objects) {
    if (obj.type === 'campfire') {
      const pulse = 0.92 + Math.sin(time * 0.008) * 0.08;
      const cx = (obj.x + 0.5) * ts;
      const cy = (obj.y + 0.5) * ts;
      const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, 165 * pulse);
      grad.addColorStop(0, 'rgba(245, 158, 11, 0.36)');
      grad.addColorStop(0.5, 'rgba(249, 115, 22, 0.14)');
      grad.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(cx - 170, cy - 170, 340, 340);
    } else if (obj.type === 'vending' || obj.type === 'terminal') {
      const flicker = 0.85 + Math.sin(time * 0.009) * 0.15;
      const cx = (obj.x + 0.5) * ts;
      const cy = (obj.y + 0.5) * ts;
      const color = obj.openPetStorage ? '16, 185, 129' : '6, 182, 212';
      const grad = ctx.createRadialGradient(cx, cy, 6, cx, cy, 105 * flicker);
      grad.addColorStop(0, `rgba(${color}, 0.25)`);
      grad.addColorStop(1, `rgba(${color}, 0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(cx - 110, cy - 110, 220, 220);
    }
  }

  // 3. Y-Sorted Characters & Dynamic Actors
  type DrawableActor = { sortY: number; draw: () => void };
  const actors: DrawableActor[] = [];

  // Kaelen Ambush Scene preview before kael_joined
  if (map.id === 'ruined_highway' && !storyFlags.kael_joined) {
    actors.push({
      sortY: 6.5 * ts,
      draw: () => drawKaelenSprite(ctx, 15.5 * ts, 6.5 * ts, 'left', 0, false, true),
    });
    actors.push({
      sortY: 5.5 * ts,
      draw: () => drawDroneSprite(ctx, 15.5 * ts, 5.4 * ts, time),
    });
    actors.push({
      sortY: 7.5 * ts,
      draw: () => drawDroneSprite(ctx, 15.5 * ts, 7.4 * ts, time + 400),
    });
  }

  // Kaelen NPC at Greenhouse Camp
  if (map.id === 'greenhouse_camp' && storyFlags.kael_joined) {
    actors.push({
      sortY: 5.5 * ts,
      draw: () => drawKaelenSprite(ctx, 11.5 * ts, 5.5 * ts, 'down', 0, false, false),
    });
  }

  if (kaelenFollower) {
    actors.push({
      sortY: (kaelenFollower.y + 0.5) * ts,
      draw: () =>
        drawKaelenSprite(
          ctx,
          (kaelenFollower.x + 0.5) * ts,
          (kaelenFollower.y + 0.5) * ts,
          kaelenFollower.dir,
          kaelenFollower.walkPhase,
          kaelenFollower.moving,
        ),
    });
  }

  if (pet) {
    actors.push({
      sortY: (pet.y + 0.5) * ts,
      draw: () =>
        drawPetSprite(
          ctx,
          (pet.x + 0.5) * ts,
          (pet.y + 0.5) * ts,
          pet.dir,
          pet.walkPhase,
          pet.moving,
          petSpeciesId,
          time,
        ),
    });
  }

  actors.push({
    sortY: playerPy,
    draw: () =>
      drawPlayerSprite(
        ctx,
        playerPx,
        playerPy,
        player.dir,
        player.walkPhase,
        player.moving,
        avatar,
      ),
  });

  actors.sort((a, b) => a.sortY - b.sortY);
  for (const actor of actors) {
    actor.draw();
  }

  // 4. Grass Rustle Particles
  for (const p of grassParticles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 5. Floating Glowing [E] Interaction Prompt Badge
  if (facingObject) {
    const bob = Math.sin(time * 0.006) * 3;
    const bx = (facingObject.x + 0.5) * ts;
    const by = facingObject.y * ts - 12 + bob;

    drawRoundedRect(ctx, bx - 15, by - 13, 30, 24, 7);
    ctx.fillStyle = 'rgba(7, 9, 15, 0.9)';
    ctx.fill();
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = '#E0F2FE';
    ctx.font = 'bold 12px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('E', bx, by - 1);
  }

  ctx.restore();

  // 6. Shinkai-Style Twilight / Sunset Atmospheric Overlay (Screen Space)
  const skyWash = ctx.createLinearGradient(0, 0, width, height);
  if (map.ambientTone === 'greenhouse_warm') {
    skyWash.addColorStop(0, 'rgba(245, 158, 11, 0.11)');
    skyWash.addColorStop(0.5, 'rgba(16, 185, 129, 0.05)');
    skyWash.addColorStop(1, 'rgba(15, 23, 42, 0.28)');
  } else if (map.ambientTone === 'overpass_amber') {
    skyWash.addColorStop(0, 'rgba(249, 115, 22, 0.14)');
    skyWash.addColorStop(0.55, 'rgba(79, 70, 229, 0.1)');
    skyWash.addColorStop(1, 'rgba(7, 9, 15, 0.32)');
  } else {
    skyWash.addColorStop(0, 'rgba(99, 102, 241, 0.13)');
    skyWash.addColorStop(0.5, 'rgba(6, 182, 212, 0.07)');
    skyWash.addColorStop(1, 'rgba(7, 9, 15, 0.34)');
  }
  ctx.fillStyle = skyWash;
  ctx.fillRect(0, 0, width, height);

  // Diagonal Shinkai Sunbeam Shafts
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const beamGrad = ctx.createLinearGradient(0, 0, width * 0.65, height * 0.75);
  beamGrad.addColorStop(
    0,
    map.ambientTone === 'greenhouse_warm'
      ? 'rgba(251, 191, 36, 0.08)'
      : 'rgba(103, 232, 249, 0.06)',
  );
  beamGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(width * 0.42, 0);
  ctx.lineTo(width * 0.75, height);
  ctx.lineTo(width * 0.18, height);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Drifting Twilight Spores & Petals
  for (const s of ambientSpores) {
    ctx.fillStyle =
      s.hue === 'amber'
        ? `rgba(251, 191, 36, ${s.alpha})`
        : s.hue === 'rose'
          ? `rgba(251, 113, 133, ${s.alpha})`
          : s.hue === 'emerald'
            ? `rgba(52, 211, 153, ${s.alpha})`
            : `rgba(103, 232, 249, ${s.alpha})`;
    ctx.beginPath();
    ctx.arc(s.x * width, s.y * height, s.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}
