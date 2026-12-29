'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const game = runInNewContext(readFileSync(join(__dirname,'combat.js'),'utf8')+';createGame');
const roster = ['ranger','stormcaller','reaper','berserker','tide','geomancer','alchemist',
  'sentinel','bard','monk','druid','chronist','gunslinger','oracle'];
const dt = 1/60;

test('existing saves can select all fourteen arrivals without losing hidden unlocks or gold', () => {
  const saved = { unlocked:['frost','wraith'], selectedClass:'wraith', gold:58, ranks:{might:2} };
  const meta = game.createMeta(saved);
  assert.equal(game.CLASS_IDS.length,23);
  assert.deepEqual([...game.CLASS_IDS.slice(6,20)],roster);
  assert.equal(game.createMeta().unlocked.length,20);
  assert.equal(meta.selectedClass,'wraith');
  assert.ok(meta.unlocked.includes('wraith')&&!meta.unlocked.includes('valkyrie'));
  assert.equal(meta.gold,58);
  assert.equal(meta.ranks.might,2);
  for(const id of roster){
    assert.ok(meta.unlocked.includes(id));
    assert.equal(game.createMeta({...saved, selectedClass:id}).selectedClass,id);
  }
});

function targetDummy(mode,heroClass) {
  const g=game({mode,heroClass,seed:42,mapSize:'grand'});
  const foe=g.spawnWaveNow('brute',1,{hp:10000})[0];
  Object.assign(foe,{x:g.p.x+130,y:g.p.y,hp:10000,maxHp:10000,frozen:5});
  return {g,foe};
}

for(const mode of ['classic','survivors']){
  test(mode+' gives all new heroes working independent attacks, powers and evasion',()=>{
    const attacks=new Set();
    for (const id of roster) {
      const {g,foe}=targetDummy(mode,id);
      const p=g.p,def=game.CLASSES[id];
      assert.equal(p.heroClass,id);
      assert.equal(def.skills.length,5);
      assert.ok(def.skills.every(skill=>skill.length===4&&skill.every(Boolean)));
      if(mode==='survivors'){
        assert.ok(g.weapons.length>0 && g.weapons.every(w=>game.WEAPONS[w.id]));
        g.weapons.length=0; // Check manual attacks without damage from companion weapons.
      }
      g.step(dt,{fire:true,ax:foe.x,ay:foe.y});
      for(let i=0;i<3;i++)g.step(dt);
      const shot=g.shots.find(s=>s.style===id);
      assert.ok(shot&&shot.vx>0,id+' primary did not launch');
      attacks.add([shot.type,shot.vx,shot.damage,shot.pierce,g.shots.length].join('/'));
      for(let i=0;i<16;i++)g.step(dt);
      assert.ok(foe.hp<10000,id+' primary missed a nearby enemy');
      const beforeQ=foe.hp;
      g.step(dt,{q:true});
      assert.ok(foe.hp<beforeQ && p.cd[1]>0,id+' failed Q');
      const pt={x:p.x+210,y:p.y};
      g.step(dt,{e:true,ax:p.x-200,ay:p.y,spikeAim:pt});
      assert.ok(g.zones.some(z=>z.style===id&&Math.abs(z.x-pt.x)<1e-5),id+' lost E targeting');
      const startX=p.x;
      g.step(dt,{space:true,mx:-1});
      assert.ok(p.inv>0 && p.x<startX,id+' failed to dodge');
      for(let i=0;i<88;i++)g.step(dt);
      assert.ok(g.events.some(e=>e.type==='spikes'&&e.style===id),id+' failed to resolve E');
      assert.ok([p.hp,p.mp,p.x,p.y,foe.hp,...p.cd].every(Number.isFinite));
    }
    assert.equal(attacks.size,roster.length,'primary attack patterns should be distinct');
  });
}

test('chronist rewinds cooldowns and uses a delayed second detonation',()=>{
  const {g,foe}=targetDummy('classic','chronist');
  g.step(dt,{e:true,spikeAim:foe});
  const remaining=g.p.cd[2];
  g.step(dt,{q:true,space:true,mx:1});
  assert.ok(remaining-g.p.cd[2]>2.6);
  for(let i=0;i<82;i++)g.step(dt);
  assert.equal(g.events.filter(e=>e.type==='spikes').length,2);
});

test('sentinel only clears nearby hostile shots and preserves allied projectiles',()=>{
  const {g}=targetDummy('classic','sentinel');
  const shot=(dx,type)=>({x:g.p.x+dx,y:g.p.y,vx:0,vy:0,type,life:1,hits:[],damage:5});
  const friendly=shot(-70,'ice'),near=shot(-70,'fire'),far=shot(-350,'fire');
  g.shots.push(friendly,near,far);
  g.step(dt,{q:true});
  assert.ok(g.shots.includes(friendly)&&g.shots.includes(far)&&!g.shots.includes(near));
});

test('missing health fuels berserker and a prepared monk attack doubles the normal hit',()=>{
  const {g}=targetDummy('classic','berserker');
  const full=g.getStats().power;
  g.p.hp=g.p.maxHp/2;
  assert.equal(g.getStats().power,full*1.3);
  const {g:monk}=targetDummy('classic','monk');
  monk.step(dt,{q:true,fire:true,ax:monk.p.x+300,ay:monk.p.y});
  for(let i=0;i<3;i++)monk.step(dt);
  assert.equal(monk.shots[0].damage,50);
  assert.equal(monk.shots[0].pierce,5);
});
