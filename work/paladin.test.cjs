'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');

// Exercise the shipped data, including on a checkout without the source GLB.
const html=readFileSync(join(__dirname,'../outputs/Frostfall-HD.html'),'utf8');
const embedded=html.match(/^const paladinPack=(.+);$/m);
assert.ok(embedded,'Build Frostfall-HD.html with the paladin pack before testing');
const pack=JSON.parse(embedded[1]);
const {readHeroRig,readHeroMesh}=vm.runInNewContext(
  readFileSync(join(__dirname,'hero-model.js'),'utf8')+'\n({readHeroRig,readHeroMesh})',
  {atob,Blob,DecompressionStream,Response}
);
const identity=[1,0,0,0,1,0,0,0,1,0,0,0];

test('both paladin meshes fit their triangle budgets and skin upright from ground level',async()=>{
  const rig=await readHeroRig(pack);
  rig.sample('idle',0);
  rig.pose(identity);
  for(const [level,target] of [['low',9600],['high',22000]]){
    const {vertices,indices}=await readHeroMesh(pack[level]);
    assert.ok(Math.abs(indices.length/3-target)<=target*.05,level);
    assert.ok(indices.every(i=>i<vertices.length/40),level);
    const floats=new Float32Array(vertices.buffer,vertices.byteOffset,vertices.length/4);
    let bottom=Infinity,top=-Infinity;
    // Mirror the shader's world Y calculation to catch bad inverse binds and weights.
    for(let i=0;i<vertices.length;i+=40){
      const p=i/4;
      let y=0,total=0;
      for(let j=0;j<4;j++){
        const joint=vertices[i+32+j],weight=vertices[i+36+j];
        assert.ok(joint<pack.names.length);
        const k=joint*16+1,m=rig.skin;
        y+=weight/255*(m[k]*floats[p]+m[k+4]*floats[p+1]+m[k+8]*floats[p+2]+m[k+12]);
        total+=weight;
      }
      assert.equal(total,255);
      bottom=Math.min(bottom,y);
      top=Math.max(top,y);
    }
    assert.ok(Math.abs(bottom)<4&&top>130&&top<175,level);
  }
});

test('combat clips leave horizontal movement to the game and strike along the facing direction',async()=>{
  const {sample,pose,skin,bones,index}=await readHeroRig(pack);
  assert.equal(skin.length,52*16);
  for(const clip of ['idle','run','attack','slash','block','power','hurt']){
    for(const phase of [0,.45,1]){
      sample(clip,phase);
      pose(identity);
      assert.ok(skin.every(Number.isFinite),clip);
      assert.equal(bones[index.Hips+12],0);
      assert.equal(bones[index.Hips+14],0);
    }
  }
  sample('attack',.45);
  pose(identity);
  const hand=index.RightHand+12,reach=bones[hand+2];
  assert.ok(reach>50);
  pose([0,0,-1,0,1,0,1,0,0,120,0,-60]);
  assert.ok(Math.abs(bones[hand]-(120+reach))<.001);
});

test('running interpolates between keyframes and crossfades from idle without snapping',async()=>{
  const {sample,pose,bones,index,clips}=await readHeroRig(pack);
  function hips(clip,phase,weight=1){
    sample(clip,phase,weight);
    pose(identity);
    const k=index.Hips;
    return {height:bones[k+13],forward:bones.slice(k+8,k+11)};
  }
  const step=1/(clips.run.frames-1);
  const start=hips('run',0),next=hips('run',step);
  assert.ok(Math.abs(start.height-next.height)>.1);
  assert.ok(Math.abs(hips('run',step/2).height-(start.height+next.height)/2)<.001);
  const idle=hips('idle',0),mid=hips('run',0,.5);
  assert.ok(Math.abs(mid.height-(idle.height+start.height)/2)<.001);
  const distance=p=>Math.hypot(...p.forward.map((v,i)=>v-mid.forward[i]));
  assert.ok(distance(idle)>1&&Math.abs(distance(idle)-distance(start))<.001);
  assert.ok(Math.abs(Math.hypot(...mid.forward)-Math.hypot(...start.forward))<.001);
});

test('paladin attaches equipment, follows combat cues, and clears the skin when switching heroes',async()=>{
  const source=['geometry','actors','hero-model'].map(name=>readFileSync(join(__dirname,name+'.js'),'utf8')).join('\n');
  let uploaded=null,decoded=0;
  const {b,actors,createHeroModel}=vm.runInNewContext(source+'\n({b:new Geometry(),actors:createActors(),createHeroModel})',{
    atob,Blob,DecompressionStream,Response,AbortController,paladinPack:pack,matchMedia:()=>({matches:true}),
    Image:class {async decode(){decoded++}}
  });
  const model=createHeroModel({setHero:pose=>{uploaded=pose;return !!pose}},actors);
  const world=b.m;
  function draw(pose={}){
    b.length=0;
    model.begin();
    return model.draw(b,{time:1,dt:1/60,speed:0,walk:0,...pose},false,1,'paladin');
  }
  async function ready(lod){
    for(let i=0;i<200;i++){
      const out=draw();
      if(model.stats().lod===lod)return out;
      await new Promise(resolve=>setTimeout(resolve,5));
    }
    assert.fail('model did not load '+lod);
  }
  model.setQuality('lite');
  assert.equal(draw(),null);
  assert.equal(decoded,0);
  model.setQuality('auto');
  assert.equal(draw(),null);
  assert.equal(model.stats().state,'loading');
  const idle=await ready('low'),low=uploaded.mesh;
  assert.ok(idle.hand.every(Number.isFinite)&&idle.tip.every(Number.isFinite));
  for(const [pose,clip] of [
    [{speed:1,walk:23},'run'],[{dash:.8},'block'],
    [{attack:.21,skill:0},'attack'],[{attack:.21,skill:1},'power'],[{attack:.21,skill:2},'slash']
  ]){
    const out=draw(pose);
    assert.equal(model.stats().clip,clip);
    if(clip==='attack'||clip==='slash')assert.ok(out.tip[2]>120);
    assert.ok(b.length>0&&b.data.subarray(0,b.length).every(Number.isFinite));
    assert.equal(b.m,world);
    assert.equal(b.stack.length,0);
  }
  model.signal({type:'damage',target:'player'});draw();
  assert.equal(model.stats().clip,'hurt');
  model.signal({type:'ult'});draw();
  assert.equal(model.stats().clip,'power');
  model.reset();
  model.setQuality('high');await ready('high');
  assert.notEqual(uploaded.mesh,low);
  model.setQuality('auto');draw();
  assert.equal(uploaded.mesh,low);
  assert.equal(decoded,1);
  model.begin();
  assert.equal(uploaded,null);
  assert.equal(model.stats().triangles,0);
  const software=createHeroModel({},actors);
  assert.equal(software.draw(b,{},false,1,'paladin'),null);
  assert.equal(software.stats().state,'fallback');
});
