'use strict';

// The game embeds the two indexed meshes and selected motion tracks. Inflate them
// only after a player selects the paladin, never during another hero's startup.
async function inflatePaladin(encoded) {
  const s=atob(encoded), bytes=new Uint8Array(s.length);
  for(let i=0;i<s.length;i++)bytes[i]=s.charCodeAt(i);
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
  return new Response(stream).arrayBuffer();
}

async function readPaladinMesh(encoded) {
  const buffer=await inflatePaladin(encoded);
  const [count,length]=new Uint32Array(buffer,0,2);
  if(!count||count>65535||!length||length%3||8+40*count+2*length!==buffer.byteLength)
    throw Error('Invalid paladin mesh');
  return {vertices:new Uint8Array(buffer,8,count*40),indices:new Uint16Array(buffer,8+count*40,length)};
}

async function readPaladinRig(pack) {
  const joints=pack.names.length, stride=joints*4+3;
  const inverse=new Float32Array(await inflatePaladin(pack.inverse));
  const clips={};
  await Promise.all(Object.entries(pack.clips).map(async ([name,entry])=>{
    const data=new Int16Array(await inflatePaladin(entry.data));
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

function createPaladin(renderer,actors){
  const loaded={},loading={};
  let quality='auto',assets,failed=false,hurt=0,ult=0;
  const compact=matchMedia('(pointer: coarse), (max-width: 900px)');
  let state='idle',lod='classic',clip='',triangles=0;
  async function prepare(){
    const texture=new Image();
    texture.src=paladinPack.texture;
    const [rig]=await Promise.all([readPaladinRig(paladinPack),texture.decode()]);
    return {texture,rig};
  }
  function request(level){
    if(loading[level])return;
    assets??=prepare();
    loading[level]=Promise.all([assets,readPaladinMesh(paladinPack[level])]).then(([data,mesh])=>{
      loaded[level]={...data,mesh};
    }).catch(error=>{
      failed=true;
      console.warn('Paladin assets unavailable, using the standard rig.',error);
    });
  }
  function reset(){hurt=ult=0}
  function signal(e){
    if(e.type==='damage'&&e.target==='player')hurt=.24;
    if(e.type==='ult')ult=.82;
  }
  function begin(){
    renderer.setPaladin?.(null);
    state='idle';lod='classic';clip='';triangles=0;
  }
  function draw(b,s,showcase,detail){
    if(quality==='lite'){state='lite';return null}
    if(failed||!renderer.setPaladin){state='fallback';return null}
    const wide=showcase&&detail===1&&!compact.matches;
    const level=quality==='high'||(quality==='auto'&&wide)?'high':'low';
    if(!loaded[level])request(level);
    const active=loaded[level]?level:level==='high'?'low':'high';
    if(!loaded[active]){state='loading';return null}
    const {rig,mesh,texture}=loaded[active];
    clip='idle';
    rig.sample(clip,(s.time/rig.clips.idle.seconds)%1);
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
    if(s.dash>0)action('block',.5,Math.min(1,s.dash*5));
    else if(ult>0){
      const t=1-ult/.82;
      action('power',t,Math.sin(Math.PI*t)*2);
    }else if(s.attack>0){
      // Map the contact pose to the engine's existing 21% hit and trail cue.
      const t=s.attack,contact=s.skill===2?.445:.46;
      const phase=t<.21?contact-(.21-t)*.58:contact+(t-.21)*.47;
      action(s.skill===2?'slash':s.skill===1?'power':'attack',phase,Math.min(t*9,(1-t)*4));
    }else if(hurt>0){
      const t=1-hurt/.24;
      action('hurt',t,.7*Math.sin(Math.PI*t));
    }
    hurt=Math.max(0,hurt-s.dt);ult=Math.max(0,ult-s.dt);
    rig.pose(b.m);
    if(!renderer.setPaladin({mesh,texture,skin:rig.skin,tint:b.tint})){
      failed=true;state='fallback';clip='';return null;
    }
    state='ready';lod=active;triangles=mesh.indices.length/3;
    return paladinGear(b,rig,actors.greatsword,rest);
  }
  function setQuality(value){quality=value;reset()}
  return {draw,begin,signal,reset,setQuality,stats:()=>({quality,state,lod,clip,triangles})};
}
