import { describe, expect, it } from 'vitest';
import {
  createFloatingText,
  spawnBurstParticles,
  updateFloatingTexts,
  updateParticles,
} from './spriteRenderer';

describe('shared spriteRenderer particles and floating text', () => {
  it('spawns, updates physics & alpha, and expires burst particles', () => {
    let particles = spawnBurstParticles([], {
      x: 100,
      y: 100,
      count: 6,
      kind: 'sparkle',
      colors: ['#facc15', '#ffffff'],
      speedMin: 20,
      speedMax: 40,
      lifetime: 0.5,
      gravity: 50,
      rng: () => 0.5,
    });

    expect(particles).toHaveLength(6);

    particles = updateParticles(particles, 0.25);
    expect(particles).toHaveLength(6);
    expect(particles[0].alpha).toBeLessThan(1);

    // Advance past lifetime -> all particles expire cleanly
    particles = updateParticles(particles, 0.5);
    expect(particles).toHaveLength(0);
  });

  it('updates floating texts upward and removes expired texts', () => {
    let texts = [createFloatingText(50, 120, '+40 xu', '#facc15', 1.0)];

    texts = updateFloatingTexts(texts, 0.4);
    expect(texts).toHaveLength(1);
    expect(texts[0].y).toBeLessThan(120);

    texts = updateFloatingTexts(texts, 0.7);
    expect(texts).toHaveLength(0);
  });
});
