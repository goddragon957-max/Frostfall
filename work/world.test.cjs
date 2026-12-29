'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');

const code=['geometry','combat','abbey'].map(n=>readFileSync(join(__dirname,n+'.js'),'utf8')).join('\n');
const {V3,Geometry,buildAbbey,createGame}=runInNewContext(code+'\n;({V3,Geometry,buildAbbey,createGame})');
const at=[1050,40,700/.74];
function camera(yaw,tilt,distance,aspect){
  const horizontal=distance*Math.cos(tilt);
  const eye=V3.add(at,[horizontal*Math.sin(yaw),distance*Math.sin(tilt),horizontal*Math.cos(yaw)]);
  return V3.camera(eye,at,aspect,Math.max(2.36,Math.min(5.35,aspect*2.56)));
}
test('Aiming rays return the same ground point after orbit, tilt and zoom',()=>{
  for(const [w,h] of [[320,640],[1024,768],[1440,810],[2350,900]]){
    for(const yaw of [-2.9,-.24,0,1.8,Math.PI])for(const tilt of [.36,.69,1.28])for(const distance of [690,1930,2700]){
      const cam=camera(yaw,tilt,distance,w/h);
      for(const [x,y] of [[1050,700],[1105,680],[997,725]]){
        const [sx,sy,scale]=V3.project(cam,x,0,y/.74,w,h);
        assert.ok(scale>0);
        const aim=V3.ground(cam,sx,sy,w,h);
        assert.ok(Math.hypot(aim.x-x,aim.y-y)<.002);
      }
    }
  }
});
test('Objects at equal ground coordinates retain depth and perspective',()=>{
  const cam=camera(0,.69,1930,16/9);
  const foot=V3.project(cam,1050,0,at[2],1280,720);
  const head=V3.project(cam,1050,120,at[2],1280,720);
  const behind=V3.project(cam,1050,0,at[2]-400,1280,720);
  assert.ok(head[1]<foot[1]&&head[2]>foot[2]);
  assert.ok(behind[2]<foot[2]&&behind[1]<foot[1]);
  assert.ok(Math.abs(foot[0]-640)<.001);
});
test('Abbey geometry is finite and all lamp positions use world coordinates',()=>{
  const world=new Geometry(20);
  const lamps=buildAbbey(world,createGame().boundary);
  assert.equal(world.stack.length,0);
  assert.equal(world.length%30,0);
  assert.ok(world.length>30000);
  assert.ok(world.data.subarray(0,world.length).every(Number.isFinite));
  assert.ok(lamps.length>0);
  assert.ok(lamps.every(p=>p.length===3&&p.every(Number.isFinite)&&p[1]>0));
  assert.equal(new Set(lamps.map(p=>p.join(','))).size,lamps.length);
});
for(const realm of ['grove','forge']){
  test(realm+' has a lit, finite landscape within the mobile scenery budget',()=>{
    const g=createGame({realm,mapSize:'grand'}), world=new Geometry(20);
    const lamps=buildAbbey(world,g.boundary,realm);
    assert.equal(world.stack.length,0);
    assert.ok(world.data.subarray(0,world.length).every(Number.isFinite));
    assert.ok(world.triangles>10000&&world.triangles<85000);
    assert.equal(lamps.filter(([x,,z])=>Math.hypot(x-at[0],z-at[2])<700).length,4);
    assert.ok(lamps.every(p=>p.length===3&&p.every(Number.isFinite)&&p[1]>0));
    assert.equal(new Set(lamps.map(p=>p.join(','))).size,lamps.length);
    const accent=realm==='grove'?0x2ccdc5:0xf84211;
    let glow=0;
    for(let i=0;i<world.length;i+=10){
      const rgb=(Math.round(world.data[i+6]*255)<<16)|(Math.round(world.data[i+7]*255)<<8)|Math.round(world.data[i+8]*255);
      if(world.data[i+9]===2&&rgb===accent)glow++;
    }
    assert.ok(glow>100,'missing realm lighting');
  });
  test(realm+' keeps seals, springs and eruption circles free of static props',()=>{
    const g=createGame({mode:'classic',realm,mapSize:'grand'}), world=new Geometry(20);
    buildAbbey(world,g.boundary,realm);
    assert.ok(g.sites.length&&g.seals.length);
    for(const point of [...g.sites,...g.seals]){
      const radius=point.r||100;
      let nearest=Infinity;
      for(let i=0;i<world.length;i+=10){
        const dx=world.data[i]-point.x,dz=world.data[i+2]-point.y/.74;
        nearest=Math.min(nearest,dx*dx+dz*dz);
      }
      assert.ok(nearest>radius**2,'prop crossing at '+point.x+','+point.y+' (clearance '+Math.sqrt(nearest)+')');
    }
  });
}
