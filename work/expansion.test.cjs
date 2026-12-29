'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

const bundleCode = ['geometry', 'combat', 'actors', 'abbey', 'sigils', 'audio']
  .map(f => readFileSync(join(__dirname, f + '.js'), 'utf8'))
  .join('\n');
const {
  Geometry, createGame, createActors, buildAbbey, heroSigils, sigil, skillSigil, createAudioEngine
} = runInNewContext(
  bundleCode + '\n;({Geometry, createGame, createActors, buildAbbey, heroSigils, sigil, skillSigil, createAudioEngine})'
);

const dt = 1 / 60;
const iso = 0.74;
const dist = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) / iso);
const inside = (boundary, pt) => boundary.every(([x, y], i) => {
  const [u, v] = boundary[(i + 1) % boundary.length];
  return (u - x) * (pt.y - y) - (v - y) * (pt.x - x) >= -1e-6;
});
function stepFrames(g, n, input = {}) {
  for (let i = 0; i < n; i++) g.step(dt, input);
}

test('Stage 2 (crypt) and Stage 3 (sanctum) build finite, lit 3D biomes within triangle budget and clear of sites/seals', t => {
  for (const realm of ['crypt', 'sanctum']) {
    const g = createGame({ mode: 'classic', realm, mapSize: 'grand' });
    const world = new Geometry(20);
    const lamps = buildAbbey(world, g.boundary, realm);
    assert.equal(world.stack.length, 0);
    assert.ok(world.length > 0 && world.length % 30 === 0);
    assert.ok(world.data.subarray(0, world.length).every(Number.isFinite));
    assert.ok(world.triangles > 8000 && world.triangles < 85000, `${realm} tris=${world.triangles}`);
    assert.ok(lamps.length >= 8 && lamps.every(p => p.length === 3 && p.every(Number.isFinite) && p[1] > 0));
    assert.equal(new Set(lamps.map(p => p.join(','))).size, lamps.length);

    // Verify all seals, sites, and spawns lie inside boundary & clear of static props
    for (const pt of [...g.seals, ...g.sites, ...g.enemies]) {
      assert.ok(inside(g.boundary, pt), `${realm} point outside boundary`);
    }
    for (const pt of [...g.seals, ...g.sites]) {
      const r = pt.r || 95;
      let nearest2 = Infinity;
      for (let i = 0; i < world.length; i += 10) {
        const dx = world.data[i] - pt.x, dz = world.data[i + 2] - pt.y / iso;
        nearest2 = Math.min(nearest2, dx * dx + dz * dz);
      }
      assert.ok(nearest2 > r * r, `${realm} prop intruding at ${pt.x},${pt.y} (dist=${Math.sqrt(nearest2).toFixed(1)})`);
    }
    t.diagnostic(`${realm}: ${world.triangles} triangles, ${lamps.length} dynamic lights`);
  }
});

test('crypt frost geysers and sanctum molten lava rings erupt on schedule, damaging and freezing targets', () => {
  const crypt = createGame({ mode: 'survivors', realm: 'crypt', seed: 10 });
  const geyser = crypt.sites[0];
  const foeC = crypt.spawnWaveNow('brute', 1, { hp: 2000 })[0];
  crypt.p.x = geyser.x; crypt.p.y = geyser.y;
  foeC.x = geyser.x + 25; foeC.y = geyser.y;
  geyser.t = dt * 0.5;
  crypt.step(dt);
  assert.ok(crypt.p.hp < crypt.p.maxHp, 'crypt geyser should hurt player');
  assert.ok(foeC.hp < 2000 && foeC.frozen > 1.0, 'crypt geyser should damage and freeze enemy');
  assert.equal(geyser.t, 6.5);

  const sanctum = createGame({ mode: 'survivors', realm: 'sanctum', seed: 11 });
  const ring = sanctum.sites[0];
  const foeS = sanctum.spawnWaveNow('brute', 1, { hp: 2000 })[0];
  sanctum.p.x = ring.x; sanctum.p.y = ring.y;
  foeS.x = ring.x + 25; foeS.y = ring.y;
  ring.t = dt * 0.5;
  sanctum.step(dt);
  assert.ok(sanctum.p.hp < sanctum.p.maxHp, 'sanctum lava ring should hurt player');
  assert.ok(foeS.hp < 2000, 'sanctum lava ring should hurt enemy');
  assert.equal(ring.t, 6);
});

test('Stage 2 Boss (lich - 서리 여제) and Stage 3 Boss (overlord - 심연의 대군주) render distinct finite HD rigs', t => {
  const b = new Geometry();
  const actors = createActors();
  const hashes = new Set();
  for (const type of ['boss', 'lich', 'overlord']) {
    b.length = 0;
    const out = actors.draw(b, { type, frozen: 0 }, { time: 1.5, walk: 40, speed: 0.8, yaw: 0.4, moveYaw: 0.4, attack: 0.5, skill: 0, hurt: 0, death: 0, dash: 0, seed: 7 });
    assert.equal(b.stack.length, 0);
    assert.ok(b.length > 0 && b.length % 30 === 0);
    assert.ok(b.data.subarray(0, b.length).every(Number.isFinite));
    assert.ok(out.tip && out.tip.every(Number.isFinite));
    assert.equal(out.feet.length, type === 'lich' ? 0 : 2);
    let maxY = -Infinity, trace = 0;
    for (let i = 0; i < b.length; i += 10) {
      maxY = Math.max(maxY, b.data[i + 1]);
      trace += b.data[i] * 7 + b.data[i + 1] * 11 + b.data[i + 2] * 13;
    }
    assert.ok(maxY > 185, `${type} height=${maxY}`);
    const key = b.triangles + '@' + Math.round(trace);
    assert.ok(!hashes.has(key), `${type} duplicates another boss rig`);
    hashes.add(key);
    t.diagnostic(`${type}: ${b.triangles} tris, height ${maxY.toFixed(1)}`);
  }
});

test('Stage 2 lich executes blizzard_fan/ice_prison/frost_nova and Stage 3 overlord executes meteor_rain/flame_sweep/lava_eruption', () => {
  const gCrypt = createGame({ mode: 'survivors', realm: 'crypt', seed: 22 });
  gCrypt.p.inv = 999;
  const lich = gCrypt.spawnBossNow();
  assert.equal(lich.type, 'lich');
  assert.equal(lich.name, '서리 여제');
  lich.x = gCrypt.p.x + 220; lich.y = gCrypt.p.y;
  const lichPatterns = new Set();
  for (let i = 0; i < 420; i++) {
    gCrypt.step(dt);
    if (lich.kind) lichPatterns.add(lich.kind);
  }
  assert.ok(lichPatterns.has('blizzard_fan') && lichPatterns.has('ice_prison') && lichPatterns.has('frost_nova'),
    'lich missing patterns: ' + [...lichPatterns]);

  const gSanctum = createGame({ mode: 'survivors', realm: 'sanctum', seed: 23 });
  gSanctum.p.inv = 999;
  const overlord = gSanctum.spawnBossNow();
  assert.equal(overlord.type, 'overlord');
  assert.equal(overlord.name, '심연의 대군주');
  overlord.x = gSanctum.p.x + 220; overlord.y = gSanctum.p.y;
  const ovPatterns = new Set();
  for (let i = 0; i < 420; i++) {
    gSanctum.step(dt);
    if (overlord.kind) ovPatterns.add(overlord.kind);
  }
  assert.ok(ovPatterns.has('meteor_rain') && ovPatterns.has('flame_sweep') && ovPatterns.has('lava_eruption'),
    'overlord missing patterns: ' + [...ovPatterns]);
});

test('new 3 heroes (necro, stormranger, chrono) and minion rig have distinct finite HD geometry within budget', t => {
  const b = new Geometry();
  const actors = createActors();
  const seen = new Set();
  for (const cid of createGame.CLASS_IDS) {
    b.length = 0;
    const out = actors.draw(b, { heroClass: cid, frozen: 0 }, { time: 0.8, walk: 20, speed: 0.5, yaw: 0, moveYaw: 0, attack: 0, skill: 0, hurt: 0, death: 0, dash: 0, seed: 3 });
    assert.ok(b.data.subarray(0, b.length).every(Number.isFinite));
    let trace = 0;
    for (let i = 0; i < b.length; i += 10) trace += b.data[i] * 7 + b.data[i + 1] * 11 + b.data[i + 2] * 13;
    const key = b.triangles + '@' + Math.round(trace);
    assert.ok(!seen.has(key), `hero ${cid} duplicates silhouette`);
    seen.add(key);
    if (cid === 'necro' || cid === 'stormranger' || cid === 'chrono') {
      assert.equal(out.feet.length, 2);
      assert.ok(out.tip && out.tip.every(Number.isFinite));
      for (const skill of [0, 1, 2]) {
        b.length = 0;
        const strike = actors.draw(b, { heroClass: cid, frozen: 0 }, { time: 1.1, walk: 20, speed: 0.5, yaw: 0, moveYaw: 0, attack: 0.21, skill, hurt: 0, death: 0, dash: 0, seed: 3 });
        assert.ok(Math.hypot(...out.tip.map((v, idx) => v - strike.tip[idx])) > 4, `${cid} skill ${skill} weapon should move`);
      }
      t.diagnostic(`${cid}: ${b.triangles} tris`);
    }
  }
  // Minion rig check
  b.length = 0;
  const mOut = actors.draw(b, { type: 'minion', frozen: 0 }, { time: 1.0, walk: 30, speed: 1, yaw: 0.2, moveYaw: 0.2, attack: 0.4, skill: 0, hurt: 0, death: 0, dash: 0, seed: 5 });
  assert.ok(b.data.subarray(0, b.length).every(Number.isFinite));
  assert.equal(mOut.feet.length, 2);
  assert.ok(b.triangles < 600, `minion tris too heavy: ${b.triangles}`);
  t.diagnostic(`minion: ${b.triangles} tris`);
});

test('Necromancer summons autonomous AI skeletal minions, detonates them with Q, and resummons fresh wraiths', () => {
  const g = createGame({ mode: 'survivors', heroClass: 'necro', seed: 77 });
  g.weapons.length = 0;
  g.p.inv = 999;
  assert.equal(g.minions.length, 2, 'necro starts with 2 skeletal wraiths');

  const foe = g.spawnWaveNow('brute', 1, { hp: 3000 })[0];
  foe.x = g.p.x + 140; foe.y = g.p.y;
  const startHp = foe.hp;
  stepFrames(g, 90);
  assert.ok(foe.hp < startHp, 'autonomous minions should chase and damage nearby enemies');
  assert.ok(g.damageLog['해골 망령 소환수']?.dmg > 0, 'minion damage should be logged');

  // Detonate minions via Q near foe
  g.minions[0].x = foe.x + 15; g.minions[0].y = foe.y;
  const beforeQ = foe.hp;
  g.step(dt, { q: true });
  assert.ok(foe.hp < beforeQ - 100, 'Q should detonate minions for heavy AoE');
  assert.equal(g.minions.length, 2, 'Q should immediately resummon 2 fresh minions');

  // Space spawns additional minion up to cap 4
  g.step(dt, { space: true, mx: 1 });
  assert.equal(g.minions.length, 3);
});

test('Storm Ranger executes dual piercing arrows, Q chain lightning, E lightning rain, and Space backstep shot', () => {
  const g = createGame({ mode: 'survivors', heroClass: 'stormranger', seed: 88 });
  g.weapons.length = 0;
  g.p.inv = 999;
  const foe = g.spawnWaveNow('brute', 1, { hp: 3000 })[0];
  foe.x = g.p.x + 180; foe.y = g.p.y;

  g.step(dt, { fire: true, ax: foe.x, ay: foe.y });
  stepFrames(g, 5);
  assert.equal(g.shots.filter(s => s.style === 'stormranger').length, 2);

  g.step(dt, { q: true });
  assert.ok(g.pendingBolts.length >= 1, 'Q should schedule chain lightning bolts');

  g.step(dt, { e: true, spikeAim: { x: foe.x, y: foe.y } });
  assert.ok(g.pendingBolts.length >= 4, 'E should schedule 4 lightning rain strikes');

  const beforeDashShots = g.shots.length;
  g.step(dt, { space: true, mx: -1 });
  assert.ok(g.shots.length >= beforeDashShots + 3, 'Space backstep should fire 3 piercing storm arrows');
});

test('Hidden 3rd Hero (Chronomancer) unlocks via Stage 3 clear or 500 kills and rewinds HP with Space', () => {
  const m1 = createGame.createMeta();
  assert.ok(!m1.unlocked.includes('chrono'));
  m1.totalKills = 500;
  const newly1 = createGame.checkUnlocks(m1);
  assert.ok(newly1.includes('chrono'));
  assert.equal(createGame.checkUnlocks(m1).length, 0, 'idempotent unlock');

  const m2 = createGame.createMeta();
  m2.codex.stagesCleared.push('sanctum');
  const newly2 = createGame.checkUnlocks(m2);
  assert.ok(newly2.includes('chrono'), 'clearing Stage 3 sanctum should unlock chrono');

  const g = createGame({ mode: 'survivors', heroClass: 'chrono', seed: 99 });
  g.p.hp = 120;
  g.step(dt, { space: true, mx: 1 });
  assert.ok(g.p.hp > 120, 'chrono Space time rewind should restore partial HP');
});

test('All 23 classes charge and unleash unique Ultimates (ULT) cleanly without NaN', () => {
  for (const cid of createGame.CLASS_IDS) {
    assert.ok(createGame.ULTIMATES[cid]?.name, `missing ULT def for ${cid}`);
    const g = createGame({ mode: 'survivors', heroClass: cid, seed: 303 });
    g.weapons.length = 0;
    g.p.inv = 999;
    const foe = g.spawnWaveNow('brute', 1, { hp: 5000 })[0];
    foe.x = g.p.x + 150; foe.y = g.p.y;
    g.p.ult = 100;
    g.step(dt, { ult: true });
    assert.equal(g.p.ult, 0, `${cid} ULT should consume gauge`);
    assert.equal(g.ultUses, 1, `${cid} ULT should increment ultUses`);
    assert.ok(g.events.some(e => e.type === 'ult' && e.style === cid), `${cid} should emit ult event`);
    stepFrames(g, 35);
    assert.ok(foe.hp < 5000, `${cid} ULT should damage nearby enemy`);
    assert.ok([g.p.hp, g.p.x, g.p.y, foe.hp].every(Number.isFinite));
  }
});

test('Chronomancer Ultimate triggers 5-second FULL TIME STOP freezing enemies/projectiles/hazards and detonates temporal echo', () => {
  const g = createGame({ mode: 'survivors', heroClass: 'chrono', realm: 'sanctum', seed: 505 });
  g.weapons.length = 0;
  g.p.inv = 999;
  const foe = g.spawnWaveNow('brute', 1, { hp: 4000 })[0];
  foe.x = g.p.x + 180; foe.y = g.p.y;
  g.shots.push({ x: g.p.x + 200, y: g.p.y, startX: g.p.x + 200, startY: g.p.y, vx: -250, vy: 0, type: 'fire', life: 4, maxLife: 4, damage: 20, hits: [] });
  const fireShot = g.shots[0];
  const site = g.sites[0];
  const siteStartT = site.t;

  g.p.ult = 100;
  g.step(dt, { ult: true });
  assert.ok(g.timeStop > 4.9, 'Time Stop should last 5 seconds');

  const foePos = { x: foe.x, y: foe.y };
  const shotPos = { x: fireShot.x, y: fireShot.y };
  // Step 1 second while attacking frozen enemy
  stepFrames(g, 60, { fire: true, ax: foe.x, ay: foe.y });
  assert.equal(foe.x, foePos.x, 'enemy position must stay frozen during Time Stop');
  assert.equal(fireShot.x, shotPos.x, 'enemy projectile must stay frozen during Time Stop');
  assert.equal(site.t, siteStartT, 'hostile stage hazard must stay frozen during Time Stop');
  assert.ok(foe.timeEchoDmg > 0, 'hits during Time Stop should accumulate temporal echo damage');

  // Step remaining 4.1 seconds until Time Stop finishes and temporal echo detonates
  const hpBeforeResume = foe.hp;
  stepFrames(g, 250);
  assert.equal(g.timeStop, 0);
  assert.ok(foe.hp < hpBeforeResume, 'temporal echo should detonate when Time Stop ends');
  assert.ok(g.damageLog['시간 메아리 폭발']?.dmg > 0);
});

test('Diablo equipment system supports drop generation, equip/unequip, +1..+5 enhancement, salvage, and live combat stat reflection', () => {
  const meta = createGame.createMeta({ gold: 5000, shards: 200 });
  const leg = createGame.generateGear({ slot: 'weapon', rarity: 'legendary', rng: () => 0.5 });
  const com1 = createGame.generateGear({ slot: 'ring', rarity: 'common', rng: () => 0.2 });
  const rare1 = createGame.generateGear({ slot: 'armor', rarity: 'rare', rng: () => 0.4 });
  assert.equal(Object.keys(leg.stats).length, 4);
  assert.equal(Object.keys(com1.stats).length, 1);
  meta.gear.push(leg, com1, rare1);

  assert.equal(createGame.equipGear(meta, leg.uid), true);
  assert.equal(meta.equipped.weapon, leg.uid);
  // Cannot salvage equipped item
  assert.equal(createGame.salvageGear(meta, leg.uid).ok, false);

  // Enhance +1 through +5, guard +6
  for (let p = 1; p <= 5; p++) {
    const res = createGame.upgradeGear(meta, leg.uid);
    assert.ok(res.ok && res.plus === p);
  }
  assert.equal(createGame.upgradeGear(meta, leg.uid).ok, false);
  assert.equal(meta.maxGearPlus, 5);

  // Equipped gear stats reflect live into new game run!
  const customGear = { uid: 'test_gear_1', slot: 'relic', rarity: 'legendary', name: '테스트 성유물', plus: 0, stats: { maxHp: 100, powerPct: 50, projBonus: 1, lifesteal: 5 } };
  meta.gear.push(customGear);
  createGame.equipGear(meta, customGear.uid);
  const baseRun = createGame({ mode: 'survivors', heroClass: 'frost' });
  const gearedRun = createGame({ mode: 'survivors', heroClass: 'frost', meta });
  assert.ok(gearedRun.p.maxHp >= baseRun.p.maxHp + 100);
  assert.ok(gearedRun.p.power > baseRun.p.power * 1.45);
  assert.ok(gearedRun.getStats().bonusAmount >= 1);

  // Bulk salvage unequipped rare & below
  const goldBefore = meta.gold, shardsBefore = meta.shards;
  const bulk = createGame.salvageByRarity(meta, 'rare');
  assert.equal(bulk.count, 2);
  assert.ok(meta.gold > goldBefore && meta.shards > shardsBefore);
  assert.equal(meta.gear.length, 2, 'equipped legendary items preserved');
});

test('Boss & Elite kills drop Diablo gear into g.lootedGear and combat tracks DPS damageLog and maxCombo', () => {
  const g = createGame({ mode: 'survivors', realm: 'sanctum', heroClass: 'frost', seed: 606 });
  g.p.inv = 999;
  const boss = g.spawnBossNow();
  boss.x = g.p.x + 120; boss.y = g.p.y;
  boss.hp = 50;
  g.step(dt, { q: true });
  assert.equal(g.bossDefeated, true);
  assert.equal(g.lootedGear.length, 1);
  assert.equal(g.lootedGear[0].rarity, 'legendary', 'Stage 3 boss guarantees legendary drop');
  assert.ok(Object.keys(g.damageLog).length >= 1);
  assert.ok(g.maxCombo >= 1);
});

test('Codex & 14 Achievements track progress, award gold/shards/legendary gear, and block double-claim', () => {
  const meta = createGame.createMeta({
    totalKills: 550, evolutions: 3, ultUses: 2, gearFound: 6, maxGearPlus: 4, maxCombo: 65, bestSurvival: 360,
    unlocked: ['frost', 'wraith'],
    codex: { monsters: ['skeleton'], bosses: ['boss', 'lich', 'overlord'], weapons: ['lance'], evolutions: ['lance'], stagesCleared: ['abbey', 'crypt', 'sanctum'] }
  });
  const list = createGame.getAchievementsStatus(meta);
  assert.equal(list.length, 14);
  assert.ok(list.every(a => a.done && !a.claimed), 'all 14 achievements should be complete');

  const res = createGame.claimAchievement(meta, 'clear_sanctum');
  assert.ok(res.ok && res.gold === 600 && res.shards === 15 && res.gear && res.gear.rarity === 'legendary');
  assert.equal(createGame.claimAchievement(meta, 'clear_sanctum').ok, false, 'duplicate claim must fail');

  // Full meta round-trip serialization preserves all 3.0 structures
  const round = createGame.createMeta(JSON.parse(JSON.stringify(meta)));
  assert.equal(round.shards, meta.shards);
  assert.equal(round.gear.length, meta.gear.length);
  assert.ok(round.achievements.claimed.includes('clear_sanctum'));
  assert.ok(round.codex.stagesCleared.includes('sanctum'));
});

test('Gothic vector SVG sigils and skillSigil render cleanly for all 23 heroes × 6 skill slots', () => {
  for (const cid of createGame.CLASS_IDS) {
    assert.ok(heroSigils[cid], `missing heroSigil for ${cid}`);
    const s = sigil(cid);
    assert.ok(s.startsWith('<svg') && s.endsWith('</svg>'));
    for (let slot = 0; slot <= 5; slot++) {
      const icon = skillSigil(cid, slot);
      assert.ok(icon.startsWith('<svg') && icon.includes('<path') && icon.endsWith('</svg>'), `${cid} slot ${slot}`);
    }
  }
});

test('Procedural Web Audio BGM engine operates safely headless across all 5 realms and volume/intensity states', () => {
  const eng = createAudioEngine({});
  assert.doesNotThrow(() => {
    eng.unlock();
    for (const realm of ['abbey', 'crypt', 'sanctum', 'grove', 'forge']) {
      eng.setStage(realm);
      assert.equal(eng.getState().stage, realm);
    }
    eng.setIntensity(2);
    eng.setBgmVolume(0.7);
    eng.setSfxVolume(0.6);
    eng.startBgm();
    eng.playSfx('ult', 0.5, 1);
    eng.playSfx('timestop', 0.5, 1);
    eng.playSfx('loot', 0.5, 1);
    eng.setMuted(true);
    eng.stopBgm();
  });
  const st = eng.getState();
  assert.equal(st.muted, true);
  assert.equal(st.playing, false);
  assert.equal(st.bgmVol, 0.7);
  assert.equal(st.sfxVol, 0.6);
});

test('Survivors manual mode applies Ice Lance level-ups and Replication Seal (+projectiles) directly to manual clicks', () => {
  // Frost manual click scales with Ice Lance Lv.1 -> Lv.3 -> Lv.5 + Replication Seal
  const g = createGame({ mode: 'survivors', heroClass: 'frost', seed: 707 });
  g.p.inv = 999;
  const aim = { ax: g.p.x + 260, ay: g.p.y };
  g.step(dt, { fire: true, manualBasic: true, ...aim });
  stepFrames(g, 5, { manualBasic: true });
  assert.equal(g.shots.length, 1, 'Lv.1 frost manual click shoots 1 lance');
  const dmgLv1 = g.shots[0].damage;
  const cdLv1 = g.p.cd[0];

  // Upgrade Ice Lance to Lv.3 (2 projectiles, pierce 1, higher damage)
  g.weapons[0].lv = 3;
  g.shots.length = 0; g.p.cd[0] = 0;
  g.step(dt, { fire: true, manualBasic: true, ...aim });
  stepFrames(g, 5, { manualBasic: true });
  assert.equal(g.shots.length, 2, 'Lv.3 frost manual click must shoot 2 lances');
  assert.equal(g.shots[0].pierce, 1, 'Lv.3 frost manual click must gain +1 pierce');
  assert.ok(g.shots[0].damage > dmgLv1, 'Lv.3 frost manual click must deal more damage');

  // Upgrade Ice Lance to Lv.5 + Replication Seal Lv.2 (+2 projectiles -> 5 total!)
  g.weapons[0].lv = 5;
  g.passives.push({ id: 'seal', lv: 2 });
  g.shots.length = 0; g.p.cd[0] = 0;
  g.step(dt, { fire: true, manualBasic: true, ...aim });
  const cdLv5 = g.p.cd[0];
  stepFrames(g, 5, { manualBasic: true });
  assert.equal(g.shots.length, 5, 'Lv.5 lance (3) + Seal Lv.2 (+2) must shoot 5 lances on manual click');
  assert.equal(g.shots[0].pierce, 2);
  assert.ok(cdLv5 < cdLv1, 'Lv.5 lance must fire faster in manual mode');

  // Verify Replication Seal adds projectiles to manual clicks for other heroes too
  for (const cid of ['paladin', 'assassin', 'pyro', 'necro', 'stormranger', 'chrono']) {
    const h = createGame({ mode: 'survivors', heroClass: cid, seed: 708 });
    h.weapons.length = 0;
    h.step(dt, { fire: true, manualBasic: true, ax: h.p.x + 250, ay: h.p.y });
    stepFrames(h, 5, { manualBasic: true });
    const baseCount = h.shots.length;
    h.passives.push({ id: 'seal', lv: 1 });
    h.shots.length = 0; h.p.cd[0] = 0;
    h.step(dt, { fire: true, manualBasic: true, ax: h.p.x + 250, ay: h.p.y });
    stepFrames(h, 5, { manualBasic: true });
    assert.equal(h.shots.length, baseCount + 1, `${cid} manual basic attack must gain +1 projectile from Replication Seal`);
  }
});

test('Classic mode level-up rewards apply properly across paladin, assassin, pyro, wraith, valkyrie, necro, stormranger, and chrono', () => {
  for (const cid of ['frost', 'paladin', 'assassin', 'pyro', 'wraith', 'valkyrie', 'necro', 'stormranger', 'chrono']) {
    // Test Lv.1 'lance' (+30% basic dmg & +1 pierce)
    const g1 = createGame({ mode: 'classic', heroClass: cid, seed: 801 });
    g1.step(dt, { fire: true, ax: g1.p.x + 240, ay: g1.p.y });
    stepFrames(g1, 5);
    const beforeDmg = g1.shots[0].damage;
    const beforePierce = g1.shots[0].pierce;
    // Clear seal 0 to trigger Lv.2 upgrade modal
    for (const e of g1.enemies.filter(x => x.seal === 0)) { e.x = g1.p.x + 30; e.y = g1.p.y; e.hp = 1; }
    g1.step(dt, { q: true });
    assert.equal(g1.phase, 'upgrade', `${cid} should enter upgrade phase on seal clear`);
    assert.equal(g1.upgrade('lance'), true);
    assert.equal(g1.phase, 'play');
    g1.shots.length = 0; g1.p.cd[0] = 0;
    g1.step(dt, { fire: true, ax: g1.p.x + 240, ay: g1.p.y });
    stepFrames(g1, 5);
    assert.ok(g1.shots[0].damage > beforeDmg, `${cid} classic Lv.1 'lance' must increase basic damage (${beforeDmg} -> ${g1.shots[0].damage})`);
    assert.equal(g1.shots[0].pierce, beforePierce + 1, `${cid} classic Lv.1 'lance' must add +1 pierce`);

    // Test Lv.1 'nova' (+35% Q radius & +1s freeze)
    const g2 = createGame({ mode: 'classic', heroClass: cid, seed: 802 });
    const foe = g2.enemies.find(x => x.seal === 1);
    foe.x = g2.p.x + 80; foe.y = g2.p.y; foe.hp = 5000;
    g2.step(dt, { q: true });
    const baseFreeze = foe.frozen;
    foe.frozen = 0;
    const baseNovaR = g2.p.novaRadius;
    for (const e of g2.enemies.filter(x => x.seal === 0)) { e.x = g2.p.x + 30; e.y = g2.p.y; e.hp = 1; }
    g2.p.cd.fill(0); g2.p.mp = g2.p.maxMp;
    g2.step(dt, { q: true });
    assert.equal(g2.phase, 'upgrade');
    assert.equal(g2.upgrade('nova'), true);
    assert.ok(g2.p.novaRadius > baseNovaR * 1.3);
    foe.frozen = 0; g2.p.cd.fill(0); g2.p.mp = g2.p.maxMp;
    g2.step(dt, { q: true });
    assert.ok(foe.frozen > baseFreeze + 0.85, `${cid} classic Lv.1 'nova' must add +1s freeze (${baseFreeze} -> ${foe.frozen})`);
  }
});
