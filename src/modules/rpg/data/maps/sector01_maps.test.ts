import { describe, expect, it } from 'vitest';
import { createDefaultAvatar } from '../customization';
import { getActivePartyMembers } from '../party';
import { createNewSave, migrateRpgSave } from '../../engine/saveStore';
import {
  RPG_TILE_SIZE,
  SECTOR_01_MAPS,
  isTileWalkable,
} from './sector01_maps';

describe('Sector 01 Exploration Maps & Phase 1 Schema', () => {
  it('defines 3 seamless 48px-tile connected maps with exact dimensions', () => {
    const bus = SECTOR_01_MAPS.abandoned_bus_stop;
    const highway = SECTOR_01_MAPS.ruined_highway;
    const camp = SECTOR_01_MAPS.greenhouse_camp;

    expect(bus.tileSize).toBe(RPG_TILE_SIZE);
    expect(bus.width).toBe(20);
    expect(bus.height).toBe(14);
    expect(bus.tiles.length).toBe(14);
    expect(bus.tiles.every((row) => row.length === 20)).toBe(true);

    expect(highway.width).toBe(22);
    expect(highway.height).toBe(14);
    expect(highway.tiles.length).toBe(14);
    expect(highway.tiles.every((row) => row.length === 22)).toBe(true);

    expect(camp.width).toBe(18);
    expect(camp.height).toBe(14);
    expect(camp.tiles.length).toBe(14);
    expect(camp.tiles.every((row) => row.length === 18)).toBe(true);

    // Portal targets exist and spawn coordinates are walkable
    for (const map of Object.values(SECTOR_01_MAPS)) {
      for (const obj of map.objects) {
        if (obj.leadsToMap) {
          const dest = SECTOR_01_MAPS[obj.leadsToMap];
          expect(dest).toBeDefined();
          expect(
            isTileWalkable(dest, obj.spawnX ?? dest.spawnX, obj.spawnY ?? dest.spawnY, {}),
          ).toBe(true);
        }
      }
    }
  });

  it('enforces collisions on walls, water, and solid objects while allowing tall grass and portals', () => {
    const bus = SECTOR_01_MAPS.abandoned_bus_stop;
    expect(isTileWalkable(bus, 0, 0, {})).toBe(false); // wall
    expect(isTileWalkable(bus, 7, 3, {})).toBe(false); // vending machine
    expect(isTileWalkable(bus, 3, 9, {})).toBe(false); // loot chest
    expect(isTileWalkable(bus, 3, 10, {})).toBe(false); // water puddle
    expect(isTileWalkable(bus, 13, 6, {})).toBe(true); // tall grass
    expect(isTileWalkable(bus, 9, 0, {})).toBe(true); // north portal
  });

  it('initializes new save fields and unlocks Kaelen party member via story flag kael_joined', () => {
    const save = createNewSave(createDefaultAvatar(), 'volt_fox');
    expect(save.bondLevel).toBe(0);
    expect(save.bondEventsSeen).toEqual([]);
    expect(save.inventory.capture_core).toBeGreaterThanOrEqual(2);
    expect(save.capturedPets).toHaveLength(1);
    expect(save.activePetIndex).toBe(0);

    expect(getActivePartyMembers(save).map((m) => m.id)).toEqual(['player']);

    const withKael = {
      ...save,
      storyFlags: { ...save.storyFlags, kael_joined: true },
    };
    expect(getActivePartyMembers(withKael).map((m) => m.id)).toEqual([
      'player',
      'kaelen',
    ]);

    // Legacy save migration fills Phase 1 defaults cleanly
    const migrated = migrateRpgSave({
      version: 1,
      avatar: createDefaultAvatar(),
      petId: 'moss_tort',
    });
    expect(migrated?.capturedPets[0].speciesId).toBe('moss_tort');
    expect(migrated?.inventory.med_patch).toBeGreaterThan(0);
    expect(migrated?.bondLevel).toBe(0);
  });
});
