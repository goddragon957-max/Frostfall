'use strict';

// Inflate only the requested mesh and motions of a selected hero.
async function inflateHeroData(encoded) {
  const s=atob(encoded), bytes=new Uint8Array(s.length);
  for(let i=0;i<s.length;i++)bytes[i]=s.charCodeAt(i);
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
  return new Response(stream).arrayBuffer();
}

async function readHeroMesh(encoded) {
  const buffer=await inflateHeroData(encoded);
  const [count,length]=new Uint32Array(buffer,0,2);
  if(!count||count>65535||!length||length%3||8+40*count+2*length!==buffer.byteLength)
    throw Error('Invalid paladin mesh');
  return {vertices:new Uint8Array(buffer,8,count*40),indices:new Uint16Array(buffer,8+count*40,length)};
}

async function readHeroRig(pack) {
  const joints=pack.names.length, stride=joints*4+3;
  const inverse=new Float32Array(await inflateHeroData(pack.inverse));
  const clips={};
  await Promise.all(Object.entries(pack.clips).map(async ([name,entry])=>{
    const data=new Int16Array(await inflateHeroData(entry.data));
    if(data.length!==stride*entry.frames)throw Error('Invalid animation: '+name);
    clips[name]={...entry,data};
  }));
  const local=new Float32Array(stride), extra=new Float32Array(stride);
  const bones=new Float32Array(joints*16),skin=new Float32Array(joints*16);
  const transform=new Float32Array(16),root=new Float32Array(16);
  const index=Object.fromEntries(pack.names.map((name,i)=>[name,i*16]));

  // Normalized shortest-path quaternion interpolation, for frames and crossfades.
  function blend(out,a,i,b,j,t){
    for(let k=0;k<3;k++)out[k]=a[i+k]*(1-t)+b[j+k]*t;
    for(let k=3;k<stride;k+=4){
      const l=i+k,r=j+k;
      const u=a[l]*b[r]+a[l+1]*b[r+1]+a[l+2]*b[r+2]+a[l+3]*b[r+3]<0?-t:t;
      const x=a[l]*(1-t)+b[r]*u, y=a[l+1]*(1-t)+b[r+1]*u;
      const z=a[l+2]*(1-t)+b[r+2]*u, w=a[l+3]*(1-t)+b[r+3]*u;
      const f=1/Math.sqrt(x*x+y*y+z*z+w*w);
      out[k]=x*f;out[k+1]=y*f;out[k+2]=z*f;out[k+3]=w*f;
    }
  }
  function sample(name,phase,weight=1){
    const clip=clips[name], last=clip.frames-1;
    const frame=Math.min(1,Math.max(0,phase))*last, i=Math.floor(frame);
    const target=weight<1?extra:local;
    blend(target,clip.data,i*stride,clip.data,Math.min(i+1,last)*stride,frame-i);
    if(weight<1)blend(local,local,0,extra,0,weight);
  }
  // Column-major affine matrix product. No per-joint allocation on the frame path.
  function product(out,k,a,i,b,j){
    for(let col=0;col<16;col+=4){
      const x=b[j+col],y=b[j+col+1],z=b[j+col+2];
      for(let r=0;r<3;r++)out[k+col+r]=a[i+r]*x+a[i+4+r]*y+a[i+8+r]*z+(col===12?a[i+12+r]:0);
    }
    out[k+15]=1;
  }
  function pose(m){
    const unit=92;
    for(let i=0;i<12;i++)root[Math.floor(i/3)*4+i%3]=m[i]*(i<9?unit:1);
    for(let i=0;i<joints;i++){
      const k=i*16,q=i*4+3,p=pack.parent[i];
      const x=local[q],y=local[q+1],z=local[q+2],w=local[q+3],v=transform;
      v[0]=1-2*(y*y+z*z);v[1]=2*(x*y+w*z);v[2]=2*(x*z-w*y);
      v[4]=2*(x*y-w*z);v[5]=1-2*(x*x+z*z);v[6]=2*(y*z+w*x);
      v[8]=2*(x*z+w*y);v[9]=2*(y*z-w*x);v[10]=1-2*(x*x+y*y);
      for(let r=0;r<3;r++)v[12+r]=i?pack.offsets[i*3+r]:local[r]/8192;
      product(bones,k,p<0?root:bones,p<0?0:p*16,v,0);
      product(skin,k,bones,k,inverse,k);
    }
  }
  return {sample,pose,bones,skin,index,clips};
}

// Sword and shield share the character's animated wrist frames. Their fixtures
// are in game units, whereas the source skeleton uses metres.
function paladinGear(b,rig,greatsword,rest){
  const {bones,index}=rig,world=b.m,out={};
  function wrist(joint,right,up,front,scale){
    const m=[];
    for(const axis of [right,up,front]){
      const i=joint+(Math.abs(axis)-1)*4,k=scale*Math.sign(axis)/92;
      m.push(bones[i]*k,bones[i+1]*k,bones[i+2]*k);
    }
    m.push(bones[joint+12],bones[joint+13],bones[joint+14]);
    b.m=m;
  }
  wrist(index.RightHand,3,1,2,.9);
  b.push(1,0,7,.32*rest,0,.14*rest);
  out.hand=b.point(0,0,0);
  greatsword(b,out);
  b.pop();
  wrist(index.LeftHand,-2,-1,-3,1);
  b.push(3,-2,9);
  const rim=[[0,29,1],[-22,21,0],[-19,-5,0],[-12,-19,0],[0,-31,1],[12,-19,0],[19,-5,0],[22,21,0]];
  const hub=[0,4,6],gold=0xe5b860;
  for(let i=0;i<rim.length;i++){
    const a=rim[i],c=rim[(i+1)%rim.length];
    b.tri(a,c,hub,i%2?0x233e61:0x193150,1);
    b.rod(a,c,1.5,1.5,gold,1);
    b.rod(a,hub,.5,.7,0x9f803c,1);
  }
  for(const side of [-1,1]){
    b.rod(hub,[side*16,9,3],2.5,.6,0xffdf85,1);
    b.rod(hub,[0,side>0?23:-21,4],2.6,.5,0xffe58b,1);
  }
  b.gem(0,4,7,5,8,3,gold,1);
  b.gem(0,4,10,3,5,2,0xffedb9,2);
  b.pop();
  b.m=world;
  return out;
}

// PWA downloads are cached independently of service worker activation. This also
// covers the very first selection on an installation that starts out online.
async function fetchHeroPack(source,signal){
  if(typeof source!=='string')return source;
  const cache=typeof caches==='undefined'?null:await caches.open('frostfall-heroes-v1').catch(()=>null);
  const hit=await cache?.match(source).catch(()=>null);
  const response=hit||await fetch(source,{signal});
  if(!response.ok)throw Error('Hero request failed '+response.status);
  const copy=!hit&&cache?response.clone():null;
  const stream=response.body.pipeThrough(new DecompressionStream('deflate'));
  const pack=await new Response(stream).json();
  if(copy)cache.put(source,copy).catch(()=>{});
  return pack;
}

// Normalized contact frame in each source action. The game owns attack timing.
const contactPhase={
  sword_and_shield_attack:.46,sword_and_shield_slash:.445,double_dagger_stab:.45,
  heavy_weapon_swing:.51,great_sword_slash:.51,great_sword_spin_attack:.62,great_sword_attack:.78,
  sword_inward_slash:.57,thrust_slash:.28,fireball:.68,magic_2h_slam:.59,
  magic_1h_forward:.43,magic_1h_sweep:.3,magic_2h_beam:.34,casting_spell:.75,
  shooting_arrow:.79,bow_overdraw:.76,drawing_gun:.8,combo_punch:.39,jab_cross:.34
};
function createHeroModel(renderer,actors){
  // The selected character and the previous one can share the GPU programs.
  // Release old VAOs and abort stale requests when browsing many hero cards.
  const recent=new Map();
  const compact=matchMedia('(pointer: coarse), (max-width: 900px)');
  let quality='auto',hurt=0,ult=0;
  let id='',state='idle',lod='classic',clip='',triangles=0;
  function discard(key){
    const entry=recent.get(key);
    if(!entry)return;
    entry.controller.abort();
    for(const mesh of Object.values(entry.meshes))renderer.releaseHeroMesh?.(mesh);
    recent.delete(key);
  }
  function getEntry(key){
    let entry=recent.get(key);
    if(entry){
      if(recent.size>1&&recent.keys().next().value===key){
        recent.delete(key);recent.set(key,entry);
      }
      return entry;
    }
    if(recent.size>=2)discard(recent.keys().next().value);
    const source=key==='paladin'?paladinPack:heroPacks[key];
    const controller=new AbortController();
    entry={meshes:{},loading:{},controller,pack:fetchHeroPack(source,controller.signal)};
    recent.set(key,entry);
    return entry;
  }
  async function prepare(pack){
    const texture=new Image();
    texture.src=pack.texture;
    const [rig]=await Promise.all([readHeroRig(pack),texture.decode()]);
    return {texture,rig};
  }
  async function request(entry,level){
    entry.loading[level]=true;
    try{
      const pack=await entry.pack;
      if(entry.controller.signal.aborted)return;
      entry.assets??=prepare(pack);
      const [data,mesh]=await Promise.all([entry.assets,readHeroMesh(pack[level])]);
      entry.data=data;
      entry.meshes[level]=mesh;
    }catch(error){
      if(entry.controller.signal.aborted)return;
      entry.failed=true;
      console.warn('Hero unavailable, using the standard rig.',error);
    }
  }
  function reset(){
    hurt=ult=0;
    if(recent.get(id)?.failed)discard(id);
  }
  function signal(e){
    if(e.type==='damage'&&e.target==='player')hurt=.24;
    if(e.type==='ult')ult=.82;
  }
  function begin(){
    renderer.setHero?.(null);
    state='idle';lod='classic';clip='';triangles=0;id='';
  }
  function draw(b,s,showcase,detail,hero){
    id=hero;
    if(quality==='lite'){state='lite';return null}
    if(!renderer.setHero||typeof DecompressionStream==='undefined'){state='fallback';return null}
    const entry=getEntry(id);
    if(entry.failed){state='fallback';return null}
    const wide=showcase&&detail===1&&!compact.matches;
    const level=quality==='high'||wide?'high':'low';
    if(!entry.loading[level])request(entry,level);
    const active=entry.meshes[level]?level:level==='high'?'low':'high';
    const mesh=entry.meshes[active];
    if(!mesh){state='loading';return null}
    const {rig,texture}=entry.data;
    clip='idle';
    const idle=rig.clips.idle;
    let phase=(s.time/idle.seconds)%1;
    if(idle.id==='bow_overdraw')phase=.47-.43*Math.cos(phase*Math.PI*2);
    if(idle.id==='magic_idle')phase=.38-.31*Math.cos(phase*Math.PI*2);
    rig.sample(clip,phase);
    if(s.speed>.001){
      rig.sample('run',(s.walk/136)%1,s.speed);
      if(s.speed>.5)clip='run';
    }
    let rest=1-s.speed;
    function action(name,t,weight){
      clip=name;
      const blend=Math.min(1,Math.max(0,weight));
      rest*=1-blend;
      rig.sample(name,t,blend);
    }
    if(s.dash>0)action('block',.3+.4*(1-s.dash),Math.min(1,s.dash*5));
    else if(ult>0){
      const t=1-ult/.82;
      action(rig.clips.ult?'ult':'power',t,Math.sin(Math.PI*t)*2);
    }else if(s.attack>0){
      const name=s.skill===2?'slash':s.skill===1?'power':'attack';
      const t=s.attack,contact=contactPhase[rig.clips[name].id]??.45;
      const phase=t<.21?contact-(.21-t)*.58:contact+(t-.21)*Math.min(.47,(1-contact)/.79);
      action(name,phase,Math.min(t*9,(1-t)*4));
    }else if(hurt>0){
      const t=1-hurt/.24;
      action('hurt',t,.7*Math.sin(Math.PI*t));
    }
    hurt=Math.max(0,hurt-s.dt);ult=Math.max(0,ult-s.dt);
    rig.pose(b.m);
    if(!renderer.setHero({mesh,texture,skin:rig.skin,tint:b.tint})){
      entry.failed=true;state='fallback';clip='';return null;
    }
    state='ready';lod=active;triangles=mesh.indices.length/3;
    return id==='paladin'?paladinGear(b,rig,actors.greatsword,rest):heroGear(b,rig,actors,id,s);
  }
  function setQuality(value){
    quality=value;reset();
    if(value==='lite')for(const key of recent.keys())discard(key);
  }
  return {draw,begin,signal,reset,setQuality,stats:()=>({id,quality,state,lod,clip,triangles})};
}
