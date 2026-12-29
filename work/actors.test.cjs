'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const script=['geometry','actors'].map(file=>fs.readFileSync(path.join(__dirname,file+'.js'),'utf8')).join('\n');
const [b,actors]=Function(script+';return [new Geometry(),createActors()]')();

function pose(type,changes={},frozen=0,heroClass='frost'){
  b.length=0;
  const state={time:0,walk:0,speed:0,yaw:0,moveYaw:0,attack:0,skill:0,hurt:0,death:0,dash:0,seed:1,...changes};
  const markers=actors.draw(b,{type,frozen,heroClass},state);
  const data=b.data.subarray(0,b.length);
  assert.equal(b.stack.length,0);
  assert.ok(data.length>0&&data.length%30===0);
  assert.ok(data.every(Number.isFinite));
  assert.equal(markers.feet.length,type==='mage'?0:2);
  assert.ok([markers.tip,markers.hand,...markers.feet].every(xyz=>xyz.length===3&&xyz.every(Number.isFinite)));
  let height=-Infinity;
  for(let i=1;i<data.length;i+=10)height=Math.max(height,data[i]);
  return {...markers,height};
}

test('four physical rigs remain finite at extremes of movement and strike',()=>{
  for(const type of [undefined,'guard','mage','boss']){
    const upright=pose(type);
    assert.ok(upright.height>(type==='boss'?185:98));
    for(const yaw of [0,1.5,3,-1.8]){
      pose(type,{time:.3,walk:92,speed:1,yaw,attack:.56,hurt:.7});
      pose(type,{time:2.4,walk:55,speed:.72,yaw,dash:.5});
    }
    pose(type,{attack:.75,speed:1},1);
    assert.ok(pose(type,{death:1}).height<upright.height*.75);
  }
});

test('a grounded boot stays planted until lift-off and alternates with the other boot',()=>{
  const start=pose(undefined,{speed:1,walk:0});
  const planted=pose(undefined,{speed:1,walk:32});
  const swapped=pose(undefined,{speed:1,walk:68});
  assert.ok(Math.abs(planted.feet[0][2]+32-start.feet[0][2])<.01);
  assert.ok(planted.feet[0][1]<2&&planted.feet[1][1]>10);
  assert.ok(swapped.feet[1][1]<2&&swapped.feet[0][1]>5);
});

test('the frost staff thrusts on release, rises for nova and lowers for spikes',()=>{
  const wind=pose(undefined,{attack:.12});
  const cast=pose(undefined,{attack:.21});
  const nova=pose(undefined,{attack:.21,skill:1});
  const spikes=pose(undefined,{attack:.21,skill:2});
  assert.ok(cast.tip[2]>wind.tip[2]+40);
  assert.ok(nova.tip[1]>cast.tip[1]+40);
  assert.ok(spikes.tip[1]<cast.tip[1]-20);
});

test('twenty heroes have distinct geometry and moving weapon sockets in each skill pose',t=>{
  const ids=['frost','paladin','assassin','pyro','wraith','valkyrie',
    'ranger','stormcaller','reaper','berserker','tide','geomancer','alchemist',
    'sentinel','bard','monk','druid','chronist','gunslinger','oracle'];
  const silhouettes=new Set();
  let peak=0;
  for(const id of ids){
    const idle=pose(undefined,{},0,id);
    assert.ok(idle.height>110&&idle.height<215,id+' height');
    peak=Math.max(peak,b.triangles);
    // Compare positions alone. Recolouring another character must not pass.
    let trace=0;
    for(let i=0;i<b.length;i+=10)trace+=b.data[i]*7+b.data[i+1]*11+b.data[i+2]*13;
    const key=b.triangles+'@'+Math.round(trace);
    assert.ok(!silhouettes.has(key),id+' duplicates an existing rig');
    silhouettes.add(key);
    for(const skill of [0,1,2]){
      const strike=pose(undefined,{time:.7,attack:.21,skill},0,id);
      assert.ok(Math.hypot(...idle.tip.map((v,i)=>v-strike.tip[i]))>4,id+' skill '+skill);
    }
    pose(undefined,{walk:55,time:1.9,speed:.95,attack:.11,hurt:.2,yaw:1.4,dash:.45},0,id);
    pose(undefined,{death:1},0,id);
  }
  t.diagnostic('Peak single-hero idle geometry uses '+peak+' triangles.');
});

test('the warden and all fifteen guards remain inside the active mesh budget',t=>{
  const materials=new Set(),guardVariants=new Set();
  let triangles=0;
  for(let id=0;id<=15;id++){
    const type=id===0?undefined:(id-1)%5<3?'guard':'mage';
    pose(type,{seed:id});
    triangles+=b.length/30;
    if(type==='guard')guardVariants.add(b.length);
    for(let i=9;i<b.length;i+=10)materials.add(b.data[i]);
  }
  assert.equal(guardVariants.size,3);
  for(const mat of [0,1,2,5,6,9,10,11,12,13,14,15])assert.ok(materials.has(mat));
  assert.ok(triangles<75000);
  t.diagnostic('Initial character geometry uses '+triangles+' triangles.');
});
