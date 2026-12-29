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
  let now = 0, nextFrame, game, preview;
  function element() {
    return {
      children: [], style: { setProperty() {} }, classList: { remove() {}, add() {}, toggle() {} },
      setAttribute() {}, setPointerCapture() {}, querySelector: element, addEventListener() {},
      getElementsByTagName: () => [element(),element(),element()],
      append(child) { this.children.push(child); }
    };
  }
  const dictionary = id => nodes[id] ??= element();
  const view = {
    rotate() {}, signal() {}, pick: () => null, input: (mx,my) => ({mx,my}),
    toWorld: (x,y) => ({x,y}), dragTarget: (p,dx,dy) => ({x:p.x+dx*5,y:p.y+dy*5}),
    draw(g,dt,hover,dest,ring) { preview = ring; }
  };
  const context = vm.createContext({
    resources:{}, Image:class { async decode() {} }, Audio:class { pause() {} },
    localStorage:{getItem:()=> 'true'}, innerWidth:390, matchMedia:()=>({matches:touch,addEventListener(){}}),
    document:{documentElement:element(),getElementById:dictionary,querySelector:element,createElement:element,addEventListener(){}},
    window:{addEventListener(name,fn){listeners[name]=fn}},
    requestAnimationFrame(fn){nextFrame=fn},setInterval(){},performance:{now:()=>now},
    createView:()=>view, createGame:()=>game=vm.runInNewContext(source('combat')+';createGame()')
  });
  await vm.runInContext(source('app')+'\n',context);
  const point = (pointerId,clientX,clientY) => ({
    button:0,pointerId,clientX,clientY,pointerType:touch?'touch':'mouse',preventDefault(){}
  });
  const frame = () => { now+=16; nextFrame(); return preview; };
  return {game, listeners, field:nodes.field, buttons:nodes.skills.children, point, frame};
}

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
