import { isTileWalkable } from '../data/maps/sector01_maps';
import type {
  CreatureSpeciesId,
  Direction,
  MapDefinition,
  MapObject,
} from '../data/types';

export interface TrailNode {
  x: number;
  y: number;
  dir: Direction;
}

export const MIN_SAFE_GRASS_STEPS = 4;
export const GRASS_ENCOUNTER_CHANCE = 0.24;

export function getDeltaForDirection(dir: Direction): { dx: number; dy: number } {
  switch (dir) {
    case 'up':
      return { dx: 0, dy: -1 };
    case 'down':
      return { dx: 0, dy: 1 };
    case 'left':
      return { dx: -1, dy: 0 };
    case 'right':
      return { dx: 1, dy: 0 };
  }
}

export function isObjectVisible(
  obj: MapObject,
  storyFlags: Record<string, boolean>,
): boolean {
  if (obj.flagRequired && !storyFlags[obj.flagRequired]) {
    return false;
  }
  return true;
}

/**
 * Resolve the interactable object directly in front of the player (or under foot for portals).
 */
export function findFacingInteractable(
  map: MapDefinition,
  x: number,
  y: number,
  dir: Direction,
  storyFlags: Record<string, boolean>,
): MapObject | null {
  const { dx, dy } = getDeltaForDirection(dir);
  const fx = x + dx;
  const fy = y + dy;

  const frontObj = map.objects.find(
    (obj) =>
      obj.x === fx &&
      obj.y === fy &&
      obj.type !== 'trigger' &&
      isObjectVisible(obj, storyFlags),
  );
  if (frontObj) {
    return frontObj;
  }

  // Also allow interacting if standing adjacent/on a portal tile
  const underfoot = map.objects.find(
    (obj) =>
      obj.x === x &&
      obj.y === y &&
      obj.type === 'portal' &&
      isObjectVisible(obj, storyFlags),
  );
  return underfoot ?? null;
}

/**
 * Resolve step-on triggers (portals or story ambush zones).
 */
export function findStepTrigger(
  map: MapDefinition,
  x: number,
  y: number,
  storyFlags: Record<string, boolean>,
): MapObject | null {
  const match = map.objects.find((obj) => {
    if (obj.x !== x || obj.y !== y || !isObjectVisible(obj, storyFlags)) {
      return false;
    }
    if (obj.type === 'portal') {
      return true;
    }
    if (obj.type === 'trigger' && obj.triggerOnStep) {
      if (obj.setFlag && storyFlags[obj.setFlag]) {
        return false;
      }
      return true;
    }
    return false;
  });
  return match ?? null;
}

export function canStepToTile(
  map: MapDefinition,
  x: number,
  y: number,
  storyFlags: Record<string, boolean>,
): boolean {
  return isTileWalkable(map, x, y, storyFlags);
}

export function pushTrailNode(
  trail: readonly TrailNode[],
  node: TrailNode,
  maxLength = 6,
): TrailNode[] {
  const top = trail[0];
  if (top && top.x === node.x && top.y === node.y) {
    return [{ ...node }, ...trail.slice(1, maxLength)];
  }
  return [node, ...trail].slice(0, maxLength);
}

export function pickWildEncounter(
  map: MapDefinition,
  rng: () => number = Math.random,
): { enemyId: string; speciesId: CreatureSpeciesId } | null {
  if (!map.wildEncounters.length) {
    return null;
  }
  const totalWeight = map.wildEncounters.reduce((sum, e) => sum + e.weight, 0);
  let roll = rng() * totalWeight;
  for (const entry of map.wildEncounters) {
    roll -= entry.weight;
    if (roll <= 0) {
      return { enemyId: entry.enemyId, speciesId: entry.speciesId };
    }
  }
  const last = map.wildEncounters[map.wildEncounters.length - 1];
  return { enemyId: last.enemyId, speciesId: last.speciesId };
}

export function evaluateTallGrassStep(
  map: MapDefinition,
  tileX: number,
  tileY: number,
  safeStepsSoFar: number,
  rng: () => number = Math.random,
): {
  isTallGrass: boolean;
  nextSafeSteps: number;
  encounter: { enemyId: string; speciesId: CreatureSpeciesId } | null;
} {
  const tile = map.tiles[tileY]?.[tileX];
  if (tile !== 'grass_tall' || map.wildEncounters.length === 0) {
    return {
      isTallGrass: false,
      nextSafeSteps: safeStepsSoFar,
      encounter: null,
    };
  }

  const nextSteps = safeStepsSoFar + 1;
  if (nextSteps < MIN_SAFE_GRASS_STEPS) {
    return {
      isTallGrass: true,
      nextSafeSteps: nextSteps,
      encounter: null,
    };
  }

  if (rng() < GRASS_ENCOUNTER_CHANCE) {
    return {
      isTallGrass: true,
      nextSafeSteps: 0,
      encounter: pickWildEncounter(map, rng),
    };
  }

  return {
    isTallGrass: true,
    nextSafeSteps: nextSteps,
    encounter: null,
  };
}
