'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

// Run the game's real input, frame and combat paths. Only the browser and drawing are stubs.
async function controls(touch) {
  const source = name => readFileSync(join(__dirname, name + '.js'), 'utf8');
  const listeners = {}, nodes = {};
  let now = 0, nextFrame, preview;
  function element() {
    return {
      children: [], style: { setProperty() {} }, classList: { remove() {}, add() {}, toggle() {} },
      setAttribute() {}, setPointerCapture() {}, querySelector: element, addEventListener() {}, focus() {},
      getElementsByTagName: () => [element(),element(),element()],
      append(child) { this.children.push(child); }
    };
  }
  const dictionary = id => nodes[id] ??= element();
  const actions = element(), storage = new Map([['frost.muted','true']]);
  dictionary('inner').querySelector = selector => selector === '.actions' ? actions : element();
  const dialog = Object.assign(element(), {
    showModal() { this.open = true; },
    close() { this.open = false; actions.children.length = 0; }
  });
  const view = {
    reset() {}, rotate() {}, signal() {}, pick: () => null, input: (mx,my) => ({mx,my}),
    toWorld: (x,y) => ({x,y}), dragTarget: (p,dx,dy) => ({x:p.x+dx*5,y:p.y+dy*5}),
    draw(g,dt,hover,dest,ring) { preview = ring; }
  };
  const context = vm.createContext({
    resources:{}, Image:class { async decode() {} }, Audio:class { pause() {} },
    localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,val)=>storage.set(key,val)},
    innerWidth:390, matchMedia:()=>({matches:touch,addEventListener(){}}), HTMLElement:class {},
    document:{documentElement:element(),getElementById:dictionary,querySelector:()=>dialog,createElement:element,addEventListener(){}},
    window:{addEventListener(name,fn){listeners[name]=fn}},
    requestAnimationFrame(fn){nextFrame=fn},setInterval(){},performance:{now:()=>now},
    createView:()=>view, createGame:vm.runInNewContext(source('combat')+';createGame')
  });
  await vm.runInContext(source('app')+'\n',context);
  const point = (pointerId,clientX,clientY) => ({
    button:0,pointerId,clientX,clientY,pointerType:touch?'touch':'mouse',preventDefault(){}
  });
  const frame = () => { now+=16; nextFrame(); return preview; };
  const api = context.window.__FROSTFALL__;
  const saved = () => JSON.parse(storage.get('frost.meta.v1'));
  const click = label => actions.children.find(b=>b.textContent===label).onclick();
  return {game:api.getGame(), api, saved, click, listeners, field:nodes.field, buttons:nodes.skills.children, point, frame};
}

async function enterEndless() {
  const ui = await controls(false);
  ui.api.startMode('survivors');
  const g = ui.api.getGame();
  Object.assign(g, {phase:'won', time:610, bossDefeated:true, goldEarned:250, kills:100,
    evolutionsCount:1, ultUses:2, maxCombo:20, lootedGear:[{uid:'first',rarity:'common'}]});
  ui.frame();
  const victory = ui.saved();
  assert.equal(victory.gold,250);
  assert.equal(victory.runs,1);
  ui.click('무한 모드 계속하기');
  assert.equal(g.endless,true);
  return {...ui, g, victory};
}

test('immediate exit from endless keeps the victory payout and unlocks unchanged',async()=>{
  const {api,saved,victory} = await enterEndless();
  api.returnToLobby();
  assert.deepEqual(saved(),victory);
});

test('endless death pays only additional rewards, then a new run settles independently',async()=>{
  const {api,g,frame,saved} = await enterEndless();
  Object.assign(g,{phase:'dead', time:720, goldEarned:310, kills:125, evolutionsCount:2, ultUses:5, maxCombo:24});
  g.lootedGear.push({uid:'second',rarity:'common'});
  frame();
  const result = saved();
  assert.equal(result.gold,310);
  assert.equal(result.totalGoldEarned,310);
  assert.equal(result.totalKills,125);
  assert.equal(result.runs,1);
  assert.equal(result.bossKills,1);
  assert.equal(result.evolutions,2);
  assert.equal(result.ultUses,5);
  assert.equal(result.gearFound,2);
  assert.deepEqual(result.gear.map(item=>item.uid),['first','second']);
  assert.equal(result.maxCombo,24);
  assert.equal(result.bestSurvival,720);
  api.returnToLobby();
  assert.deepEqual(saved(),result);
  api.startMode('survivors');
  api.getGame().goldEarned = 12;
  api.returnToLobby();
  assert.equal(saved().gold,322);
  assert.equal(saved().runs,2);
});

test('classic victory and a later defeat each count their own kills once',async()=>{
  const {api,frame,saved} = await controls(false);
  api.startMode('classic');
  Object.assign(api.getGame(),{phase:'won',time:95,bossDefeated:true,kills:16,ultUses:2});
  frame();
  api.returnToLobby();
  api.startMode('classic');
  Object.assign(api.getGame(),{phase:'dead',time:60,kills:4,ultUses:1});
  frame();
  api.returnToLobby();
  const result = saved();
  assert.equal(result.totalKills,20);
  assert.equal(result.bossKills,1);
  assert.equal(result.ultUses,3);
  assert.equal(result.bestClassic,95);
  assert.equal(result.runs,0);
});

test('E snapshots the cursor while F auto-aims left, even if the cursor moves before the next frame',async()=>{
  const {game,field,point,listeners,frame}=await controls(false);
  field.onpointermove(point(1,1250,700));
  for(const code of ['KeyF','KeyE'])listeners.keydown({code,preventDefault(){}});
  field.onpointermove(point(1,850,700));
  frame();
  assert.equal(game.zones.find(z=>z.type==='ice').x,1250);
  frame();frame();frame();
  assert.ok(game.shots.some(s=>s.type==='ice'&&s.vx<0));
});

test('touch movement continues while aiming, then releasing spikes casts at the preview',async()=>{
  const {game,field,point,listeners,buttons,frame}=await controls(true);
  field.onpointerdown(point(1,65,550));
  field.onpointermove(point(1,104,550));
  buttons[2].onpointerdown(point(2,268,520));
  listeners.pointermove(point(2,310,520));
  const ring=frame();
  assert.ok(game.p.x>1050 && ring.x>game.p.x);
  assert.equal(game.zones.length,0);
  listeners.pointerup({...point(2,310,520),type:'pointerup'});
  assert.equal(frame(),null);
  const zone=game.zones.find(z=>z.type==='ice');
  assert.ok(Math.hypot(zone.x-ring.x,zone.y-ring.y)<0.001);
  assert.ok(game.p.vx>0);
});

test('cancelled drags spend no mana and a later tap selects the nearest opponent',async()=>{
  const {game,point,listeners,buttons,frame}=await controls(true);
  buttons[2].onpointerdown(point(2,268,520));
  listeners.pointercancel({...point(2,325,520),type:'pointercancel'});
  frame();
  assert.equal(game.p.mp,game.p.maxMp);
  assert.equal(game.zones.length,0);
  buttons[2].onpointerdown(point(3,268,520));
  listeners.pointerup({...point(3,268,520),type:'pointerup'});
  frame();
  const zone=game.zones.find(z=>z.type==='ice');
  assert.equal(zone.x,747);
  assert.equal(zone.y,625);
});
