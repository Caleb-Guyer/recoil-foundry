/** Reproducible Campaign proof. Drives the same ticks and choices as a player.
 * This is a simulation, separate from the shipped UI and human acceptance. */
import { writeFileSync } from 'node:fs';
import { Game } from '../src/game.ts';
import { loadCheckpoint, seeded, type Checkpoint } from '../src/rules.ts';
import { newUprising } from '../src/uprising-model.ts';
import { planHunts } from '../src/hunt-rules.ts';
import { playCampaign } from '../tests/campaign-pilot.ts';
import { uprisingRemasterInput } from '../tests/uprising-remaster-pilot.ts';
import { isStartingGun } from '../src/starting-guns.ts';

const [file, seed = 'RF-C111-AU1XZ', tool = 'pistol', resume = '20', profile = 'fresh'] =
  process.argv.slice(2);
if (!file || !isStartingGun(tool))
  throw new Error('Expected report, seed, weapon, resume room and profile.');
Math.random = seeded(seed + 'fx');
const returning = profile === 'returning';
let g = new Game();
let cp: Checkpoint | undefined;
const rooms: {
  room: number;
  area: string;
  entry: number;
  hp: number;
  loss: number;
  tool: string;
  mods: string[];
  offers?: string[];
  time: number;
}[] = [];
const events: string[] = [];
let hp = 100;
let carriedTime = 0;
function start(save?: Checkpoint) {
  g.onCheckpoint = (s) => {
    if (s) cp = structuredClone(s);
  };
  g.start(
    seed,
    save,
    null,
    null,
    false,
    0,
    true,
    [],
    newUprising(),
    tool,
    1,
    true,
    true,
    returning,
    2,
    planHunts(seed).map((s) => s.kind),
    !returning,
  );
}
function drive(stop: number) {
  let t = g.time;
  playCampaign(g, {
    pathMods: [],
    seconds: 1500,
    stop: (r) => r.stage >= stop || r.time - t > (r.stage === 19 ? 420 : 120),
    beforeInput: (r) => {
      if (rooms.at(-1)?.room !== r.stage + 1) {
        t = r.time;
        rooms.push({
          room: r.stage + 1,
          area: r.level.id,
          entry: +(t + carriedTime).toFixed(2),
          time: 0,
          hp: r.hp,
          loss: 0,
          tool: r.startingGun,
          mods: [...r.mods],
        });
        hp = r.hp;
      }
      const room = rooms.at(-1)!;
      room.loss += Math.max(0, hp - r.hp);
      hp = r.hp;
      room.time = +(r.time - t).toFixed(2);
      if (r.mode === 'shift-office') {
        r.shiftRun.closeOffice();
        events.push('Left Office in room ' + room.room);
        return {
          left: false,
          right: true,
          jump: false,
          jumpHeld: false,
          fire: false,
          aim: { x: 1550, y: 650 },
        };
      }
      if (r.mode === 'finale-service') {
        r.finaleService.repair() || r.finaleService.leave();
        events.push('Service at ' + r.time);
      }
      if (r.mode === 'upgrade' && r.uprising.pendingPayment) {
        if (!r.uprising.claimPayment('repair') && !r.uprising.claimPayment('reroll'))
          throw new Error('Blocked job payment');
        events.push('Job paid in room ' + room.room);
      }
      if (r.mode === 'upgrade' && r.offers.length) room.offers = r.offers.map((m) => m.id);
      return uprisingRemasterInput(r);
    },
  });
}
start();
const target = Number(resume) - 1;
if (target > 0 && target < 20) {
  drive(target);
  if (g.stage === target) {
    const save = loadCheckpoint(JSON.parse(JSON.stringify(cp)));
    if (!save || save.stage !== target || save.seed !== seed)
      throw new Error('Invalid Continue at ' + resume);
    const before = JSON.stringify([g.mods, g.hp, g.startingGun, g.stage]);
    carriedTime = g.time;
    g = new Game();
    start(save);
    if (before !== JSON.stringify([g.mods, g.hp, g.startingGun, g.stage]))
      throw new Error('Continue changed build');
    events.push('Restored room ' + resume + ' in a new Game');
  }
}
if (!target || target < 0 || g.stage === target) drive(20);
const result = {
  seed,
  profile,
  tool,
  mode: g.mode,
  room: g.stage + 1,
  level: g.level.id,
  escape: g.escape?.phase,
  hp: g.hp,
  seconds: +(g.time + carriedTime).toFixed(2),
  roomPath: g.routeHistory,
  jobs: g.uprising.run?.outcomes,
  events,
  rooms,
  position: g.player.position,
  remaining: g.enemies.map((e) => [e.kind, e.hp]),
  test: !!g.testRun,
  practice: !!g.practice,
};
writeFileSync(file, JSON.stringify(result, null, 2));
console.log(seed, profile, tool, g.mode, g.stage + 1, g.level.id, g.hp, result.seconds);
if (g.mode !== 'won') process.exitCode = 1;
