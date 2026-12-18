import { ORIGINS } from './customization';
import type { PartyMember, SaveData } from './types';

export const KAELEN_MEMBER_DEF: PartyMember = {
  id: 'kaelen',
  name: 'Kaelen "Kael" Vance',
  codename: 'Ghost Scout-04',
  title: 'Cựu Trinh sát Vành đai Tro',
  role: 'ally',
  element: 'kinetic',
  unlockedByFlag: 'kael_joined',
  baseStats: {
    maxHp: 138,
    atk: 26,
    def: 14,
    spd: 20,
  },
  skillIds: ['kinetic_slash', 'aegis_breaker', 'gale_pierce'],
};

export function getActivePartyMembers(save: SaveData): PartyMember[] {
  const origin = ORIGINS[save.avatar.originId] ?? ORIGINS.ex_vanguard;
  const playerMember: PartyMember = {
    id: 'player',
    name: save.avatar.name,
    codename: origin.name,
    title: origin.title,
    role: 'hero',
    element:
      origin.id === 'scrap_tinker'
        ? 'volt'
        : origin.id === 'wasteland_nomad'
          ? 'bio'
          : 'kinetic',
    baseStats: {
      maxHp:
        origin.startingStats.maxHp +
        Math.max(0, save.level - 1) * 18 +
        save.upgrades.armorTier * 22,
      atk:
        origin.startingStats.atk +
        Math.max(0, save.level - 1) * 4 +
        save.upgrades.weaponTier * 5,
      def:
        origin.startingStats.def +
        Math.max(0, save.level - 1) * 2 +
        save.upgrades.armorTier * 3,
      spd: origin.startingStats.spd + Math.max(0, save.level - 1),
    },
    skillIds: [...save.unlockedSkillIds],
  };

  const party: PartyMember[] = [playerMember];
  if (save.storyFlags.kael_joined) {
    party.push({
      ...KAELEN_MEMBER_DEF,
      baseStats: {
        maxHp: KAELEN_MEMBER_DEF.baseStats.maxHp + Math.max(0, save.level - 1) * 14,
        atk: KAELEN_MEMBER_DEF.baseStats.atk + Math.max(0, save.level - 1) * 4,
        def: KAELEN_MEMBER_DEF.baseStats.def + Math.max(0, save.level - 1) * 2,
        spd: KAELEN_MEMBER_DEF.baseStats.spd + Math.max(0, save.level - 1),
      },
    });
  }

  return party;
}
