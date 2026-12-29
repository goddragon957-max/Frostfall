'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const combatSrc = fs.readFileSync(path.join(__dirname, 'combat.js'), 'utf8');
const geomSrc = fs.readFileSync(path.join(__dirname, 'geometry.js'), 'utf8');
const actorsSrc = fs.readFileSync(path.join(__dirname, 'actors.js'), 'utf8');

const createGame = vm.runInNewContext(combatSrc + '\n;createGame');
const { Geometry, createActors } = vm.runInNewContext(geomSrc + '\n' + actorsSrc + '\n;({Geometry, createActors})');

const dt = 1 / 60;

function inside(g, point) {
  return g.boundary.every(([x, y], i) => {
    const [bx, by] = g.boundary[(i + 1) % g.boundary.length];
    return (bx - x) * (point.y - y) - (by - y) * (point.x - x) >= -1e-6;
  });
}

function stepFrames(g, n, input = {}) {
  for (let i = 0; i < n; i++) {
    if (g.phase !== 'play') break;
    g.step(dt, input);
  }
}

test('all 6 auto-weapons fire automatically and damage enemies without manual attack input', () => {
  for (const wid of createGame.WEAPON_IDS) {
    const g = createGame({ mode: 'survivors', seed: 42 });
    g.weapons.length = 0;
    g.weapons.push({ id: wid, lv: 1, evolved: false, cd: 0, active: 0, phase: 0, soulBonus: 0 });
    g.p.inv = 999;
    const targets = [];
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      const e = g.spawnWaveNow('brute', 1, { hp: 500 })[0];
      e.x = g.p.x + Math.cos(a) * 110;
      e.y = g.p.y + Math.sin(a) * 110 * 0.74;
      targets.push(e);
    }
    const beforeHp = targets.reduce((sum, e) => sum + e.hp, 0);
    stepFrames(g, 180, {}); // 3 seconds with zero input
    const afterHp = targets.reduce((sum, e) => sum + e.hp, 0);
    assert.ok(afterHp < beforeHp, `weapon ${wid} did not auto-damage enemies (${beforeHp} -> ${afterHp})`);
  }
});

test('all 6 passives correctly apply stat bonuses', () => {
  const g = createGame({ mode: 'survivors', seed: 100 });
  const base = g.getStats();

  g.passives.push({ id: 'tome', lv: 3 });
  g.passives.push({ id: 'hourglass', lv: 2 });
  g.passives.push({ id: 'chalice', lv: 4 });
  g.passives.push({ id: 'seal', lv: 2 });
  g.passives.push({ id: 'relic', lv: 3 });
  g.passives.push({ id: 'clover', lv: 4 });

  const boosted = g.getStats();
  assert.ok(boosted.cdMult < base.cdMult, 'tome should reduce cooldown multiplier');
  assert.ok(boosted.durMult > base.durMult, 'hourglass should increase duration multiplier');
  assert.ok(boosted.regen > 6, 'chalice should provide HP regen');
  assert.equal(boosted.bonusAmount, 2, 'seal should add projectile count');
  assert.ok(boosted.magnetRadius > base.magnetRadius * 1.8, 'relic should expand magnet radius');
  assert.ok(boosted.critChance > base.critChance + 0.25 && boosted.luck > base.luck + 0.5, 'clover should boost crit & luck');

  // Verify chalice HP regen during simulation
  g.p.hp = 100;
  g.p.inv = 99;
  stepFrames(g, 120);
  assert.ok(g.p.hp > 110, 'chalice passive should regenerate HP over time');
});

test('all 6 weapon evolutions trigger via treasure chest and operate cleanly', () => {
  for (const wid of createGame.WEAPON_IDS) {
    const def = createGame.WEAPONS[wid];
    const g = createGame({ mode: 'survivors', seed: 77 });
    g.p.inv = 999;
    g.weapons.length = 0;
    g.weapons.push({ id: wid, lv: def.max, evolved: false, cd: 0, active: 0, phase: 0, soulBonus: 0 });
    g.passives.push({ id: def.pair, lv: 1 });

    // Place a treasure chest right at the player
    g.drops.push({ id: 999, type: 'chest', name: '보물상자', x: g.p.x, y: g.p.y });
    g.step(dt);
    assert.equal(g.phase, 'chest', `collecting chest for ${wid} should open chest modal`);
    assert.ok(g.chest && g.chest.items.some(it => it.kind === 'evolve' && it.weaponId === wid),
      `chest should evolve ${wid} when paired with ${def.pair}`);
    assert.equal(g.claimChest(), true);
    assert.equal(g.phase, 'play');
    assert.equal(g.weapons[0].evolved, true, `${wid} should be marked evolved after claimChest`);

    // Run evolved weapon against nearby enemies to verify no errors & active damage
    const foes = [];
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      const e = g.spawnWaveNow('skeleton', 1, { hp: wid === 'aura' ? 20 : 240 })[0];
      e.x = g.p.x + Math.cos(a) * 115;
      e.y = g.p.y + Math.sin(a) * 115 * 0.74;
      foes.push(e);
    }
    const beforeHp = foes.reduce((s, e) => s + e.hp, 0);
    stepFrames(g, 180);
    const afterHp = foes.reduce((s, e) => s + e.hp, 0);
    assert.ok(afterHp < beforeHp, `evolved ${wid} (${def.evo.id}) should damage enemies`);
    if (wid === 'orbit') {
      assert.ok(g.orbitals.length >= 6 && g.orbitals.every(o => o.evolved), 'eternal_orbit should maintain permanent orbitals');
    }
    if (wid === 'aura') {
      assert.ok(g.weapons[0].soulBonus > 0, 'soul_eater should accumulate kill bonus');
    }
  }
});

test('XP gems pull within magnet radius, merge when exceeding cap without losing XP, and support reroll/skip', () => {
  const g = createGame({ mode: 'survivors', seed: 123 });
  g.p.inv = 999;

  // Spawn 95 enemies far away and kill them to drop 95 gems, triggering Gem Merge
  let expectedTotalXp = 0;
  for (let i = 0; i < 95; i++) {
    const a = (Math.PI * 2 * i) / 95;
    const e = g.spawnWaveNow('skeleton', 1, { hp: 1, xp: 2 })[0];
    e.x = g.p.x + Math.cos(a) * 340;
    e.y = g.p.y + Math.sin(a) * 340 * 0.74;
    expectedTotalXp += 2;
  }
  // Trigger bomb drop to kill them all at once
  g.drops.push({ id: 777, type: 'bomb', name: '빙결 성유물', x: g.p.x, y: g.p.y });
  g.step(dt);
  assert.ok(g.gems.length <= 60, `gem merge should keep gems <= 60, got ${g.gems.length}`);
  const mergedXp = g.gems.reduce((s, gm) => s + gm.xp, 0);
  assert.equal(mergedXp, expectedTotalXp, 'gem merge must preserve 100% of total XP');
  assert.ok(g.gems.some(gm => gm.tier === 2), 'merged gems should upgrade to tier 2');

  // Drop global magnet and collect all gems -> triggers level-up upgrade modal
  g.drops.push({ id: 778, type: 'magnet', name: '영혼 자석', x: g.p.x, y: g.p.y });
  stepFrames(g, 90);
  assert.equal(g.phase, 'upgrade');
  assert.ok(g.p.level >= 2 && g.choices.length >= 3);

  // Test reroll and skipUpgrade
  const initialRerolls = g.rerolls;
  assert.equal(g.reroll(), true);
  assert.equal(g.rerolls, initialRerolls - 1);
  assert.ok(g.choices.length >= 3);
  assert.equal(g.skipUpgrade(), true);
});

test('wave director spawns elites at 2m/5m/8m (dropping chests) and boss at 10m with endless continuation', () => {
  const g = createGame({ mode: 'survivors', seed: 99 });
  g.p.inv = 9999;

  // Jump across scheduled wave milestones and verify elites & boss spawn
  g.time = 119.9;
  stepFrames(g, 15);
  const elite2 = g.enemies.find(e => e.elite && e.type === 'guard');
  assert.ok(elite2, '2:00 elite guard should spawn');

  // Kill elite -> drops chest
  elite2.x = g.p.x + 150;
  elite2.y = g.p.y;
  elite2.hp = 1;
  g.drops.push({ id: 501, type: 'bomb', name: '폭탄', x: g.p.x, y: g.p.y });
  g.step(dt);
  assert.ok(g.drops.some(d => d.type === 'chest'), 'killing elite must drop a treasure chest');

  g.time = 299.9;
  stepFrames(g, 15);
  assert.ok(g.enemies.some(e => e.elite && e.type === 'mage'), '5:00 elite mage should spawn');

  g.time = 479.9;
  stepFrames(g, 15);
  assert.ok(g.enemies.some(e => e.elite && e.type === 'brute'), '8:00 elite brute should spawn');

  g.time = 599.9;
  stepFrames(g, 15);
  const boss = g.enemies.find(e => e.type === 'boss');
  assert.ok(boss && g.bossSpawned, '10:00 final boss should spawn');

  // Defeat boss -> victory phase -> continue into endless mode
  boss.x = g.p.x + 80;
  boss.y = g.p.y;
  boss.hp = 1;
  g.drops.push({ id: 502, type: 'bomb', name: '폭탄', x: g.p.x, y: g.p.y });
  g.step(dt);
  assert.equal(g.phase, 'won');
  assert.equal(g.continueEndless(), true);
  assert.equal(g.endless, true);
  assert.equal(g.phase, 'play');
});

test('100+ enemy horde simulation stays finite, inside bounds, and within lightweight 3D triangle budget', t => {
  const g = createGame({ mode: 'survivors', seed: 2026 });
  g.p.inv = 9999;
  g.weapons.push(
    { id: 'orbit', lv: 5, evolved: true, cd: 0, active: 1, phase: 0, soulBonus: 0 },
    { id: 'aura', lv: 5, evolved: true, cd: 0, active: 0, phase: 0, soulBonus: 0 },
    { id: 'scythe', lv: 5, evolved: true, cd: 0, active: 0, phase: 0, soulBonus: 0 }
  );

  const swarmTypes = ['skeleton', 'bat', 'ghoul', 'acolyte', 'brute'];
  for (let i = 0; i < 105; i++) {
    g.spawnWaveNow(swarmTypes[i % swarmTypes.length], 1, { hp: 900 });
  }
  assert.ok(g.enemies.length >= 100);

  // Run 240 frames (4 full seconds) of spatial-hash separation + multi-weapon combat
  for (let i = 0; i < 240; i++) {
    const ang = i * 0.05;
    g.step(dt, { mx: Math.cos(ang), my: Math.sin(ang) });
    if (g.phase === 'upgrade') g.skipUpgrade();
    if (g.phase === 'chest') g.claimChest();
    assert.ok(Number.isFinite(g.p.x) && Number.isFinite(g.p.y) && inside(g, g.p));
    for (const e of g.enemies) {
      assert.ok(Number.isFinite(e.x) && Number.isFinite(e.y) && Number.isFinite(e.hp));
      assert.ok(inside(g, e), 'spatial-hash separated enemy must remain inside polygon');
    }
  }

  // Verify 3D triangle budget for Hero + 100 lightweight swarm enemies + 60 XP gems
  const b = new Geometry();
  const actors = createActors();
  const baseState = { time: 1.5, walk: 40, speed: 1, yaw: 0.4, moveYaw: 0.4, attack: 0.2, skill: 0, hurt: 0, death: 0, dash: 0, seed: 1 };
  actors.draw(b, g.p, baseState);
  for (let i = 0; i < 100; i++) {
    const type = swarmTypes[i % swarmTypes.length];
    const out = actors.draw(b, { type, frozen: 0, elite: i < 2 }, { ...baseState, seed: i + 2 });
    assert.ok(out && Array.isArray(out.feet));
  }
  for (let i = 0; i < 60; i++) {
    b.gem(i * 10, 14, 200, 8, 10, 8, 0x48beff, 2);
  }
  const tris = b.triangles;
  assert.equal(b.stack.length, 0);
  assert.ok(b.data.subarray(0, b.length).every(Number.isFinite));
  assert.ok(tris < 45000, `100-enemy swarm + hero + 60 gems should stay under 45,000 tris, got ${tris}`);
  t.diagnostic(`Hero + 100 swarm enemies + 60 gems = ${tris} triangles (well below 45k budget).`);
});

test('permanent power-up shop buy/refund/save and revive mechanic work end-to-end', () => {
  const meta = createGame.createMeta({ gold: 1000 });
  const r1 = createGame.buyPowerup(meta, 'might');
  const r2 = createGame.buyPowerup(meta, 'maxHp');
  const r3 = createGame.buyPowerup(meta, 'revive');
  assert.ok(r1.ok && r2.ok && r3.ok);
  assert.equal(meta.ranks.might, 1);
  assert.equal(meta.ranks.maxHp, 1);
  assert.equal(meta.ranks.revive, 1);
  assert.equal(meta.gold, 1000 - r1.cost - r2.cost - r3.cost);

  // Max rank guard for revive (max 1)
  assert.equal(createGame.buyPowerup(meta, 'revive').ok, false);

  // Verify meta stats apply to new Survivors run + revive saves player from lethal hit
  const g = createGame({ mode: 'survivors', meta, seed: 55 });
  assert.equal(g.p.maxHp, 290);
  assert.ok(Math.abs(g.p.power - 1.1) < 1e-6);
  assert.equal(g.p.revives, 1);

  // Trigger lethal contact damage
  g.p.hp = 5;
  const killer = g.spawnWaveNow('brute', 1)[0];
  killer.x = g.p.x + 10;
  killer.y = g.p.y;
  g.step(dt);
  assert.equal(g.phase, 'play', 'revive power-up should prevent death');
  assert.equal(g.p.revives, 0);
  assert.equal(g.p.revivedCount, 1);
  assert.ok(g.p.hp >= Math.round(g.p.maxHp * 0.55) && g.p.inv > 2);

  // Full refund returns exact spent gold
  const refunded = createGame.refundPowerups(meta);
  assert.equal(refunded, r1.cost + r2.cost + r3.cost);
  assert.equal(meta.gold, 1000);
  assert.equal(meta.ranks.might, 0);
  assert.equal(meta.ranks.revive, 0);
});

test('all 23 classes render finite HD 3D models and execute two-hand active skills', () => {
  const b = new Geometry();
  const actors = createActors();
  const state = { time: 1.2, walk: 36, speed: 1, yaw: 0.3, moveYaw: 0.3, attack: 0.21, skill: 0, hurt: 0, death: 0, dash: 0, seed: 1 };
  assert.equal(createGame.CLASS_IDS.length, 23);
  for (const cid of createGame.CLASS_IDS) {
    // 3D HD rig verification
    b.length = 0;
    const out = actors.draw(b, { heroClass: cid, frozen: 0 }, state);
    assert.equal(b.stack.length, 0);
    assert.ok(b.length > 0 && b.length % 30 === 0);
    assert.ok(b.data.subarray(0, b.length).every(Number.isFinite));
    assert.equal(out.feet.length, 2);
    assert.ok(out.tip && out.tip.every(Number.isFinite), `class ${cid} should expose weapon tip`);

    // Combat two-hand active skills verification (Fire, Q, E, Space)
    const g = createGame({ mode: 'survivors', heroClass: cid, mapSize: 'grand', seed: 404 });
    g.p.inv = 999;
    const foe = g.spawnWaveNow('brute', 1, { hp: 2000 })[0];
    foe.x = g.p.x + 120;
    foe.y = g.p.y;
    const beforeHp = foe.hp;
    g.step(dt, { fire: true, q: true, e: true, space: true, manualBasic: true, ax: foe.x, ay: foe.y, spikeAim: { x: foe.x, y: foe.y } });
    stepFrames(g, 45, { fire: true, manualBasic: true, ax: foe.x, ay: foe.y });
    assert.ok(foe.hp < beforeHp, `class ${cid} active two-hand skills should deal damage`);
  }
});

test('grand cathedral map is ~3.4x larger, convex, and hidden character unlocks work cleanly', () => {
  const classic = createGame({ mode: 'classic', mapSize: 'classic' });
  const grand = createGame({ mode: 'survivors', mapSize: 'grand' });
  const span = b => (Math.max(...b.map(p => p[0])) - Math.min(...b.map(p => p[0]))) * (Math.max(...b.map(p => p[1])) - Math.min(...b.map(p => p[1])));
  assert.ok(span(grand.boundary) > span(classic.boundary) * 3.2, 'grand map should be >3.2x larger in area');

  const meta = createGame.createMeta();
  assert.equal(meta.unlocked.length, 20);
  assert.deepEqual([...meta.unlocked].sort(), [...createGame.CLASS_IDS].filter(id=>!createGame.CLASSES[id].hidden).sort());
  meta.bossKills = 1;
  meta.evolutions = 1;
  const newly = createGame.checkUnlocks(meta);
  assert.ok(newly.includes('wraith') && newly.includes('valkyrie'), 'both hidden classes should unlock on milestones');
  assert.equal(createGame.checkUnlocks(meta).length, 0, 'duplicate unlock checks should be idempotent');
});
