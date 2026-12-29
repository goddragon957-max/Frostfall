'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');
const {deflateSync}=require('node:zlib');
const sources=require('./hero-sources.json');
const motions=require('./hero-clips.cjs');

// Exercise the actual offline game so these checks also run on a fresh checkout.
const read=file=>readFileSync(join(__dirname,file),'utf8');
const ids=Array.from(runInNewContext(read('combat.js')+'\ncreateGame.CLASS_IDS')).filter(id=>id!=='paladin');
const embedded=read('../outputs/Frostfall-HD.html').match(/^const heroPacks=(.+);$/m);
assert.ok(embedded,'Build the offline game with the complete hero roster before testing');
const packs=JSON.parse(embedded[1]);
const source=['geometry','actors','hero-model','hero-gear'].map(name=>read(name+'.js')).join('\n');
const {readHeroRig,readHeroMesh,heroGear,b,actors}=runInNewContext(
  source+'\n({readHeroRig,readHeroMesh,heroGear,b:new Geometry(),actors:createActors()})',
  {atob,Blob,DecompressionStream,Response}
);

test('the offline game supplies a distinct model for every class beyond the paladin',()=>{
  assert.equal(ids.length,22);
  assert.deepEqual(Object.keys(packs).sort(),[...ids].sort());
  const heroes=Object.values(packs);
  assert.ok(heroes.every(p=>typeof p.source==='string'&&/^[a-z0-9-]+$/.test(p.source)));
  assert.ok(heroes.every(p=>p.texture?.startsWith('data:image/webp;base64,')));
  for(const key of ['source','texture','low','high']){
    assert.equal(new Set(heroes.map(p=>p[key])).size,ids.length,key);
  }
});

test('the web loader isolates failed requests, releases old heroes and reuses cached downloads',async()=>{
  const requests=[],released=[],storage=new Map();
  const cache={
    match:async key=>storage.get(key)?.clone(),
    put:async (key,response)=>storage.set(key,response)
  };
  const {createHeroModel}=runInNewContext(source+'\n({createHeroModel})',{
    atob,Blob,DecompressionStream,Response,AbortController,matchMedia:()=>({matches:true}),
    Image:class {async decode(){}},caches:{open:async()=>cache},
    heroPacks:Object.fromEntries(ids.map(id=>[id,id])),
    console:{warn(){}},
    fetch:async (id,{signal})=>{
      requests.push(id);
      if(id==='assassin')return new Response(null,{status:404});
      if(id==='tide')return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason)));
      return new Response(deflateSync(JSON.stringify(packs[id]),{level:1}));
    }
  });
  const model=createHeroModel({setHero:()=>true,releaseHeroMesh:m=>released.push(m)},actors);
  const draw=id=>{
    b.length=0;
    model.begin();
    model.draw(b,{time:1,dt:.016,speed:0,attack:0},true,1,id);
    return model.stats();
  };
  async function select(id,expected='ready'){
    model.reset();
    for(let i=0;i<200;i++){
      const stats=draw(id);
      if(stats.state!=='loading'){
        assert.equal(stats.state,expected,id);
        assert.equal(stats.id,id);
        return stats;
      }
      await new Promise(resolve=>setTimeout(resolve,5));
    }
    assert.fail('Timeout while loading '+id);
  }
  model.setQuality('lite');
  await select('frost','lite');
  assert.equal(requests.length,0);
  model.setQuality('auto');
  const first=await select('frost');
  assert.equal(first.lod,'low');
  await select('assassin','fallback');
  assert.equal(draw('tide').state,'loading');
  await select('pyro');
  await select('monk');
  assert.equal(released.length,1);
  assert.equal(released[0].indices.length/3,first.triangles);
  model.setQuality('high');
  assert.equal((await select('frost')).lod,'high');
  assert.deepEqual(requests,['frost','assassin','tide','pyro','monk']);
  model.setQuality('lite');
  assert.equal(released.length,4);
});

async function checkMesh(pack,rig,level,limit){
  const {vertices,indices}=await readHeroMesh(pack[level]);
  assert.ok(indices.length>0&&indices.length/3<limit,level+' triangle budget');
  assert.ok(indices.every(i=>i<vertices.length/40),level+' index range');
  const data=new Float32Array(vertices.buffer,vertices.byteOffset,vertices.length/4);
  const m=rig.skin;
  let bottom=Infinity,top=-Infinity;
  // Measure the skinned mesh, including boots and headgear, in game units.
  for(let i=0;i<vertices.length;i+=40){
    const p=i/4;
    const normal=Math.hypot(data[p+3],data[p+4],data[p+5]);
    assert.ok(Math.abs(normal-1)<.01,level+' normal');
    assert.ok(data[p+6]>=0&&data[p+6]<=1&&data[p+7]>=0&&data[p+7]<=1,level+' UV');
    let y=0,total=0;
    for(let j=0;j<4;j++){
      const joint=vertices[i+32+j],weight=vertices[i+36+j];
      assert.ok(joint<pack.names.length);
      const k=16*joint+1;
      y+=weight/255*(m[k]*data[p]+m[k+4]*data[p+1]+m[k+8]*data[p+2]+m[k+12]);
      total+=weight;
    }
    assert.equal(total,255);
    bottom=Math.min(bottom,y);
    top=Math.max(top,y);
  }
  assert.ok(Math.abs(bottom)<8&&top>115&&top<195,level+' vertical range '+bottom+' to '+top);
  return top-bottom;
}

function checkGear(id,rig,clip){
  const skill=['attack','power','slash'].indexOf(clip);
  const pose={time:1,walk:42,speed:clip==='run'?1:0,skill,attack:skill<0?0:.21,dash:clip==='block'?1:0};
  b.length=0;
  const world=b.m,depth=b.stack.length;
  const {hand,tip}=heroGear(b,rig,actors,id,pose);
  assert.equal(b.m,world);
  assert.equal(b.stack.length,depth);
  assert.ok(b.length>0&&b.length%30===0&&b.data.subarray(0,b.length).every(Number.isFinite),clip+' gear');
  assert.ok([hand,tip].every(v=>v.length===3&&v.every(Number.isFinite)));
  const distance=(a,c)=>Math.hypot(a[0]-c[0],a[1]-c[1],a[2]-c[2]);
  const wrist=k=>rig.bones.subarray(k+12,k+15);
  assert.ok([rig.index.LeftHand,rig.index.RightHand].some(k=>distance(hand,wrist(k))<20),clip+' grip');
  const reach=distance(hand,tip);
  assert.ok(reach>1&&reach<155,clip+' reach '+reach);
}

for(const id of ids)test(id+' fits both mesh budgets and keeps equipment attached through all eight clips',async()=>{
  const pack=packs[id];
  assert.equal(pack.source,sources[id].source);
  const rig=await readHeroRig(pack);
  assert.equal(rig.skin.length,52*16);
  rig.sample('idle',0);
  rig.pose(b.m);
  const low=await checkMesh(pack,rig,'low',8000);
  const high=await checkMesh(pack,rig,'high',18000);
  assert.ok(Math.abs(low-high)<5,'detail change altered hero height');
  b.push(1050,0,790,0,1.2);
  try{
    for(const clip of ['idle','run','attack','slash','block','power','hurt','ult']){
      const track=rig.clips[clip];
      assert.ok(track?.frames>1&&track.seconds>0,clip+' timing');
      assert.equal(track.id,motions[id][clip]);
      let start;
      for(const phase of [0,.5,1]){
        rig.sample(clip,phase);
        rig.pose(b.m);
        assert.ok(rig.skin.every(Number.isFinite),clip+' palette');
        if(phase===0)start=rig.bones.slice();
        if(phase===.5){
          assert.ok(rig.bones.some((v,i)=>Math.abs(v-start[i])>.001),clip+' motion');
          checkGear(id,rig,clip);
        }
      }
    }
  }finally{b.pop()}
});
