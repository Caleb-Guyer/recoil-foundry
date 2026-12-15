import type { Game, Enemy } from './game.ts';
import { clamp } from './rules.ts';
import { FINAL_FORMS, FINAL_WARNING } from './final-transformation.ts';
import { drawFinaleCinemaHud, ruptureHull, siegeHull } from './finale-cinema-art.ts';
import { CINEMA_HULL_SIZES } from './finale-director.ts';
import { ENEMY_STATS } from './enemies.ts';
import { drawReclaimerArsenal } from './reclaimer-arsenal-art.ts';

const COLORS = ['#d1b28b', '#f2b26e', '#a6e9e1'];
export function drawFinalHull(c: CanvasRenderingContext2D, g: Game, e: Enemy, reduced: boolean) {
  const f = g.finale;
  const phase = e.phase;
  const aim = Math.atan2(e.aim.y, e.aim.x);
  const assembly = f.state === 'transform' ? clamp(f.clock / 1.1, 0, 1) : 1;
  const flash = e.flash > 0 && !reduced;
  c.save();
  c.translate(e.body.position.x, e.body.position.y);
  // The earlier transforming arena has a smaller physical core in each phase.
  c.save();
  const [width, height] = CINEMA_HULL_SIZES[phase === 2 ? 2 : 1];
  c.scale(
    (ENEMY_STATS.interceptor.w * f.hullScale) / width,
    (ENEMY_STATS.interceptor.h * f.hullScale) / height,
  );
  if (phase === 2) ruptureHull(c, 0, 0, g.time, aim, reduced, flash, false, 0.72 + 0.28 * assembly);
  else siegeHull(c, 0, 0, g.time, aim, flash, false, assembly);
  c.restore();
  if (e.state === 'recover') {
    c.fillStyle = '#f9f3c8';
    c.beginPath();
    c.arc(0, 7, phase === 2 ? 11 : 6, 0, Math.PI * 2);
    c.fill();
  }
  if (e.interceptor!.muzzle > 0) {
    c.rotate(aim);
    c.fillStyle = '#fff2c6';
    c.fillRect(70, -3, reduced ? 10 : 28, 6);
  }
  c.restore();
}

export function drawFinalArena(c: CanvasRenderingContext2D, g: Game, reduced: boolean) {
  if (g.finale.cinema?.active) return;
  const f = g.finale;
  if (!f.active || g.mode === 'title') return;
  const phase = f.phase,
    color = COLORS[phase];
  c.save();
  // Fixed rails, suspended machinery and torn roof spars define each form.
  c.strokeStyle = phase === 2 ? '#557b7f' : '#414b4b';
  c.lineWidth = 5;
  for (const x of [150, 650, 1350, 1850]) {
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, phase === 2 ? 140 : 215);
    c.stroke();
    c.fillStyle = '#1c3036';
    c.fillRect(x - 31, phase === 2 ? 105 : 180, 62, 40);
    c.fillStyle = color;
    c.fillRect(x - 24, phase === 2 ? 112 : 187, 48, 3);
  }
  if (phase === 2) {
    c.strokeStyle = '#7d9d94';
    c.lineWidth = 3;
    for (const x of [60, 1940]) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x + (x < 1000 ? 120 : -120), 90);
      c.lineTo(x + (x < 1000 ? 70 : -70), 180);
      c.stroke();
    }
  }
  for (const s of g.level.solids) {
    c.fillStyle = color;
    c.globalAlpha = 0.6;
    c.fillRect(s.x + 5, s.y, s.w - 10, 3);
    c.globalAlpha = 1;
  }
  if (f.state === 'transform' && !f.changed) {
    const t = clamp(f.clock / 0.95, 0, 1);
    c.strokeStyle = color;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(f.enemy!.body.position.x, f.enemy!.body.position.y, 45 + t * 230, 0, Math.PI * 2);
    c.stroke();
  }
  if (f.state === 'defeat' || f.state === 'complete') {
    const t = clamp(f.clock / 2.2, 0, 1),
      p = f.wreck;
    c.save();
    c.translate(p.x, p.y + Math.max(0, Math.min(70, t * 70, 715 - p.y)));
    for (const side of [-1, 1]) {
      c.save();
      c.translate(side * (20 + t * 72), t * 12);
      c.rotate(side * t * 0.7);
      c.fillStyle = '#34484a';
      c.fillRect(-17, -24, 34, 48);
      c.strokeStyle = '#788779';
      c.lineWidth = 2;
      c.strokeRect(-17, -24, 34, 48);
      c.restore();
    }
    c.fillStyle = '#172f34';
    c.fillRect(-21, -22, 42, 45);
    c.fillStyle = t > 0.85 ? '#466260' : '#bcebd4';
    c.fillRect(-9, -6, 18, 9);
    if (!reduced && f.state === 'defeat') {
      c.strokeStyle = '#9dbeb1';
      c.lineWidth = 1;
      c.globalAlpha = 1 - t;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        c.beginPath();
        c.moveTo(Math.cos(a) * 30, Math.sin(a) * 30);
        c.lineTo(Math.cos(a) * (40 + t * 150), Math.sin(a) * (40 + t * 150));
        c.stroke();
      }
    }
    c.restore();
  }
  c.restore();
}

export function drawFinalThreat(c: CanvasRenderingContext2D, g: Game, reduced = false) {
  if (g.finale.cinema?.active && !['duel', 'siege', 'rupture'].includes(g.finale.cinema.state))
    return;
  drawReclaimerArsenal(c, g, reduced);
  const f = g.finale,
    strike = f.strike;
  if (!strike || f.state !== 'combat') return;
  c.save();
  const progress = strike.fired ? 1 : clamp(1 - strike.left / FINAL_WARNING, 0, 1);
  for (const s of strike.rects) {
    c.fillStyle = strike.fired ? '#e9fff1' : '#e9c67c';
    c.globalAlpha = strike.fired ? 0.65 : 0.055;
    c.fillRect(s.x, s.y, s.w, s.h);
    c.globalAlpha = 1;
    c.strokeStyle = '#12272d';
    c.lineWidth = 5;
    c.strokeRect(s.x, s.y, s.w, s.h);
    c.strokeStyle = strike.fired ? '#edfff7' : '#f8d49a';
    c.lineWidth = 2;
    c.setLineDash(strike.fired ? [] : [8, 6]);
    c.strokeRect(s.x, s.y, s.w, s.h);
    c.setLineDash([]);
    const x = s.x + s.w / 2,
      y = strike.kind === 'column' ? s.y + 70 : s.y + s.h / 2;
    c.fillStyle = '#11252e';
    c.fillRect(x - 25, y - 14, 50, 28);
    c.strokeStyle = '#f8d49a';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(x, y, 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
    c.stroke();
    c.beginPath();
    c.moveTo(x - 17, y);
    c.lineTo(x - 12, y);
    c.moveTo(x + 12, y);
    c.lineTo(x + 17, y);
    c.stroke();
  }
  c.restore();
}

export function drawFinalHud(c: CanvasRenderingContext2D, g: Game, w: number, h: number) {
  if (g.finale.cinema?.active) {
    drawFinaleCinemaHud(c, g, w, h);
    return;
  }
  const f = g.finale,
    e = f.enemy;
  if (!f.active || !e || g.mode === 'title' || g.escape) return;
  const compact = w < 620,
    barW = Math.min(420, w - 80),
    x = (w - barW) / 2;
  c.save();
  if (e.hp > 0) {
    c.fillStyle = '#0c1b22e8';
    c.fillRect(x - 12, 62, barW + 24, compact ? 48 : 53);
    c.fillStyle = '#d8e3d4';
    c.textAlign = 'left';
    c.font = `600 ${compact ? 11 : 12}px sans-serif`;
    c.fillText('THE RECLAIMER', x, 78);
    c.textAlign = 'right';
    c.fillStyle = COLORS[f.phase];
    c.font = `${compact ? 10 : 11}px sans-serif`;
    c.fillText(
      `${g.overtime ? 'NG+ · ' : ''}${f.phase + 1} / 3 · ${FINAL_FORMS[f.phase].toUpperCase()}`,
      x + barW,
      78,
    );
    c.fillStyle = '#374647';
    c.fillRect(x, 88, barW, 5);
    c.fillStyle = COLORS[f.phase];
    c.fillRect(x, 88, barW * clamp(e.hp / e.maxHp, 0, 1), 5);
    for (const threshold of [0.68, 0.34]) {
      c.fillStyle = '#10232a';
      c.fillRect(x + barW * threshold - 1, 86, 2, 9);
    }
    if (f.state === 'combat' && f.strike && !f.strike.fired) {
      c.textAlign = 'center';
      c.font = '11px sans-serif';
      c.fillStyle = '#ffe2a9';
      c.fillText(
        f.strike.kind === 'floor'
          ? 'FLOOR BATTERIES · LEAVE THE MARKED DECK'
          : f.strike.kind === 'column'
            ? 'REACTOR COLUMNS · MOVE BETWEEN THE MARKS'
            : 'CROSSCUT · CHANGE HEIGHT OR USE THE CENTER GAP',
        w / 2,
        compact ? 124 : 128,
      );
    }
  }
  if (f.presenting) {
    c.fillStyle = '#0b1a22dd';
    c.fillRect(0, h * 0.61, w, compact ? 100 : 113);
    c.fillStyle = COLORS[f.phase];
    c.textAlign = 'center';
    c.font = `600 ${compact ? 20 : 28}px sans-serif`;
    const title =
      f.state === 'defeat'
        ? 'RECLAIMER OFFLINE'
        : f.state === 'intro'
          ? 'THE RECLAIMER'
          : FINAL_FORMS[f.phase].toUpperCase();
    c.fillText(title, w / 2, h * 0.61 + 32);
    c.fillStyle = '#e0e6d8';
    c.font = `${compact ? 11 : 13}px sans-serif`;
    const note =
      f.state === 'defeat'
        ? 'The factory loses its final command.'
        : f.state === 'intro'
          ? f.phase
            ? 'The next form is already waiting.'
            : 'It learned your gun. It kept the factory.'
          : f.phase === 1
            ? 'Armor unfolds. Siege decks rise. Watch the floor batteries.'
            : 'The roof tears open. Reactor columns and crosscuts take over.';
    c.fillText(note, w / 2, h * 0.61 + 57);
    if (f.state === 'intro') {
      c.fillStyle = '#9cadab';
      c.font = '11px sans-serif';
      c.fillText('Jump or press fire to skip', w / 2, h * 0.61 + 80);
    }
  }
  c.restore();
}
