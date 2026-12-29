'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const createGame = vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'combat.js'), 'utf8') + '\n;createGame');
const dt = 1 / 60;
const distance = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) / 0.74);
function run(g, frames, input = {}) {
  for (let i = 0; i < frames; i++) g.step(dt, input);
}
function inside(g, point) {
  return g.boundary.every(([x, y], i) => {
    const [bx, by] = g.boundary[(i + 1) % g.boundary.length];
    return (bx - x) * (point.y - y) - (by - y) * (point.x - x) >= -1e-7;
  });
}

test('movement uses ground distance, including diagonal motion and dashes at the edge', () => {
  const g = createGame();
  const { p } = g;
  const start = { ...p };
  run(g, 60, { mx: -1, my: 1 });
  assert.ok(Math.abs(distance(p, start) - 270) < 1e-6);
  p.x = 368;
  p.y = 528;
  g.step(dt, { mx: -1, my: -1, space: true });
  run(g, 12);
  assert.ok(inside(g, p));
  assert.ok(p.x < 368 && p.y < 528);
  assert.ok(p.inv > 0 && p.dash === 0);
  assert.equal(p.mp, p.maxMp);
});

test('walkable polygon is convex and admits every spawn and seal, but excludes the braziers', () => {
  const g = createGame();
  for (const [x, y] of g.boundary) assert.ok(inside(g, { x, y }));
  for (const point of [g.p, ...g.enemies, ...g.seals]) assert.ok(inside(g, point));
  for (const [x, y] of [[245, 240], [1855, 1160], [1234, 203], [1626, 1148]]) {
    assert.ok(!inside(g, { x, y }));
  }
});

test('outward dashes, sliding, and enemy separation stay inside all polygon edges', () => {
  const g = createGame();
  g.boundary.forEach(([x, y], i) => {
    const [bx, by] = g.boundary[(i + 1) % g.boundary.length];
    const mx = by - y, my = x - bx;
    const at = { x: (x + bx) / 2, y: (y + by) / 2 };
    Object.assign(g.p, at, { inv: 10 });
    g.p.cd.fill(0);
    for (const e of g.enemies.slice(0, 2)) Object.assign(e, at, { cast: 0 });
    for (let n = 0; n < 30; n++) {
      g.step(dt, { mx, my, space: !n });
      assert.ok(inside(g, g.p));
      assert.ok(g.enemies.every(e => inside(g, e)));
    }
    assert.ok(distance(g.p, at) < 150);
  });
});

test('basic projectiles restore mana only on a hit and stay within range', () => {
  const g = createGame();
  const { p } = g;
  p.mp = 0;
  g.step(dt, { ax: 1650, ay: 700, fire: true });
  run(g, 40);
  assert.equal(g.shots.length, 0);
  assert.ok(p.mp < 3);
  const e = g.enemies[0];
  g.step(dt, { ax: e.x, ay: e.y, fire: true });
  run(g, 22);
  assert.equal(e.maxHp - e.hp, p.lance);
  assert.ok(p.mp > 7);
});

test('E targets the chosen point while held F keeps firing at a different enemy', () => {
  const g = createGame(), p = g.p;
  const primary = { fire: true, ax: p.x - 220, ay: p.y };
  const spikeAim = { x: p.x + 230, y: p.y };
  g.step(dt, { ...primary, e: true, spikeAim });
  const zone = g.zones.find(z => z.type === 'ice');
  assert.ok(zone && distance(zone, spikeAim) < 1e-6);
  const pose = g.events.find(event => event.type === 'cast' && event.skill === 2);
  assert.ok(pose.dx > 0 && pose.dy === 0);
  run(g, 3, primary);
  const bolt = g.shots.find(s => s.type === 'ice');
  assert.ok(bolt && bolt.vx < 0 && Math.abs(bolt.vy) < 1e-6);
});

test('E follows its normal aim in every direction up to 490 ground units', () => {
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.6, -0.8]]) {
    for (const range of [180, 800]) {
      const g = createGame(), p = g.p;
      const point = d => ({ x: p.x + dx * d, y: p.y + dy * d * 0.74 });
      const { x, y } = point(range);
      g.step(dt, { e: true, ax: x, ay: y });
      const zone = g.zones.find(z => z.type === 'ice');
      assert.ok(zone && distance(zone, point(Math.min(range, 490))) < 1e-6,
        'incorrect E placement for direction ' + [dx, dy] + ' at range ' + range);
    }
  }
});

test('ice interrupts melee, spikes shatter frozen targets, empty mana and potions are safe', () => {
  const g = createGame();
  const e = g.enemies[0], p = g.p;
  e.x = p.x - 60;
  e.y = p.y;
  e.cd = 0;
  g.step(dt, {});
  assert.equal(g.zones.length, 1);
  g.step(dt, { q: true, e: true, ax: e.x, ay: e.y, r: true });
  assert.equal(g.zones.length, 1);
  assert.equal(g.zones[0].type, 'ice');
  assert.equal(p.potions, 3);
  assert.equal(p.mp, 48);
  assert.ok(e.frozen > 1.9);
  run(g, 37);
  assert.equal(e.maxHp - e.hp, 93 + Math.round(165 * 1.45));
  assert.equal(p.hp, p.maxHp);
  p.cd.fill(0);
  p.mp = 0;
  p.hp = 1;
  g.step(dt, { q: true, e: true, r: true });
  assert.equal(p.hp, 118);
  assert.equal(p.potions, 2);
  assert.equal(g.zones.length, 0);
  assert.equal(p.cd[1] + p.cd[2], 0);
});

test('multiple seals clear together, upgrade pauses time, no rewards are lost', () => {
  const g = createGame();
  for (const e of g.enemies) {
    e.x = g.p.x + 30;
    e.y = g.p.y;
    e.hp = 1;
  }
  g.step(dt, { q: true });
  const time = g.time;
  assert.equal(g.kills, 15);
  assert.equal(g.events.filter(v => v.type === 'seal').length, 3);
  for (const level of [2, 3, 4]) {
    assert.equal(g.phase, 'upgrade');
    assert.equal(g.p.level, level);
    run(g, 100, { fire: true });
    assert.equal(g.time, time);
    assert.equal(g.upgrade('invalid'), false);
    assert.equal(g.upgrade(g.choices[0].id), true);
  }
  assert.equal(g.phase, 'play');
  assert.equal(g.enemies.length, 1);
  assert.equal(g.enemies[0].type, 'boss');
  assert.equal(g.p.maxHp, 346);
  assert.ok(g.p.power > 1.5 && g.p.armor > 0);
  assert.ok(g.p.potions === 5);
});

test('an idle caster is defeated and the dead state stays still', () => {
  const g = createGame();
  run(g, 60 * 50);
  assert.equal(g.phase, 'dead');
  const time = g.time;
  run(g, 60, { r: true, fire: true });
  assert.equal(g.time, time);
  assert.equal(g.p.hp, 0);
});

test('starting, braking and reversing are responsive at 60 and 120 Hz', () => {
  for (const rate of [60, 120]) {
    const g = createGame(), p = g.p;
    const x = p.x;
    g.step(1 / rate, { mx: 1 });
    assert.ok(p.x > x && p.x - x < 270 / rate);
    for (let n = 1; n < rate / 4; n++) g.step(1 / rate, { mx: 1 });
    assert.ok(Math.abs(p.x - x - 67.5) < 1e-6);
    const turn = p.x;
    g.step(1 / rate, { mx: -1 });
    assert.ok(p.x < turn && p.dx < 0);
    for (let n = 1; n < rate / 4; n++) g.step(1 / rate, { mx: -1 });
    assert.ok(Math.abs(p.x - x) < 1e-6);
    for (let n = 0; n < rate / 10; n++) g.step(1 / rate);
    assert.ok(!p.moving && p.x < x && p.x > x - 7);
  }
});

test('one tap starts a windup, releases along the saved aim, and respects cadence', () => {
  const g = createGame(), p = g.p;
  g.step(dt, { fire: true, ax: p.x + 400, ay: p.y });
  assert.equal(g.events[0].type, 'cast');
  run(g, 2, { ax: p.x - 400, ay: p.y });
  assert.equal(g.shots.length, 0);
  g.step(dt);
  assert.equal(g.shots.length, 1);
  assert.ok(g.shots[0].vx > 0 && Math.abs(g.shots[0].vy) < 1e-6);
  run(g, 56, { fire: true, ax: p.x + 400, ay: p.y });
  assert.equal(g.events.filter(v => v.type === 'cast').length, 3);
  assert.equal(p.mp, p.maxMp);
});

test('impact vectors are in ground space, a frozen target slides, lethal hits retain direction', () => {
  const g = createGame(), e = g.enemies[0], p = g.p;
  e.x = p.x + 60;
  e.y = p.y + 80 * 0.74;
  const start = { ...e };
  g.step(dt, { q: true });
  const hit = g.events.find(v => v.type === 'hit');
  assert.equal(hit.id, e.id);
  assert.ok(hit.heavy && !hit.boosted && hit.damage === 93);
  assert.ok(Math.abs(hit.dirX - 0.6) < 1e-6 && Math.abs(hit.dirY - 0.8) < 1e-6);
  const first = distance(start, e);
  g.step(dt);
  assert.ok(distance(start, e) > first && distance(start, e) < first * 2);
  run(g, 20);
  assert.ok(distance(start, e) > 29 && distance(start, e) <= 30 && e.frozen > 0);
  e.hp = 1;
  g.step(dt, { fire: true, ax: e.x, ay: e.y });
  run(g, 15);
  const death = g.events.find(v => v.type === 'death');
  assert.equal(death.id, e.id);
  assert.ok(!death.heavy && death.boosted && death.damage === 38 && death.target === 'guard');
  assert.ok(Math.abs(Math.hypot(death.dirX, death.dirY) - 1) < 1e-6);
});

test('pushback respects walls and a winding boss stays on its warning circle', () => {
  const g = createGame(), e = g.enemies[0], p = g.p;
  Object.assign(p, { x: 900, y: 1070 });
  Object.assign(e, { x: 900, y: 1159 });
  g.step(dt, { q: true });
  run(g, 16);
  assert.ok(inside(g, e) && e.y <= 1160);
  Object.assign(e, { x: 900, y: 980, type: 'boss', cast: 0.6, kind: 'slam' });
  const position = { ...e };
  p.cd.fill(0);
  g.step(dt, { q: true });
  run(g, 21);
  assert.equal(distance(e, position), 0);
  run(g, 17);
  assert.ok(g.events.some(v => v.type === 'swing' && v.id === e.id && v.kind === 'slam'));
});

// Use only public inputs and observable positions. Aim drifts, bursts pause,
// and the player reacts to telegraphs instead of executing a perfect rotation.
function play(choice) {
  const g = createGame(), p = g.p;
  const stages = [];
  let enraged = false;
  for (let i = 0; i < 60 * 240; i++) {
    if (g.phase === 'upgrade') {
      assert.equal(g.choices.length, 3);
      stages.push(Math.round(g.time));
      assert.ok(g.upgrade(g.choices[choice].id));
    }
    if (g.phase !== 'play') break;
    const e = g.enemies.reduce((a, b) => distance(a, p) < distance(b, p) ? a : b);
    const d = distance(p, e);
    if (e.enraged) enraged = true;
    let mx = 0, my = 0;
    if (d > 468) { mx = e.x - p.x; my = e.y - p.y; }
    if (d < 192) { mx = p.x - e.x; my = p.y - e.y; }
    const danger = g.zones.find(z => z.type === 'enemy' && z.t < 0.32 && distance(p, z) < z.r);
    if (danger) { mx = p.x - danger.x || 1; my = p.y - danger.y; }
    const norm = Math.hypot(mx, my) || 1;
    g.step(dt, {
      mx: mx / norm, my: my / norm,
      ax: e.x + 38 * Math.sin(i / 18), ay: e.y + 28 * Math.cos(i / 15),
      q: d < p.novaRadius && i % 13 === 0, e: d < 490 && i % 19 === 0,
      r: p.hp < p.maxHp * 0.47 && i % 20 === 0, space: !!danger && !p.cd[3],
      fire: i % 60 < 47
    });
    assert.ok(p.mp >= 0 && p.mp <= p.maxMp && p.hp >= 0 && p.hp <= p.maxHp);
    assert.ok(inside(g, p));
    g.events.length = 0;
  }
  assert.equal(g.phase, 'won', JSON.stringify({ stages, kills: g.kills, hp: p.hp, time: g.time }));
  assert.equal(g.kills, 16);
  assert.equal(stages.length, 3);
  assert.ok(enraged && g.seals.every(s => s.done && s.left === 0));
  assert.equal(g.enemies.length + g.zones.length + g.shots.length, 0);
  const time = g.time;
  run(g, 90, { fire: true });
  assert.equal(g.time, time);
  return stages.concat(Math.round(time));
}

for (const choice of [0, 1, 2]) {
  test('full playthrough, upgrade path ' + (choice + 1), t => {
    t.diagnostic('Three seals and victory in seconds ' + play(choice).join(', '));
  });
}
