import type { Gun } from './rules.ts';

export const STARTING_GUNS = {
  pistol: {
    name: 'Service pistol',
    trait: 'Balanced aim and recoil',
    description: 'Accurate single rounds. Steady kicks for learning recoil flight.',
  },
  shotgun: {
    name: 'Recoil shotgun',
    trait: 'Close range · Big kicks',
    description: 'Five pellets and a strong launch. Wide spread and slower follow-up shots.',
  },
  nailgun: {
    name: 'Burst nailgun',
    trait: 'Precise bursts · Smaller kicks',
    description: 'Three quick nails, then recovery. Controlled aim with less lift per shot.',
  },
  twinbore: {
    name: 'Twinbore',
    trait: 'Paired rounds · Measured kicks',
    description:
      'Two tightly spaced rounds per shot. A slower cycle rewards lining up close targets.',
  },
  carbine: {
    name: 'Coil carbine',
    trait: 'Penetrating rounds · Long sight lines',
    description:
      'Fast, heavy rounds cross one extra enemy. Deliberate shots with a firm recoil kick.',
  },
  repeater: {
    name: 'Pressure repeater',
    trait: 'Continuous fire · Light rounds',
    description:
      'A steady stream of light rounds. Small, frequent kicks make fine flight corrections.',
  },
  bellows: {
    name: 'Bellows Cannon',
    trait: 'Hold to inhale · Release to blast',
    description:
      'Hold fire to inhale and drift forward. Release a short shrapnel blast and kick backward. Scrap boosts damage; none is required. Heavy enemies resist suction. Beam, Seeker Rack and Suspension replace this trigger.',
  },
  'debt-collector': {
    name: 'Debt Collector',
    trait: 'Fire now · Pay recoil on release',
    description:
      'Fire rounds immediately while banking recoil, even in midair. Release to vent one kick opposite your current aim. A full chamber vents automatically.',
  },
  switchjack: {
    name: 'Switchjack',
    trait: 'Launch a bolt · Press again to relocate',
    description:
      'Fire a slow bolt. Press fire again while it is live to relocate to it, consuming it. The route must fit your whole body; blocked attempts leave the bolt flying. Beam, Seeker Rack and Suspension replace this trigger.',
  },
  katana: {
    name: 'Arc Katana',
    trait: 'Fast slashes · Timed parry',
    description:
      'Swing at nearby enemies. Time a slash to turn an incoming light round back on its shooter. Swing downward in the air to kick upward.',
  },
  hammer: {
    name: 'Foundry Hammer',
    trait: 'Heavy sweep · Knockback',
    description:
      'Strike a wide arc and shove nearby patrols away. Bosses resist the shove. A downward swing gives a heavy recoil kick.',
  },
  spear: {
    name: 'Drive Spear',
    trait: 'Directional charge · Piercing thrust',
    description:
      'Hold fire to wind up, then release to lunge toward your aim. A quick tap gives a short thrust. Aim upward to climb.',
  },
} as const;
export type StartingGun = keyof typeof STARTING_GUNS;
// Freeze old Daily rotations even when later releases extend the tool catalog.
export const ORIGINAL_GUN_IDS: readonly StartingGun[] = [
  'pistol',
  'shotgun',
  'nailgun',
  'twinbore',
  'carbine',
  'repeater',
];
export const EXPERIMENTAL_GUN_IDS = ['bellows', 'debt-collector', 'switchjack'] as const;
export type ExperimentalGun = (typeof EXPERIMENTAL_GUN_IDS)[number];
// Historical firearm order is part of Daily and fixture seed identities.
export const STARTING_GUN_IDS: StartingGun[] = [...ORIGINAL_GUN_IDS, ...EXPERIMENTAL_GUN_IDS];
export const MELEE_IDS = ['katana', 'hammer', 'spear'] as const;
export type MeleeWeapon = (typeof MELEE_IDS)[number];
export function isMeleeWeapon(id: unknown): id is MeleeWeapon {
  return id === 'katana' || id === 'hammer' || id === 'spear';
}
export const ARMORY_TOOLS: readonly StartingGun[] = [...ORIGINAL_GUN_IDS, ...MELEE_IDS];
export const ALL_TOOLS: readonly StartingGun[] = [...STARTING_GUN_IDS, ...MELEE_IDS];
export function isExperimentalGun(value: unknown): value is ExperimentalGun {
  return typeof value === 'string' && (EXPERIMENTAL_GUN_IDS as readonly string[]).includes(value);
}
/** Availability for new runs. Historical checkpoint validation stays independent. */
export function toolAvailability(id: StartingGun) {
  return ARMORY_TOOLS.includes(id)
    ? 'Available for Campaign and Workshop. Also in Quick Shift.'
    : 'Available in the Workshop and Quick Shift.';
}
export function climbHint(id: StartingGun, charged = false, seeker = false) {
  if (id === 'spear') return 'Hold to charge. Aim up and release to climb.';
  if (isMeleeWeapon(id)) return 'Jump and swing downward to climb.';
  if (id === 'debt-collector') return 'Bank recoil, then aim down and release to climb.';
  if (id === 'bellows' && !seeker) return 'Inhale, then aim down and release to climb.';
  if (seeker) return 'Lock on, then aim down and release your salvo to climb.';
  if (charged) return 'Charge, aim down and release in the air to climb.';
  return 'Jump, aim down, and fire to climb.';
}
export function isStartingGun(value: unknown): value is StartingGun {
  return typeof value === 'string' && Object.hasOwn(STARTING_GUNS, value);
}

// A separate identity from upgrade ownership: no free prerequisites or picks.
// Preserve the original pistol's exact stats and each upgrade's damage scaling.
export function applyStartingGun(gun: Gun, id: StartingGun, mods: readonly string[]): Gun {
  if (isMeleeWeapon(id)) {
    const strength = { katana: 1.5, hammer: 3.8, spear: 1.9 }[id];
    gun.damage *= strength;
    gun.interval *= { katana: 1.25, hammer: 3.2, spear: 1.65 }[id];
    gun.recoil *= { katana: 1, hammer: 2.1, spear: 1.5 }[id];
  } else if (id === 'shotgun') {
    const pellets = gun.pellets;
    gun.pellets += 4;
    gun.damage *= (pellets / gun.pellets) * 2.5;
    gun.interval *= 2.5;
    gun.recoil *= 2.2;
    gun.spread = Math.max(gun.spread, mods.includes('deadeye') ? 0.0475 : 0.095);
  } else if (id === 'nailgun') {
    gun.burstCount = 3;
    // Three rounds over the original 3.1-interval burst cycle match pistol DPS.
    gun.damage *= 3.1 / 3;
    gun.recoil *= 0.55;
    // The Burst fitting improves this native mechanism rather than doing nothing.
    if (mods.includes('burst')) gun.interval *= 0.8;
  } else if (id === 'twinbore') {
    const pellets = gun.pellets;
    gun.pellets += 1;
    gun.damage *= (pellets / gun.pellets) * 1.4;
    gun.interval *= 1.4;
    gun.recoil *= 1.4;
    gun.spread = Math.max(gun.spread, mods.includes('deadeye') ? 0.013 : 0.026);
  } else if (id === 'carbine') {
    gun.damage *= 2.1;
    gun.interval *= 2.1;
    gun.recoil *= 1.5;
    gun.projectileSpeed *= 1.75;
    gun.pierce += 1;
  } else if (id === 'repeater') {
    gun.damage *= 0.55;
    gun.interval *= 0.55;
    gun.recoil *= 0.62;
    gun.projectileSpeed *= 1.12;
  } else if (id === 'bellows') {
    const pellets = gun.pellets;
    gun.pellets += 4;
    gun.damage *= (pellets / gun.pellets) * 2.8;
    gun.interval *= 2.8;
    gun.recoil *= 2.4;
    gun.spread = Math.max(gun.spread, mods.includes('deadeye') ? 0.055 : 0.11);
    gun.projectileSpeed *= 0.8;
  } else if (id === 'debt-collector') {
    gun.damage *= 0.9;
    gun.interval *= 0.9;
    gun.projectileSpeed *= 1.08;
  } else if (id === 'switchjack') {
    gun.damage *= 2.7;
    gun.interval *= 2.7;
    gun.recoil *= 1.4;
    gun.projectileSpeed *= 0.28;
  }
  return gun;
}

// New challenges rotate their starting tool by UTC date. Earlier Daily links
// retain the pistol, and a player-selected Campaign gun cannot affect a Daily.
export function dailyStartingGun(seed: string): StartingGun | undefined {
  if (typeof seed !== 'string') return undefined;
  const match = /^RF-D(\d+)-(\d{4}-\d{2}-\d{2})$/.exec(seed);
  if (!match) return undefined;
  const date = new Date(match[2] + 'T00:00:00.000Z');
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== match[2])
    return undefined;
  if (Number(match[1]) < 86) return 'pistol';
  const day = Math.floor(date.getTime() / 86400000);
  const version = Number(match[1]);
  const rotation =
    version >= 93
      ? STARTING_GUN_IDS
      : version >= 89
        ? ORIGINAL_GUN_IDS
        : ORIGINAL_GUN_IDS.slice(0, 3);
  return rotation[((day % rotation.length) + rotation.length) % rotation.length];
}

export function validStartingGunSave(value: unknown, seed: string): boolean {
  return (
    value === undefined ||
    (isStartingGun(value) && (!dailyStartingGun(seed) || value === dailyStartingGun(seed)))
  );
}
