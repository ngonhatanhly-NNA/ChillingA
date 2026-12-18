import { describe, expect, it } from 'vitest';
import { SECTOR_01_MAPS } from '../data/maps/sector01_maps';
import {
  MIN_SAFE_GRASS_STEPS,
  canStepToTile,
  evaluateTallGrassStep,
  findFacingInteractable,
  findStepTrigger,
  pushTrailNode,
  type TrailNode,
} from './worldEngine';

describe('Ashes & Bond worldEngine — Exploration, Followers & Tall Grass', () => {
  it('maintains HGSS follower trail positions accurately behind the player', () => {
    let trail: TrailNode[] = [
      { x: 3, y: 6, dir: 'right' },
      { x: 2, y: 6, dir: 'right' },
    ];

    // Step 1: player moves from (4,6) to (5,6)
    trail = pushTrailNode(trail, { x: 4, y: 6, dir: 'right' });
    expect(trail[0]).toEqual({ x: 4, y: 6, dir: 'right' }); // Pet 1 tile behind
    expect(trail[1]).toEqual({ x: 3, y: 6, dir: 'right' }); // Kaelen 1 tile behind pet

    // Step 2: player turns north from (5,6) to (5,5)
    trail = pushTrailNode(trail, { x: 5, y: 6, dir: 'up' });
    expect(trail[0]).toEqual({ x: 5, y: 6, dir: 'up' });
    expect(trail[1]).toEqual({ x: 4, y: 6, dir: 'right' });
  });

  it('detects facing interactables and respects story flag visibility', () => {
    const busStop = SECTOR_01_MAPS.abandoned_bus_stop;
    const vending = findFacingInteractable(busStop, 7, 4, 'up', {});
    expect(vending?.id).toBe('bus_vending');

    const chest = findFacingInteractable(busStop, 4, 9, 'left', {});
    expect(chest?.id).toBe('bus_chest_cores');

    const camp = SECTOR_01_MAPS.greenhouse_camp;
    const campfire = findFacingInteractable(camp, 8, 6, 'right', {});
    expect(campfire?.id).toBe('greenhouse_campfire');

    // Kaelen NPC at (11,5) only appears after kael_joined
    expect(findFacingInteractable(camp, 11, 6, 'up', {})).toBeNull();
    expect(
      findFacingInteractable(camp, 11, 6, 'up', { kael_joined: true })?.id,
    ).toBe('greenhouse_kaelen_npc');

    // North gate shows locked Chapter 2 message
    const northGate = findFacingInteractable(camp, 8, 1, 'up', {});
    expect(northGate?.description).toContain('Chương 2');
  });

  it('triggers Kaelen ambush step event once on ruined_highway', () => {
    const highway = SECTOR_01_MAPS.ruined_highway;
    expect(canStepToTile(highway, 13, 6, {})).toBe(true);

    const ambush = findStepTrigger(highway, 13, 6, {});
    expect(ambush?.dialogueId).toBe('kaelen_ambush');

    // Once triggered, does not re-trigger
    const afterFlag = findStepTrigger(highway, 13, 6, {
      kaelen_ambush_triggered: true,
    });
    expect(afterFlag).toBeNull();
  });

  it('enforces a 4-step tall grass cooldown before rolling wild encounters', () => {
    const busStop = SECTOR_01_MAPS.abandoned_bus_stop;
    let safeSteps = 0;

    // Steps 1, 2, 3 must NEVER trigger an encounter even with rng() === 0
    for (let i = 0; i < MIN_SAFE_GRASS_STEPS - 1; i += 1) {
      const res = evaluateTallGrassStep(busStop, 13, 6, safeSteps, () => 0);
      expect(res.isTallGrass).toBe(true);
      expect(res.encounter).toBeNull();
      safeSteps = res.nextSafeSteps;
    }
    expect(safeSteps).toBe(3);

    // Step 4 with low rng triggers a wild encounter and resets step counter
    const triggered = evaluateTallGrassStep(busStop, 13, 6, safeSteps, () => 0.05);
    expect(triggered.encounter).not.toBeNull();
    expect(['wild_volt_fox', 'wild_rust_beetle']).toContain(
      triggered.encounter?.enemyId,
    );
    expect(triggered.nextSafeSteps).toBe(0);

    // Normal road tile does not increment grass counter
    const roadStep = evaluateTallGrassStep(busStop, 5, 6, 2, () => 0);
    expect(roadStep.isTallGrass).toBe(false);
    expect(roadStep.nextSafeSteps).toBe(2);
    expect(roadStep.encounter).toBeNull();
  });
});
