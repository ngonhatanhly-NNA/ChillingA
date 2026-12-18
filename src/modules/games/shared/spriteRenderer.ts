export type ParticleKind =
  | 'dust'
  | 'droplet'
  | 'sparkle'
  | 'coin'
  | 'leaf'
  | 'smoke';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  age: number;
  lifetime: number;
  gravity: number;
  kind: ParticleKind;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  age: number;
  lifetime: number;
  vy: number;
}

export interface ChibiCharacterOptions {
  x: number;
  y: number;
  facing: 'up' | 'down' | 'left' | 'right';
  walkPhase: number;
  isMoving: boolean;
  animTime: number;
  bodyColor: string;
  hatColor: string;
  hatBrimColor?: string;
  hairColor?: string;
  skinColor?: string;
  backpackColor?: string;
  tool?: 'hoe' | 'water' | 'basket' | null;
  actionProgress?: number;
}

export interface ParticleBurstOptions {
  x: number;
  y: number;
  count: number;
  kind: ParticleKind;
  colors: readonly string[];
  speedMin?: number;
  speedMax?: number;
  sizeMin?: number;
  sizeMax?: number;
  lifetime?: number;
  gravity?: number;
  baseAngle?: number;
  spread?: number;
  rng?: () => number;
}

/**
 * Draw a soft ellipse ground shadow underneath characters or objects.
 */
export function drawSoftShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  alpha: number = 0.34,
): void {
  ctx.save();
  ctx.fillStyle = `rgba(6, 10, 16, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Spawn a burst of particles with randomized velocities and colors.
 */
export function spawnBurstParticles(
  existing: readonly Particle[],
  options: ParticleBurstOptions,
): Particle[] {
  const rng = options.rng ?? Math.random;
  const speedMin = options.speedMin ?? 24;
  const speedMax = options.speedMax ?? 80;
  const sizeMin = options.sizeMin ?? 2.5;
  const sizeMax = options.sizeMax ?? 5;
  const lifetime = options.lifetime ?? 0.65;
  const gravity = options.gravity ?? 90;
  const baseAngle = options.baseAngle ?? -Math.PI / 2;
  const spread = options.spread ?? Math.PI * 2;

  const created: Particle[] = [];
  for (let i = 0; i < options.count; i += 1) {
    const angle = baseAngle + (rng() - 0.5) * spread;
    const speed = speedMin + rng() * (speedMax - speedMin);
    const size = sizeMin + rng() * (sizeMax - sizeMin);
    const color =
      options.colors[Math.floor(rng() * options.colors.length) % options.colors.length];

    created.push({
      x: options.x,
      y: options.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size,
      color,
      alpha: 1,
      age: 0,
      lifetime: lifetime * (0.75 + rng() * 0.5),
      gravity,
      kind: options.kind,
    });
  }

  // Cap total particles to keep Canvas rendering light
  const combined = [...existing, ...created];
  return combined.length > 160 ? combined.slice(combined.length - 160) : combined;
}

/**
 * Advance particle positions, gravity, and fade-out alpha.
 */
export function updateParticles(
  particles: readonly Particle[],
  dt: number,
): Particle[] {
  if (particles.length === 0 || dt <= 0) {
    return particles as Particle[];
  }

  const next: Particle[] = [];
  for (const p of particles) {
    const age = p.age + dt;
    if (age >= p.lifetime) {
      continue;
    }
    const vy = p.vy + p.gravity * dt;
    next.push({
      ...p,
      x: p.x + p.vx * dt,
      y: p.y + vy * dt,
      vy,
      age,
      alpha: Math.max(0, 1 - age / p.lifetime),
    });
  }
  return next;
}

/**
 * Render active particles onto a 2D Canvas context.
 */
export function renderParticles(
  ctx: CanvasRenderingContext2D,
  particles: readonly Particle[],
): void {
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;

    if (p.kind === 'sparkle') {
      const r = p.size;
      ctx.translate(p.x, p.y);
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.4);
      ctx.lineTo(r * 0.45, -r * 0.45);
      ctx.lineTo(r * 1.4, 0);
      ctx.lineTo(r * 0.45, r * 0.45);
      ctx.lineTo(0, r * 1.4);
      ctx.lineTo(-r * 0.45, r * 0.45);
      ctx.lineTo(-r * 1.4, 0);
      ctx.lineTo(-r * 0.45, -r * 0.45);
      ctx.closePath();
      ctx.fill();
    } else if (p.kind === 'coin') {
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (p.kind === 'droplet') {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size * 0.7, p.size * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'leaf') {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.age * 4);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 1.2, p.size * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

export function createFloatingText(
  x: number,
  y: number,
  text: string,
  color: string,
  lifetime: number = 1.25,
): FloatingText {
  return {
    x,
    y,
    text,
    color,
    age: 0,
    lifetime,
    vy: -26,
  };
}

export function updateFloatingTexts(
  texts: readonly FloatingText[],
  dt: number,
): FloatingText[] {
  if (texts.length === 0 || dt <= 0) {
    return texts as FloatingText[];
  }
  const next: FloatingText[] = [];
  for (const item of texts) {
    const age = item.age + dt;
    if (age >= item.lifetime) {
      continue;
    }
    next.push({
      ...item,
      y: item.y + item.vy * dt,
      age,
    });
  }
  return next;
}

export function renderFloatingTexts(
  ctx: CanvasRenderingContext2D,
  texts: readonly FloatingText[],
): void {
  for (const item of texts) {
    const alpha = Math.max(0, 1 - item.age / item.lifetime);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '700 13px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = 'rgba(9, 13, 20, 0.9)';
    ctx.strokeText(item.text, item.x, item.y);
    ctx.fillStyle = item.color;
    ctx.fillText(item.text, item.x, item.y);
    ctx.restore();
  }
}

/**
 * Draw a crisp pixel-art grid centered at (cx, cy) with optional dark outline.
 */
export function drawPixelMatrix(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  pixelSize: number,
  matrix: readonly string[],
  palette: Record<string, string>,
  outlineColor: string = '#0f172a',
): void {
  const rows = matrix.length;
  const cols = matrix[0]?.length ?? 0;
  const startX = Math.round(cx - (cols * pixelSize) / 2);
  const startY = Math.round(cy - (rows * pixelSize) / 2);

  if (outlineColor) {
    ctx.fillStyle = outlineColor;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const ch = matrix[r][c];
        if (ch !== '.' && palette[ch]) {
          ctx.fillRect(
            startX + c * pixelSize - 1,
            startY + r * pixelSize - 1,
            pixelSize + 2,
            pixelSize + 2,
          );
        }
      }
    }
  }

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const ch = matrix[r][c];
      const color = palette[ch];
      if (ch !== '.' && color) {
        ctx.fillStyle = color;
        ctx.fillRect(
          startX + c * pixelSize,
          startY + r * pixelSize,
          pixelSize,
          pixelSize,
        );
      }
    }
  }
}

/**
 * Draw a crisp 2-frame animated Chibi character with dark outline, blinking eyes, and optional tool swing.
 */
export function drawChibiCharacter(
  ctx: CanvasRenderingContext2D,
  opts: ChibiCharacterOptions,
): void {
  const skin = opts.skinColor ?? '#fde68a';
  const hair = opts.hairColor ?? '#451a03';
  const backpack = opts.backpackColor ?? '#92400e';
  const brim = opts.hatBrimColor ?? opts.hatColor;
  const strideFrame = opts.isMoving ? (Math.floor(opts.walkPhase) % 2 === 0 ? -1 : 1) : 0;
  const bob = opts.isMoving ? Math.abs(Math.sin(opts.walkPhase * Math.PI)) * -2.2 : Math.sin(opts.animTime * 2) * 0.6;
  const isBlinking = Math.sin(opts.animTime * 1.4) > 0.96;

  ctx.save();
  drawSoftShadow(ctx, opts.x, opts.y + 13, 11, 4.5, 0.36);

  ctx.translate(opts.x, opts.y + bob);

  // Backpack when facing left/right/up
  if (opts.facing === 'up') {
    ctx.fillStyle = backpack;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-7, -2, 14, 11, 4);
    ctx.fill();
    ctx.stroke();
  } else if (opts.facing === 'left' || opts.facing === 'right') {
    const bx = opts.facing === 'left' ? 3 : -9;
    ctx.fillStyle = backpack;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(bx, -1, 6, 10, 3);
    ctx.fill();
    ctx.stroke();
  }

  // Two-frame stepping feet
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.6;
  const leftFootY = 9 + (strideFrame === -1 ? -2.2 : 0);
  const rightFootY = 9 + (strideFrame === 1 ? -2.2 : 0);
  ctx.beginPath();
  ctx.ellipse(-3.8, leftFootY, 3.2, 2.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(3.8, rightFootY, 3.2, 2.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Chibi torso/overalls
  ctx.fillStyle = opts.bodyColor;
  ctx.beginPath();
  ctx.roundRect(-8, -1, 16, 11, 5);
  ctx.fill();
  ctx.stroke();

  // Head
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(0, -7, 8.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair tuft/back
  ctx.fillStyle = hair;
  if (opts.facing === 'up') {
    ctx.beginPath();
    ctx.arc(0, -8, 8.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, -10.5, 8.2, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
  }

  // Hat / cap
  ctx.fillStyle = opts.hatColor;
  ctx.beginPath();
  ctx.arc(0, -10, 8.8, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = brim;
  const brimOffset =
    opts.facing === 'left' ? -3 : opts.facing === 'right' ? 3 : 0;
  ctx.beginPath();
  ctx.ellipse(brimOffset, -10, 10.5, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Blinking expressive eyes (hidden when facing up)
  if (opts.facing !== 'up') {
    const shiftX = opts.facing === 'left' ? -2.6 : opts.facing === 'right' ? 2.6 : 0;
    const eyeLX = -3 + shiftX;
    const eyeRX = 3 + shiftX;
    const eyeY = -5.5;

    if (isBlinking) {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(eyeLX - 1.5, eyeY);
      ctx.lineTo(eyeLX + 1.5, eyeY);
      ctx.moveTo(eyeRX - 1.5, eyeY);
      ctx.lineTo(eyeRX + 1.5, eyeY);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(eyeLX, eyeY, 1.5, 0, Math.PI * 2);
      ctx.arc(eyeRX, eyeY, 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Cute cheek blush
      ctx.fillStyle = 'rgba(251, 113, 133, 0.45)';
      ctx.beginPath();
      ctx.arc(eyeLX - 1.8, eyeY + 2.4, 1.4, 0, Math.PI * 2);
      ctx.arc(eyeRX + 1.8, eyeY + 2.4, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Optional tool swing (for Cozy Farm farmer)
  if (opts.tool && (opts.actionProgress ?? 0) > 0) {
    const swing = Math.sin((opts.actionProgress ?? 0) * Math.PI) * 0.9;
    ctx.save();
    ctx.translate(8, 2);
    ctx.rotate(swing - 0.3);
    if (opts.tool === 'hoe') {
      ctx.strokeStyle = '#a16207';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(10, -10);
      ctx.stroke();
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(8, -13, 5, 3);
    } else if (opts.tool === 'water') {
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(1, -6, 9, 7, 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = '#d97706';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(1, -4, 9, 7, 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Draw subtle atmospheric sunlight or rain overlay over the Canvas scene.
 */
export function drawAmbientLighting(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: {
    mode: 'sunny' | 'rainy' | 'evening';
    animTime: number;
  },
): void {
  ctx.save();

  if (options.mode === 'sunny') {
    const grad = ctx.createRadialGradient(70, 30, 10, 70, 30, width * 0.65);
    grad.addColorStop(0, 'rgba(254, 240, 138, 0.14)');
    grad.addColorStop(0.45, 'rgba(251, 191, 36, 0.05)');
    grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  } else if (options.mode === 'rainy') {
    ctx.fillStyle = 'rgba(15, 35, 60, 0.24)';
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(125, 211, 252, 0.34)';
    ctx.lineWidth = 1.3;
    const dropCount = 34;
    for (let i = 0; i < dropCount; i += 1) {
      const rx = ((i * 97 + options.animTime * 110) % (width + 60)) - 30;
      const ry = ((i * 61 + options.animTime * 360) % (height + 40)) - 20;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 13);
      ctx.stroke();
    }
  } else {
    // Cozy evening golden vignette
    const grad = ctx.createRadialGradient(
      width / 2,
      height / 2,
      width * 0.25,
      width / 2,
      height / 2,
      width * 0.72,
    );
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(1, 'rgba(6, 10, 18, 0.36)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  ctx.restore();
}
