import { beforeEach, describe, expect, it } from 'vitest';
import { createDefaultAvatar } from '../data/customization';
import {
  BREAK_DAMAGE_MULTIPLIER,
  CAPTURE_BONUS_EXP,
  calculateCaptureProbability,
  createBattleState,
  executeEnemyTurn,
  executePlayerSkill,
  executeThrowCaptureCore,
  executeUseItem,
} from './battleEngine';
import {
  RPG_SAVE_STORAGE_KEY,
  applyRewardsToSave,
  createNewSave,
  expRequiredForLevel,
  loadRpgSave,
  migrateRpgSave,
  purchaseArmoryUpgrade,
  saveRpgData,
} from './saveStore';

describe('Ashes of Aether battleEngine & saveStore', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('orders turn queue by speed and regenerates AP on basic attack while consuming AP on skills', () => {
    const save = createNewSave(createDefaultAvatar(), 'volt_fox'); // volt_fox has highest SPD (25)
    let state = createBattleState(save, ['rust_drone'], 'Skirmish');

    expect(state.ap).toBe(3);
    expect(state.activeUnitUid).toBe('pet_companion');

    // Volt Fox uses basic arc_shot (0 cost, +1 AP, hits Volt weakness)
    state = executePlayerSkill(state, 'arc_shot', 'enemy_0_rust_drone', () => 0.99);
    expect(state.ap).toBe(4);
  });

  it('rejects skills when AP is insufficient', () => {
    const save = createNewSave(createDefaultAvatar(), 'volt_fox');
    const state = {
      ...createBattleState(save, ['rust_drone'], 'Low AP'),
      ap: 1,
    };

    const unchanged = executePlayerSkill(state, 'static_nova', 'enemy_0_rust_drone', () => 0.99);
    expect(unchanged).toBe(state);
  });

  it('triggers Weakness Break at 0 shield, applies 1.75x damage multiplier, and stuns enemy for 1 turn', () => {
    const save = createNewSave(createDefaultAvatar(), 'volt_fox');
    let state = createBattleState(save, ['scavenger_bot'], 'Break Test');
    // Force hero -> pet -> enemy turn order and give enemy 1 shield remaining (weak to volt)
    state = {
      ...state,
      activeUnitUid: 'hero_player',
      turnQueue: ['hero_player', 'pet_companion', 'enemy_0_scavenger_bot'],
      units: state.units.map((u) =>
        u.uid === 'enemy_0_scavenger_bot'
          ? { ...u, shield: 1, maxShield: 3, hp: 500, maxHp: 500 }
          : u,
      ),
    };

    // Hero hits with plasma_arc (volt, 2 breakDamage) -> breaks 1 shield -> enemy enters BROKEN
    const afterBreak = executePlayerSkill(
      state,
      'plasma_arc',
      'enemy_0_scavenger_bot',
      () => 0.99,
    );
    const brokenEnemy = afterBreak.units.find(
      (u) => u.uid === 'enemy_0_scavenger_bot',
    )!;
    expect(brokenEnemy.shield).toBe(0);
    expect(brokenEnemy.isBroken).toBe(true);
    expect(brokenEnemy.brokenTurnsRemaining).toBe(1);
    expect(
      afterBreak.logs.some((log) => log.text.includes('WEAKNESS BREAK')),
    ).toBe(true);

    // Pet acts while enemy is BROKEN -> enemy is stunned on its upcoming turn and recovers shield afterward
    const afterPetTurn = executePlayerSkill(
      afterBreak,
      'arc_shot',
      'enemy_0_scavenger_bot',
      () => 0.99,
    );
    expect(
      afterPetTurn.logs.some((log) => log.text.includes('bị choáng (BROKEN)')),
    ).toBe(true);
    const recoveredEnemy = afterPetTurn.units.find(
      (u) => u.uid === 'enemy_0_scavenger_bot',
    )!;
    expect(recoveredEnemy.isBroken).toBe(false);
    expect(recoveredEnemy.shield).toBe(3);

    // Verify player squad took zero damage from stunned enemy
    const heroAfter = afterPetTurn.units.find((u) => u.uid === 'hero_player')!;
    expect(heroAfter.hp).toBe(heroAfter.maxHp);

    // Direct 1.75x multiplier check while enemy is ALREADY broken before hit
    const brokenState = {
      ...state,
      ap: 5,
      activeUnitUid: 'hero_player',
      turnQueue: ['hero_player', 'pet_companion', 'enemy_0_scavenger_bot'],
      units: state.units.map((u) =>
        u.uid === 'enemy_0_scavenger_bot'
          ? { ...u, shield: 0, isBroken: true, brokenTurnsRemaining: 1, hp: 500, maxHp: 500 }
          : u,
      ),
    };
    const normalState = {
      ...brokenState,
      units: state.units.map((u) =>
        u.uid === 'enemy_0_scavenger_bot'
          ? { ...u, shield: 3, isBroken: false, brokenTurnsRemaining: 0, hp: 500, maxHp: 500 }
          : u,
      ),
    };

    const hitBroken = executePlayerSkill(
      brokenState,
      'kinetic_slash',
      'enemy_0_scavenger_bot',
      () => 0.99,
    );
    const hitNormal = executePlayerSkill(
      normalState,
      'kinetic_slash',
      'enemy_0_scavenger_bot',
      () => 0.99,
    );

    const dmgBroken =
      500 - hitBroken.units.find((u) => u.uid === 'enemy_0_scavenger_bot')!.hp;
    const dmgNormal =
      500 - hitNormal.units.find((u) => u.uid === 'enemy_0_scavenger_bot')!.hp;

    expect(dmgBroken).toBe(Math.round(dmgNormal * BREAK_DAMAGE_MULTIPLIER));
  });

  it('transitions cleanly to victory, awards EXP/Scrap, levels up, and handles defeat', () => {
    const save = createNewSave(createDefaultAvatar(), 'ember_hound');
    let state = createBattleState(save, ['rust_drone'], 'Finish Test');

    // Reduce enemy HP so 1 hit finishes battle
    state = {
      ...state,
      activeUnitUid: 'hero_player',
      units: state.units.map((u) =>
        u.uid === 'enemy_0_rust_drone' ? { ...u, hp: 5 } : u,
      ),
    };

    const won = executePlayerSkill(
      state,
      'kinetic_slash',
      'enemy_0_rust_drone',
      () => 0.99,
    );
    expect(won.phase).toBe('victory');
    expect(won.rewards.exp).toBeGreaterThan(0);
    expect(won.rewards.scrap).toBeGreaterThan(0);

    const rewardResult = applyRewardsToSave(save, {
      exp: expRequiredForLevel(1) + 10,
      scrap: won.rewards.scrap,
      countVictory: true,
    });
    expect(rewardResult.leveledUp).toBe(true);
    expect(rewardResult.nextSave.level).toBe(2);
    expect(rewardResult.nextSave.victories).toBe(1);

    // Defeat check when enemy kills last surviving player unit
    let doomState = {
      ...createBattleState(save, ['rust_drone'], 'Doom Test'),
      phase: 'enemy_turn' as const,
      activeUnitUid: 'enemy_0_rust_drone',
      units: createBattleState(save, ['rust_drone'], 'Doom Test').units.map((u) =>
        u.side === 'player'
          ? u.uid === 'hero_player'
            ? { ...u, hp: 1, barrierHp: 0 }
            : { ...u, hp: 0, barrierHp: 0 }
          : u,
      ),
    };
    const lost = executeEnemyTurn(doomState, () => 0.99);
    expect(lost.phase).toBe('defeat');
  });

  it('persists saves, migrates schema safely, and handles Armory upgrades', () => {
    const save = createNewSave(createDefaultAvatar(), 'moss_tort');
    save.scrap = 100;
    expect(saveRpgData(save)).toBe(true);

    const loaded = loadRpgSave(RPG_SAVE_STORAGE_KEY);
    expect(loaded?.petId).toBe('moss_tort');
    expect(loaded?.avatar.name).toBe('Kaelen');

    const { nextSave, upgraded } = purchaseArmoryUpgrade(loaded!, 'weapon');
    expect(upgraded).toBe(true);
    expect(nextSave.upgrades.weaponTier).toBe(1);

    // Simulate legacy v0 save missing newer fields
    const migrated = migrateRpgSave({
      version: 0,
      avatar: { name: 'Vex', originId: 'scrap_tinker' },
      petId: 'ember_hound',
    });
    expect(migrated).not.toBeNull();
    expect(migrated?.upgrades.weaponTier).toBe(0);
    expect(migrated?.unlockedSectors).toContain('sector_01');
  });

  it('calculates dynamic wild capture probability and executes THROW_CAPTURE_CORE', () => {
    const save = createNewSave(createDefaultAvatar(), 'volt_fox');
    const wildBattle = createBattleState(
      save,
      ['wild_rust_beetle'],
      'Hoang dã: Rust-Beetle',
      { isWild: true, wildSpeciesId: 'rust_beetle' },
    );
    const enemy = wildBattle.units.find((u) => u.side === 'enemy')!;

    // Full HP un-broken vs Low HP (<35%) + BROKEN
    const fullRate = calculateCaptureProbability(enemy);
    const weakenedEnemy = {
      ...enemy,
      hp: Math.floor(enemy.maxHp * 0.25),
      isBroken: true,
    };
    const brokenLowRate = calculateCaptureProbability(weakenedEnemy);
    expect(brokenLowRate).toBeGreaterThan(fullRate + 0.5);

    // Reject capture in non-wild battles
    const storyBattle = createBattleState(save, ['rust_drone'], 'Story Skirmish');
    const rejectedStory = executeThrowCaptureCore(storyBattle, undefined, () => 0.01);
    expect(rejectedStory.caught).toBe(false);
    expect(rejectedStory.state).toBe(storyBattle);

    // Failed throw deducts 1 core, keeps wild battle active, advances turn
    const failRes = executeThrowCaptureCore(
      { ...wildBattle, activeUnitUid: 'hero_player', phase: 'player_input' },
      enemy.uid,
      () => 0.99,
    );
    expect(failRes.caught).toBe(false);
    expect(failRes.shakes).toBe(1);
    expect(failRes.state.inventory.capture_core).toBe(
      save.inventory.capture_core - 1,
    );

    // Successful capture creates BioMechCreature and ends battle with bonus EXP
    const catchRes = executeThrowCaptureCore(
      {
        ...wildBattle,
        activeUnitUid: 'hero_player',
        phase: 'player_input',
        units: wildBattle.units.map((u) =>
          u.uid === enemy.uid ? weakenedEnemy : u,
        ),
      },
      enemy.uid,
      () => 0.1,
    );
    expect(catchRes.caught).toBe(true);
    expect(catchRes.shakes).toBe(3);
    expect(catchRes.state.phase).toBe('victory');
    expect(catchRes.state.capturedPet?.speciesId).toBe('rust_beetle');
    expect(catchRes.state.rewards.exp).toBe(
      wildBattle.rewards.exp + CAPTURE_BONUS_EXP,
    );
  });

  it('executes USE_ITEM for med_patch (HP heal) and volt_cell (+2 AP)', () => {
    const save = createNewSave(createDefaultAvatar(), 'volt_fox');
    let state = createBattleState(save, ['rust_drone'], 'Item Test');

    state = {
      ...state,
      ap: 1,
      activeUnitUid: 'hero_player',
      phase: 'player_input',
      turnQueue: ['hero_player', 'pet_companion', 'enemy_0_rust_drone'],
      units: state.units.map((u) =>
        u.uid === 'hero_player' ? { ...u, hp: 40 } : u,
      ),
    };

    const afterMed = executeUseItem(state, 'med_patch', 'hero_player');
    const heroAfterMed = afterMed.units.find((u) => u.uid === 'hero_player')!;
    expect(heroAfterMed.hp).toBe(110);
    expect(afterMed.inventory.med_patch).toBe(save.inventory.med_patch - 1);

    const afterVolt = executeUseItem(
      { ...afterMed, activeUnitUid: 'pet_companion', phase: 'player_input' },
      'volt_cell',
    );
    expect(afterVolt.ap).toBe(3); // 1 + 2 AP
    expect(afterVolt.inventory.volt_cell).toBe(save.inventory.volt_cell - 1);
  });

  it('applies Kaelen Synergy Bond Shield/Crit buffs and fires once-per-battle Assist Shot on Break', () => {
    const saveWithKael = {
      ...createNewSave(createDefaultAvatar(), 'volt_fox'),
      bondLevel: 3,
      storyFlags: { kael_joined: true },
    };

    let state = createBattleState(
      saveWithKael,
      ['scavenger_bot', 'rust_drone'],
      'Kaelen Co-op Test',
    );

    expect(state.kaelenSynergyActive).toBe(true);
    const hero = state.units.find((u) => u.uid === 'hero_player')!;
    const kaelen = state.units.find((u) => u.uid === 'ally_kaelen')!;
    expect(kaelen).toBeDefined();
    // +9% Shield (3% * bondLevel 3) on Hero
    expect(hero.barrierHp).toBe(Math.round(hero.maxHp * 0.09));

    // Set Scavenger Bot to 1 shield and high HP, then break it with Hero's plasma_arc
    state = {
      ...state,
      ap: 5,
      activeUnitUid: 'hero_player',
      phase: 'player_input',
      turnQueue: [
        'hero_player',
        'pet_companion',
        'ally_kaelen',
        'enemy_0_scavenger_bot',
        'enemy_1_rust_drone',
      ],
      units: state.units.map((u) =>
        u.uid === 'enemy_0_scavenger_bot'
          ? { ...u, shield: 1, hp: 400, maxHp: 400 }
          : u.uid === 'enemy_1_rust_drone'
            ? { ...u, shield: 1, hp: 400, maxHp: 400 }
            : u,
      ),
    };

    const afterFirstBreak = executePlayerSkill(
      state,
      'plasma_arc',
      'enemy_0_scavenger_bot',
      () => 0.99,
    );
    expect(afterFirstBreak.kaelenAssistUsed).toBe(true);
    expect(
      afterFirstBreak.logs.some((l) => l.text.includes('KAELEN ASSIST SHOT')),
    ).toBe(true);

    // Second Break in the same battle must NOT fire Assist Shot again
    const prevAssistLogCount = afterFirstBreak.logs.filter((l) =>
      l.text.includes('KAELEN ASSIST SHOT'),
    ).length;
    const afterSecondBreak = executePlayerSkill(
      { ...afterFirstBreak, activeUnitUid: 'pet_companion', phase: 'player_input' },
      'volt_fang',
      'enemy_1_rust_drone',
      () => 0.99,
    );
    const nextAssistLogCount = afterSecondBreak.logs.filter((l) =>
      l.text.includes('KAELEN ASSIST SHOT'),
    ).length;
    expect(prevAssistLogCount).toBe(1);
    expect(nextAssistLogCount).toBe(1);
  });
});
