'use strict';
function createView(canvas,radar,art,play){
  const renderer=createRenderer(canvas,art);
  const overlay=/** @type {HTMLCanvasElement} */(document.getElementById('fx')),c=overlay.getContext('2d'),m=radar.getContext('2d');
  let staticMesh=new Geometry(),worldKey='';
  const b=new Geometry(),rig=createActors();
  const heroModel=createHeroModel(renderer,rig);
  // Show long weapons in profile so the bowstring and blade clear the face.
  const restingYaw={ranger:.9,stormranger:.9,wraith:-.53,berserker:-.56,geomancer:-.53,
    gunslinger:-.48,reaper:.32,valkyrie:-.25,assassin:.18,monk:-.35};
  const {sin,cos,PI,abs,min,max,hypot,exp,atan2}=Math,TAU=2*PI,iso=.74;
  const clamp=(v,a=0,d=1)=>max(a,min(d,v)),mix=(a,k,f)=>a+(k-a)*f;
  const angle=(a,d,f)=>a+atan2(sin(d-a),cos(d-a))*f;
  const poses=new Map(),hits=new Map(),lastSparks=new Map();
  let w,h,dpr,cam,embers,clock=0,shake=0,flash=0,impact=0,red=0;
  let feet=[],effects=[],particles=[],glows=[],labels=[],streaks=[],lights=[],pointers=[];
  const focus=[1050,40,700/iso];
  const home={yaw:-.265,tilt:.665,zoom:1.055};
  let orbit={...home},goal={...home},showcase=false;
  const rain=Array.from({length:350},()=>[Math.random(),Math.random(),Math.random()]);
  let frameMs=16.6,quality=1,lowFrames=0,highFrames=0,lastDrawTime=0,lastTriangles=0,lastEnemyCount=0,lastGemCount=0;
  let currentSurvivors=false,heroHpRatio=1,heroHpVisible=false,heroScreenPos=null;
  let currentRealm='abbey',currentTimeStop=0,currentCombo=0,weatherClock=0;
  const isBossType=t=>t==='boss'||t==='lich'||t==='overlord';
  const project=(x,y,z)=>V3.project(cam,x,y,z,w,h);

  const CLASS_PAL={
    frost:{hex:'#50cfff',col:0x6ae6ff,col2:0x389ee7,rgb:[.17,.82,1.5]},
    paladin:{hex:'#ffd866',col:0xffdc70,col2:0xffa634,rgb:[1.6,1.25,.35]},
    assassin:{hex:'#c98aff',col:0xc884ff,col2:0x7838e8,rgb:[1.1,.45,1.8]},
    pyro:{hex:'#ff6a28',col:0xff7426,col2:0xd92c14,rgb:[2.0,.62,.16]},
    wraith:{hex:'#ff4238',col:0xff4432,col2:0x8c1220,rgb:[2.1,.25,.2]},
    valkyrie:{hex:'#fff2a8',col:0xfff0a4,col2:0x8cf4ff,rgb:[1.7,1.55,.85]}
  };
  for(const hero of Object.values(createGame.CLASSES)){
    if(CLASS_PAL[hero.id])continue;
    const col=parseInt(hero.color.slice(1),16);
    const rgb=[col>>16,col>>8&255,col&255].map(v=>1.75*(v/255)**2);
    CLASS_PAL[hero.id]={hex:hero.color,col,col2:(col&0xfefefe)>>>1,rgb};
  }
  const palOf=style=>CLASS_PAL[style]||CLASS_PAL.frost;

  function camera(){
    const portraitZoom=w<h?(currentSurvivors?1.16:1.08):1;
    const f=clamp(w/h*2.56,2.36,5.35);
    const portrait=w<=h;
    const dist=showcase?f*(portrait?436:178):clamp(1930/orbit.zoom*portraitZoom,640,2950);
    const kick=(Math.random()-.5)*shake;
    const tx=focus[0],tz=focus[2],ty=showcase?79:focus[1];
    const eye=[tx+dist*sin(orbit.yaw)*cos(orbit.tilt),ty+dist*sin(orbit.tilt),tz+dist*cos(orbit.yaw)*cos(orbit.tilt)];
    const at=[tx+kick,ty+shake*(Math.random()-.5),tz+kick*.42];
    cam=V3.camera(eye,at,w/h,f*(1+impact*.024));
    if(showcase){
      // Offset the projection, keeping the live figure in the open part of the lobby.
      const shiftX=portrait?0:-min(.55,640/w)-.025;
      const shiftY=portrait?.743:.12;
      for(let i=0;i<16;i+=4){
        cam.vp[i]+=shiftX*cam.vp[i+3];cam.vp[i+1]+=shiftY*cam.vp[i+3];
      }
    }
  }
  function setShowcase(on){
    showcase=Boolean(on);
    if(showcase){goal.tilt=.32;goal.zoom=1.65;goal.yaw=.13;orbit={...goal}}
    else{goal={...home};goal.yaw=angle(orbit.yaw,home.yaw,1);}
  }
  function resize(){
    w=innerWidth;h=innerHeight;
    const mobile=matchMedia('(pointer:coarse)').matches;
    const pixelCap=mobile?(quality<.5?720000:1050000):2800000;
    dpr=min(devicePixelRatio||1,mobile?1.75:2,Math.sqrt(pixelCap/max(1,w*h)));
    canvas.width=overlay.width=Math.round(w*dpr);canvas.height=overlay.height=Math.round(h*dpr);
    camera();
  }
  function rotate(dx,dy=0){
    goal.yaw+=dx;goal.tilt=clamp(goal.tilt+dy,.34,1.28);
  }
  function zoom(factor){goal.zoom=clamp(goal.zoom*factor,.76,2.82)}
  function center(){goal={...home};goal.yaw=angle(orbit.yaw,home.yaw,1)}
  function input(mx,my){
    const x=mx*cos(orbit.yaw)+my*sin(orbit.yaw),z=my*cos(orbit.yaw)-mx*sin(orbit.yaw);
    return {mx:x,my:z*iso};
  }
  function dragTarget(p,dx,dy){
    const {mx,my}=input(dx,dy/sin(orbit.tilt));
    const reach=490*min(1,hypot(dx,dy)/70);
    const scale=reach/(hypot(mx,my/iso)||1);
    return {x:p.x+mx*scale,y:p.y+my*scale};
  }
  function pick(pointer,enemies){
    let target=null,best=Infinity;
    for(const a of enemies){
      const boss=isBossType(a.type);
      const [x,y,s]=project(a.x,0,a.y/iso),[u,v]=project(a.x,boss?205:119,a.y/iso);
      const dist=hypot(pointer.x-(x+u)*.5,pointer.y-clamp(pointer.y,v,y));
      if(s>0&&dist<max(16,(boss?62:35)*s)&&dist<best){best=dist;target=a}
    }
    return target;
  }
  function createWorld(boundary,key){
    worldKey=key;
    staticMesh=new Geometry(90000);
    const xs=boundary.map(pt=>pt[0]);
    const grand=(max(...xs)-min(...xs))>2200;
    const minC=grand?-3300:-1800,maxC=grand?5400:3900,stepC=grand?450:300;
    for(let z=minC;z<maxC;z+=stepC)for(let x=minC;x<maxC;x+=stepC){
      staticMesh.tri([x,0,z],[x,0,z+stepC],[x+stepC,0,z],0x484e5e,4);
      staticMesh.tri([x+stepC,0,z],[x,0,z+stepC],[x+stepC,0,z+stepC],0x484e5e,4);
    }
    const biome=(key==='grove'||key==='forge'||key==='crypt'||key==='sanctum')?key:'abbey';
    embers=buildAbbey(staticMesh,boundary,biome);
    staticMesh.data=staticMesh.data.slice(0,staticMesh.length);
  }
  function ring(x,z,r,width,col,height=1.4,fraction=1,start=0,steps=48,mat=2){
    if(r<.01||fraction<=0)return;
    const n=max(3,Math.ceil(steps*fraction));
    let a=[x+cos(start)*r,height,z+sin(start)*r],d=[x+cos(start)*(r+width),height,z+sin(start)*(r+width)];
    for(let i=1;i<=n;i++){
      const t=start+fraction*TAU*i/n,u=cos(t),v=sin(t);
      const a2=[x+u*r,height,z+v*r],d2=[x+u*(r+width),height,z+v*(r+width)];
      b.tri(a,a2,d,col,mat);b.tri(d,d2,a2,col,mat);a=a2;d=d2;
    }
  }
  function glow(p,r,color,alpha=1){
    if(glows.length<190)glows.push([p,r,color,alpha]);
  }
  function light(p,r,red,green,blue,prio=50){
    lights.push([p[0],p[1],p[2],r,red,green,blue,prio]);
  }
  const flares=new Map();
  function halo(x,y,r,color,opacity){
    if(r<=0||x+r<0||x-r>w||y+r<0||y-r>h||opacity<=0)return;
    if(!flares.has(color)){
      const tex=document.createElement('canvas');tex.width=tex.height=128;
      const brush=tex.getContext('2d'),g=brush.createRadialGradient(64,64,0,64,64,64);
      g.addColorStop(0,color);g.addColorStop(.18,color+'a1');g.addColorStop(.5,color+'32');g.addColorStop(1,color+'00');
      brush.fillStyle=g;brush.fillRect(0,0,128,128);flares.set(color,tex);
    }
    c.globalAlpha=clamp(opacity);c.drawImage(flares.get(color),x-r,y-r,2*r,2*r);
  }
  function seal(s,index){
    const x=s.x,z=s.y/iso,r=72,edge=s.done?0x4a6873:0x924cc7;
    ring(x,z,r,1.3,edge);
    ring(x,z,r-7,1,edge);
    ring(x,z,35,2.2,edge,4);
    for(let j=0;j<12;j++){
      const t=TAU*j/12;
      b.push(x,1.85,z,0,t);
      b.box(0,0,66,1.3,1.2,14,edge,2);
      b.box(3,0,63,6,.9,1.4,edge,2);
      b.box(0,.3,45,29,2.8,12,0x544c50,3);
      b.box(0,1.8,40,20,.7,1.7,0xab8252,1);
      if(j%3===0){
        b.push(0,3,48,0,PI*.25);
        b.box(0,0,0,12,3,12,0xb79660,1);
        b.box(0,1.8,0,7,2,7,edge,2);
        b.pop();
      }
      b.pop();
    }
    if(s.done)return;
    ring(x,z,51,1.65,0xaa79fe,4);
    for(let j=0;j<8;j++){
      b.push(x,5,z,0,TAU*j/8+clock*.13);
      b.box(0,0,27,66,.4,.85,0xcf93ff,2);
      b.pop();
    }
    const p=[x,44+sin(clock*1.88+index)*5,z];
    b.push(x,p[1],z,.09,clock*.68);
    for(let k=0;k<6;k++){
      const a=TAU*k/6,t=a+TAU/6;
      const d=[12*cos(a),2,12*sin(a)],e=[12*cos(t),2,12*sin(t)];
      const u=[9*cos(a+.14),-6,9*sin(a+.14)],v=[9*cos(t+.14),-6,9*sin(t+.14)];
      b.tri(d,e,[0,32,0],[0x8945d1,0xc9a1ff,0x421485,0x7628ae,0x8542bb,0xe3bdff][k],2);
      b.tri(d,e,u,0xd492ff,2);b.tri(e,v,u,0x8340b6,2);
      b.tri(v,u,[0,-29,0],0x6b24bd,2);
      b.rod([0,32,0],e,.47,.64,0xdfafff,2);
      if(k%2===0){
        const other=[21*cos(a),-2,21*sin(a)];
        b.rod(other,[22*cos(a),12,22*sin(a)],3.7,0,0x995bdb,2);
        b.rod(other,[21*cos(a),-10,21*sin(a)],3.7,0,0x67338a,2);
      }
    }
    b.pop();
    glow(p,77,'#9932fa',.64);glow(p,24,'#b381ff',.44);
    light(p,186,1.28,.23,2.9,70);
    for(let k=0;k<14;k++){
      const t=clock*.43+k*2.4;
      glow([x+cos(t)*47,7+85*((clock*.31+k/14)%1),z+sin(t)*47],5,'#e6baff',.85);
    }
  }
  function crystals(x,y,z,height,lean,rad,tint=null){
    const top=[x+cos(rad)*lean,y+height,z+sin(rad)*lean],r=height*.19;
    const cols=tint==='pyro'?[0xffb852,0xff7426,0xd92c14,0xff9438,0xffe494]
      :tint==='paladin'||tint==='valkyrie'?[0xfff8cc,0xffe27c,0xd6a438,0xffef9e,0xffffff]
      :tint==='assassin'?[0xe2b8ff,0xb270ff,0x682cc4,0xc88cff,0xf4e0ff]
      :tint==='wraith'?[0xff7866,0xe02820,0x780c18,0xff4838,0xffb49a]
      :tint&&tint!=='frost'&&CLASS_PAL[tint]?[0xfff2df,CLASS_PAL[tint].col,CLASS_PAL[tint].col2,CLASS_PAL[tint].col,0xe5ffff]
      :[0xa5f4ff,0x52c6ff,0x188de8,0x77dfff,0xe0ffff];
    const mat=tint&&tint!=='frost'?2:8;
    for(let k=0;k<5;k++){
      const a=rad+k*TAU/5,t=a+TAU/5;
      b.tri([x+r*cos(a),y,z+r*sin(a)],top,[x+r*cos(t),y,z+r*sin(t)],cols[k],mat);
    }
  }
  function burst(x,y,z,n,color,speed,dx=0,dz=0){
    const cap=quality>=1?240:quality>=.5?130:70;
    const count=min(n,max(0,cap-particles.length));
    for(let j=0;j<count;j++){
      const a=Math.random()*TAU,f=Math.random()*.83+.17,t=.15+Math.random()*.38;
      particles.push({x,y,z,vx:speed*(cos(a)*f+dx),vy:speed*(Math.random()*1.35-.25),vz:speed*(sin(a)*f+dz),t,life:t,color});
    }
  }
  function signal(e){
    heroModel.signal(e);
    const x=e.x,z=e.y/iso;
    const add=duration=>{if(effects.length<90)effects.push({...e,z,t:duration,duration})};
    if(e.type==='cast'){
      const s=poses.get(0);
      if(s&&!(e.skill===0&&s.skill===2&&s.swing>0&&s.swing<.45)){
        s.swing=.001;s.skill=e.skill;s.aim=atan2(e.dx,e.dy/iso);
      }
    }else if(e.type==='swing'||e.type==='fire'){
      const s=poses.get(e.id);if(s)s.recovery=.21;
      if(e.type==='swing')add(.26);
    }else if(e.type==='hit'){
      const hard=e.heavy||e.boosted;
      hits.set(e.id,{dirX:e.dirX,dirY:e.dirY,t:hard?.21:.14});
      shake=max(shake,hard?(currentSurvivors?4.5:7):(currentSurvivors?1.8:3));
      impact=max(impact,hard?(currentSurvivors?.3:.65):(currentSurvivors?.12:.25));
      flash=max(flash,hard?(currentSurvivors?.05:.12):(currentSurvivors?.018:.052));
      burst(x,56,z,hard?(currentSurvivors?11:25):(currentSurvivors?5:10),e.crit?'#ffe278':hard?'#b3f6ff':'#ffdfa7',hard?215:144,e.dirX*.59,e.dirY*.59);
      add(.16);
    }else if(e.type==='damage'||e.type==='heal'){
      if(e.target==='player'){red=.55;shake=9}
      if(e.type==='heal')burst(x,32,z,12,'#82ffaf',109);
      if(effects.length<72||e.target==='player'||e.crit||e.heavy)add(.75);
    }else if(e.type==='death'){
      const s=poses.get(e.id);
      if(s){s.dead={x:e.x,y:e.y,id:e.id,type:e.target,dx:0,dy:0,frozen:0};s.death=.001;s.yaw=atan2(-e.dirX,-e.dirY)}
      burst(x,54,z,currentSurvivors?12:25,'#ffe8b2',160);shake=max(shake,currentSurvivors?3:6);impact=max(impact,currentSurvivors?.3:.81);
    }else if(e.type==='dash'){
      const pal=palOf(e.style);
      burst(x,18,z,16,pal.hex,140);add(.42);
    }else if(e.type==='lightning'){
      shake=max(shake,e.evolved?5:3.2);flash=max(flash,e.evolved?.08:.04);
      burst(x,40,z,e.evolved?16:10,e.evolved?'#fff09a':'#98f0ff',220);
      add(.34);
    }else if(e.type==='spikes'||e.type==='nova'||e.type==='seal'){
      const pal=palOf(e.style);
      shake=max(shake,e.type==='spikes'?10:6);flash=.115;
      burst(x,28,z,currentSurvivors?28:43,pal.hex,280);add(e.type==='seal'?1.3:.76);
    }else if(e.type==='ult'||e.type==='timestop'){
      const pal=palOf(e.style);
      shake=max(shake,14);flash=max(flash,.24);impact=max(impact,.8);
      burst(x,48,z,46,e.type==='timestop'?'#ffe488':pal.hex,340);add(1.1);
    }else if(e.type==='loot'){
      burst(x,38,z,22,e.color||'#ffbe48',210);
    }else if(e.type==='magnet'||e.type==='levelup'||e.type==='chest'){
      burst(x,45,z,20,e.type==='chest'?'#ffd866':'#8ef4ff',180);
    }
  }
  function actor(a,dt,hover,heroPos){
    const hero=!a.type,minion=a.type==='minion',boss=isBossType(a.type),mage=a.type==='mage'||a.type==='acolyte',id=a.id||0,x=a.x,z=a.y/iso;
    let s=poses.get(id);
    if(!s){
      s={x,z,seed:id+4,speed:0,walk:0,yaw:atan2(a.dx,a.dy/iso),moveYaw:0,skill:0,swing:0,recovery:0,death:0};
      poses.set(id,s);
    }
    const frozenByTime=!hero&&!minion&&currentTimeStop>0;
    const step=hypot(x-s.x,z-s.z),hit=hits.get(id);
    const moving=!frozenByTime&&step>.02&&a.moving&&!a.dash&&!s.dead;
    if(moving){
      s.moveYaw=atan2(x-s.x,z-s.z);
      const old=s.walk;s.walk+=step;
      if(hero&&Math.floor(s.walk/68)!==Math.floor(old/68))play('stride',.28,.87+Math.random()*.24);
    }
    if(!frozenByTime)s.speed=mix(s.speed,moving?1:0,1-exp(-21*dt));
    s.x=x;s.z=z;
    let attack=0;
    if(!s.dead){
      if(hero){
        if(showcase){
          s.yaw=orbit.yaw+(restingYaw[a.heroClass]??.09)+.22*sin(clock*.72);
        }else{
          if(s.swing>0){
            const next=s.swing+dt/(s.skill===0?.32:.49);
            attack=s.swing<.21&&next>.21?.21:clamp(next);
            s.yaw=angle(s.yaw,s.aim,clamp(attack/.17));
            s.swing=next>=1?0:next;
          }
          if(!attack&&!a.dash&&moving)s.yaw=angle(s.yaw,s.moveYaw,1-exp(-19*dt));
          else if(a.dash)s.yaw=atan2(a.dashX,a.dashY/iso);
        }
      }else if(minion){
        s.yaw=angle(s.yaw,atan2(a.dx,a.dy/iso),1-exp(-16*dt));
        if(a.swing>0)attack=clamp(1-a.swing/.25);
      }else if(!frozenByTime){
        s.yaw=angle(s.yaw,atan2(a.dx,a.dy/iso),1-exp(-13*dt));
        if(a.cast>0)attack=.75*(1-a.cast/a.castDuration);
        else if(s.recovery>0){attack=1-s.recovery/.84;s.recovery-=dt}
      }
    }else{
      s.death+=dt*(currentSurvivors?3.0:1.7);if(s.death>(currentSurvivors?1.25:2.45)){poses.delete(id);return}
    }
    const hurt=hit?clamp(hit.t/.16):0;
    const recoil=hit?sin(hurt*PI)*11:0;
    const dx=hit?recoil*hit.dirX:0,dz=hit?recoil*hit.dirY:0;
    const [screenX,screenY,scale]=project(x,44,z);
    if(hero){
      heroScreenPos=[screenX,screenY,scale];
    }else if(!minion&&!s.dead&&(boss||a.elite)&&(scale<=0||screenX<16||screenX>w-16||screenY<16||screenY>h-16)){
      pointers.push({x,z,color:a.type==='lich'?'#72e8ff':a.type==='overlord'?'#ff5c1c':boss?'#ff5244':'#c87cff',label:boss?'BOSS':'ELITE'});
    }
    if(scale<=0||screenX< -240||screenX>w+240||screenY< -200||screenY>h+250)return;
    if(s.death<1.6){
      const dHero=heroPos?hypot(x-heroPos.x,z-heroPos.z):0;
      const prio=hero?1000:boss?900:a.elite?800:minion?750:max(1,600-dHero);
      feet.push([x+dx,z+dz,1/(boss?87:hero?54:a.type==='brute'?62:44),prio]);
    }
    b.push(x+dx,s.death>1.65?-(s.death-1.65)*92:0,z+dz,0,s.yaw);
    b.tint=hurt>.65?[1.6,1.8,2,.7]:(a.frozen>0||frozenByTime)?[.19,.76,1,.56]:a.hit>0&&hero?[1,.19,.13,.46]:null;
    const drawTime=frozenByTime?0:clock;
    const pose={...s,time:drawTime,dt,attack,hurt,death:clamp(s.death),dash:clamp((a.dash||0)/.17)};
    const out=(hero&&heroModel.draw(b,pose,showcase,quality,a.heroClass))||rig.draw(b,a,pose);
    b.tint=null;b.pop();
    if(s.dead)return;
    if(minion){
      ring(x,z,22,1.1,0x46f5bc,2);
      glow([x,34,z],34,'#46f5bc',.55);
      return;
    }
    if(hero){
      const pal=palOf(a.heroClass);
      ring(x,z,34,.9,pal.col);
      light([x,99,z],230,pal.rgb[0]*.32,pal.rgb[1]*.32,pal.rgb[2]*.32,96);
      if(out.tip){
        glow(out.tip,showcase?30:attack?65:42,pal.hex,showcase?.69:.9);
        glow(out.tip,showcase?11:18,'#ffffff',.85);
        if(attack)light(out.tip,155,pal.rgb[0]*.55,pal.rgb[1]*.55,pal.rgb[2]*.55,82);
        if(s.skill===0&&attack>.12&&attack<.33){
          const strength=sin((attack-.12)*PI/.21);
          for(let j=0;j<7;j++){
            const ang=j*TAU/7;
            const point=d=>[out.tip[0]+d*cos(ang),out.tip[1]+d*sin(ang),out.tip[2]+d*cos(3*ang)];
            b.rod(point(6),point(7+strength*30),1.85,.14,pal.col,2);
          }
        }
      }
      if(a.dash>0)glow([x,45,z],115,pal.hex,.56);
    }else{
      if(hover===a)ring(x,z,boss?58:32,2,0xff975f);
      if(a.elite)ring(x,z,46,2.2,0xd596ff,2.4,1,clock*.8,24);
      if(mage&&out.tip)glow(out.tip,a.cast?54:28,'#ff4c0a',.85);
      if(a.type==='lich')light([x,110,z],290,.28,1.55,2.6,94);
      if(a.type==='overlord')light([x,112,z],310,3.1,.68,.12,95);
      if(boss&&a.enraged)light([x,104,z],254,2.9,.25,.08,92);
      if(a.elite)light([x,96,z],190,1.2,.45,2.2,78);
      if(!boss){
        const showBar=currentSurvivors
          ?(a.elite||(a.type==='brute'&&a.hp<a.maxHp)||hover===a)
          :(a.active||a.hp<a.maxHp||hover===a);
        if(showBar){
          const title=a.elite?(a.name||'엘리트'):(hover===a?(a.type==='mage'||a.type==='acolyte'?'화염 사제':'봉인 수호병'):'');
          labels.push([x,mage?143:a.type==='brute'?142:121,z,title,a.hp/a.maxHp,a.frozen]);
        }
      }
      if(a.frozen>0&&(!currentSurvivors||a.elite||boss||quality>=.5)){
        const shards=currentSurvivors?5:10;
        for(let j=0;j<shards;j++){
          const u=j*TAU/shards;crystals(x+cos(u)*24,0,z+sin(u)*24,(boss?27:42)+j%3*6,12,u);
        }
      }
    }
    if(out.tip&&attack&&(!mage||hero)&&(!currentSurvivors||hero||boss||a.elite)){
      const last=lastSparks.get(id);
      const pal=hero?palOf(a.heroClass):null;
      if(last&&clock-last.when<.085)streaks.push([last.pos,out.tip,hero?pal.hex:'#ffb275',.14]);
      lastSparks.set(id,{pos:out.tip,when:clock});
    }
  }
  function attackShape(e){
    const {x,z,r,type,t,duration}=e,f=1-t/duration;
    if(type==='hit'){
      glow([x,55,z],78*(1-f)+20,e.heavy?'#8df6ff':'#ffdf95',1-f);
      if(e.heavy||e.boosted)light([x,65,z],181,.16,.72,1.23,60);
    }else if(type==='lightning'){
      const wave=(r||88)*(1-(1-f)**3),power=clamp(1.2-f*1.3);
      ring(x,z,wave,3.2*(1-f),e.evolved?0xffe878:0x86f2ff,3,1,0,28);
      glow([x,34,z],wave*1.1,e.evolved?'#ffe675':'#7ceeff',.68*power);
      light([x,90,z],wave*2.2,e.evolved?1.8*power:.45*power,e.evolved?1.6*power:1.3*power,e.evolved?.5*power:2.2*power,88);
    }else if(type==='ult'||type==='timestop'){
      const pal=type==='timestop'?{hex:'#ffe488',col:0xffe488,col2:0x72f4ff,rgb:[2.0,1.7,.6]}:palOf(e.style);
      const wave=(r||420)*(1-(1-f)**4),power=clamp(1.25-f*1.25);
      ring(x,z,wave,7*(1-f),pal.col,4.5);
      ring(x,z,wave*.72,4.5*(1-f),pal.col2,3.5);
      ring(x,z,wave*.42,3*(1-f),0xffffff,5);
      b.rod([x,2,z],[x,440*(1-f*.4),z],26*(1-f),4*(1-f),pal.col,2);
      glow([x,65,z],wave*.95,pal.hex,.65*power);
      light([x,160,z],wave*1.8,pal.rgb[0]*power,pal.rgb[1]*power,pal.rgb[2]*power,98);
    }else if(type==='nova'||type==='spikes'||type==='seal'){
      const pal=palOf(e.style);
      const wave=r*(1-(1-f)**5),power=clamp(1.2-f*1.3),spikes=type==='spikes';
      ring(x,z,wave,3.5*(1-f),pal.col,3);
      ring(x,z,wave*.88,1.9*(1-f),pal.col2,2);
      const count=currentSurvivors?20:36;
      for(let j=0;j<count;j++){
        const a=2.4*j,d=wave*(spikes?.19+.8*(j%5)/4:.76+.2*(j%3)/2);
        const ht=(spikes?132:68)*(.62+.38*sin(j*8)**2)*clamp(f*9)*power;
        crystals(x+cos(a)*d,1,z+sin(a)*d,ht,ht*(spikes?.29:.65),a,e.style);
      }
      glow([x,38,z],r,pal.hex,.42*power);
      light([x,118,z],r*1.66,pal.rgb[0]*power,pal.rgb[1]*power,pal.rgb[2]*power,85);
    }else if(type==='dash'){
      const pal=palOf(e.style);
      const u=atan2(e.dy/iso,e.dx);
      for(const side of [-1,0,1]){
        const shift=side*14,ax=x+sin(u)*shift,az=z-cos(u)*shift;
        const strip=d=>[ax+cos(u)*d,26+side*12,az+sin(u)*d];
        b.rod(strip(140*f),strip(min(170,440*f+18)),1.4*(1-f),3.2*(1-f),pal.col,2);
      }
      glow([x,35,z],95,pal.hex,.6*(1-f));
    }else if(type==='swing'){
      const a=atan2(e.dy/iso,e.dx);
      const col=e.kind==='holy'?0xffe278:e.kind==='scythe'?0xc298ff:0xffb366;
      ring(x,z,r*.95,9*(1-f),col,44-24*f,.35,a-1.85+1.55*f);
    }
  }
  function projectile(o){
    const x=o.x,z=o.y/iso,fire=o.type==='fire',u=atan2(o.vy/iso,o.vx);
    const at=d=>[x+cos(u)*d,fire?54:61,z+sin(u)*d];
    if(o.style&&CLASS_PAL[o.style]&&!fire&&o.type!=='scythe'){
      const pal=palOf(o.style),wide=o.type==='holy',heavy=o.type==='pyro'||o.type==='abyss';
      if(wide)ring(x,z,41,8,pal.col,56,.35,u-1.1,14,2);
      if(heavy)b.gem(x,61,z,13,13,13,pal.col,2);
      b.rod(at(-48),at(2),.5,heavy?10:4,pal.col,2);
      b.rod(at(0),at(25),5,.2,0xfff8e6,2);
      glow(at(0),heavy?74:45,pal.hex,.85);
      if(heavy||wide)light(at(0),150,...pal.rgb,50);
      return;
    }
    if(o.type==='scythe'){
      const evo=o.evolved,rad=evo?44:30;
      const bladeCol=evo?0xffb852:0xd8f3ff,edgeCol=evo?0xff5438:0x947bff;
      b.push(x,52,z,0,o.spin||clock*14);
      b.box(0,0,0,rad*1.4,4,6,0x4c4054,1);
      for(const s of [-1,1]){
        b.push(s*rad*.58,0,0,0,s*.45);
        b.box(0,0,s*rad*.24,rad*.62,3.5,11,bladeCol,2);
        b.gem(s*rad*.36,0,s*rad*.34,8,3.5,14,edgeCol,2);
        b.pop();
      }
      b.pop();
      glow([x,52,z],evo?72:48,evo?'#ff9848':'#b49bff',.85);
      if(evo)light([x,55,z],150,1.9,.75,.25,45);
      return;
    }
    if(o.type==='holy'){
      // Wide glowing golden paladin crescent wave
      ring(x,z,42,10,0xffe680,54,.36,u-.95,12,2);
      glow(at(0),72,'#ffd866',.95);
      light(at(0),180,2.0,1.5,.4,50);
      return;
    }
    if(o.type==='dagger'){
      b.rod(at(-26),at(26),2,6,0xd092ff,2);
      b.gem(x,58,z,4,3,14,0xf4deff,2);
      glow(at(0),40,'#c07eff',.9);
      return;
    }
    if(o.type==='pyro'){
      b.ball(x,56,z,14,14,14,0xff9e36,2);
      b.rod(at(-48),at(0),1,12,0xf03818,2);
      glow(at(0),76,'#ff5a14',1);
      light(at(0),195,2.4,.65,.12,55);
      return;
    }
    if(o.type==='abyss'){
      b.rod(at(-44),at(24),2,11,0xd92420,2);
      b.gem(x,56,z,10,6,18,0xff6448,2);
      glow(at(0),68,'#ff3428',.95);
      light(at(0),175,2.2,.25,.2,50);
      return;
    }
    if(o.type==='light'){
      b.rod(at(-56),at(36),1,9,0xfff3a8,2);
      b.rod(at(6),at(46),8,.2,0xffffff,2);
      glow(at(0),70,'#fff0a0',1);
      light(at(0),185,1.8,1.65,.9,52);
      return;
    }
    if(fire){
      if(o.style==='lich'){
        b.gem(x,54,z,9,9,18,0x8ef8ff,8);b.rod(at(-36),at(10),.6,8,0x42c2ff,2);
        glow(at(0),58,'#6ce8ff',.95);light(at(0),140,.25,1.45,2.4,42);
      }else if(o.style==='overlord'){
        b.ball(x,54,z,13,13,13,0xff5a14,2);b.rod(at(-46),at(2),.8,12,0xffa628,2);
        glow(at(0),72,'#ff4612',1);light(at(0),155,2.6,.52,.08,45);
      }else{
        b.ball(x,54,z,10,10,10,0xff9b41,2);b.rod(at(-39),at(0),.5,10,0xeb3521,2);
        glow(at(0),55,'#ff3d08',.9);light(at(0),125,2.1,.32,.04,40);
      }
    }else{
      const evo=o.evolved;
      const traveled=hypot(x-o.startX,z-o.startY/iso);
      const tail=max(evo?-96:-78,42-traveled);
      if(tail<7)b.rod(at(tail),at(7),.25,evo?10:8,evo?0x9ef8ff:0x5bcaff,2);
      b.rod(at(7),at(evo?46:38),evo?10:8,.1,evo?0xffffff:0xcdfaff,2);
      glow(at(2),evo?72:56,evo?'#9df8ff':'#50cfff',.95);
      if(tail< -35)glow(at(-35),38,'#2bc8ff',.7);
      light(at(0),165,.4,1.25,2.4,35);
    }
  }
  function drawChest(x,z){
    b.push(x,0,z,0,sin(clock*1.5)*.12);
    b.box(0,13,0,34,24,24,0x422a1e,0);
    b.box(0,26,0,36,8,26,0x5a3927,0);
    b.box(0,14,12.5,35,4,2,0xe8be62,1);
    b.box(0,25,13.5,37,4,2,0xf6d47a,1);
    b.gem(0,21,14.5,5,6.5,3,0xfff2a6,2);
    b.pop();
    b.rod([x,10,z],[x,160+sin(clock*4)*14,z],4,.4,0xffe074,2);
    glow([x,34,z],95,'#ffd454',.85);
    light([x,65,z],230,2.2,1.6,.4,92);
    labels.push([x,58,z,'★ 보물상자 ★',null,'#ffe888']);
    const [sx,sy,sc]=project(x,30,z);
    if(sc<=0||sx<18||sx>w-18||sy<18||sy>h-18)pointers.push({x,z,color:'#ffd85c',label:'상자'});
  }
  function display(text,x,y,color,size=15,opacity=1){
    c.globalAlpha=opacity;c.font='bold '+size+'px Georgia, "Malgun Gothic", sans-serif';c.textAlign='center';
    c.lineJoin='round';c.lineWidth=3.4;c.strokeStyle='#09060de8';c.strokeText(text,x,y);c.fillStyle=color;c.fillText(text,x,y);
  }
  function overlayFX(dt){
    c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);c.save();
    c.globalCompositeOperation='lighter';
    for(const [p,r,color,alpha] of glows){
      const [x,y,s]=project(p[0],p[1],p[2]);if(s>0&&s<6)halo(x,y,r*s,color,alpha);
    }
    for(const [from,to,col,t] of streaks){
      const a=project(from[0],from[1],from[2]),d=project(to[0],to[1],to[2]);
      c.globalAlpha=clamp(t/.14);c.strokeStyle=col;c.lineWidth=clamp(t*33,1,5);
      c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(d[0],d[1]);c.stroke();
    }
    streaks=streaks.filter(l=>(l[3]-=dt)>0);
    for(const e of effects){
      if(e.type!=='lightning')continue;
      const alpha=clamp(e.t/e.duration*1.6);
      const top=project(e.x,560,e.z),bot=project(e.x,14,e.z);
      if(bot[2]<=0)continue;
      c.globalAlpha=alpha;
      c.strokeStyle=e.evolved?'#fff19e':'#9ef6ff';
      c.lineWidth=e.evolved?5:3.2;
      c.beginPath();
      c.moveTo(top[0],max(0,top[1]));
      const segs=7;
      for(let i=1;i<segs;i++){
        const u=i/segs;
        const jx=(sin(e.x+i*19.7+clock*40)*24)*(1-abs(u-.5));
        c.lineTo(mix(top[0],bot[0],u)+jx,mix(max(0,top[1]),bot[1],u));
      }
      c.lineTo(bot[0],bot[1]);
      c.stroke();
      c.strokeStyle='#ffffff';c.lineWidth=1.5;c.stroke();
    }
    for(const a of particles){
      const [x,y,s]=project(a.x,a.y,a.z);
      a.x+=a.vx*dt;a.y+=a.vy*dt;a.z+=a.vz*dt;a.vy-=dt*630;
      if(a.y<1){a.y=1;a.vy=abs(a.vy)*.35}
      if(s<0||s>5)continue;
      const end=project(a.x+a.vx*.024,a.y+a.vy*.024,a.z+a.vz*.024);
      c.globalAlpha=clamp(a.t*4);c.strokeStyle=a.color;c.lineWidth=clamp(s*2.3,1,4);c.beginPath();c.moveTo(x,y);c.lineTo(end[0],end[1]);c.stroke();
    }
    particles=particles.filter(p=>(p.t-=dt)>0);
    const rainCount=quality>=1?350:quality>=.5?180:90;
    if(currentRealm==='crypt'){
      // Swirling blizzard snowflakes & wind frost
      const snowCount=Math.min(rainCount,240);
      for(let i=0;i<snowCount;i++){
        const [u,v,k]=rain[i];
        const x=((u-(weatherClock*(k*.12+.07))%1+2)%1)*w+sin(weatherClock*2.2+i)*12;
        const y=((v+weatherClock*(k*.24+.14))%1)*h;
        c.globalAlpha=.18+k*.45;c.fillStyle=k>.6?'#e8fbff':'#94e6ff';
        c.beginPath();c.arc(x,y,1.2+k*2.4,0,TAU);c.fill();
      }
    }else if(currentRealm==='sanctum'||currentRealm==='forge'){
      // Rising glowing volcanic embers & ash sparks
      const sparkCount=Math.min(rainCount,200);
      for(let i=0;i<sparkCount;i++){
        const [u,v,k]=rain[i];
        const x=((u+sin(weatherClock*1.4+i)*.025+2)%1)*w;
        const y=((v-weatherClock*(k*.22+.09)%1+2)%1)*h;
        c.globalAlpha=.24+k*.58;c.fillStyle=k>.72?'#fff09e':k>.35?'#ff7c24':'#ff3812';
        c.beginPath();c.arc(x,y,1.1+k*2.2,0,TAU);c.fill();
      }
    }else{
      for(let i=0;i<rainCount;i++){
        const [u,v,k]=rain[i];
        const x=((u-(weatherClock*(k+.4)*.069)%1+2)%1)*w,y=((v+weatherClock*(k*.92+.6))%1)*h;
        c.globalAlpha=.064+k*.18;c.lineWidth=.65+.49*k;c.strokeStyle='#bcd8f2';
        c.beginPath();c.moveTo(x,y);c.lineTo(x-5*k-1,y+18*k+5);c.stroke();
      }
    }
    if(quality>=.5){
      const mistCol=currentRealm==='crypt'?'#6ec6e8':currentRealm==='sanctum'?'#c44828':'#8596a9';
      for(let i=0;i<6;i++)halo((.5+.58*cos(i*4+weatherClock*.051))*w,(.5+.44*sin(i*9+weatherClock*.063))*h,w*.35,mistCol,.036);
    }
    c.restore();
    if(currentTimeStop>0){
      const pulse=.65+.35*sin(clock*5);
      const grad=c.createRadialGradient(w/2,h/2,h*.28,w/2,h/2,max(w,h)*.65);
      grad.addColorStop(0,'rgba(255,224,132,0)');
      grad.addColorStop(1,'rgba(78,196,255,'+(0.28*min(1,currentTimeStop))+')');
      c.fillStyle=grad;c.fillRect(0,0,w,h);
      c.save();c.strokeStyle='rgba(255,224,132,'+(0.32*pulse)+')';c.lineWidth=3;
      c.beginPath();c.arc(w/2,h/2,min(w,h)*.42,0,TAU);c.stroke();c.restore();
      display('⏳ 시간 정지  '+currentTimeStop.toFixed(1)+'s',w/2,h*.19,'#ffe89a',19,1);
    }
    if(flash>0){c.fillStyle='rgba(158,225,255,'+flash+')';c.fillRect(0,0,w,h)}
    if(red>0){
      const grad=c.createRadialGradient(w/2,h/2,h*.21,w/2,h/2,max(w,h)*.62);
      grad.addColorStop(0,'#7c010100');grad.addColorStop(1,'rgba(253,28,0,'+red+')');
      c.fillStyle=grad;c.fillRect(0,0,w,h);
    }
    if(!showcase&&currentCombo>=5){
      display(currentCombo+' COMBO',w-96,h*.42,currentCombo>=50?'#ffd866':currentCombo>=20?'#8ef6ff':'#ffecc4',currentCombo>=50?21:16,.92);
    }
    c.save();
    if(heroHpVisible&&!showcase&&heroScreenPos&&heroScreenPos[2]>0){
      const [hx,hy]=heroScreenPos;
      const bw=54,bh=6,bx=hx-bw*.5,by=hy+30;
      c.fillStyle='#09070ce0';c.fillRect(bx-1.5,by-1.5,bw+3,bh+3);
      c.fillStyle=heroHpRatio>.35?'#d93838':'#ff5a3c';
      c.fillRect(bx,by,bw*clamp(heroHpRatio),bh);
      c.strokeStyle='#c9a86e90';c.lineWidth=1;c.strokeRect(bx-1.5,by-1.5,bw+3,bh+3);
    }
    for(const [px,py,pz,txt,value,frozen] of labels){
      const [x,y,s]=project(px,py,pz);if(s<=0)continue;
      const bar=clamp(56*s,36,95);
      if(value!==null){
        c.fillStyle='#0a0306';c.fillRect(x-bar*.5-2,y-1,bar+4,7);
        c.fillStyle=frozen?'#86d8ff':'#df4635';c.fillRect(x-bar*.5,y+1,bar*value,3);
      }
      if(txt)display(txt,x,y-7,value===null?frozen:'#ffdeab',13);
    }
    const cx=w*.5,cy=h*.5,padX=34,padY=76;
    for(const ptr of pointers){
      const [sx,sy,sc]=project(ptr.x,30,ptr.z);
      let dx=sx-cx,dy=sy-cy;
      if(sc<=0){dx=-dx;dy=-dy}
      const ang=atan2(dy,dx);
      const ex=clamp(cx+cos(ang)*(w*.5-padX),padX,w-padX);
      const ey=clamp(cy+sin(ang)*(h*.5-padY),padY,h-padY);
      c.save();c.translate(ex,ey);c.rotate(ang);
      c.fillStyle=ptr.color;c.strokeStyle='#09070c';c.lineWidth=2;
      c.beginPath();c.moveTo(13,0);c.lineTo(-8,-8);c.lineTo(-4,0);c.lineTo(-8,8);c.closePath();
      c.fill();c.stroke();c.restore();
      display(ptr.label,ex,ey+20,ptr.color,11,1);
    }
    const rows=[];
    const maxLabels=currentSurvivors?(quality>=1?18:12):(quality>=1?42:24);
    let shown=0;
    for(let i=effects.length-1;i>=0&&shown<maxLabels;i--){
      const a=effects[i];if(!a.text)continue;
      const f=1-a.t/a.duration,[x,y,s]=project(a.x,a.target==='boss'?216:137,a.z);
      if(s<=0)continue;
      const baseSz=currentSurvivors?(a.crit?20:a.heavy||a.boosted?17:14):(a.crit?25:a.heavy||a.boosted?23:17);
      const size=Math.round(baseSz+4*(1-f)**4);
      const tx=x+(a.dirX||0)*22*f;
      let ty=y-(currentSurvivors?50:73)*f;
      for(const row of rows){
        if(abs(row.x-tx)<44&&abs(row.y-ty)<row.size+1)ty=row.y-row.size-1;
      }
      if(currentSurvivors&&ty<78)continue;
      rows.push({x:tx,y:ty,size});shown++;
      display(a.text,tx,ty,a.color,size,min(1,a.t*3));
    }
    c.restore();
  }
  function minimap(g) {
    m.setTransform(1,0,0,1,190,190);m.clearRect(-190,-190,380,380);
    function dot(x,y,r,color,stroke=0){
      m.beginPath();m.arc(x,y,r,0,TAU);if(stroke){m.strokeStyle=color;m.lineWidth=stroke;m.stroke()}
      else {m.fillStyle=color;m.fill()}
    }
    const metal=m.createLinearGradient(-118,-140,117,166);
    ['#684931','#e9d09c','#463223','#cfa86f','#65513b','#edca8c'].forEach((v,i)=>metal.addColorStop(i/5,v));
    dot(0,0,165,'#120f0e');dot(0,0,160,metal,7);dot(0,0,148,metal,2);
    m.save();m.beginPath();m.arc(0,0,145,0,TAU);m.clip();
    m.globalAlpha=.4;m.drawImage(art.cobble,-181,-134,362,268);m.globalAlpha=1;
    const tintMap={crypt:'#0c2a4498',sanctum:'#360c0e9c',grove:'#0b2d2c88',forge:'#32150c88',abbey:'#2117086b'};
    m.fillStyle=tintMap[g.realm]||'#2117086b';m.fillRect(-160,-160,320,320);
    const scaleM=1/(g.mapScale||1);
    const px=x=>(x-1050)*.135*scaleM,py=y=>(y-700)*.165*scaleM;
    if(g.boundary){
      m.beginPath();for(const [x,y] of g.boundary)m.lineTo(px(x),py(y));m.closePath();
      m.lineWidth=2;m.strokeStyle=g.realm==='crypt'?'#7ce6ffbb':g.realm==='sanctum'?'#ff6b38bb':'#d7c49899';m.stroke();
      m.fillStyle=g.realm==='crypt'?'#66d8ff18':g.realm==='sanctum'?'#ff441816':'#e5d0a412';m.fill();
    }
    for(const site of g.sites){
      dot(px(site.x),py(site.y),5,g.realm==='grove'?(site.t?'#527276':'#76ffca'):g.realm==='crypt'?'#72ebff':'#ff6a28');
    }
    for(let a of g.seals){
      m.save();m.translate(px(a.x),py(a.y));m.rotate(.785);m.fillStyle=a.done?'#72eeff':'#dc91ff';m.fillRect(-8,-8,16,16);
      m.fillStyle='#22172b';m.fillRect(-4,-4,8,8);m.restore();
    }
    if(g.minions)for(const mn of g.minions)dot(px(mn.x),py(mn.y),4.5,'#4effc4');
    for(let a of g.enemies)dot(px(a.x),py(a.y),isBossType(a.type)?10:a.elite?7:3.6,a.type==='lich'?'#7ef4ff':a.type==='overlord'?'#ff5218':a.elite?'#d28aff':'#ff6351');
    for(let d of g.drops)if(d.type==='gear'||d.type==='chest')dot(px(d.x),py(d.y),d.type==='chest'?7:5,'#ffcf5e');
    m.translate(px(g.p.x),py(g.p.y));m.rotate(PI*.5-(poses.get(0)?.yaw||0));m.fillStyle='#fff7d7';m.beginPath();m.moveTo(15,0);m.lineTo(-10,-9);m.lineTo(-6,0);m.lineTo(-10,9);m.fill();m.restore();
    for(let j=0;j<48;j++){
      m.rotate(TAU/48);m.fillStyle=metal;m.fillRect(-1.5,150,3,j%3===0?9:4);
      if(j%12===11){m.beginPath();m.moveTo(0,187);m.lineTo(-10,161);m.lineTo(0,145);m.lineTo(10,161);m.fill()}
    }
    m.font='bold 23px Georgia';m.fillStyle='#ffe7b2';m.textAlign='center';m.fillText('N',0,-113);
  }

  let mapUpdate=0;
  function updateQuality(now){
    if(lastDrawTime>0){
      const delta=clamp(now-lastDrawTime,4,120);
      frameMs=mix(frameMs,delta,.08);
      // Preserve HD wet mirror reflections (quality=1) unless genuinely lagging (>35ms)
      if(frameMs>35){
        lowFrames++;highFrames=0;
        if(lowFrames>24&&quality>0){quality=quality>=1?.5:0;lowFrames=0;resize()}
      }else if(frameMs<22){
        highFrames++;lowFrames=0;
        if(highFrames>80&&quality<1){quality=quality<=0?.5:1;highFrames=0;resize()}
      }
    }
    lastDrawTime=now;
  }

  function draw(g,dt,hover,dest,preview=null){
    heroModel.begin();
    const key=g.mapSize||'classic';
    if(!embers||worldKey!==key)createWorld(g.boundary,key);
    updateQuality(performance.now());
    currentSurvivors=g.mode==='survivors';
    currentRealm=g.realm||'abbey';
    currentTimeStop=g.timeStop||0;
    currentCombo=g.combo||0;
    heroHpVisible=currentSurvivors&&g.p.hp>0;
    heroHpRatio=g.p.hp/max(1,g.p.maxHp);
    clock+=dt;
    if(currentTimeStop<=0)weatherClock+=dt;
    shake=max(0,shake-dt*59);impact=max(0,impact-dt*5);
    red=max(0,red-1.65*dt);flash=max(0,flash-dt*.79);
    const ease=1-exp(-13*dt);
    orbit.yaw=mix(orbit.yaw,goal.yaw,ease);orbit.tilt=mix(orbit.tilt,goal.tilt,ease);orbit.zoom=mix(orbit.zoom,goal.zoom,ease);
    focus[0]=mix(focus[0],g.p.x,1-exp(-16*dt));focus[2]=mix(focus[2],g.p.y/iso,1-exp(-16*dt));
    camera();b.length=0;feet=[];lights=[];labels=[];glows=[];pointers=[];
    if(!showcase)g.seals.forEach(seal);
    const grove=g.realm==='grove',crypt=g.realm==='crypt',sanctum=g.realm==='sanctum';
    if(!showcase)for(const site of g.sites){
      const {x,y,r,t}=site,z=y/iso;
      if(hypot(x-g.p.x,z-g.p.y/iso)>1280)continue;
      const fraction=grove?1-t/21:clamp(1-t/1.65);
      const col=grove?0x5fffc4:crypt?0x66e6ff:0xff5222,active=grove?t<=0:t<1.65;
      ring(x,z,r,3,grove?0x307480:crypt?0x2b688a:0x98391b,3);
      ring(x,z,r-5,4,col,4,fraction,-PI/2);
      if(active){
        glow([x,12,z],r*1.6,grove?'#27eab6':crypt?'#54e2ff':'#ff4a0f',grove?.62:fraction);
        ring(x,z,grove?r*(clock*.55%1):r*fraction,3,col,3);
        if(grove){
          b.box(x,4,z,45,2,10,col,2);b.box(x,4,z,10,2,45,col,2);
        }else if(crypt){
          light([x,34,z],175,.35*fraction,1.9*fraction,3.2*fraction,86);
        }else{
          light([x,30,z],160,3.8*fraction,.6,.06,86);
        }
      }
    }

    if(g.aura&&g.aura.active){
      const px=g.p.x,pz=g.p.y/iso,r=g.aura.r,evo=g.aura.evolved;
      ring(px,pz,r,evo?3.5:2.2,evo?0xff5486:0x64d8ff,2.4,1,clock*.6,36);
      ring(px,pz,r*(.45+.55*g.aura.pulse),1.8,evo?0xa83cff:0xb8f4ff,2.0,1,-clock*.9,28);
      if(evo)light([px,36,pz],r*1.2,1.6,.22,.55,70);
    }

    if(g.pools){
      for(const pool of g.pools){
        const fade=clamp(min(pool.t/.5,(pool.duration-pool.t)/.25));
        const px=pool.x,pz=pool.y/iso,r=pool.r*fade;
        if(r<8)continue;
        const pal=palOf(pool.style||(pool.evolved?'frost':'frost'));
        ring(px,pz,r,pool.evolved?3.6:2.4,pool.evolved?0x9ef8ff:pal.col,2.6,1,clock*.5,28);
        ring(px,pz,r*.65,1.6,pal.col2,2.1,1,-clock*.7,20);
        const shards=pool.evolved?6:4;
        for(let j=0;j<shards;j++){
          const ang=j*TAU/shards+clock*.2;
          crystals(px+cos(ang)*r*.68,1,pz+sin(ang)*r*.68,(pool.evolved?42:28)*fade,9,ang,pool.style);
        }
        glow([px,22,pz],r*.85,pal.hex,.26*fade);
      }
    }

    for(const zone of g.zones){
      const danger=zone.type==='enemy',pal=palOf(zone.style),col=danger?0xff442b:pal.col;
      ring(zone.x,zone.y/iso,zone.r,2,col,2.8);
      ring(zone.x,zone.y/iso,zone.r-6,4,col,2.2,1-zone.t/zone.duration,-PI*.5);
      ring(zone.x,zone.y/iso,zone.r*(1-zone.t/zone.duration),2,col,2);
      light([zone.x,38,zone.y/iso],zone.r*1.35,...(danger?[2.6,.08,.04]:pal.rgb),75);
    }
    if(dest)ring(dest.x,dest.y/iso,17,1.7,0xffeac4);
    if(preview){
      const {x,y}=preview,z=y/iso,pal=palOf(g.heroClass);
      ring(x,z,g.p.spikeRadius,4,pal.col,4);
      ring(x,z,14,3,0xffffff,4);
      for(let i=1;i<9;i++)ring(mix(g.p.x,x,i/9),mix(g.p.y/iso,z,i/9),3,2,pal.col,4);
    }
    for(const [id,hit] of hits)if((hit.t-=dt)<=0)hits.delete(id);
    const heroPos={x:g.p.x,z:g.p.y/iso};
    actor(g.p,dt,hover,heroPos);
    if(!showcase){
      if(g.minions)for(const mn of g.minions)actor(mn,dt,null,heroPos);
      for(const a of g.enemies)actor(a,dt,hover,heroPos);
      for(const s of poses.values())if(s.dead)actor(s.dead,dt,null,heroPos);
    }

    if(g.orbitals){
      for(const orb of g.orbitals){
        const ox=orb.x,oz=orb.y/iso,evo=orb.evolved;
        b.push(ox,50+sin(clock*6+orb.angle)*5,oz,.35,clock*5+orb.angle,.25);
        b.gem(0,0,0,evo?13:9.5,evo?22:16,evo?13:9.5,evo?0xb8fbff:0x5ed8ff,2);
        if(evo)b.gem(0,0,0,18,6,6,0xffe694,2);
        b.pop();
        glow([ox,50,oz],evo?58:38,evo?'#aef8ff':'#4acdff',.88);
      }
    }

    if(g.gems){
      const gemColors=[0x48beff,0x4cf0a4,0xff527c];
      const gemHex=['#48beff','#4cf0a4','#ff527c'];
      for(const gm of g.gems){
        const gx=gm.x,gz=gm.y/iso;
        const [sx,sy,sc]=project(gx,16,gz);
        if(sc<=0||sx<-60||sx>w+60||sy<-60||sy>h+60)continue;
        const sz=gm.tier===2?10.5:gm.tier===1?8:6.5;
        b.push(gx,13+sin(clock*4+gm.id)*3.5,gz,0,clock*2.5+gm.id);
        b.gem(0,0,0,sz,sz*1.35,sz,gemColors[gm.tier]||0x48beff,2);
        b.pop();
        if(gm.tier>=1||gm.pull)glow([gx,14,gz],gm.tier===2?34:22,gemHex[gm.tier]||'#48beff',gm.tier===2?.7:.45);
      }
    }

    for(const item of g.drops){
      const x=item.x,z=item.y/iso;
      if(item.type==='chest'){drawChest(x,z);continue}
      const col=item.type==='gear'?0xffcb54:item.type==='gold'?0xffd452:item.type==='magnet'?0xa67aff:item.type==='bomb'?0x9bf8ff:item.type==='heal'?0x62ee8c:0xff4835;
      const css='#'+col.toString(16).padStart(6,'0');
      b.push(x,14+sin(clock*3+z)*4,z,.35,clock*2.4,.5);
      if(item.type==='gold')b.gem(0,0,0,7.5,7.5,2.8,col,2);
      else if(item.type==='magnet'||item.type==='bomb')b.gem(0,0,0,10,13,10,col,2);
      else b.box(0,0,0,11,14,11,col,2);
      b.pop();
      glow([x,14,z],item.type==='gold'?24:38,css,item.type==='gold'?.65:.83);
      if(item.type!=='gold'){
        b.rod([x,1,z],[x,41,z],1.5,.1,col,2);
        if(item.type!=='heal')labels.push([x,40,z,item.name,null,css]);
      }
    }
    g.shots.forEach(projectile);
    effects.forEach(attackShape);
    effects=effects.filter(e=>(e.t-=dt)>0);
    for(const p of embers){
      const [x,y,z]=p,l=.93+.08*sin(14*clock+x)+.04*cos(23*clock+z);
      const dir=V3.unit(V3.sub(cam.eye,cam.target)),d=V3.sub(p,cam.target);
      if(V3.dot(d,dir)>125&&abs(d[0]*dir[2]-d[2]*dir[0])<190)continue;
      const dCam=hypot(x-g.p.x,z-g.p.y/iso);
      if(dCam>1550)continue;
      if(grove)light(p,355,.17*l,2.3*l,2.35*l,max(10,75-dCam*.03));
      else if(crypt)light(p,360,.25*l,1.65*l,3.1*l,max(10,75-dCam*.03));
      else if(sanctum)light(p,370,3.8*l,.72*l,.15*l,max(10,75-dCam*.03));
      else light(p,340,3.4*l,1.27*l,.32*l,max(10,75-dCam*.03));
      const gCol1=grove?'#27e7c6':crypt?'#3cd8ff':sanctum?'#ff3610':'#ff6409';
      const gCol2=grove?'#a4fffa':crypt?'#d4fbff':sanctum?'#ffa834':'#ff932a';
      glow(p,123,gCol1,l*.6);glow(p,44,gCol2,.9);
      if(quality>=.5&&dCam<1100){
        for(let j=0;j<5;j++){
          const a=j*2.4,t=clock*9+j*3.5+x;
          const rCol=grove?(j%2?0x30deff:0xa4fffa):crypt?(j%2?0x46dcff:0xd8fbff):sanctum?(j%2?0xff3812:0xffae34):(j%2?0xff7c1e:0xffda64);
          b.rod([x+9*cos(a),y-12,z+9*sin(a)],[x+11*cos(a)+sin(t)*7,y+14+sin(t*1.35)*11+(j===0?16:0),z+sin(t)*6],8,.1,rCol,2);
          const f=(clock*.77+j*.2)%1;
          glow([x+13*sin(a+f*5),y+96*f,z+6*cos(a)],4,gCol2,1-f);
        }
      }
    }

    if(feet.length>17)feet.sort((a,d)=>d[3]-a[3]);
    const topFeet=feet.slice(0,17).map(f=>[f[0],f[1],f[2]]);
    if(lights.length>20)lights.sort((a,d)=>d[7]-a[7]);
    const topLights=lights.slice(0,20);

    lastTriangles=Math.round(b.length/30);
    lastEnemyCount=g.enemies.length;
    lastGemCount=g.gems?g.gems.length:0;

    renderer.render(staticMesh,b,cam,topLights,clock,topFeet,quality,g.mapScale,g.realm,clamp(currentTimeStop,0,1));
    overlayFX(dt);
    if((mapUpdate-=dt)<=0){minimap(g);mapUpdate=currentSurvivors?.1:.06}
  }
  function reset(){
    heroModel.reset();
    poses.clear();hits.clear();lastSparks.clear();effects=[];particles=[];streaks=[];shake=flash=impact=red=0;
    focus[0]=1050;focus[2]=700/iso;goal={...home};orbit={...home};camera();mapUpdate=0;
  }
  function stats(){
    const model=heroModel.stats();
    return {
      triangles:lastTriangles+model.triangles,
      heroModel:model,
      paladin:model,
      fps:Math.round(1000/max(1,frameMs)),
      frameMs:Number(frameMs.toFixed(1)),
      quality,
      enemies:lastEnemyCount,
      gems:lastGemCount,
      particles:particles.length
    };
  }
  resize();
  return {draw,signal,resize,input,dragTarget,pick,rotate,zoom,center,reset,stats,setShowcase,setHeroQuality:heroModel.setQuality,toWorld:(x,y)=>V3.ground(cam,x,y,w,h)};
}
