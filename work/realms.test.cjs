'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const factory=vm.runInNewContext(readFileSync(join(__dirname,'combat.js'),'utf8')+';createGame');
const dt=1/60;
const inside=(boundary,p)=>boundary.every(([x,y],i)=>{
  const [u,v]=boundary[(i+1)%boundary.length];
  return (u-x)*(p.y-y)-(v-y)*(p.x-x)>=-1e-6;
});
const area=pts=>Math.abs(pts.reduce((sum,[x,y],i)=>{
  const [u,v]=pts[(i+1)%pts.length];
  return sum+x*v-u*y;
},0))/2;

test('each new arena contains its objectives, hazards, monsters and movement boundary',()=>{
  const base=factory({mapSize:'grand'});
  for(const realm of ['grove','forge']){
    const g=factory({mode:'classic',realm});
    assert.ok(area(g.boundary)>area(base.boundary)*1.35);
    assert.equal(g.seals.length,3);assert.equal(g.enemies.length,15);
    for(const a of [...g.seals,...g.sites,...g.enemies])assert.ok(inside(g.boundary,a));
    for(const [x,y] of g.boundary){
      for(const f of [1,1.1]){
        const [u,v]=[1050+(x-1050)*f,700+(y-700)*f];
        g.p.x=x;g.p.y=y;
        assert.ok(inside(g.boundary,g.spikeCenter({x:u,y:v})));
      }
    }
  }
});

test('all 230 hero, mode and map selections survive a simulated opening exchange',()=>{
  const heroes=Object.keys(factory.CLASSES),realms=Object.keys(factory.REALMS);
  assert.equal(heroes.length,23);assert.equal(realms.length,5);
  for(const heroClass of heroes)for(const mode of ['classic','survivors'])for(const realm of realms){
    const g=factory({mode,heroClass,realm,mapSize:'grand',seed:213});
    assert.equal(g.realm,realm);assert.equal(g.heroClass,heroClass);assert.equal(g.mode,mode);
    for(let i=0;i<90;i++){
      g.step(dt,{mx:1,my:-.5,fire:true,ax:1200,ay:620,q:i===10,e:i===25,space:i===48});
      for(const a of [g.p,...g.enemies,...g.shots,...g.zones]){
        assert.ok(Number.isFinite(a.x)&&Number.isFinite(a.y),heroClass+' '+realm);
      }
    }
    assert.ok(inside(g.boundary,g.p));
    assert.ok(g.events.some(e=>e.type==='cast'&&e.skill===2));
  }
});

test('spring restores resources once, cools down and resets on a fresh run',()=>{
  const g=factory({realm:'grove'}),s=g.sites[0];
  g.p.hp=100;g.p.mp=30;g.p.x=s.x;g.p.y=s.y;
  g.step(dt);
  assert.ok(g.p.hp>100 && g.p.mp>=65 && s.t===21);
  const hp=g.p.hp;
  g.step(dt);
  assert.equal(g.p.hp,hp);
  assert.equal(factory({realm:'grove'}).sites[0].t,0);
});

test('a warned vent hurts both sides, then stays dormant, and dash invulnerability protects the hero',()=>{
  const g=factory({realm:'forge'}),s=g.sites[0],enemy=g.enemies[0];
  g.p.x=s.x;g.p.y=s.y;enemy.x=s.x+45;enemy.y=s.y;
  s.t=dt*1.4;g.step(dt);assert.equal(g.p.hp,g.p.maxHp);
  g.step(dt);assert.ok(g.p.hp<g.p.maxHp&&enemy.hp<enemy.maxHp&&s.t===6);
  const hp=g.p.hp;
  g.p.inv=0;s.t=0;
  g.step(dt,{space:true,mx:1});assert.equal(g.p.hp,hp);
});

test('old saves default to abbey and both hero and realm survive a save round trip',()=>{
  assert.equal(factory.createMeta({gold:50}).selectedRealm,'abbey');
  const meta=factory.createMeta({gold:50,selectedRealm:'grove',selectedClass:'bard'});
  const restored=factory.createMeta(JSON.parse(JSON.stringify(meta)));
  assert.equal(restored.gold,50);assert.equal(restored.selectedRealm,'grove');assert.equal(restored.selectedClass,'bard');
  assert.equal(factory({realm:'unknown'}).realm,'abbey');
});
