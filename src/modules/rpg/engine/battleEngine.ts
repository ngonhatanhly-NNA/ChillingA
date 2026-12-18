import { ORIGINS } from '../data/customization';
import { getEnemyById } from '../data/enemies';
import { getItemDef } from '../data/items';
import { KAELEN_MEMBER_DEF } from '../data/party';
import {
  createBioMechCreature,
  getCreatureSpeciesDef,
} from '../data/pets';
import { getSkillById } from '../data/skills';
import type {
  BattleLogEntry,
  BattleState,
  BattleUnit,
  CreatureSpeciesId,
  ItemId,
  SaveData,
  SkillDef,
  StatusEffectType,
} from '../data/types';
import { applyRewardsToSave, getActivePetCreature } from './saveStore';

export const BREAK_DAMAGE_MULTIPLIER = 1.75;
export const DEFAULT_STARTING_AP = 3;
export const DEFAULT_MAX_AP = 5;
export const CAPTURE_BONUS_EXP = 30;

let logSeq = 0;
function nextLogId(): string {
  logSeq += 1;
  return `log_${Date.now().toString(36)}_${logSeq}`;
}

export interface CreateBattleOptions {
  isWild?: boolean;
  wildSpeciesId?: CreatureSpeciesId;
  includeKaelen?: boolean;
  canFlee?: boolean;
}

export function getUnitByUid(
  state: BattleState,
  uid: string | null,
): BattleUnit | null {
  if (!uid) {
    return null;
  }
  return state.units.find((u) => u.uid === uid) ?? null;
}

export function buildTurnQueue(units: readonly BattleUnit[]): string[] {
  return units
    .filter((u) => u.hp > 0)
    .slice()
    .sort((a, b) => {
      if (b.spd !== a.spd) {
        return b.spd - a.spd;
      }
      if (a.side !== b.side) {
        return a.side === 'player' ? -1 : 1;
      }
      return a.uid.localeCompare(b.uid);
    })
    .map((u) => u.uid);
}

export function getKaelenBondCritBonus(bondLevel: number): number {
  return Math.max(0, bondLevel) * 0.02;
}

export function getKaelenBondShieldPercent(bondLevel: number): number {
  return Math.max(0, bondLevel) * 0.03;
}

export function createBattleState(
  save: SaveData,
  enemyIds: string[],
  encounterTitle: string,
  options: CreateBattleOptions = {},
): BattleState {
  const origin = ORIGINS[save.avatar.originId] ?? ORIGINS.ex_vanguard;
  const activePet = getActivePetCreature(save);
  const petDef = getCreatureSpeciesDef(activePet.speciesId);
  const levelScale = Math.max(0, save.level - 1);
  const petLevelScale = Math.max(0, activePet.level - 1);
  const bondLevel = Math.max(0, save.bondLevel ?? 0);
  const kaelenSynergyActive = Boolean(
    save.storyFlags.kael_joined || options.includeKaelen,
  );
  const bondShieldPct = kaelenSynergyActive
    ? getKaelenBondShieldPercent(bondLevel)
    : 0;

  const heroMaxHp =
    origin.startingStats.maxHp +
    levelScale * 18 +
    save.upgrades.armorTier * 22;
  const heroAtk =
    origin.startingStats.atk +
    levelScale * 4 +
    save.upgrades.weaponTier * 5;
  const heroDef =
    origin.startingStats.def +
    levelScale * 2 +
    save.upgrades.armorTier * 3;
  const heroSpd = origin.startingStats.spd + levelScale;
  const heroBondShield = Math.round(heroMaxHp * bondShieldPct);

  const heroUnit: BattleUnit = {
    uid: 'hero_player',
    defId: save.avatar.originId,
    name: save.avatar.name,
    side: 'player',
    role: 'hero',
    element:
      origin.id === 'scrap_tinker'
        ? 'volt'
        : origin.id === 'wasteland_nomad'
          ? 'bio'
          : 'kinetic',
    maxHp: heroMaxHp,
    hp: heroMaxHp,
    atk: heroAtk,
    def: heroDef,
    spd: heroSpd,
    shield: 0,
    maxShield: 0,
    barrierHp: save.upgrades.coreTier * 14 + heroBondShield,
    isBroken: false,
    brokenTurnsRemaining: 0,
    weaknesses: [],
    skillIds: [...save.unlockedSkillIds],
    statusEffects: [],
    avatar: save.avatar,
  };

  // Pet stats scale with Pet/Hero level & Core tier
  const petSpdBonus =
    petDef.id === 'volt_fox' ? Math.round(petDef.baseStats.spd * 0.15) : 0;
  const petMaxHp = petDef.baseStats.maxHp + Math.max(levelScale, petLevelScale) * 12;
  const petBarrier =
    (petDef.id === 'moss_tort' ? 20 : petDef.id === 'rust_beetle' ? 18 : 0) +
    save.upgrades.coreTier * 10 +
    Math.round(petMaxHp * bondShieldPct);

  const petUnit: BattleUnit = {
    uid: 'pet_companion',
    defId: petDef.id,
    name: activePet.nickname || petDef.name,
    side: 'player',
    role: 'pet',
    element: petDef.element,
    maxHp: petMaxHp,
    hp: petMaxHp,
    atk:
      petDef.baseStats.atk +
      Math.max(levelScale, petLevelScale) * 3 +
      save.upgrades.coreTier * 4,
    def: petDef.baseStats.def + Math.max(levelScale, petLevelScale) * 2,
    spd: petDef.baseStats.spd + petSpdBonus + Math.max(levelScale, petLevelScale),
    shield: 0,
    maxShield: 0,
    barrierHp: petBarrier,
    isBroken: false,
    brokenTurnsRemaining: 0,
    weaknesses: [],
    skillIds: [...petDef.skillIds],
    statusEffects: [],
    petId: petDef.id,
  };

  const units: BattleUnit[] = [heroUnit, petUnit];

  if (kaelenSynergyActive) {
    const kaelMaxHp = KAELEN_MEMBER_DEF.baseStats.maxHp + levelScale * 14;
    units.push({
      uid: 'ally_kaelen',
      defId: 'kaelen',
      name: 'Kaelen',
      side: 'player',
      role: 'ally',
      element: KAELEN_MEMBER_DEF.element,
      maxHp: kaelMaxHp,
      hp: kaelMaxHp,
      atk: KAELEN_MEMBER_DEF.baseStats.atk + levelScale * 4,
      def: KAELEN_MEMBER_DEF.baseStats.def + levelScale * 2,
      spd: KAELEN_MEMBER_DEF.baseStats.spd + levelScale,
      shield: 0,
      maxShield: 0,
      barrierHp: Math.round(kaelMaxHp * bondShieldPct),
      isBroken: false,
      brokenTurnsRemaining: 0,
      weaknesses: [],
      skillIds: [...KAELEN_MEMBER_DEF.skillIds],
      statusEffects: [],
    });
  }

  if (save.unlockedAllyIds.includes('aria_drone')) {
    units.push({
      uid: 'ally_aria',
      defId: 'aria_drone',
      name: 'ARIA Support Unit',
      side: 'player',
      role: 'ally',
      element: 'volt',
      maxHp: 90 + levelScale * 10,
      hp: 90 + levelScale * 10,
      atk: 20 + levelScale * 2,
      def: 10,
      spd: 18,
      shield: 0,
      maxShield: 0,
      barrierHp: 0,
      isBroken: false,
      brokenTurnsRemaining: 0,
      weaknesses: [],
      skillIds: ['arc_shot', 'bio_pulse'],
      statusEffects: [],
    });
  }

  let totalExp = 0;
  let totalScrap = 0;
  let inferredSpeciesId = options.wildSpeciesId;

  enemyIds.forEach((enemyId, index) => {
    const def = getEnemyById(enemyId);
    if (!inferredSpeciesId && def.catchSpeciesId) {
      inferredSpeciesId = def.catchSpeciesId;
    }
    totalExp += def.expReward;
    totalScrap += def.scrapReward;
    units.push({
      uid: `enemy_${index}_${def.id}`,
      defId: def.id,
      name:
        enemyIds.filter((id) => id === enemyId).length > 1
          ? `${def.name} #${index + 1}`
          : def.name,
      side: 'enemy',
      role: 'enemy',
      element: def.element,
      maxHp: def.stats.maxHp,
      hp: def.stats.maxHp,
      atk: def.stats.atk,
      def: def.stats.def,
      spd: def.stats.spd,
      shield: def.maxShield,
      maxShield: def.maxShield,
      barrierHp: 0,
      isBroken: false,
      brokenTurnsRemaining: 0,
      weaknesses: [...def.weaknesses],
      skillIds: [...def.skillIds],
      statusEffects: [],
      isBoss: def.isBoss,
      visualArchetype: def.visualArchetype,
      catchSpeciesId: def.catchSpeciesId,
    });
  });

  const turnQueue = buildTurnQueue(units);
  const firstUid = turnQueue[0] ?? null;
  const firstUnit = units.find((u) => u.uid === firstUid) ?? null;

  const logs: BattleLogEntry[] = [
    {
      id: nextLogId(),
      turn: 1,
      text: `Khởi tranh: ${encounterTitle}! (${petDef.passiveName} kích hoạt)`,
      tone: 'info',
    },
  ];

  if (kaelenSynergyActive) {
    logs.push({
      id: nextLogId(),
      turn: 1,
      text: `Kaelen Synergy (Bond Lv.${bondLevel}): +${Math.round(getKaelenBondCritBonus(bondLevel) * 100)}% Crit, +${Math.round(bondShieldPct * 100)}% Shield & Assist Shot sẵn sàng!`,
      tone: 'bond',
    });
  }

  return {
    id: `battle_${Date.now().toString(36)}`,
    encounterTitle,
    isWildEncounter: Boolean(options.isWild),
    wildSpeciesId: inferredSpeciesId,
    canFlee: options.canFlee ?? true,
    kaelenSynergyActive,
    kaelenAssistUsed: false,
    bondLevel,
    inventory: { ...(save.inventory ?? {}) },
    turnNumber: 1,
    ap: DEFAULT_STARTING_AP,
    maxAp: DEFAULT_MAX_AP,
    units,
    turnQueue,
    activeUnitUid: firstUid,
    phase: firstUnit?.side === 'enemy' ? 'enemy_turn' : 'player_input',
    logs,
    rewards: {
      exp: totalExp,
      scrap: totalScrap,
    },
  };
}

function getEffectPotency(
  unit: BattleUnit,
  type: StatusEffectType,
): number {
  const match = unit.statusEffects.find((e) => e.type === type);
  return match ? match.potency : 0;
}

function upsertStatusEffect(
  unit: BattleUnit,
  type: StatusEffectType,
  duration: number,
  potency: number,
): BattleUnit {
  const filtered = unit.statusEffects.filter((e) => e.type !== type);
  return {
    ...unit,
    statusEffects: [...filtered, { type, duration, potency }],
  };
}

function computeAttackDamage(
  attacker: BattleUnit,
  defender: BattleUnit,
  skill: SkillDef,
  rng: () => number,
  kaelenBondCritBonus = 0,
): { damage: number; isCrit: boolean } {
  const overchargeBonus = 1 + getEffectPotency(attacker, 'overcharge') / 100;
  const effectiveAtk = attacker.atk * overchargeBonus;
  const rawBase = Math.max(4, effectiveAtk * skill.power - defender.def * 0.45);

  const critChance =
    0.1 +
    (skill.critBonus ?? 0) +
    (attacker.side === 'player' ? kaelenBondCritBonus : 0);
  const isCrit = rng() < critChance;
  const critMult = isCrit ? 1.5 : 1.0;

  const breakMult = defender.isBroken ? BREAK_DAMAGE_MULTIPLIER : 1.0;
  const guardReduction = 1 - Math.min(0.6, getEffectPotency(defender, 'guard') / 100);

  let passiveMult = 1.0;
  if (
    attacker.petId === 'volt_fox' &&
    defender.statusEffects.some((e) => e.type === 'shock')
  ) {
    passiveMult += 0.15;
  }
  if (attacker.petId === 'ember_hound' && defender.isBroken) {
    passiveMult += 0.15;
  }

  const finalDamage = Math.max(
    1,
    Math.round(rawBase * critMult * breakMult * guardReduction * passiveMult),
  );
  return { damage: finalDamage, isCrit };
}

function applyDamageToUnit(
  unit: BattleUnit,
  amount: number,
): { unit: BattleUnit; hpDamage: number } {
  let remaining = Math.max(0, amount);
  let barrierHp = unit.barrierHp;

  if (barrierHp > 0) {
    const absorbed = Math.min(barrierHp, remaining);
    barrierHp -= absorbed;
    remaining -= absorbed;
  }

  const nextHp = Math.max(0, unit.hp - remaining);
  return {
    unit: {
      ...unit,
      barrierHp,
      hp: nextHp,
    },
    hpDamage: unit.hp - nextHp,
  };
}

function checkBattleOutcome(units: readonly BattleUnit[]): 'victory' | 'defeat' | null {
  const anyEnemyAlive = units.some((u) => u.side === 'enemy' && u.hp > 0);
  if (!anyEnemyAlive) {
    return 'victory';
  }
  const anyPlayerAlive = units.some((u) => u.side === 'player' && u.hp > 0);
  if (!anyPlayerAlive) {
    return 'defeat';
  }
  return null;
}

function tickTurnStartEffects(
  unit: BattleUnit,
  turnNumber: number,
): { unit: BattleUnit; logs: BattleLogEntry[] } {
  if (unit.hp <= 0) {
    return { unit, logs: [] };
  }

  let updated = { ...unit };
  const logs: BattleLogEntry[] = [];

  for (const eff of unit.statusEffects) {
    if (eff.type === 'burn' || eff.type === 'shock') {
      const { unit: damagedUnit } = applyDamageToUnit(updated, eff.potency);
      updated = damagedUnit;
      logs.push({
        id: nextLogId(),
        turn: turnNumber,
        text: `${updated.name} chịu ${eff.potency} sát thương ${eff.type === 'burn' ? 'Burn' : 'Shock'}!`,
        tone: 'damage',
      });
    }
  }

  updated.statusEffects = updated.statusEffects
    .map((eff) => ({ ...eff, duration: eff.duration - 1 }))
    .filter((eff) => eff.duration > 0);

  return { unit: updated, logs };
}

function advanceTurnInternal(
  state: BattleState,
  logs: BattleLogEntry[],
): BattleState {
  const outcome = checkBattleOutcome(state.units);
  if (outcome) {
    return {
      ...state,
      phase: outcome,
      activeUnitUid: null,
      logs: [...state.logs, ...logs],
    };
  }

  let units = state.units.map((u) => ({ ...u }));
  let turnNumber = state.turnNumber;
  let queue = [...state.turnQueue];

  const maxSteps = units.length * 3 + 4;
  for (let step = 0; step < maxSteps; step += 1) {
    const currentIdx = state.activeUnitUid
      ? queue.indexOf(state.activeUnitUid)
      : -1;

    const nextIdx =
      step === 0 ? currentIdx + 1 : queue.indexOf(state.activeUnitUid ?? '') + 1;

    if (nextIdx >= queue.length || nextIdx < 0) {
      turnNumber += 1;
      queue = buildTurnQueue(units);
      if (queue.length === 0) {
        break;
      }
      state = { ...state, activeUnitUid: null };
      const candidateUid = queue[0];
      const candidateIdx = units.findIndex((u) => u.uid === candidateUid);
      if (candidateIdx === -1) {
        break;
      }
      const tick = tickTurnStartEffects(units[candidateIdx], turnNumber);
      units[candidateIdx] = tick.unit;
      logs.push(...tick.logs);

      const postDotOutcome = checkBattleOutcome(units);
      if (postDotOutcome) {
        return {
          ...state,
          turnNumber,
          units,
          turnQueue: queue,
          activeUnitUid: null,
          phase: postDotOutcome,
          logs: [...state.logs, ...logs],
        };
      }

      if (units[candidateIdx].hp <= 0) {
        state = { ...state, activeUnitUid: candidateUid };
        continue;
      }

      if (units[candidateIdx].isBroken && units[candidateIdx].brokenTurnsRemaining > 0) {
        const remaining = units[candidateIdx].brokenTurnsRemaining - 1;
        units[candidateIdx] = {
          ...units[candidateIdx],
          isBroken: remaining > 0,
          brokenTurnsRemaining: remaining,
          shield: remaining === 0 ? units[candidateIdx].maxShield : 0,
        };
        logs.push({
          id: nextLogId(),
          turn: turnNumber,
          text: `${units[candidateIdx].name} bị choáng (BROKEN) và mất lượt!${remaining === 0 ? ' Khiên đã phục hồi.' : ''}`,
          tone: 'break',
        });
        state = { ...state, activeUnitUid: candidateUid };
        continue;
      }

      return {
        ...state,
        turnNumber,
        units,
        turnQueue: queue,
        activeUnitUid: candidateUid,
        phase: units[candidateIdx].side === 'enemy' ? 'enemy_turn' : 'player_input',
        logs: [...state.logs, ...logs],
      };
    }

    const candidateUid = queue[nextIdx];
    const candidateIdx = units.findIndex((u) => u.uid === candidateUid);
    if (candidateIdx === -1 || units[candidateIdx].hp <= 0) {
      state = { ...state, activeUnitUid: candidateUid };
      continue;
    }

    const tick = tickTurnStartEffects(units[candidateIdx], turnNumber);
    units[candidateIdx] = tick.unit;
    logs.push(...tick.logs);

    const postDotOutcome = checkBattleOutcome(units);
    if (postDotOutcome) {
      return {
        ...state,
        turnNumber,
        units,
        turnQueue: queue,
        activeUnitUid: null,
        phase: postDotOutcome,
        logs: [...state.logs, ...logs],
      };
    }

    if (units[candidateIdx].hp <= 0) {
      state = { ...state, activeUnitUid: candidateUid };
      continue;
    }

    if (units[candidateIdx].isBroken && units[candidateIdx].brokenTurnsRemaining > 0) {
      const remaining = units[candidateIdx].brokenTurnsRemaining - 1;
      units[candidateIdx] = {
        ...units[candidateIdx],
        isBroken: remaining > 0,
        brokenTurnsRemaining: remaining,
        shield: remaining === 0 ? units[candidateIdx].maxShield : 0,
      };
      logs.push({
        id: nextLogId(),
        turn: turnNumber,
        text: `${units[candidateIdx].name} bị choáng (BROKEN) và mất lượt!${remaining === 0 ? ' Khiên đã phục hồi.' : ''}`,
        tone: 'break',
      });
      state = { ...state, activeUnitUid: candidateUid };
      continue;
    }

    return {
      ...state,
      turnNumber,
      units,
      turnQueue: queue,
      activeUnitUid: candidateUid,
      phase: units[candidateIdx].side === 'enemy' ? 'enemy_turn' : 'player_input',
      logs: [...state.logs, ...logs],
    };
  }

  return {
    ...state,
    turnNumber,
    units,
    turnQueue: queue,
    logs: [...state.logs, ...logs],
  };
}

/**
 * Calculate dynamic wild capture probability from missing HP% and BROKEN status.
 */
export function calculateCaptureProbability(enemy: BattleUnit): number {
  const hpRatio = Math.max(0, Math.min(1, enemy.hp / Math.max(1, enemy.maxHp)));
  const hpMissingRatio = 1 - hpRatio;
  const lowHpBonus = hpRatio < 0.35 ? 0.2 : 0;
  const brokenBonus = enemy.isBroken ? 0.28 : 0;

  return Math.max(
    0.15,
    Math.min(0.95, 0.22 + hpMissingRatio * 0.45 + lowHpBonus + brokenBonus),
  );
}

/**
 * THROW_CAPTURE_CORE action: attempts to capture a wild Bio-Mech creature.
 */
export function executeThrowCaptureCore(
  state: BattleState,
  targetUid?: string,
  rng: () => number = Math.random,
): {
  state: BattleState;
  caught: boolean;
  shakes: 1 | 2 | 3;
  message: string;
  catchRate: number;
} {
  const availableCores = state.inventory.capture_core ?? 0;
  if (
    state.phase !== 'player_input' ||
    !state.isWildEncounter ||
    availableCores <= 0
  ) {
    return {
      state,
      caught: false,
      shakes: 1,
      message: 'Không thể dùng Capture Core lúc này.',
      catchRate: 0,
    };
  }

  const aliveEnemies = state.units.filter((u) => u.side === 'enemy' && u.hp > 0);
  const target =
    aliveEnemies.find((e) => e.uid === targetUid) ?? aliveEnemies[0];

  if (!target) {
    return {
      state,
      caught: false,
      shakes: 1,
      message: 'Không còn mục tiêu hoang dã.',
      catchRate: 0,
    };
  }

  const nextInventory = {
    ...state.inventory,
    capture_core: availableCores - 1,
  };

  const catchRate = calculateCaptureProbability(target);
  const roll = rng();
  const caught = roll < catchRate;
  const shakes: 1 | 2 | 3 = caught
    ? 3
    : roll < catchRate + 0.22
      ? 2
      : 1;

  const speciesId: CreatureSpeciesId =
    target.catchSpeciesId ?? state.wildSpeciesId ?? 'volt_fox';
  const speciesDef = getCreatureSpeciesDef(speciesId);

  if (caught) {
    const capturedPet = createBioMechCreature(speciesId, {
      level: 1,
      isWild: false,
    });
    const message = `Thu phục thành công ${speciesDef.codename} (${speciesDef.name})! (+${CAPTURE_BONUS_EXP} Bonus EXP)`;
    const nextState: BattleState = {
      ...state,
      inventory: nextInventory,
      capturedPet,
      lastCaptureResult: {
        caught: true,
        shakes,
        message,
        catchRate,
        capturedPet,
      },
      rewards: {
        ...state.rewards,
        exp: state.rewards.exp + CAPTURE_BONUS_EXP,
      },
      phase: 'victory',
      activeUnitUid: null,
      logs: [
        ...state.logs,
        {
          id: nextLogId(),
          turn: state.turnNumber,
          text: message,
          tone: 'capture',
        },
      ],
      lastEvent: {
        type: 'capture',
        targetUids: [target.uid],
        amount: 1,
        timestamp: Date.now(),
      },
    };
    return { state: nextState, caught: true, shakes, message, catchRate };
  }

  const message = `${target.name} thoát khỏi Capture Core sau ${shakes} nhịp rung! (Tỉ lệ: ${Math.round(catchRate * 100)}%)`;
  const failState: BattleState = {
    ...state,
    inventory: nextInventory,
    lastCaptureResult: {
      caught: false,
      shakes,
      message,
      catchRate,
    },
  };

  const advanced = advanceTurnInternal(failState, [
    {
      id: nextLogId(),
      turn: state.turnNumber,
      text: message,
      tone: 'info',
    },
  ]);

  return { state: advanced, caught: false, shakes, message, catchRate };
}

/**
 * USE_ITEM action: med_patch (HP heal), volt_cell (+2 AP), ration_pack (squad heal).
 */
export function executeUseItem(
  state: BattleState,
  itemId: ItemId,
  targetUid?: string,
): BattleState {
  if (state.phase !== 'player_input') {
    return state;
  }
  const count = state.inventory[itemId] ?? 0;
  if (count <= 0) {
    return state;
  }

  const itemDef = getItemDef(itemId);
  if (!itemDef || !itemDef.battleUsable) {
    return state;
  }

  const actor = getUnitByUid(state, state.activeUnitUid);
  if (!actor || actor.side !== 'player') {
    return state;
  }

  const nextInventory = {
    ...state.inventory,
    [itemId]: count - 1,
  };
  let units = state.units.map((u) => ({ ...u }));
  let nextAp = state.ap;
  const hitTargetUids: string[] = [];
  let amount = 0;
  let eventType: NonNullable<BattleState['lastEvent']>['type'] = 'heal';
  let logText = '';

  if (itemId === 'volt_cell') {
    const before = state.ap;
    nextAp = Math.min(state.maxAp, state.ap + 2);
    amount = nextAp - before;
    eventType = 'buff';
    hitTargetUids.push(actor.uid);
    logText = `${actor.name} kích hoạt Volt Cell: hồi +${amount} AP (${nextAp}/${state.maxAp})!`;
  } else if (itemId === 'ration_pack') {
    const aliveAllies = units.filter((u) => u.side === 'player' && u.hp > 0);
    for (const ally of aliveAllies) {
      const idx = units.findIndex((u) => u.uid === ally.uid);
      const healed = Math.min(units[idx].maxHp - units[idx].hp, 45);
      units[idx] = { ...units[idx], hp: units[idx].hp + healed };
      hitTargetUids.push(ally.uid);
      amount = Math.max(amount, healed || 45);
    }
    logText = `${actor.name} chia sẻ Khẩu phần Ấm: toàn đội hồi phục 45 HP!`;
  } else {
    // med_patch: heal target or lowest-HP alive ally
    const aliveAllies = units
      .filter((u) => u.side === 'player' && u.hp > 0)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
    const chosen =
      aliveAllies.find((u) => u.uid === targetUid) ?? aliveAllies[0];
    if (!chosen) {
      return state;
    }
    const idx = units.findIndex((u) => u.uid === chosen.uid);
    const healed = Math.min(units[idx].maxHp - units[idx].hp, 70);
    units[idx] = { ...units[idx], hp: units[idx].hp + healed };
    hitTargetUids.push(chosen.uid);
    amount = healed;
    logText = `${actor.name} dùng Med-Patch cho ${chosen.name}: hồi +${healed} HP!`;
  }

  const nextState: BattleState = {
    ...state,
    ap: nextAp,
    inventory: nextInventory,
    units,
    lastEvent: {
      type: eventType,
      targetUids: hitTargetUids,
      amount,
      timestamp: Date.now(),
    },
  };

  return advanceTurnInternal(nextState, [
    {
      id: nextLogId(),
      turn: state.turnNumber,
      text: logText,
      tone: 'heal',
    },
  ]);
}

/**
 * Execute a player squad skill (Hero, Pet, or Ally) during player_input phase.
 */
export function executePlayerSkill(
  state: BattleState,
  skillId: string,
  targetUid?: string,
  rng: () => number = Math.random,
): BattleState {
  if (state.phase !== 'player_input') {
    return state;
  }

  const actor = getUnitByUid(state, state.activeUnitUid);
  if (!actor || actor.side !== 'player' || actor.hp <= 0) {
    return state;
  }

  const skill = getSkillById(skillId);
  if (state.ap < skill.apCost) {
    return state;
  }

  const nextAp = Math.min(state.maxAp, state.ap - skill.apCost + skill.apGain);
  const units = state.units.map((u) => ({ ...u }));
  const newLogs: BattleLogEntry[] = [];
  const hitTargetUids: string[] = [];
  let totalEventAmount = 0;
  let eventType: NonNullable<BattleState['lastEvent']>['type'] = 'hit';
  let kaelenAssistUsed = state.kaelenAssistUsed;
  const bondCritBonus = state.kaelenSynergyActive
    ? getKaelenBondCritBonus(state.bondLevel)
    : 0;

  const aliveEnemies = units.filter((u) => u.side === 'enemy' && u.hp > 0);
  const aliveAllies = units.filter((u) => u.side === 'player' && u.hp > 0);

  if (
    skill.targetType === 'self' ||
    skill.targetType === 'all_allies' ||
    skill.targetType === 'ally'
  ) {
    const targetList =
      skill.targetType === 'self'
        ? [actor.uid]
        : skill.targetType === 'ally' && targetUid
          ? [targetUid]
          : aliveAllies.map((u) => u.uid);

    for (const uid of targetList) {
      const idx = units.findIndex((u) => u.uid === uid);
      if (idx === -1 || units[idx].hp <= 0) {
        continue;
      }
      let target = units[idx];
      if (skill.healAmount) {
        const healed = Math.min(target.maxHp - target.hp, skill.healAmount);
        target = { ...target, hp: target.hp + healed };
        totalEventAmount = Math.max(totalEventAmount, healed || skill.healAmount);
        eventType = 'heal';
      }
      if (skill.shieldAmount) {
        target = { ...target, barrierHp: target.barrierHp + skill.shieldAmount };
        totalEventAmount = Math.max(totalEventAmount, skill.shieldAmount);
        if (eventType !== 'heal') {
          eventType = 'buff';
        }
      }
      if (skill.statusEffect && skill.statusDuration) {
        target = upsertStatusEffect(
          target,
          skill.statusEffect,
          skill.statusDuration,
          skill.statusPotency ?? 20,
        );
        if (eventType !== 'heal') {
          eventType = 'buff';
        }
      }
      units[idx] = target;
      hitTargetUids.push(target.uid);
    }

    newLogs.push({
      id: nextLogId(),
      turn: state.turnNumber,
      text: `${actor.name} kích hoạt ${skill.name}!`,
      tone: 'heal',
    });
  } else {
    const targets =
      skill.targetType === 'all_enemies'
        ? aliveEnemies
        : [
            aliveEnemies.find((e) => e.uid === targetUid) ?? aliveEnemies[0],
          ].filter((item): item is BattleUnit => Boolean(item));

    for (const enemySnapshot of targets) {
      const idx = units.findIndex((u) => u.uid === enemySnapshot.uid);
      if (idx === -1 || units[idx].hp <= 0) {
        continue;
      }
      let target = units[idx];

      // Weakness & Shield Break check
      const hitsWeakness = target.weaknesses.includes(skill.element);
      let triggeredBreakNow = false;
      if (hitsWeakness && target.shield > 0 && skill.breakDamage > 0) {
        const nextShield = Math.max(0, target.shield - skill.breakDamage);
        target = { ...target, shield: nextShield };
        if (nextShield === 0 && !target.isBroken) {
          target = {
            ...target,
            isBroken: true,
            brokenTurnsRemaining: 1,
          };
          triggeredBreakNow = true;
        }
      }

      const { damage, isCrit } = computeAttackDamage(
        actor,
        target,
        skill,
        rng,
        bondCritBonus,
      );
      const breakShatterBonus = triggeredBreakNow
        ? Math.round(actor.atk * 0.35)
        : 0;
      const totalDmg = damage + breakShatterBonus;
      const damaged = applyDamageToUnit(target, totalDmg);
      target = damaged.unit;

      if (skill.statusEffect && skill.statusDuration && target.hp > 0) {
        target = upsertStatusEffect(
          target,
          skill.statusEffect,
          skill.statusDuration,
          skill.statusPotency ?? 10,
        );
      }

      units[idx] = target;
      hitTargetUids.push(target.uid);
      totalEventAmount += totalDmg;

      if (triggeredBreakNow) {
        eventType = 'break';
        newLogs.push({
          id: nextLogId(),
          turn: state.turnNumber,
          text: `WEAKNESS BREAK! ${actor.name} phá vỡ khiên ${target.name} bằng ${skill.name} (${totalDmg} sát thương)!`,
          tone: 'break',
        });

        // Kaelen Synergy Passive: Once-per-battle Assist Shot when an enemy enters BROKEN
        if (
          state.kaelenSynergyActive &&
          !kaelenAssistUsed &&
          target.hp > 0
        ) {
          kaelenAssistUsed = true;
          const kaelUnit = units.find((u) => u.uid === 'ally_kaelen');
          const kaelAtk = kaelUnit?.atk ?? KAELEN_MEMBER_DEF.baseStats.atk + state.bondLevel * 2;
          const assistDmg = Math.max(
            12,
            Math.round((kaelAtk * 1.15 - target.def * 0.3) * BREAK_DAMAGE_MULTIPLIER),
          );
          const assisted = applyDamageToUnit(target, assistDmg);
          target = assisted.unit;
          units[idx] = target;
          totalEventAmount += assistDmg;
          newLogs.push({
            id: nextLogId(),
            turn: state.turnNumber,
            text: `KAELEN ASSIST SHOT! Bắn bồi chuẩn xác vào ${target.name} khi khiên vỡ (-${assistDmg} HP)!`,
            tone: 'bond',
          });
        }
      } else {
        if (isCrit && eventType !== 'break') {
          eventType = 'crit';
        }
        newLogs.push({
          id: nextLogId(),
          turn: state.turnNumber,
          text: `${actor.name} dùng ${skill.name} lên ${target.name}: -${totalDmg} HP${isCrit ? ' (CRIT!)' : ''}${hitsWeakness ? ' [Điểm yếu]' : ''}`,
          tone: 'damage',
        });
      }
    }
  }

  const nextState: BattleState = {
    ...state,
    ap: nextAp,
    kaelenAssistUsed,
    units,
    lastEvent: {
      type: eventType,
      targetUids: hitTargetUids,
      amount: totalEventAmount,
      timestamp: Date.now(),
    },
  };

  return advanceTurnInternal(nextState, newLogs);
}

/**
 * Execute one enemy turn automatically when phase === 'enemy_turn'.
 */
export function executeEnemyTurn(
  state: BattleState,
  rng: () => number = Math.random,
): BattleState {
  if (state.phase !== 'enemy_turn') {
    return state;
  }

  const actor = getUnitByUid(state, state.activeUnitUid);
  if (!actor || actor.side !== 'enemy' || actor.hp <= 0) {
    return advanceTurnInternal(state, []);
  }

  const units = state.units.map((u) => ({ ...u }));
  const alivePlayers = units.filter((u) => u.side === 'player' && u.hp > 0);
  if (alivePlayers.length === 0) {
    return {
      ...state,
      phase: 'defeat',
      activeUnitUid: null,
    };
  }

  const chosenSkillId =
    actor.skillIds.length > 1 && state.turnNumber % 2 === 0
      ? actor.skillIds[1]
      : actor.skillIds[0] ?? 'enemy_laser_peck';
  const skill = getSkillById(chosenSkillId);

  const targets =
    skill.targetType === 'all_enemies'
      ? alivePlayers
      : [alivePlayers[Math.floor(rng() * alivePlayers.length) % alivePlayers.length]];

  const newLogs: BattleLogEntry[] = [];
  const hitTargetUids: string[] = [];
  let totalDamage = 0;

  for (const playerSnap of targets) {
    const idx = units.findIndex((u) => u.uid === playerSnap.uid);
    if (idx === -1 || units[idx].hp <= 0) {
      continue;
    }
    let target = units[idx];
    const { damage } = computeAttackDamage(actor, target, skill, rng);
    const damaged = applyDamageToUnit(target, damage);
    target = damaged.unit;

    if (skill.statusEffect && skill.statusDuration && target.hp > 0) {
      target = upsertStatusEffect(
        target,
        skill.statusEffect,
        skill.statusDuration,
        skill.statusPotency ?? 8,
      );
    }

    units[idx] = target;
    hitTargetUids.push(target.uid);
    totalDamage += damage;

    newLogs.push({
      id: nextLogId(),
      turn: state.turnNumber,
      text: `${actor.name} tấn công ${target.name} bằng ${skill.name}: -${damage} HP!`,
      tone: 'enemy',
    });
  }

  const nextState: BattleState = {
    ...state,
    units,
    lastEvent: {
      type: 'hit',
      targetUids: hitTargetUids,
      amount: totalDamage,
      timestamp: Date.now(),
    },
  };

  return advanceTurnInternal(nextState, newLogs);
}

export { applyRewardsToSave };
