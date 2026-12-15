import {
  MELEE_FITTINGS,
  meleeFittingOwner,
  buildMeleeWeapon,
  toolAllowsFitting,
} from './melee-fittings.ts';
import { validShiftRunSave, shiftBonus } from './shift-run.ts';
import {
  SHIFT_MODS,
  SHIFT_FUSIONS,
  compatibleShift,
  shiftOfferAllowed,
  shiftCampaign,
  isShiftMod,
} from './shift-catalog.ts';
import { validShiftRouteSave, validReworkSnapshot } from './shift-routes.ts';
import { validHunt, huntDetour } from './hunt-rules.ts';
import { loadRouteHistory, type RouteDecision } from './route-history.ts';
import { validFinaleClassification } from './finale-progression.ts';
import { validFinaleService } from './finale-service.ts';
import { loadCombatResults, type CombatResults } from './combat-report.ts';
import { legacyTorchPattern, torchRayCount } from './torch-pattern.ts';
import { validAreaEvent } from './area-events.ts';
import { BOSS_REMIXES, isBossRemix } from './boss-remix-rules.ts';
import { validFactory } from './factory.ts';
import { validUprisingCheckpoint } from './uprising-model.ts';
import { validSecurityRun } from './security.ts';
import { validMaintenance } from './maintenance.ts';
import { validRecoilTrialSave } from './recoil-trial-rules.ts';
import { validSortingPit } from './sorting-pit-layout.ts';
import { validReforge } from './reforge-rules.ts';
import { validShutdown } from './shutdown-layout.ts';
import { validStory } from './story-layout.ts';
import { validWelder, welderBonus, type WelderSave } from './welder-rules.ts';
import { auditorBonus, validAuditor } from './auditor-layout.ts';
import {
  BRANCH_MODS,
  BRANCH_PATHS,
  BRANCH_PARENTS,
  BRANCH_STAGE,
  isBranch,
  compatibleBranch,
  branchGroup,
} from './upgrade-branches.ts';
import { WORKSHOP_MODS, WORKSHOP_PARENTS } from './workshop-upgrades.ts';
import { NEW_PATH_MODS, NEW_PATH_PARENTS, NEW_PATH_IDS } from './new-paths.ts';
import { SUBVERSION_MODS, SUBVERSION_PARENTS, isSubversion } from './subversion-rules.ts';
import { isLegacyDaily } from './daily.ts';
import {
  isMeleeWeapon,
  applyStartingGun,
  validStartingGunSave,
  type StartingGun,
} from './starting-guns.ts';
import { LONGEVITY_MODS, draftUnlocked, validUnlocks } from './longevity.ts';
import { SUPPORT_MODS, supportDraftAllowed, supportPoolAllowed } from './support-upgrades.ts';
import {
  TOOLROOM_IDS,
  TOOLROOM_PARENTS,
  applyToolroomGun,
  toolroomStageAllowed,
} from './toolroom-catalog.ts';
import {
  dailyRegion,
  annexRevision,
  isAnnexStage,
  validRegion,
  type RegionDecision,
} from './regions.ts';
export type Vec = { x: number; y: number };
export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
export const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
export function direction(a: Vec, b: Vec): Vec {
  const d = distance(a, b) || 1;
  return { x: (b.x - a.x) / d, y: (b.y - a.y) / d };
}
export function seeded(seed: string) {
  let s = 2166136261;
  for (const c of seed) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  return () => {
    s += 0x6d2b79f5;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function sample<T>(items: readonly T[], count: number, rng: () => number): T[] {
  const pool = [...items],
    out: T[] = [];
  while (pool.length && out.length < count)
    out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  return out;
}
export interface Gun {
  damage: number;
  interval: number;
  recoil: number;
  pellets: number;
  spread: number;
  bounces: number;
  pierce: number;
  fragments: boolean;
  airDamage: number;
  heal: number;
  speed: number;
  burstCount: number;
  bankGrowth: number;
  backblast: boolean;
  rearVolley: boolean;
  redline: boolean;
  breach: boolean;
  shatter: boolean;
  convergence: boolean;
  deadlock: boolean;
  shockfront: boolean;
  landing: boolean;
  lanes: number;
  projectileSpeed: number;
  deathBloom: boolean;
  execute: boolean;
  shellshock: boolean;
  blastSurf: boolean;
  aftershock: boolean;
  chainReaction: boolean;
}
export const FIREARM_MODS = [
  {
    id: 'magnum',
    name: 'Heavy hitter',
    description: '75% more damage. Slower shots. Bigger kick.',
    mark: 'heavy',
  },
  {
    id: 'scatter',
    name: 'Scattershot',
    description: 'Five pellets. Wider spread. One heavy kick.',
    mark: 'spread',
  },
  {
    id: 'rapid',
    name: 'Hair trigger',
    description: '60% faster fire. Lighter rounds and recoil.',
    mark: 'rapid',
  },
  {
    id: 'ricochet',
    name: 'Bank shot',
    description: 'Rounds bounce twice off the walls.',
    mark: 'bounce',
  },
  {
    id: 'pierce',
    name: 'Punch through',
    description: 'Rounds pass through two more enemies.',
    mark: 'pierce',
  },
  {
    id: 'split',
    name: 'Splinter',
    description: 'Hits break into three smaller rounds.',
    mark: 'split',
  },
  { id: 'airshot', name: 'Airshot', description: '45% more damage while airborne.', mark: 'air' },
  {
    id: 'kick',
    name: 'Kickback',
    description: '20% more damage. 40% more recoil.',
    mark: 'kick',
  },
  { id: 'leech', name: 'Bloodwork', description: 'Every kill restores 2 health.', mark: 'heal' },
  {
    id: 'light',
    name: 'Light frame',
    description: 'Move 20% faster. Keep your momentum.',
    mark: 'light',
  },
  {
    id: 'burst',
    name: 'Burst fire',
    description: 'Three quick shots, then recovery. 10% lighter rounds.',
    mark: 'burst',
  },
  {
    id: 'backblast',
    name: 'Backblast',
    description: 'A rear blast. 25% more damage. 20% longer shot delay.',
    mark: 'backblast',
  },
  {
    id: 'banker',
    name: 'Banker',
    description: 'One extra bounce. +35% damage per bounce. 20% lighter rounds.',
    mark: 'banker',
  },
  {
    id: 'landing',
    name: 'Landing shot',
    description: 'Hard landings double your next shot. Other shots hit 10% lighter.',
    mark: 'landing',
  },
  {
    id: 'crossfire',
    name: 'Crossfire',
    description:
      'Three lanes fan out. Close in to land more hits. 55% damage each, 20% longer delay.',
    mark: 'crossfire',
  },
  {
    id: 'bloom',
    name: 'Death bloom',
    description: 'Bullet kills release six fragments at 35% round damage.',
    mark: 'bloom',
  },
  {
    id: 'deadeye',
    name: 'Deadeye',
    description: '30% more damage. Faster, tighter rounds. 20% longer shot delay.',
    mark: 'deadeye',
  },
  {
    id: 'execute',
    name: 'Executioner',
    description: 'Rounds hit 60% harder against enemies below 30% health.',
    mark: 'execute',
  },
  {
    id: 'fold',
    name: 'Fold',
    description: 'Right-click two surfaces to link portals. One pair per room.',
    mark: 'fold',
  },
  {
    id: 'shellshock',
    name: 'Shellshock',
    description: 'Explosive rounds. Lighter direct hits. 35% longer shot delay.',
    mark: 'shellshock',
  },
  {
    id: 'blast-surf',
    name: 'Blast surfing',
    description: 'Your blasts launch you without hurting you.',
    mark: 'blast-surf',
  },
  {
    id: 'aftershock',
    name: 'Aftershock',
    description: 'Your blasts repeat after a brief delay at 40% strength.',
    mark: 'aftershock',
  },
  {
    id: 'chain-reaction',
    name: 'Chain reaction',
    description: 'Destroyed crates and cover trigger another blast.',
    mark: 'chain-reaction',
  },
  {
    id: 'rewire',
    name: 'Rewire',
    description: 'Reposition your two portals as often as you like.',
    mark: 'rewire',
  },
  {
    id: 'slingshot',
    name: 'Slingshot',
    description: 'Exit portals faster. Your next shot hits 50% harder.',
    mark: 'slingshot',
  },
  {
    id: 'redline',
    name: 'Redline',
    description: 'Moving faster adds up to 50% shot damage.',
    mark: 'redline',
  },
  {
    id: 'breach',
    name: 'Breach',
    description: 'Your rear blast also destroys incoming bullets.',
    mark: 'breach',
  },
  {
    id: 'shatter',
    name: 'Shatter',
    description: 'Wall hits scatter six stronger fragments back into the room.',
    mark: 'shatter',
  },
  {
    id: 'convergence',
    name: 'Convergence',
    description: 'Outer firing lanes bend inward and cross at your aim point.',
    mark: 'convergence',
  },
  {
    id: 'deadlock',
    name: 'Deadlock',
    description: 'Each accurate shot adds 12% damage, up to 60%. A miss resets it.',
    mark: 'deadlock',
  },
  {
    id: 'shockfront',
    name: 'Shockfront',
    description: 'Aftershocks reach 50% farther and push enemies away.',
    mark: 'shockfront',
  },
  {
    id: 'backfire',
    name: 'Backfire',
    description: 'Also fire rounds backward. 20% longer shot delay.',
    mark: 'backfire',
  },
  {
    id: 'recall',
    name: 'Recall',
    description:
      'Pierce once and return after a short flight. Get close to hit twice. 25% lighter hits.',
    mark: 'recall',
  },
  {
    id: 'homecoming',
    name: 'Homecoming',
    description: 'Returning rounds pierce two more enemies without losing damage.',
    mark: 'homecoming',
  },
  {
    id: 'capacitor',
    name: 'Capacitor',
    description: 'Pause firing to charge a double-damage shot.',
    mark: 'capacitor',
  },
  {
    id: 'reserve-cell',
    name: 'Reserve cell',
    description: 'A longer pause stores a second charged shot.',
    mark: 'reserve-cell',
  },
  {
    id: 'countershot',
    name: 'Countershot',
    description: 'Deflect one small enemy bullet. Stop firing for 0.8s to recharge.',
    mark: 'countershot',
  },
  {
    id: 'reprisal',
    name: 'Reprisal',
    description: 'Reflected bullets punch through two more enemies.',
    mark: 'reprisal',
  },
  {
    id: 'rivet',
    name: 'Rivet',
    description: 'Shove enemies into nearby walls to briefly pin them. Bosses resist.',
    mark: 'rivet',
  },
  {
    id: 'fracture',
    name: 'Fracture',
    description: 'Your next round against a pinned enemy hits 60% harder.',
    mark: 'fracture',
  },
  {
    id: 'fuse',
    name: 'Fuse',
    description: 'Shells stick before exploding. 40% stronger blasts.',
    mark: 'fuse',
  },
  {
    id: 'linked-fuse',
    name: 'Linked fuse',
    description: 'Exploding charges ignite nearby stuck shells through clear space.',
    mark: 'linked-fuse',
  },
  {
    id: 'afterimage',
    name: 'Afterimage',
    description: 'Every fourth discharge leaves a delayed volley at 60% damage.',
    mark: 'afterimage',
  },
  {
    id: 'parallax',
    name: 'Parallax',
    description: 'Afterimages turn toward your current aim when they fire.',
    mark: 'parallax',
  },
  {
    id: 'rail-spike',
    name: 'Rail spike',
    description: 'Charged volleys merge into one heavy, piercing round. A much bigger kick.',
    mark: 'rail-spike',
  },
  {
    id: 'tether',
    name: 'Tether rounds',
    description:
      'Hit two enemies to link them with a short cable. Their movement pulls against each other.',
    mark: 'tether',
  },
  {
    id: 'snapback',
    name: 'Snapback',
    description:
      'Overstretched cables snap, yanking enemies inward. Hard collisions deal bonus damage.',
    mark: 'snapback',
  },
  {
    id: 'orbit',
    name: 'Orbit',
    description: 'Caught rounds orbit briefly. Your next shot launches them toward your aim.',
    mark: 'orbit',
  },
  {
    id: 'arc-coil',
    name: 'Arc Coil',
    description:
      'Hit one enemy three times to arc to a nearby enemy or metal prop. 10% lighter rounds.',
    mark: 'arc-coil',
  },
  {
    id: 'daisy-chain',
    name: 'Daisy Chain',
    description: 'Arcs jump through two more targets. Each jump is 30% weaker.',
    mark: 'daisy-chain',
  },
  {
    id: 'implosion',
    name: 'Implosion',
    description: 'Stuck shells pull nearby enemies and loose debris inward before exploding.',
    mark: 'implosion',
  },
  {
    id: 'ramjet',
    name: 'Ramjet',
    mark: 'ramjet',
    description: 'Fast recoil launches ram enemies. More speed, more damage. Bosses resist impact.',
  },
  {
    id: 'cinder',
    name: 'Cinder rounds',
    mark: 'cinder',
    description:
      'Impacts leave brief burning patches on nearby surfaces. Overlapping burns do not stack.',
  },
  {
    id: 'crosswind',
    name: 'Crosswind',
    mark: 'crosswind',
    description:
      'Shots leave a brief gust that pushes loose props and bends ordinary enemy bullets.',
  },
  {
    id: 'wrecking-ball',
    name: 'Wrecking Ball',
    mark: 'wrecking-ball',
    description:
      'Rammed enemies become projectiles that hurt others on impact. Heavy enemies resist the throw.',
  },
  {
    id: 'flashpoint',
    name: 'Flashpoint',
    mark: 'flashpoint',
    description:
      'Killing a burning enemy triggers a fireburst, consuming nearby flames. Burst kills cannot chain.',
  },
  {
    id: 'slipstream',
    name: 'Slipstream',
    mark: 'slipstream',
    description: 'Gusts linger longer. Enter one to ride it through the air.',
  },
  {
    id: 'grindshot',
    name: 'Grindshot',
    description: '20% lighter hits. Spent rounds skim surfaces as saws.',
    mark: 'grindshot',
  },
  {
    id: 'corner-cutter',
    name: 'Corner Cutter',
    description: 'Your saws wrap around exposed corners.',
    mark: 'corner-cutter',
  },
  {
    id: 'tripwire',
    name: 'Tripwire',
    description: 'Shoot two surfaces to rig an explosive wire. Keep two traps active.',
    mark: 'tripwire',
  },
  {
    id: 'tension',
    name: 'Tension',
    description: 'Longer tripwires deal up to 75% more blast damage.',
    mark: 'tension',
  },
  {
    id: 'cutting-torch',
    name: 'Cutting Torch',
    description: 'A continuous beam with steady recoil. Hold fire to cut.',
    mark: 'torch',
  },
  {
    id: 'thermal-runaway',
    name: 'Thermal Runaway',
    description: 'Hold the beam on one enemy for up to 75% more damage.',
    mark: 'thermal',
  },
  {
    id: 'vector',
    name: 'Vector rounds',
    description: 'Steer flying rounds with your aim. 25% slower projectiles.',
    mark: 'vector',
  },
  {
    id: 'afterburner',
    name: 'Afterburner',
    description: 'Straighten a curved round: 35% faster, 30% more damage.',
    mark: 'afterburner',
  },
  {
    id: 'mass-driver',
    name: 'Mass Driver',
    description:
      'Heavy steel balls arc, bounce and launch debris. Slower fire. A much bigger kick.',
    mark: 'mass-driver',
  },
  {
    id: 'drop-forge',
    name: 'Drop Forge',
    description:
      'Falling steel balls build up to 75% more direct-hit damage and slam light targets down.',
    mark: 'drop-forge',
  },
  {
    id: 'melt-through',
    name: 'Melt-through',
    description:
      'Shots pass through one thin wall or platform, retaining 65% damage. Thick cover stops them.',
    mark: 'melt-through',
  },
  ...BRANCH_MODS,
  ...NEW_PATH_MODS,
  ...WORKSHOP_MODS,
  ...LONGEVITY_MODS,
  ...SUBVERSION_MODS,
  ...SUPPORT_MODS,
  {
    id: 'resonator',
    name: 'Resonator',
    description:
      'A third pulse through a portal repeats from its exit at 60% power. First two pulses are 25% lighter.',
    mark: 'resonator',
  },
  {
    id: 'flywheel',
    name: 'Flywheel',
    description:
      'Rolling distance charges your final saws, up to double damage. Two fewer ball banks.',
    mark: 'flywheel',
  },
  {
    id: 'storm-cell',
    name: 'Storm Cell',
    description:
      'Landed bomblets link into brief electrical traps. 28% smaller shell explosions. Keep three cells.',
    mark: 'storm-cell',
  },
  ...SHIFT_MODS,
] as const;
export const MODS = [...FIREARM_MODS, ...MELEE_FITTINGS] as const;
export const REPAIR_REWARD = {
  id: 'repair',
  name: 'Field repair',
  description: 'Build complete. Restore 24 health and keep going.',
  mark: 'heal',
} as const;
export type Mod = (typeof MODS)[number] | typeof REPAIR_REWARD;
// Conversion-specific copy describes what the owned gun will actually do.
export function modDescription(
  mod: Mod,
  mods: readonly string[],
  startingGun: StartingGun = 'pistol',
  seed?: string,
): string {
  if (isMeleeWeapon(startingGun)) {
    const descriptions: Record<string, string> = {
      magnum: 'Strikes deal 75% more damage, recover more slowly and kick harder.',
      rapid: 'Attack 60% faster. Each strike deals 28% less damage and gives a lighter kick.',
      kick: 'Strikes deal 20% more damage with 40% more impulse.',
      airshot: 'Deal 45% more strike damage while airborne.',
      deadeye: 'Deal 30% more strike damage. Recovery takes 20% longer.',
      execute: 'Strikes deal 60% more damage against enemies below 30% health.',
      capacitor: 'Rest the trigger to charge double damage on your next strike.',
      landing: 'Hard landings double your next strike. Other strikes hit 10% lighter.',
      redline: 'Moving faster adds up to 50% strike damage.',
    };
    if (descriptions[mod.id]) return descriptions[mod.id];
  }
  if (startingGun === 'nailgun' && mod.id === 'burst')
    return '20% shorter burst recovery. 10% lighter hits and 20% lighter kicks.';
  if (startingGun === 'debt-collector' && mod.id === 'kick')
    return '20% more damage. Bank recoil 40% faster; release or fill the chamber to vent it.';
  if (mod.id === 'tether' && mods.includes('grapnel'))
    return 'Airborne wall hits anchor your swing cable. Recoil builds momentum; jump to detach. One anchor per airtime.';
  if (mod.id === 'suspension' && mods.includes('convoy'))
    return 'Hold to store up to 15 rounds in a trailing convoy. Release to fire; old rounds auto-launch after 2.5 seconds.';
  if (mod.id === 'corner-pocket' && mods.includes('cutting-torch'))
    return 'The first wall bank redirects the beam toward a nearby exposed enemy. Beam hits before that bank deal 20% less damage.';
  if (mod.id === 'suspension' && mods.includes('tripline'))
    return 'Fire to park up to 30 proximity traps toward your aim. Recoil is immediate; traps expire after four seconds.';
  if (mod.id === 'backfire' && mods.includes('crosshatch'))
    return 'Also parks a rear volley. Both directions converge on your aim when released. 20% longer shot delay.';
  if (mod.id === 'air-brake' && mods.includes('cutting-torch'))
    return 'Release the beam during recoil flight to brake once per jump. The next beam pulse kicks 35% harder.';
  if (mod.id === 'deep-freeze' && mods.includes('coolant-rounds'))
    return 'Full cold briefly freezes ordinary enemies, with a recovery window. Boss cold hits gain a larger damage bonus.';
  const beam = mods.includes('cutting-torch');
  if (legacyTorchPattern(seed)) {
    if (beam && mod.id === 'scatter')
      return mods.includes('charge-lens')
        ? 'A wider lance with 60% more damage. 25% longer charge and recovery.'
        : 'A wider beam. 28% more sustained damage. Slower pulses.';
    if (beam && ['prism-array', 'backfire', 'split'].includes(mod.id)) return mod.description;
    if (mod.id === 'cutting-torch') {
      if (mods.includes('charge-lens'))
        return 'Hold to charge the beam. Release a cutting lance with a heavy kick.';
      if (mods.includes('prism-array'))
        return 'Two angled rays with steady recoil. Hold fire and aim along either ray.';
      return mods.includes('burst') || startingGun === 'nailgun'
        ? 'A laser with three concentrated pulses, then recovery. Hold fire to cut.'
        : mod.description;
    }
  }
  const combined = [...new Set([...mods, mod.id])];
  const countPattern =
    mod.id === 'cutting-torch' || (beam && ['scatter', 'prism-array', 'backfire'].includes(mod.id));
  const rays = countPattern ? torchRayCount(getGun(combined, startingGun), combined, seed) : 1;
  const pattern = rays === 1 ? 'A continuous beam' : `${rays} separate beams in your firing spread`;
  if (mod.id === 'cutting-torch' && mods.includes('charge-lens'))
    return `Hold to charge. Release ${rays === 1 ? 'a cutting lance' : rays + ' cutting lances in your firing spread'} with one heavy kick.`;
  if (mod.id === 'cutting-torch' && mods.includes('prism-array'))
    return `${rays} angled beams with steady recoil. Each pellet keeps both Prism rays. Hold fire to cut.`;
  if (beam && mod.id === 'prism-array')
    return rays > 2
      ? `${rays} angled beams with 20% more total beam energy. A strong aimed core keeps your outer spread and rear fire.`
      : 'Two angled rays at 60% power each. Aim along either ray. Rear fire stays intact.';
  if (beam && mod.id === 'backfire')
    return `Add ${rays} rear ${mods.includes('charge-lens') ? 'lances' : 'beams'} matching your forward spread. 20% longer shot delay.`;
  if (beam && mod.id === 'split')
    return 'Each beam breaks into three smaller rounds on its first contact per pulse.';
  if (beam && mods.includes('charge-lens')) {
    if (mod.id === 'scatter')
      return `${rays} charged lances with a strong aimed core and outer spread. 60% more total damage. 25% longer charge and recovery.`;
    if (mod.id === 'rapid')
      return 'Shorter charge and recovery. 28% lighter lances and gentler recoil.';
    if (mod.id === 'magnum') return '75% stronger lances with 40% longer charge and recovery.';
    if (mod.id === 'deadeye') return '30% stronger lances with 20% longer charge and recovery.';
  }
  if (mod.id === 'relay-gate' && beam)
    return 'Your fixed portals give each beam one extra bank and 15% remaining range, once.';
  if (mod.id === 'thermal-runaway' && mods.includes('charge-lens'))
    return 'Track one exposed enemy while charging for up to 75% more lance damage.';
  if (mod.id === 'burst' && mods.includes('charge-lens'))
    return 'Release three shorter charged lances, then recover. Each pulse can spend a stored charge.';
  if (mod.id === 'rail-spike')
    return 'Charged pellets merge into a piercing rail. Backfire keeps a separate rear rail.';
  if (mods.includes('rail-spike')) {
    if (mod.id === 'scatter')
      return `${startingGun === 'shotgun' || startingGun === 'bellows' ? 'Nine' : startingGun === 'twinbore' ? 'Six' : 'Five'} pellets merge into a stronger charged rail. Uncharged fire stays a spread.`;
    if (mod.id === 'backfire')
      return 'Add a charged rear rail or an uncharged rear volley. 20% longer shot delay.';
    if (mod.id === 'grindshot')
      return 'Spent rounds and rails become surface saws. 20% lighter direct hits.';
  }
  if (mod.id === 'recall' && mods.includes('mass-driver'))
    return 'Steel balls curve back and may hit each enemy once per leg. 25% lighter hits.';
  if (mod.id === 'vector' && mods.includes('recall'))
    return 'Guide rounds for up to half a second before they return. 25% slower projectiles.';
  if (mod.id === 'fuse' && mods.includes('tripwire'))
    return 'Shells stick, then blast 40% harder. Wires still trigger immediately on contact.';
  if (mod.id === 'breach')
    return 'Rear blasts clear up to two small bullets every 0.45 seconds. Heavy rounds resist.';
  if (mod.id === 'cutting-torch')
    return mods.includes('burst') || startingGun === 'nailgun'
      ? `${pattern} with three concentrated pulses, then recovery. Hold fire to cut.`
      : `${pattern} with steady recoil. Hold fire to cut. Your existing shot upgrades carry through.`;
  if (!beam) {
    if (['shotgun', 'twinbore', 'bellows'].includes(startingGun) && mod.id === 'scatter')
      return `${startingGun === 'twinbore' ? 'Six' : 'Nine'} pellets. 60% more total damage. Wider spread and a longer shot delay.`;
    return mod.description;
  }
  switch (mod.id) {
    case 'scatter':
      return `${rays} separate beams with a strong aimed core and outer spread. 28% more total sustained damage. Slower pulses.`;
    case 'burst':
      return 'Three concentrated beam pulses, then recovery. 10% lighter hits.';
    case 'rapid':
      return '15% more sustained beam damage. Faster pulses. Gentler recoil.';
    case 'magnum':
      return '75% stronger pulses with 40% longer spacing. 25% more sustained damage.';
    case 'deadeye':
      return '30% stronger pulses with 20% longer spacing. 8% more sustained damage.';
    default:
      return mod.description;
  }
}
export type BuildPath = 'bullet-hell' | 'precision' | 'demolition' | 'cryogenic' | 'stasis';
export const PATH_NAMES: Record<BuildPath, string> = {
  'bullet-hell': 'Bullet hell',
  precision: 'Precision',
  demolition: 'Demolition',
  cryogenic: 'Cryogenic',
  stasis: 'Stasis',
};
export const MOD_PATHS: Record<string, { path: BuildPath }> = {
  ...BRANCH_PATHS,
  ...NEW_PATH_IDS,
  convoy: { path: 'stasis' },
  'thermal-shock': { path: 'cryogenic' },
  tripwire: { path: 'demolition' },
  tension: { path: 'demolition' },
  'cutting-torch': { path: 'precision' },
  'thermal-runaway': { path: 'precision' },
  'heat-relay': { path: 'precision' },
  shellshock: { path: 'demolition' },
  'blast-surf': { path: 'demolition' },
  aftershock: { path: 'demolition' },
  'chain-reaction': { path: 'demolition' },
  crossfire: { path: 'bullet-hell' },
  bloom: { path: 'bullet-hell' },
  deadeye: { path: 'precision' },
  execute: { path: 'precision' },
  deadlock: { path: 'precision' },
  convergence: { path: 'bullet-hell' },
  shockfront: { path: 'demolition' },
  rivet: { path: 'precision' },
  fracture: { path: 'precision' },
  fuse: { path: 'demolition' },
  'linked-fuse': { path: 'demolition' },
  afterimage: { path: 'bullet-hell' },
  parallax: { path: 'bullet-hell' },
  'rail-spike': { path: 'precision' },
  orbit: { path: 'bullet-hell' },
  implosion: { path: 'demolition' },
  resonator: { path: 'precision' },
  'storm-cell': { path: 'demolition' },
};
export const FUSION_REQUIRES: Record<string, readonly string[]> = {
  ...SHIFT_FUSIONS,
  'rail-spike': ['deadeye', 'capacitor'],
  orbit: ['crossfire', 'recall'],
  implosion: ['shellshock', 'fuse'],
  resonator: ['pulse-chamber', 'relay-gate'],
  flywheel: ['skid-plate', 'crosscut'],
  'storm-cell': ['cluster-shell', 'arc-coil'],
  'thermal-shock': ['coolant-rounds', 'cinder'],
};
export const isFusion = (id: string) => Object.hasOwn(FUSION_REQUIRES, id);
export interface RewardContext {
  unlocks?: readonly string[];
  factory?: boolean;
  stage: number;
  seed?: string;
  overtime?: boolean;
  salvage?: string | null;
  startingGun?: StartingGun;
  recentDeclined?: readonly string[];
  held?: string;
  heldIndex?: number;
}
export const SALVAGE_BOSSES: Readonly<Record<string, string>> = {
  loader: 'ramjet',
  crane: 'ramjet',
  press: 'cinder',
  kiln: 'cinder',
  condenser: 'crosswind',
  turbine: 'crosswind',
  switchboard: 'crosswind',
  sorter: 'ramjet',
  boss: 'cinder',
};
export const isSalvage = (id: string) =>
  ['ramjet', 'cinder', 'crosswind', 'melt-through'].includes(id);
export const fusionUnlocked = ({ stage, overtime }: RewardContext) => !!overtime || stage >= 7;
export const MOD_REQUIRES: Record<string, string> = {
  ...Object.fromEntries(Object.entries(BRANCH_PARENTS).map(([id, parents]) => [id, parents[0]])),
  'drop-forge': 'mass-driver',
  tension: 'tripwire',
  'thermal-runaway': 'cutting-torch',
  'heat-relay': 'thermal-runaway',
  afterburner: 'vector',
  'corner-cutter': 'grindshot',
  'wrecking-ball': 'ramjet',
  flashpoint: 'cinder',
  slipstream: 'crosswind',
  'daisy-chain': 'arc-coil',
  snapback: 'tether',
  'static-reservoir': 'arc-coil',
  'conductive-tether': 'tether',
  'ground-fault': 'arc-coil',
  'blast-surf': 'shellshock',
  aftershock: 'shellshock',
  'chain-reaction': 'shellshock',
  bloom: 'crossfire',
  execute: 'deadeye',
  rewire: 'fold',
  slingshot: 'fold',
  redline: 'kick',
  breach: 'backblast',
  shatter: 'split',
  convergence: 'crossfire',
  deadlock: 'deadeye',
  shockfront: 'aftershock',
  backfire: 'backblast',
  homecoming: 'recall',
  'reserve-cell': 'capacitor',
  reprisal: 'countershot',
  rivet: 'deadeye',
  fracture: 'rivet',
  fuse: 'shellshock',
  'linked-fuse': 'fuse',
  afterimage: 'crossfire',
  parallax: 'afterimage',
  ...NEW_PATH_PARENTS,
  ...WORKSHOP_PARENTS,
  ...SUBVERSION_PARENTS,
  ...TOOLROOM_PARENTS,
};
export function buildPath(mods: readonly string[]): BuildPath | undefined {
  return mods.map((id) => MOD_PATHS[id]?.path).find((path) => path !== undefined);
}
export const TORCH_ALTERNATIVES = [
  'recall',
  'vector',
  'grindshot',
  'rail-spike',
  'mass-driver',
] as const;
export function compatibleMod(mods: readonly string[], id: string, legacy = false) {
  return (
    compatibleShift(mods, id) &&
    compatibleBranch(mods, id) &&
    (legacy ||
      !(
        (id === 'rail-spike' && mods.includes('vector')) ||
        (id === 'vector' && mods.includes('rail-spike'))
      )) &&
    !(
      id === 'cutting-torch' &&
      mods.some((m) => (TORCH_ALTERNATIVES as readonly string[]).includes(m))
    ) &&
    !(mods.includes('cutting-torch') && (TORCH_ALTERNATIVES as readonly string[]).includes(id)) &&
    !(id === 'mass-driver' && mods.includes('rail-spike')) &&
    !(id === 'rail-spike' && mods.includes('mass-driver'))
  );
}
export function availableMods(
  mods: readonly string[],
  includeSalvage = false,
  legacy = false,
  gun: StartingGun = 'pistol',
): Mod[] {
  const chosen = buildPath(mods);
  const melee = isMeleeWeapon(gun);
  return (melee ? MODS : FIREARM_MODS).filter((mod) => {
    const branch = MOD_PATHS[mod.id];
    return (
      (!melee || toolAllowsFitting(mod.id, gun)) &&
      (includeSalvage || !isSalvage(mod.id)) &&
      !mods.includes(mod.id) &&
      compatibleMod(mods, mod.id, legacy) &&
      (!BRANCH_PARENTS[mod.id] || BRANCH_PARENTS[mod.id].every((id) => mods.includes(id))) &&
      (!MOD_REQUIRES[mod.id] || mods.includes(MOD_REQUIRES[mod.id])) &&
      (!isFusion(mod.id) ||
        (!mods.some(isFusion) && FUSION_REQUIRES[mod.id].every((id) => mods.includes(id)))) &&
      (!branch || !chosen || branch.path === chosen)
    );
  });
}
// These shared upgrades improve direct output without forcing a path or a new
// trigger mechanic. Early rewards should offer a way to strengthen the gun,
// even after the much larger utility pool has diluted the original cards.
export const OPENING_POWER_MODS: readonly string[] = [
  'magnum',
  'rapid',
  'kick',
  'airshot',
  'scatter',
  'backblast',
  'burst',
];
export const OPENING_IDENTITY_MODS: readonly string[] = [
  'double-jump',
  'wing-harness',
  'crossfire',
  'shellshock',
  'coolant-rounds',
  'suspension',
  'cutting-torch',
  'grapnel',
  'bounce',
  'recall',
  'fold',
  'vector',
];
// These are actual prerequisite relationships, rather than inferred damage
// preferences. The eligible draft pool still owns unlock and branch rules.
export function buildFollowup(id: string, mods: readonly string[]) {
  const parents = [
    MOD_REQUIRES[id],
    ...(FUSION_REQUIRES[id] ?? []),
    ...(BRANCH_PARENTS[id] ?? []),
  ].filter((parent): parent is string => !!parent);
  return parents.length > 0 && parents.every((parent) => mods.includes(parent));
}
export function progressionDraft(context: RewardContext, count = 3) {
  return (
    progressionCampaign(context.seed ?? '') &&
    !context.overtime &&
    count === 3 &&
    context.stage >= 4 &&
    context.stage < STAGES - 1 &&
    context.stage % 3 === 2
  );
}
export function progressionCampaign(seed: string) {
  const revision = /^RF-C(\d+)-/.exec(seed);
  return !!revision && Number(revision[1]) >= 90;
}

export const BETTER_DRAFT_REVISION = 100;
export const DRAFT_DECLINE_LIMIT = 9;
export function betterDraftCampaign(seed: string) {
  if (typeof seed !== 'string') return false;
  const revision = /^RF-C(\d+)-/.exec(seed);
  return !!revision && Number(revision[1]) >= BETTER_DRAFT_REVISION;
}
export function updateDraftDeclines(previous: readonly string[], declined: readonly string[]) {
  const ids: string[] = [];
  for (const id of [...previous, ...declined]) {
    if (!MODS.some((mod) => mod.id === id)) continue;
    const old = ids.indexOf(id);
    if (old >= 0) ids.splice(old, 1);
    ids.push(id);
  }
  return ids.slice(-DRAFT_DECLINE_LIMIT);
}
// Each native tool has a few useful directions, rather than a forced build.
// Actual owned prerequisites take priority once a gun develops a mechanism.
const MELEE_DRAFT_FITS = {
  katana: MELEE_FITTINGS.filter((f) => f.weapon === 'katana').map((f) => f.id),
  hammer: MELEE_FITTINGS.filter((f) => f.weapon === 'hammer').map((f) => f.id),
  spear: MELEE_FITTINGS.filter((f) => f.weapon === 'spear').map((f) => f.id),
};
const DRAFT_GUN_FITS: Readonly<Record<StartingGun, readonly string[]>> = {
  ...MELEE_DRAFT_FITS,
  pistol: ['magnum', 'rapid', 'airshot', 'kick', 'pierce', 'burst', 'capacitor'],
  shotgun: ['magnum', 'rapid', 'airshot', 'kick', 'collimator', 'ricochet', 'overkill-bank'],
  nailgun: ['rapid', 'airshot', 'kick', 'burst', 'arc-coil', 'coolant-rounds', 'pierce'],
  twinbore: ['magnum', 'rapid', 'airshot', 'kick', 'collimator', 'pierce', 'capacitor'],
  carbine: ['magnum', 'rapid', 'airshot', 'kick', 'capacitor', 'deadeye', 'overkill-bank'],
  repeater: ['rapid', 'airshot', 'kick', 'arc-coil', 'coolant-rounds', 'pierce', 'countershot'],
  bellows: ['magnum', 'rapid', 'airshot', 'kick', 'collimator', 'pierce', 'overkill-bank'],
  'debt-collector': [
    'rapid',
    'airshot',
    'kick',
    'arc-coil',
    'coolant-rounds',
    'pierce',
    'countershot',
  ],
  switchjack: ['magnum', 'rapid', 'airshot', 'kick', 'pierce', 'deadeye', 'capacitor'],
};
const DRAFT_TOOL_STRENGTHS: Readonly<Record<StartingGun, readonly string[]>> = {
  ...MELEE_DRAFT_FITS,
  pistol: ['pierce', 'burst', 'capacitor'],
  shotgun: ['collimator', 'ricochet', 'overkill-bank'],
  nailgun: ['burst', 'arc-coil', 'coolant-rounds'],
  twinbore: ['collimator', 'pierce', 'capacitor'],
  carbine: ['capacitor', 'deadeye', 'overkill-bank'],
  repeater: ['arc-coil', 'coolant-rounds', 'countershot'],
  bellows: ['collimator', 'pierce', 'overkill-bank'],
  'debt-collector': ['arc-coil', 'coolant-rounds', 'countershot'],
  switchjack: ['pierce', 'deadeye', 'capacitor'],
};
export function draftFitReason(
  id: string,
  mods: readonly string[],
  startingGun: StartingGun = 'pistol',
): string | undefined {
  if (meleeFittingOwner(id) === startingGun) return 'Fits ' + startingGun + ' attacks';
  if (buildFollowup(id, mods)) {
    const parent = [MOD_REQUIRES[id], ...(BRANCH_PARENTS[id] ?? [])].find(
      (candidate) => candidate && mods.includes(candidate),
    );
    const name = MODS.find((mod) => mod.id === parent)?.name;
    return name ? 'Develops ' + name : 'Develops your current fittings';
  }
  if (!DRAFT_GUN_FITS[startingGun].includes(id)) return undefined;
  const reasons: Readonly<Record<string, string>> = {
    magnum: 'Heavier direct hits',
    rapid: 'Faster follow-up shots',
    airshot: 'Stronger airborne fire',
    kick:
      startingGun === 'debt-collector' ? 'More damage and stored recoil' : 'More damage and lift',
    pierce: 'Fire through another target',
    burst: startingGun === 'nailgun' ? 'Faster native bursts' : 'Adds a burst of rounds',
    capacitor: 'Charge between discharges',
    collimator: 'Tightens your firing spread',
    ricochet: 'Banks your whole volley',
    'overkill-bank': 'Carries excess hit damage',
    'arc-coil': 'Repeated hits build an arc',
    'coolant-rounds': 'Repeated hits build cold',
    deadeye: 'Tighter, faster direct fire',
    countershot: 'Deflects a small enemy round',
  };
  return reasons[id];
}
const DRAFT_MOVEMENT = [
  'light',
  'double-jump',
  'wing-harness',
  'wallrunner',
  'air-brake',
  'fold',
  'rewire',
  'slingshot',
  'grapnel',
  'spring-step',
  'glide-rig',
  'ground-anchor',
  'impulse-reserve',
  'regulator',
  'blast-surf',
  'ramjet',
  'wrecking-ball',
  'triphammer',
  'slipstream',
];
const DRAFT_DEFENSE = [
  'leech',
  'countershot',
  'reprisal',
  'scrap-armor',
  'reinforced-plate',
  'plate-retainer',
  'reclamation',
  'field-patch',
  'breach',
];
export function draftRole(id: string): string {
  if (DRAFT_MOVEMENT.includes(id)) return 'movement';
  if (DRAFT_DEFENSE.includes(id)) return 'recovery';
  return MOD_PATHS[id]?.path ?? 'direct';
}
// The legal pool is shared with historical rewards. This selector changes only
// the new Campaign stream; an old Continue or any Daily never enters it.
function betterRewardMods(
  mods: readonly string[],
  rng: () => number,
  context: RewardContext,
  legal: readonly Mod[],
  salvage: Mod | undefined,
  excluded: readonly string[],
) {
  const held =
    context.held && !isSalvage(context.held)
      ? legal.find((mod) => mod.id === context.held)
      : undefined;
  const offers: Mod[] = held ? [held] : [];
  if (salvage) offers.push(salvage);
  const pool = legal.filter(
    (mod) => !excluded.includes(mod.id) && !offers.some((offer) => offer.id === mod.id),
  );
  const recent = context.recentDeclined ?? [];
  const gun = context.startingGun ?? 'pistol';
  const weight = (mod: Mod) =>
    (buildFollowup(mod.id, mods) ? 2 : 1) *
    (DRAFT_TOOL_STRENGTHS[gun].includes(mod.id) ? 2.5 : 1) *
    (mods.includes('spoof') && isSubversion(mod.id) ? 1.5 : 1) *
    (isFusion(mod.id) ? (context.overtime ? 0.65 : 0.18) : 1);
  const draw = (prefer: (mod: Mod) => boolean = () => true, allowRecent = false) => {
    if (offers.length >= 3 || !pool.length) return false;
    // Consume un-declined options first. Narrow pools fall back naturally,
    // without admitting owned, incompatible, locked or explicitly excluded cards.
    // One useful fit may revisit a decline if all useful fits were declined.
    const fresh = pool.filter((mod) => !recent.includes(mod.id));
    let choices = (fresh.length ? fresh : pool).filter(prefer);
    if (!choices.length && allowRecent) choices = pool.filter(prefer);
    if (!choices.length) return false;
    let roll = rng() * choices.reduce((sum, mod) => sum + weight(mod), 0);
    let index = 0;
    while (index < choices.length - 1 && roll >= weight(choices[index]))
      roll -= weight(choices[index++]);
    const selected = choices[index];
    offers.push(selected);
    pool.splice(pool.indexOf(selected), 1);
    return true;
  };
  if (
    !context.overtime &&
    context.stage >= 0 &&
    context.stage <= 2 &&
    !mods.some((id) => OPENING_POWER_MODS.includes(id)) &&
    !offers.some((mod) => OPENING_POWER_MODS.includes(mod.id))
  ) {
    // A recently declined power card may return only if every legal power
    // choice was declined: opening gun strength remains more important.
    if (!draw((mod) => OPENING_POWER_MODS.includes(mod.id))) {
      const power = pool.filter((mod) => OPENING_POWER_MODS.includes(mod.id));
      if (power.length && offers.length < 3) {
        const selected = power[Math.floor(rng() * power.length)];
        offers.push(selected);
        pool.splice(pool.indexOf(selected), 1);
      }
    }
  }
  if (
    context.factory &&
    !context.overtime &&
    context.stage >= 0 &&
    context.stage <= 1 &&
    !offers.some((mod) => OPENING_IDENTITY_MODS.includes(mod.id))
  )
    draw((mod) => OPENING_IDENTITY_MODS.includes(mod.id));
  if (!offers.some((mod) => draftFitReason(mod.id, mods, gun)))
    draw((mod) => !!draftFitReason(mod.id, mods, gun), true);
  while (offers.length < 3 && pool.length) {
    const roles = offers.map((mod) => draftRole(mod.id));
    if (!draw((mod) => !roles.includes(draftRole(mod.id)))) draw();
  }
  if (held) {
    offers.splice(offers.indexOf(held), 1);
    const index = Number.isInteger(context.heldIndex)
      ? Math.max(0, Math.min(offers.length, context.heldIndex!))
      : 0;
    offers.splice(index, 0, held);
  }
  return offers;
}

// A small preference for the chosen path, sampled without replacement.
export function rewardMods(
  mods: readonly string[],
  count: number,
  rng: () => number,
  context: RewardContext = { stage: 0 },
  excluded: readonly string[] = [],
): Mod[] {
  const path = buildPath(mods),
    pool = availableMods(mods, false, false, context.startingGun).filter(
      (mod) =>
        draftUnlocked(mod.id, context.unlocks, context.seed) &&
        toolroomStageAllowed(mod.id, context.stage, context.overtime) &&
        supportDraftAllowed(mod.id, context.seed) &&
        supportPoolAllowed(mod.id, context.seed) &&
        shiftOfferAllowed(mod.id, context.seed, context.overtime ? 20 : context.stage) &&
        (!SUPPORT_MODS.some((m) => m.id === mod.id) || context.overtime || context.stage >= 4) &&
        !excluded.includes(mod.id) &&
        (!isLegacyDaily(context.seed ?? '') || !isSubversion(mod.id)) &&
        (!isFusion(mod.id) || fusionUnlocked(context)) &&
        (!isBranch(mod.id) || context.overtime || context.stage >= BRANCH_STAGE),
    ),
    offers: Mod[] = [];
  const salvage = MODS.find(
    (m) =>
      m.id === context.salvage &&
      isSalvage(m.id) &&
      availableMods(mods, true, false, context.startingGun).some(
        (candidate) => candidate.id === m.id,
      ) &&
      !mods.includes(m.id) &&
      !excluded.includes(m.id),
  );
  if (count === 3 && betterDraftCampaign(context.seed ?? '')) {
    const held =
      context.held && excluded.includes(context.held)
        ? availableMods(mods, false, false, context.startingGun).find(
            (mod) =>
              mod.id === context.held &&
              draftUnlocked(mod.id, context.unlocks, context.seed) &&
              toolroomStageAllowed(mod.id, context.stage, context.overtime) &&
              supportDraftAllowed(mod.id, context.seed) &&
              supportPoolAllowed(mod.id, context.seed) &&
              shiftOfferAllowed(mod.id, context.seed, context.overtime ? 20 : context.stage) &&
              (!SUPPORT_MODS.some((m) => m.id === mod.id) ||
                context.overtime ||
                context.stage >= 4) &&
              (!isFusion(mod.id) || fusionUnlocked(context)) &&
              (!isBranch(mod.id) || context.overtime || context.stage >= BRANCH_STAGE),
          )
        : undefined;
    return betterRewardMods(mods, rng, context, held ? [...pool, held] : pool, salvage, excluded);
  }
  if (salvage && count > 0) offers.push(salvage);
  const weight = (mod: Mod) =>
    (path && MOD_PATHS[mod.id]?.path === path ? 1.5 : 1) *
    (mods.includes('spoof') && isSubversion(mod.id) ? 1.5 : 1) *
    (isFusion(mod.id) ? (context.overtime ? 0.65 : 0.18) : 1);
  while (pool.length && offers.length < count) {
    let roll = rng() * pool.reduce((sum, mod) => sum + weight(mod), 0);
    let index = 0;
    while (index < pool.length - 1 && roll >= weight(pool[index])) roll -= weight(pool[index++]);
    offers.push(pool.splice(index, 1)[0]);
  }
  // Normal runs retain two unrestricted choices. A one-card Daily gets this
  // safeguard only on its last pre-boss reward, if it has no shared power yet.
  // Full-pool queries, later rewards, Overtime and exclusions keep their rules.
  if (
    !context.overtime &&
    context.stage >= 0 &&
    context.stage <= 2 &&
    (count === 3 || (count === 1 && context.stage === 2)) &&
    !mods.some((id) => OPENING_POWER_MODS.includes(id)) &&
    !offers.some((mod) => OPENING_POWER_MODS.includes(mod.id))
  ) {
    const power = pool.filter((mod) => OPENING_POWER_MODS.includes(mod.id));
    if (power.length && offers.length)
      offers[offers.length - 1] = power[Math.floor(rng() * power.length)];
  }
  // New normal campaigns introduce a different firing or movement mechanic
  // on both opening screens. Retain the power option and any salvage card.
  if (
    context.factory &&
    !context.overtime &&
    !/^RF-D\d+-/.test(context.seed ?? '') &&
    context.stage >= 0 &&
    context.stage <= 1 &&
    count === 3 &&
    !offers.some((mod) => OPENING_IDENTITY_MODS.includes(mod.id))
  ) {
    const identities = pool.filter((mod) => OPENING_IDENTITY_MODS.includes(mod.id));
    let replace = offers.findIndex(
      (mod) => !OPENING_POWER_MODS.includes(mod.id) && !isSalvage(mod.id),
    );
    if (replace < 0 && offers.filter((mod) => OPENING_POWER_MODS.includes(mod.id)).length > 1)
      replace = offers.findIndex((mod) => OPENING_POWER_MODS.includes(mod.id));
    if (identities.length && replace >= 0)
      offers[replace] = identities[Math.floor(rng() * identities.length)];
  }
  // An established Overtime gun should be able to develop a component it
  // already owns. Keep two open choices and any earned salvage card. Apply
  // only to three-card rewards, leaving Daily and full-pool queries intact.
  const developsBuild = (mod: Mod) => !!MOD_REQUIRES[mod.id] || isFusion(mod.id);
  if (context.overtime && mods.length >= 19 && count === 3 && !offers.some(developsBuild)) {
    const developments = pool.filter(developsBuild);
    let replace = offers.length - 1;
    while (replace >= 0 && isSalvage(offers[replace].id)) replace--;
    if (developments.length && replace >= 0) {
      let roll = rng() * developments.reduce((sum, mod) => sum + weight(mod), 0);
      let index = 0;
      while (index < developments.length - 1 && roll >= weight(developments[index]))
        roll -= weight(developments[index++]);
      offers[replace] = developments[index];
    }
  }
  // One offer every three later Campaign rooms can develop an owned part.
  // Preserve two open draws, any earned salvage, authored introductions and
  // reroll exclusions. No extra saved state, or change to historical seeds.
  if (progressionDraft(context, count) && !offers.some((mod) => buildFollowup(mod.id, mods))) {
    const followups = pool.filter((mod) => buildFollowup(mod.id, mods));
    let replace = offers.length - 1;
    while (replace >= 0 && isSalvage(offers[replace].id)) replace--;
    if (replace >= 0 && followups.length) {
      let roll = rng() * followups.reduce((sum, mod) => sum + weight(mod), 0);
      let index = 0;
      while (index < followups.length - 1 && roll >= weight(followups[index]))
        roll -= weight(followups[index++]);
      offers[replace] = followups[index];
    }
  }
  return offers;
}
// A late optional room can outlast the legal pool of a specialized tool.
export function canFieldRepair(mods: readonly string[], context: RewardContext) {
  if (!context.overtime && !isMeleeWeapon(context.startingGun)) return false;
  return rewardMods(mods, 1, () => 0, context).length === 0;
}
export function validBuild(
  mods: readonly string[],
  legacy = false,
  gun: StartingGun = buildMeleeWeapon(mods) ?? 'pistol',
) {
  const picked: string[] = [];
  for (const id of mods) {
    if (!availableMods(picked, true, legacy, gun).some((mod) => mod.id === id)) return false;
    picked.push(id);
  }
  return true;
}
export const validLegacyBuild = (mods: readonly string[]) =>
  !mods.some(isBranch) && validBuild(mods, true);
export function validSavedBuild(
  mods: readonly string[],
  legacyMods?: readonly string[],
  gun: StartingGun = buildMeleeWeapon(mods) ?? 'pistol',
) {
  if (legacyMods === undefined) return validBuild(mods, false, gun);
  if (
    !Array.isArray(legacyMods) ||
    legacyMods.some(isBranch) ||
    !validBuild(legacyMods, true, gun) ||
    legacyMods.length > mods.length ||
    legacyMods.some((id, i) => mods[i] !== id)
  )
    return false;
  const picked = [...legacyMods];
  for (const id of mods.slice(legacyMods.length)) {
    if (!availableMods(picked, true, false, gun).some((m) => m.id === id)) return false;
    picked.push(id);
  }
  return true;
}
export function modPathLabel(id: string): string {
  if (meleeFittingOwner(id)) return 'Melee · ' + meleeFittingOwner(id);
  if (isSubversion(id)) return 'Subversion';
  if (isSalvage(id) || isSalvage(MOD_REQUIRES[id])) return 'Salvage';
  const branch = MOD_PATHS[id];
  const group = isBranch(id) ? branchGroup(id) : undefined;
  return branch
    ? PATH_NAMES[branch.path] + (isFusion(id) ? ' · Fusion' : group ? ' · ' + group : '')
    : (group ?? (isFusion(id) ? 'Fusion' : ''));
}
export function getGun(mods: readonly string[], startingGun: StartingGun = 'pistol'): Gun {
  const g: Gun = {
    damage: 24,
    interval: 0.22,
    recoil: 5.4,
    pellets: 1,
    spread: 0,
    bounces: 0,
    pierce: 0,
    fragments: false,
    airDamage: 1,
    heal: 0,
    speed: 1,
    burstCount: 1,
    bankGrowth: 0,
    backblast: false,
    rearVolley: false,
    redline: false,
    breach: false,
    shatter: false,
    convergence: false,
    deadlock: false,
    shockfront: false,
    landing: false,
    lanes: 1,
    projectileSpeed: 30,
    deathBloom: false,
    execute: false,
    shellshock: false,
    blastSurf: false,
    aftershock: false,
    chainReaction: false,
  };
  for (const id of new Set(mods))
    switch (id) {
      case 'magnum':
        g.damage *= 1.75;
        g.interval *= 1.4;
        g.recoil *= 1.35;
        break;
      case 'scatter':
        g.pellets = 5;
        g.damage *= 0.32;
        g.interval *= 1.25;
        g.recoil *= 1.2;
        g.spread = 0.105;
        break;
      case 'rapid':
        g.damage *= 0.72;
        g.interval /= 1.6;
        g.recoil /= 1.35;
        break;
      case 'ricochet':
        g.bounces += 2;
        break;
      case 'pierce':
        g.pierce = 2;
        break;
      case 'split':
        g.fragments = true;
        break;
      case 'airshot':
        g.airDamage = 1.45;
        break;
      case 'kick':
        g.damage *= 1.2;
        g.recoil *= 1.4;
        break;
      case 'leech':
        g.heal = 2;
        break;
      case 'light':
        g.speed = 1.2;
        break;
      case 'burst':
        g.burstCount = 3;
        g.damage *= 0.9;
        g.recoil *= 0.8;
        break;
      case 'backblast':
        g.backblast = true;
        g.damage *= 1.25;
        g.interval *= 1.2;
        break;
      case 'backfire':
        g.rearVolley = true;
        g.interval *= 1.2;
        break;
      case 'redline':
        g.redline = true;
        break;
      case 'breach':
        g.breach = true;
        break;
      case 'shatter':
        g.shatter = true;
        break;
      case 'convergence':
        g.convergence = true;
        break;
      case 'deadlock':
        g.deadlock = true;
        break;
      case 'shockfront':
        g.shockfront = true;
        break;
      case 'banker':
        g.bounces += 1;
        g.bankGrowth = 0.35;
        g.damage *= 0.8;
        break;
      case 'landing':
        g.landing = true;
        g.damage *= 0.9;
        break;
      case 'crossfire':
        g.lanes = 3;
        g.damage *= 0.55;
        g.interval *= 1.2;
        break;
      case 'bloom':
        g.deathBloom = true;
        break;
      case 'deadeye':
        g.damage *= 1.3;
        g.interval *= 1.2;
        g.projectileSpeed *= 1.5;
        break;
      case 'shellshock':
        g.shellshock = true;
        g.interval *= 1.35;
        break;
      case 'blast-surf':
        g.blastSurf = true;
        break;
      case 'aftershock':
        g.aftershock = true;
        break;
      case 'chain-reaction':
        g.chainReaction = true;
        break;
      case 'execute':
        g.execute = true;
        break;
      case 'recall':
        g.damage *= 0.75;
        g.pierce += 1;
        break;
      case 'corner-pocket':
      case 'coolant-rounds':
        g.damage *= 0.8;
        break;
      case 'vector':
        g.projectileSpeed *= 0.75;
        break;
      case 'grindshot':
        g.damage *= 0.8;
        break;
      case 'arc-coil':
        g.damage *= 0.9;
        break;
      case 'mass-driver':
        g.damage *= 2.4;
        g.interval *= 2.5;
        g.recoil *= 1.65;
        g.projectileSpeed *= 0.6;
        g.bounces += 4;
        break;
    }
  // Apply spread after Scattershot so acquisition order cannot change the build.
  if (mods.includes('deadeye')) g.spread *= 0.5;
  // Recall's extra penetration must compose in either acquisition order.
  if (mods.includes('recall') && mods.includes('pierce')) g.pierce = 3;
  if (mods.includes('flywheel')) g.bounces = Math.max(0, g.bounces - 2);
  return applyStartingGun(applyToolroomGun(g, mods), startingGun, mods);
}
export const STAGES = 20;
export const ROOMS_PER_AREA = 4;
// Environmental seed streams from the original route remain stable after the
// inserted area. Use the real stage for combat scaling and reward generation.
export const formerStage = (stage: number) => (stage >= 16 ? stage - 4 : stage);
export const areaIndex = (stage: number) =>
  Math.min(4, Math.max(0, Math.floor(stage / ROOMS_PER_AREA)));
export const bossStage = (area: number) => area * ROOMS_PER_AREA + ROOMS_PER_AREA - 1;
export const ROOM_HEAL = 12;
export const REROLL_COST = 12;
export type RouteChoice = 'low' | 'high';
export const isRouteStage = (stage: number) =>
  Number.isInteger(stage) && stage >= 0 && stage < STAGES && stage % ROOMS_PER_AREA === 2;
export const dailyRoute = (seed: string, stage: number): RouteChoice =>
  seeded(seed + ':route:' + stage)() < 0.5 ? 'low' : 'high';
export const isDetourStage = (stage: number) =>
  Number.isInteger(stage) &&
  stage >= 0 &&
  stage < STAGES &&
  stage !== 14 &&
  stage % ROOMS_PER_AREA === 2;
export interface RewardCheckpoint {
  held?: string;
  welder?: true;
  auditor?: true;
  courier?: true;
  offers: string[];
  rerolled: boolean;
  salvage?: string;
  enteringDetour?: true;
  enteringRoute?: RouteChoice;
}
export interface Checkpoint {
  factoryUnbound?: { scene: string; form: 'rounds' | 'beam' | 'shell' | 'ball' };
  shiftRun?: import('./shift-run.ts').ShiftRunSave;
  shiftRoute?: import('./shift-routes.ts').ShiftRouteSave;
  shiftRework?: import('./shift-routes.ts').ReworkSnapshot;
  routeHistory?: RouteDecision[];
  draftHistory?: { zone: number; declined: string[] };
  // Snapshot the first-clear ending before the run can earn its clear rewards.
  finaleFirstClear?: 0 | 1;
  finaleService?: import('./finale-service.ts').FinaleServiceSave;
  combatResults?: CombatResults;
  huntRules?: 1 | 2;
  hunt?: import('./hunt-rules.ts').HuntSave;
  hunts?: import('./hunt-rules.ts').HuntSave[];
  huntTest?: import('./hunt-rules.ts').HuntKind;
  huntApproach?: true;
  bossRemixes?: 1;
  bossRemix?: import('./boss-remix-rules.ts').BossRemixId;
  teamwork?: 1;
  encounters?: 1;
  startingGun?: StartingGun;
  uprising?: import('./uprising-model.ts').UprisingRun;
  unlocks?: import('./longevity.ts').LongevityId[];
  factory?: import('./factory.ts').FactoryRun;
  security?: import('./security.ts').SecurityRun;
  maintenance?: import('./maintenance.ts').MaintenanceSave;
  recoilTrial?: import('./recoil-trial-rules.ts').RecoilTrialSave;
  welder?: WelderSave;
  // Isolated development preset; never written by Game.save().
  annex?: import('./annex-layout.ts').AnnexPreview;
  annexRouteTest?: {
    mirror: boolean;
    fork: boolean;
    layout?: import('./annex-alternates.ts').AnnexLayout;
  };
  region?: RegionDecision;
  annexVersion?: import('./regions.ts').AnnexVersion;
  switchboardTest?: { mirror: boolean };
  auditor?: import('./auditor-layout.ts').AuditorSave;
  cleanBoss?: boolean;
  shutdown?: import('./shutdown-layout.ts').ShutdownSave;
  story?: import('./story-layout.ts').StorySave;
  fabricators?: true;
  reforge?: import('./reforge-rules.ts').ReforgeSave;
  reforgeRoom?: import('./reforge-rules.ts').ReforgeRoomSave;
  floodgate?: number;
  sortingPit?: number;
  courier?: import('./courier-layout.ts').CourierSave;
  areaEvent?: import('./area-events.ts').AreaEventSave;
  version: 5 | 6;
  legacyMods?: string[];
  legacyOffers?: string[];
  seed: string;
  stage: number;
  hp: number;
  mods: string[];
  kills: number;
  elapsed: number;
  escape?: true;
  detour?: true;
  detours?: number[];
  missedUpgrades?: number;
  overtime?: { baseMods: number; repairs: number; remix?: 1 | 2 | 3 | 4 | 5 };
  route?: RouteChoice;
  reward?: RewardCheckpoint;
}
function validRewardCheckpoint(d: Checkpoint) {
  const r = d.reward;
  if (r === undefined) return true;
  if (
    !r ||
    typeof r !== 'object' ||
    ![5, 6].includes(d.version) ||
    d.escape ||
    d.stage === STAGES - 1
  )
    return false;
  if (
    r.held !== undefined &&
    (!betterDraftCampaign(d.seed) ||
      d.version !== 6 ||
      r.rerolled ||
      r.courier ||
      r.welder ||
      r.auditor ||
      !Array.isArray(r.offers) ||
      r.offers.length !== 3 ||
      typeof r.held !== 'string' ||
      !r.offers.includes(r.held) ||
      isSalvage(r.held) ||
      r.held === 'repair')
  )
    return false;
  const daily = /^RF-D\d+-/.test(d.seed);
  if (
    typeof r.rerolled !== 'boolean' ||
    (r.auditor !== undefined &&
      (r.auditor !== true ||
        r.rerolled ||
        r.courier ||
        r.salvage ||
        r.enteringDetour ||
        r.enteringRoute ||
        d.auditor?.status !== 'offered' ||
        d.auditor.caseStage !== d.stage)) ||
    (r.courier !== undefined &&
      (r.courier !== true ||
        r.rerolled ||
        r.salvage !== undefined ||
        d.courier?.status !== 'collected' ||
        d.courier.stage !== d.stage)) ||
    (d.courier?.status === 'collected' && r.courier !== true) ||
    (daily && r.rerolled) ||
    !Array.isArray(r.offers) ||
    r.offers.length < 1 ||
    r.offers.length > (daily ? 1 : 3) ||
    new Set(r.offers).size !== r.offers.length ||
    (r.salvage !== undefined &&
      (d.detour ||
        !(
          (r.salvage === 'ramjet' && [3, 15].includes(d.stage)) ||
          (r.salvage === 'cinder' && [7, 15].includes(d.stage)) ||
          (r.salvage === 'crosswind' && d.stage === 11) ||
          (r.salvage === 'melt-through' &&
            r.welder === true &&
            d.welder?.status === 'defeated' &&
            d.welder.stage === d.stage)
        ))) ||
    (r.enteringDetour !== undefined &&
      (r.enteringDetour !== true ||
        d.detour ||
        d.overtime ||
        !isDetourStage(d.stage) ||
        d.detours?.includes(areaIndex(d.stage))))
  )
    return false;
  if (
    !r.auditor &&
    !d.detour &&
    !isAnnexStage(
      d.region ?? dailyRegion(d.seed),
      d.stage,
      !!d.overtime,
      annexRevision(d.seed, d),
    ) &&
    isRouteStage(d.stage + 1)
  ) {
    if (
      (r.enteringRoute !== 'low' && r.enteringRoute !== 'high') ||
      (daily && r.enteringRoute !== dailyRoute(d.seed, d.stage + 1))
    )
      return false;
  } else if (r.enteringRoute !== undefined) return false;
  if (r.offers.includes('repair'))
    return (
      !r.rerolled &&
      r.offers.length === 1 &&
      canFieldRepair(d.mods, {
        stage: d.stage,
        seed: d.seed,
        unlocks: d.unlocks,
        startingGun: d.startingGun,
        overtime: !!d.overtime,
      })
    );
  const legal = availableMods(d.mods, true, !!d.legacyOffers, d.startingGun);
  return r.offers.every(
    (id) =>
      draftUnlocked(id, d.unlocks, d.seed) &&
      supportDraftAllowed(id, d.seed) &&
      shiftOfferAllowed(id, d.seed, d.overtime ? 20 : d.stage) &&
      toolroomStageAllowed(id, d.stage, !!d.overtime) &&
      legal.some((m) => m.id === id) &&
      (!isSalvage(id) || (!r.rerolled && id === r.salvage)) &&
      (!isFusion(id) || fusionUnlocked({ stage: d.stage, overtime: !!d.overtime })) &&
      (!isBranch(id) || !!d.overtime || d.stage >= BRANCH_STAGE),
  );
}
export function loadCheckpoint(value: unknown): Checkpoint | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Record<string, unknown>;
  const legacy = raw.version === 3;
  const previous = raw.version === 4;
  const incoming = value as Checkpoint;
  if (typeof incoming.seed !== 'string') return null;
  if (incoming.factoryUnbound !== undefined) return null;
  if (
    incoming.shiftRun !== undefined &&
    (!Array.isArray(incoming.mods) ||
      typeof incoming.seed !== 'string' ||
      /^RF-D/.test(incoming.seed) ||
      !validShiftRunSave(
        incoming.shiftRun,
        incoming.mods,
        incoming.overtime ? 19 : incoming.stage,
      ) ||
      !shiftCampaign(incoming.seed))
  )
    return null;
  const shiftExtra = shiftBonus(incoming);
  if (incoming.routeHistory !== undefined) {
    const routes = loadRouteHistory(
      incoming.routeHistory,
      incoming.seed,
      incoming.stage,
      !!incoming.overtime,
    );
    if (
      incoming.version !== 6 ||
      routes === null ||
      (!incoming.overtime &&
        incoming.route !== undefined &&
        routes.some((entry) => entry.stage === incoming.stage && entry.route !== incoming.route))
    )
      return null;
  }
  if (incoming.draftHistory !== undefined) {
    const history = incoming.draftHistory;
    if (
      !history ||
      typeof history !== 'object' ||
      incoming.version !== 6 ||
      !betterDraftCampaign(incoming.seed) ||
      !Number.isInteger(history.zone) ||
      history.zone < 0 ||
      history.zone > 4 ||
      !Array.isArray(history.declined) ||
      history.declined.length > DRAFT_DECLINE_LIMIT ||
      new Set(history.declined).size !== history.declined.length ||
      history.declined.some((id) => typeof id !== 'string' || !MODS.some((mod) => mod.id === id))
    )
      return null;
  }
  if (
    typeof incoming.seed === 'string' &&
    isLegacyDaily(incoming.seed) &&
    [incoming.mods, incoming.reward?.offers].some(
      (list) => Array.isArray(list) && list.some(isSubversion),
    )
  )
    return null;
  if (
    incoming.version !== 6 &&
    (incoming.legacyMods !== undefined || incoming.legacyOffers !== undefined)
  )
    return null;
  const oldBuild =
    incoming.version === 5 && Array.isArray(incoming.mods) && validLegacyBuild(incoming.mods);
  const oldOffers =
    oldBuild &&
    Array.isArray(incoming.reward?.offers) &&
    incoming.reward.offers.some(
      (id) =>
        !availableMods(incoming.mods, true).some((m) => m.id === id) &&
        availableMods(incoming.mods, true, true).some((m) => m.id === id),
    );
  const d: Checkpoint = {
    ...incoming,
    ...(oldBuild && !validBuild(incoming.mods) ? { legacyMods: [...incoming.mods] } : {}),
    ...(oldOffers ? { legacyOffers: [...incoming.reward!.offers] } : {}),
  };
  const combatResults = loadCombatResults(incoming.combatResults);
  if (combatResults) d.combatResults = combatResults;
  else delete d.combatResults;
  if (
    d.legacyOffers !== undefined &&
    (!Array.isArray(d.legacyOffers) ||
      !d.reward ||
      !Array.isArray(d.reward.offers) ||
      !Array.isArray(d.mods) ||
      !validLegacyBuild(d.mods) ||
      d.legacyOffers.some(isBranch) ||
      d.legacyOffers.length !== d.reward.offers.length ||
      d.legacyOffers.some((id, i) => d.reward!.offers[i] !== id))
  )
    return null;
  const stages = legacy ? 12 : previous ? 16 : STAGES;
  if (!validFinaleClassification(d) || !validFinaleService(d)) return null;
  if (
    d.bossRemixes !== undefined &&
    (d.bossRemixes !== 1 || d.encounters !== 1 || d.version !== 6 || /^RF-D\d+-/.test(d.seed))
  )
    return null;
  if (
    d.bossRemix !== undefined &&
    (!isBossRemix(d.bossRemix) ||
      d.stage !== BOSS_REMIXES[d.bossRemix].stage ||
      d.version !== 6 ||
      d.bossRemixes !== undefined ||
      d.overtime ||
      d.detour ||
      d.escape ||
      d.region ||
      d.security ||
      /^RF-D\d+-/.test(d.seed))
  )
    return null;
  if (!validHunt(d)) return null;
  if (!validStartingGunSave(d.startingGun, d.seed)) return null;
  if (d.encounters !== undefined && (d.encounters !== 1 || /^RF-D\d+-/.test(d.seed))) return null;
  if (
    d.teamwork !== undefined &&
    (d.teamwork !== 1 || d.encounters !== 1 || d.version !== 6 || /^RF-D\d+-/.test(d.seed))
  )
    return null;
  const rooms = legacy ? 3 : ROOMS_PER_AREA;
  const missed = d.missedUpgrades ?? 0;
  const courierBonus = (d.courier?.status === 'claimed' ? 1 : 0) + auditorBonus(d.auditor);
  const validCourier =
    d.courier === undefined ||
    (d.version === 6 &&
      !!d.courier &&
      typeof d.courier === 'object' &&
      [4, 5, 8, 9, 12, 13, 16, 17].includes(d.courier.stage) &&
      ['pending', 'lost', 'collected', 'claimed'].includes(d.courier.status) &&
      (d.courier.status !== 'pending' || (!d.overtime && d.stage <= d.courier.stage)) &&
      (d.courier.status !== 'lost' || d.overtime || d.stage >= d.courier.stage) &&
      (d.courier.status !== 'collected' ||
        (!!d.reward?.courier && !d.detour && !d.overtime && d.stage === d.courier.stage)) &&
      (d.courier.status !== 'claimed' ||
        d.overtime ||
        d.stage > d.courier.stage ||
        (d.stage === d.courier.stage && !!d.reward && !d.reward.courier && !d.detour)));
  const oldEscape =
    legacy &&
    d.escape === true &&
    [8, 11].includes(d.stage) &&
    Array.isArray(d.mods) &&
    d.mods.length === 8;
  const completed = d.detours ?? [];
  const overtime = d.overtime;
  const validOvertime =
    overtime === undefined ||
    ([5, 6].includes(d.version) &&
      !!overtime &&
      typeof overtime === 'object' &&
      (overtime.remix === undefined ||
        overtime.remix === 1 ||
        overtime.remix === 2 ||
        overtime.remix === 3 ||
        overtime.remix === 4 ||
        overtime.remix === 5) &&
      Array.isArray(completed) &&
      Number.isInteger(overtime.baseMods) &&
      overtime.baseMods === STAGES - 1 + completed.length - missed + courierBonus + shiftExtra &&
      Number.isInteger(overtime.repairs) &&
      overtime.repairs >= 0 &&
      overtime.repairs <= d.stage + welderBonus(d.welder) &&
      Array.isArray(d.mods) &&
      d.mods.length + overtime.repairs === overtime.baseMods + d.stage + welderBonus(d.welder) &&
      d.detour === undefined &&
      typeof d.seed === 'string' &&
      !/^RF-D\d+-/.test(d.seed) &&
      // Older exhausted builds can contain repairs earned before later mods
      // existed. They may resume and earn those additions on their next clear.
      (overtime.repairs === 0 ||
        (validSavedBuild(d.mods, d.legacyMods, d.startingGun ?? 'pistol') &&
          availableMods(d.mods, false, false, d.startingGun)
            .filter(
              (m) => draftUnlocked(m.id, d.unlocks, d.seed) && supportDraftAllowed(m.id, d.seed),
            )
            .every(
              (m) =>
                isShiftMod(m.id) ||
                isFusion(m.id) ||
                isBranch(m.id) ||
                NEW_PATH_MODS.some((mod) => mod.id === m.id) ||
                isSubversion(m.id) ||
                WORKSHOP_MODS.some((mod) => mod.id === m.id) ||
                SUPPORT_MODS.some((mod) => mod.id === m.id) ||
                TOOLROOM_IDS.some((id) => id === m.id) ||
                m.id === 'arc-coil' ||
                m.id === 'daisy-chain' ||
                m.id === 'grindshot' ||
                m.id === 'corner-cutter' ||
                m.id === 'vector' ||
                m.id === 'afterburner' ||
                m.id === 'cutting-torch' ||
                m.id === 'thermal-runaway' ||
                m.id === 'tripwire' ||
                m.id === 'tension' ||
                m.id === 'mass-driver' ||
                m.id === 'drop-forge' ||
                isSalvage(MOD_REQUIRES[m.id]),
            ))));
  const validDetours =
    Array.isArray(completed) &&
    completed.length <= 4 &&
    completed.every(
      (area, index) =>
        Number.isInteger(area) &&
        area >= 0 &&
        area < (legacy || previous ? 4 : 5) &&
        (legacy || previous || area !== 3) &&
        (!!overtime || area * rooms + rooms - 2 < d.stage) &&
        (index === 0 || completed[index - 1] < area),
    );
  const valid =
    (d.shiftRoute === undefined ||
      (shiftCampaign(d.seed) &&
        validShiftRouteSave(d.shiftRoute) &&
        d.shiftRoute.stage === d.stage)) &&
    (d.shiftRework === undefined ||
      (shiftCampaign(d.seed) && validReworkSnapshot(d.shiftRework))) &&
    validFactory(d) &&
    validUprisingCheckpoint(d) &&
    validSecurityRun(d) &&
    validSortingPit(d) &&
    (d.floodgate === undefined ||
      ([5, 6].includes(d.version) &&
        [8, 9].includes(d.floodgate) &&
        d.areaEvent?.area !== 2 &&
        d.courier?.stage !== d.floodgate)) &&
    validCourier &&
    validAreaEvent(d.areaEvent, d.stage, !!d.reward || !!d.overtime) &&
    ([5, 6].includes(d.version) || previous || legacy) &&
    typeof d.seed === 'string' &&
    d.seed.length <= 40 &&
    Number.isInteger(d.stage) &&
    d.stage >= 0 &&
    d.stage < stages &&
    Number.isInteger(missed) &&
    missed >= 0 &&
    missed <= (previous ? 7 : 11) &&
    (!legacy || missed === 0) &&
    Number.isFinite(d.hp) &&
    d.hp > 0 &&
    d.hp <= 100 &&
    Array.isArray(d.mods) &&
    new Set(d.mods).size === d.mods.length &&
    d.mods.length <= MODS.length &&
    validSavedBuild(d.mods, d.legacyMods, d.startingGun ?? 'pistol') &&
    (!d.mods.some(isFusion) || ([5, 6].includes(d.version) && (!!overtime || d.stage >= 8))) &&
    (!d.mods.some(isBranch) || ([5, 6].includes(d.version) && (!!overtime || d.stage >= 8))) &&
    Number.isInteger(d.kills) &&
    d.kills >= 0 &&
    Number.isFinite(d.elapsed) &&
    d.elapsed >= 0 &&
    validDetours &&
    validOvertime &&
    (d.route === undefined ||
      ([5, 6].includes(d.version) &&
        (d.route === 'low' || d.route === 'high') &&
        isRouteStage(d.stage) &&
        !d.detour &&
        !d.escape &&
        (!/^RF-D\d+-/.test(d.seed) || d.route === dailyRoute(d.seed, d.stage)))) &&
    (!!overtime ||
      (d.detour === undefined && d.detours === undefined) ||
      d.mods.length ===
        d.stage +
          (d.detour && !huntDetour(d) ? 1 : 0) +
          completed.length -
          missed +
          courierBonus +
          shiftExtra) &&
    (d.detour === undefined ||
      (d.detour === true &&
        (huntDetour(d) ||
          (d.stage % rooms === rooms - 2 && (legacy || previous || isDetourStage(d.stage)))) &&
        d.escape === undefined)) &&
    (d.detours === undefined || (d.detours !== null && Array.isArray(d.detours))) &&
    (d.escape === undefined ||
      (d.escape === true &&
        (d.stage === stages - 1 || oldEscape) &&
        (!!overtime ||
          d.mods.length === stages - 1 + completed.length - missed + courierBonus + shiftExtra ||
          (oldEscape && completed.length === 0))));
  if (
    !valid ||
    (d.unlocks !== undefined &&
      (!validUnlocks(d.unlocks) || (/^RF-D\d+-/.test(d.seed) && d.unlocks.length > 0))) ||
    d.mods.some(
      (id) =>
        !draftUnlocked(id, d.unlocks, d.seed) ||
        !supportDraftAllowed(id, d.seed) ||
        !shiftOfferAllowed(id, d.seed, d.overtime ? 20 : d.stage),
    ) ||
    !validRewardCheckpoint(d) ||
    !validRegion(d) ||
    !validReforge(d) ||
    !validStory(d) ||
    !validShutdown(d) ||
    !validAuditor(d) ||
    !validWelder(d) ||
    !validMaintenance(d) ||
    !validRecoilTrialSave(d) ||
    (d.cleanBoss !== undefined && typeof d.cleanBoss !== 'boolean') ||
    (d.fabricators !== undefined && d.fabricators !== true)
  )
    return null;
  if (!legacy && !previous) {
    if (oldOffers || (oldBuild && !validBuild(incoming.mods))) return { ...d, version: 6 };
    return incoming.combatResults !== undefined ? d : incoming;
  }
  // Keep the same room, gun and health. Skipped new rooms are recorded so later
  // detour and escape checkpoints remain valid without inventing upgrade picks.
  const oldStage = legacy
    ? d.escape
      ? 15
      : Math.floor(d.stage / 3) * 4 + (d.detour ? 2 : d.stage % 3 === 2 ? 3 : d.stage % 3)
    : d.stage;
  const stage = oldStage >= 12 ? oldStage + 4 : oldStage;
  return {
    ...d,
    version: 6,
    stage,
    ...(d.detours ? { detours: d.detours.map((area) => (area === 3 ? 4 : area)) } : {}),
    missedUpgrades:
      (legacy ? (oldEscape ? 7 : oldStage - d.stage) : missed) + (oldStage >= 12 ? 4 : 0),
  };
}
export function segmentBox(a: Vec, b: Vec, min: Vec, max: Vec): { t: number; normal: Vec } | null {
  let lo = 0,
    hi = 1,
    normal: Vec = { x: 0, y: -1 };
  for (const axis of ['x', 'y'] as const) {
    const d = b[axis] - a[axis];
    if (Math.abs(d) < 1e-8) {
      if (a[axis] < min[axis] || a[axis] > max[axis]) return null;
      continue;
    }
    let first = (min[axis] - a[axis]) / d,
      second = (max[axis] - a[axis]) / d;
    const sign = d > 0 ? -1 : 1;
    if (first > second) [first, second] = [second, first];
    if (first > lo) {
      lo = first;
      normal = axis === 'x' ? { x: sign, y: 0 } : { x: 0, y: sign };
    }
    hi = Math.min(hi, second);
    if (lo > hi) return null;
  }
  return lo >= 0 && lo <= 1 ? { t: lo, normal } : null;
}
