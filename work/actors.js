'use strict';

// Rig space faces +Z. Poses are sampled from travelled distance and strike phase,
// so the same model works at any frame rate and at arbitrary camera angles.
function createActors() {
  const {sin,cos,PI,sqrt,max,min,abs}=Math;
  const sides=[-1,1], steel=0x859eb0, silver=0xd6e1e3, gold=0xd5ad6e;
  const leather=0x392520, dark=0x10141e, bone=0xcbb99c, teal=0x71ecff;
  const mix=(a,b,t)=>a+(b-a)*t;
  const blend=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
  const ease=(t,a,b)=>{
    const u=max(0,min(1,(t-a)/(b-a)));
    return u*u*(3-2*u);
  };

  function panel(b,a,c,d,e,color,mat=1){
    b.tri(a,c,d,color,mat);b.tri(a,d,e,color,mat);
  }

  // Curved, ridge-backed strips for vanes, hair locks and forged armour flutes.
  // The crease makes the two leaves catch light from opposite directions.
  function vane(b,root,knee,end,width,back,light,shade,mat=1){
    const a=[knee[0]-width[0],knee[1]-width[1],knee[2]-width[2]];
    const c=[knee[0]+width[0],knee[1]+width[1],knee[2]+width[2]];
    const d=[knee[0]+back[0],knee[1]+back[1],knee[2]+back[2]];
    b.tri(root,a,d,light,mat);b.tri(a,end,d,light,mat);
    b.tri(root,d,c,shade,mat);b.tri(c,d,end,shade,mat);
  }

  function crest(b,s,x,y,z,width,height,color,shade,mat=1){
    vane(b,[x,y,z],[x,y-height*.38,z+1],[x+s*height*.1,y-height,z],
      [width,0,0],[0,0,width*.48],color,shade,mat);
  }

  // Midpoint on a sphere around each end, with a projected bend direction
  // keeping elbows out and knees in front of the silhouette.
  function joint(a,b,pole,len) {
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],d2=max(.001,dx*dx+dy*dy+dz*dz);
    const dot=(pole[0]*dx+pole[1]*dy+pole[2]*dz)/d2;
    const x=pole[0]-dot*dx,y=pole[1]-dot*dy,z=pole[2]-dot*dz;
    const k=sqrt(max(0,len*len-.25*d2)/max(.001,x*x+y*y+z*z));
    return [a[0]+dx*.5+x*k,a[1]+dy*.5+y*k,a[2]+dz*.5+z*k];
  }

  function legs(b,pose,look,height,out) {
    const {hero,boss,guard,plate,edge,cloth}=look;
    const {speed,cycle,lean,sideAngle,dash,swing}=pose;
    b.push(0,0,0,0,sideAngle);
    for(const s of sides) {
      // A straight line while planted, then a smooth arc past the other ankle.
      // Stance covers 38% of one complete 136-unit stride.
      const u=(cycle+(s>0?.5:0)+1)%1;
      const lift=max(0,sin(PI*(u-.38)/.62));
      const reach=u<.38?25.84-136*u:-25.84*cos(PI*(u-.38)/.62);
      const stride=mix(s*(6+5*swing),reach,speed);
      const hip=[s*(boss?9.5:7.5),height,0];
      const ankle=[s*(11+3*swing-2*speed),6+lift*17*speed+dash*(s<0?13:3),stride+s*dash*18-lean*2];
      const knee=joint(hip,ankle,[s*.14,0,1],guard?28.9:30.5);
      const r=guard?4.5:boss?8.2:6.9;
      b.rod(hip,knee,r,r*.69,guard?0x705c46:dark,guard?0:5);
      b.rod(blend(hip,knee,.31),blend(hip,knee,.61),r*1.01,r*.89,guard?cloth:leather,5);
      b.rod(knee,ankle,r*.84,r*.52,guard?bone:plate,guard?0:1);
      b.rod(blend(knee,ankle,.16),blend(knee,ankle,.67),r*.97,r*.69,plate,1);
      b.ball(knee[0],knee[1],knee[2]+2,r*.92,r*.83,r*.78,plate,1);
      b.rod(blend(knee,ankle,.19),blend(knee,ankle,.24),r*.99,r,edge,1);
      const high=[knee[0],knee[1]+r,knee[2]+r*.71],low=blend(knee,ankle,.9);
      low[2]+=r*.56;
      vane(b,high,[knee[0],knee[1]-.6*r,knee[2]+r*.89],low,[r*.81,-1.4,0],[0,0,3],hero?steel:plate,hero?silver:edge);
      if(!guard){
        crest(b,s,knee[0],knee[1]+8,knee[2]+r+1.6,r*.42,14,edge,silver);
        b.rod(blend(knee,ankle,.69),blend(knee,ankle,.75),r*.72,r*.7,edge,1);
      }
      b.push(ankle[0],ankle[1],ankle[2],lift*speed*max(0,.96-u)*1.9,.11*s);
      b.box(0,-4,3,r*1.44,3.1,18,0x1e1715);
      b.ball(0,-.7,4.9,r*.77,4.35,10,plate,1);
      if(!guard){
        for(let j=0;j<3;j++){
          b.push(0,2-j*.88,4+j*3.4,.27);
          b.box(0,0,0,r*1.38-j*.5,2.2,3.7,j===0?edge:steel,1);
          b.pop();
        }
      }
      if(!guard)b.tube(0,3,0,r*.68,r*.77,5,leather);
      out.feet.push(b.point(0,-5,5));
      b.pop();
    }
    b.pop();
  }

  function cloak(b,look,p) {
    const {hero,guard,boss,cloth,shadow,edge}=look;
    const {time,speed,dash,swing,lean,phase}=p;
    const cols=hero?18:boss?12:7,rows=hero?15:boss?10:5;
    const force=.73*speed+.91*dash+.23*swing;
    const length=look.mantle||(guard?62:boss?84:hero?87:92);
    // Two independent tails. The inner overlap opens on the downstroke.
    for(const s of sides){
      const fabric=[];
      let previous=[];
      for(let j=0;j<=rows;j++){
        const v=j/rows, row=[];
        const fold=sin(time*3.7+phase-6*v+s*ease(v,.52,1));
        for(let i=0;i<=cols;i++){
          const u=i/cols;
          const wrinkle=sin(u*11+.6*fold+.5*phase+v*1.5+s*u*.7);
          const hem=hero?10*u*u+5*(1-u)**6:7*sin(i*16.72+phase)+4*sin(i*2.1)+u*4;
          const taper=hero?1:.77;
          const x=s*((18+v*(17-6*(1-taper)))*u+ease(v,.57,1)*(4+force*8))+v*v*fold*6;
          const y=37-v*length+v*v*(15*force+3*fold+7*u*u)+hem*(v**5)-v*9*lean;
          const z=-12-v*(25+force*42)+wrinkle*(2+v*3)+6*u*u+v*v*(fold*7+3*sin(4*u+time*3));
          row.push([x,y,z,.5+.5*s*u,v]);
          if(i&&j){
            const tone=wrinkle<-.45?shadow:cloth;
            if(look.regalia&&(i>=cols-3||i<=3||j===rows-1)){
              // Coloured outer brocade follows the animated fold of the cloak.
              const lift=v=>[v[0],v[1],v[2]-.45];
              panel(b,lift(previous[i-1]),lift(previous[i]),lift(row[i]),lift(row[i-1]),tone,5);
            }
            if((hero||boss)&&(i===cols||i===1&&v>.68)){
              const id=i===1?0:i,k=i===1?1:i-1;
              const a=previous[id],c=row[id],d=blend(c,row[k],.36),e=blend(a,previous[k],.36);
              d[2]-=.5;e[2]-=.5;
              panel(b,a,c,d,e,edge);
            }
            if(hero&&j===rows){
              const a=row[i-1],c=row[i],d=blend(c,previous[i],.14),e=blend(a,previous[i-1],.14);
              d[2]-=.48;e[2]-=.48;
              panel(b,a,c,d,e,edge);
            }
            if(!hero&&j===rows&&i%2){
              const a=row[i-1],c=row[i];
              b.tri(a,c,[a[0]+2,a[1]-7-sin(phase+i)*5,a[2]-3],tone,5);
            }
          }
        }
        fabric.push(row);previous=row;
      }
      const cMat=look.fabric||(hero?(look.cls==='paladin'||look.cls==='pyro'||look.cls==='wraith'?10:look.cls==='valkyrie'?11:9):10);
      b.patch(fabric,cMat);
    }
  }

  function coat(b,look,p,height) {
    const {hero,mage,boss,edge,cloth,shadow}=look;
    b.push(0,height+1,0,0,-.08*p.step);
    b.push(0,-6,0,0,0,0,1,1,.77);
    b.tube(0,0,0,17.5,13.8,14,shadow,5);
    b.pop();
    if(mage){
      b.push(0,-18,-4,.19,0,0,1,1,.81);
      b.tube(0,0,0,21,12,42,shadow,5);
      for(let i=0;i<10;i++){
        const a=i*.2*PI;
        b.push(0,0,0,0,a);
        const wave=sin(p.time*2.4+i*4+p.phase);
        b.tri([-8,13,12],[8,13,12],[3+wave*4,-33+wave*8,26+wave*3],i%2?cloth:shadow,5);
        if(i%2===0)b.rod([0,12,13],[2+wave*3,-27+wave*7,24+wave*2],1,.28,edge,1);
        b.pop();
      }
      b.pop();
    }else{
      for(const s of sides){
        b.push(12*s,-2,0,-.14+p.step*.22*s,0,.21*s);
        for(let j=0;j<(look.guard?2:4);j++){
          const y=-j*3.75,k=1+j*.32;
          const a=[s*(1+k),y+1,-10],c=[s*(1+k),y+1,10];
          const d=[s*(3+k),y-5,8],e=[s*(3+k),y-5,-9];
          const bevel=blend(a,c,.5),ridge=blend(e,d,.5);
          bevel[0]+=s*2;ridge[0]+=s*2.5;
          const seg=(p,t,v)=>[...p,t,v];
          b.patch([[seg(a,0,0),seg(bevel,.5,0),seg(c,1,0)],[seg(e,.04,1),seg(ridge,.5,1),seg(d,.96,1)]],12);
          panel(b,d,e,[e[0],e[1]-1,e[2]],[d[0],d[1]-1,d[2]],edge);
          panel(b,a,c,[c[0]-s*4,c[1],c[2]],[a[0]-s*4,a[1],a[2]],dark);
        }
        b.pop();
      }
      for(const s of sides){
        const n=hero?7:4;
        const length=hero?44:boss?38:31;
        let a=[0,-1,13],c=[s*13,-1,9];
        const skirt=[];
        for(let j=1;j<=n;j++){
          const v=j/n, knee=sin(v*PI);
          const z=13+v*(6+10*s*p.step)+knee*6;
          const d=[s*(13+v*5),-length*v+v*v*8,z-7];
          const e=[s*v*(3+p.speed*6),-length*v-v*v*3*s,z];
          const mid=blend(d,e,.46);mid[2]+=2;
          const top=blend(a,c,.54);top[2]+=2;
          if(j===1)skirt.push([[...a,.5,0],[...top,.5+.25*s,0],[...c,.5+.5*s,0]]);
          skirt.push([[...e,.5,v],[...mid,.5+.25*s,v],[...d,.5+.5*s,v]]);
          if(hero||boss){
            const q=blend(a,top,.15),r=blend(e,mid,.15);q[2]+=.4;r[2]+=.4;
            panel(b,a,q,r,e,edge);
          }
          a=e;c=d;
        }
        const sMat=look.fabric||(hero?(look.cls==='paladin'||look.cls==='pyro'||look.cls==='wraith'?10:look.cls==='valkyrie'?11:9):10);
        b.patch(skirt,sMat);
      }
    }
    b.pop();
  }

  function cuirass(b,look) {
    const {hero,edge,plate}=look;
    for(const s of sides) {
      // Continuous vaulted chest, with a steel keel and tapering flying ribs.
      const shell=[];
      const rings=[[9,12.5,11.3],[13,14.3,12],[20,17,15],[27,18.3,15.6],[33,17,12],[36,12,9]];
      for(const [y,w,d] of rings){
        const row=[];
        for(let i=0;i<=12;i++){
          const a=i*PI/24;
          row.push([s*w*sin(a),y-2*cos(a),d*cos(a)+cos(a)**15,.5+s*i/24,(36-y)/27]);
        }
        shell.push(row);
      }
      b.patch(shell,11);
      for(let k=0;k<3;k++){
        const y=17+k*5;
        const center=[0,y-4,14+(k?3.6:0)],mid=[s*(7+k),y+1,14.1+(k?1.6:0)],end=[s*(14+k),y+6,8];
        vane(b,center,mid,end,[s*1.8,-1.9,0],[0,0,1.25],hero?silver:plate,plate);
        b.rod(center,mid,.82,.74,k===2?edge:steel,1);
        b.rod(mid,end,.75,.24,edge,1);
      }
      for(let k=0;k<3;k++){
        const y=8+k*4;
        vane(b,[0,y-3,13.4],[s*6,y-1,12.4],[s*13,y+3,6],[s*.4,-1.4,0],[0,0,1.2],plate,hero?steel:0x352d2d);
      }
      b.rod([0,10,13],[0,28,17],1,.72,edge,1);
      b.rod([s*2,26,17],[s*11,32,12],.83,.7,edge,1);
    }
  }

  function collar(b,look){
    const {hero,mage,cloth,shadow,edge}=look;
    b.push(0,35,-3,.18,0,0,1,.77,.95);
    b.tube(0,0,0,15.7,13.4,10,shadow,5);
    b.tube(0,4,0,13.5,14.4,4,cloth,5);
    for(let i=0;i<26;i++){
      const a=i*PI/13;
      if(cos(a)>.74)continue;
      const x=sin(a),z=cos(a),noise=sin(i*3.7);
      const root=[x*10,5,z*10],middle=[x*16,5+3*noise,z*15];
      const tip=[x*(20+noise*4),-5+noise*5,z*21];
      vane(b,root,middle,tip,[4*z,0,-4*x],[x*3,1,z*3],
        hero?0xd9dfde:mage?cloth:0x554747,hero?0x8397a6:shadow,hero?6:5);
      if(hero){
        const ridge=[x*14,8+noise*2,z*12];
        vane(b,root,ridge,[tip[0],-1+3*noise,tip[2]],[2*z,0,-2*x],[0,2,0],silver,steel,6);
      }
    }
    b.pop();
    for(const s of sides){
      b.rod([s*17,34,-5],[s*9,33,10],2.9,2.1,cloth,5);
      b.ball(s*10,32,12,3.2,3.2,1.8,edge,1);
      b.rod([s*10,32,13],[0,27,17],.95,.88,edge,1);
      b.rod([s*10,31,13],[0,24,17],.48,.66,edge,1);
    }
    crest(b,0,0,31,17,4.35,13,edge,0x9a6437);
    const coreA=look.gemA||(hero?teal:0xff401c), coreB=look.gemB||(hero?0x29a6ff:0xff8e1c);
    crest(b,0,0,29,18.8,2.45,8.8,coreA,coreB,2);
  }

  function torso(b,look,p) {
    const {hero,guard,mage,boss,plate,edge,cloth,shadow}=look;
    b.push(0,0,0,0,0,0,1,1,.72);
    b.tube(0,18,0,12.7,boss?23:18,29,mage?cloth:guard?dark:plate,mage?5:1);
    b.tube(0,3,0,14,14.7,7,leather);
    b.tube(0,6,0,14.6,14.9,1.6,edge,1);
    if(hero||boss){
      b.tube(0,10,0,14.4,15.9,4,dark,1);
      b.tube(0,14,0,15.9,17,1.55,edge,1);
    }
    b.tube(0,34,0,13,11,9,shadow);
    b.pop();
    b.box(0,3,11,8,6,2.8,edge,1);
    crest(b,0,0,6,12,3.5,8,steel,plate);
    if(hero||boss)cuirass(b,look);
    for(const s of sides){
      if(guard){
        for(let i=0;i<4;i++){
          const y=30-i*4.8;
          b.rod([s*(15-i),y-1,5],[s*9,y,11.8-i*.45],1.54,1.67,bone);
          b.rod([s*9,y,11.8-i*.45],[s*1.1,y-2.3,13-i*.49],1.68,1.08,bone);
        }
        b.rod([s*1.4,31,12.4],[s*1.4,13,11.2],1.4,1.18,bone);
        b.rod([0,33,11],[s*14,32,8],2,2.8,bone);
        b.rod([s*17,34,1],[s*9,33,10],3,2.2,cloth,5);
        b.ball(s*10,32,12,2.9,2.9,1.9,edge,1);
      }else if(mage){
        b.rod([s*14,33,8],[s*4,6,12],1.15,.75,edge,1);
        for(let k=0;k<4;k++){
          const x=s*(10-k);
          crest(b,s,x,25-k*4,11,2.5,6,edge,plate);
        }
      }
    }
    if(!guard)collar(b,look);
    else{
      b.rod([-14,33,10],[2,20,14],2.5,2.5,leather);
      b.rod([2,20,14],[13,8,7],2.5,2.38,leather);
      b.rod([-6,26,13],[-3,24,14],3,3,edge,1);
    }
    b.tube(0,40,1,5.8,5.2,12,guard?bone:dark);
    cloak(b,look,p);
  }

  // Sculpted front and sides. Each row sets height, cheek width, depth
  // and the bridge or jaw projection at that latitude. The back of the
  // skull is a separate rounded volume under the hair or helmet.
  function faceGrid(skull){
    const rings=skull?[
      [9.8,9.5,8.4,0,.02],[6,11.1,10.8,.1,.13],[4.6,11.4,11.3,.1,.17],
      [2.2,11,10.3,1,.26],[-.3,11.2,10.9,1,.37],[-2.5,10.2,11.4,.3,.45],
      [-4.4,8.8,11.4,.2,.56],[-6.1,8.1,11.8,.2,.65],[-7.1,8.2,11.1,.2,.70],
      [-8,8,11.2,.2,.75],[-10.3,6,10.1,.1,.9],[-11.3,3.5,7.4,0,.98]
    ]:[
      [10,8,7.6,0,.012],[6,9.5,9.9,.16,.11],[3,9.8,10.2,.45,.24],
      [1,9.8,9.98,1.14,.31],[-.8,9.5,10.28,1.55,.39],[-2.35,9.2,10.25,2.47,.49],
      [-3.45,9,10.16,2.84,.54],[-4.15,8.8,10.08,1.49,.58],[-5.3,8.62,10.41,.48,.63],
      [-6.4,8.4,10.65,.39,.70],[-7.3,8,10.18,.36,.75],[-8.6,7.8,10.29,.28,.81],
      [-10.4,5.9,10.02,.12,.89],[-11.34,4,9.53,0,.945],[-11.91,2.4,7.48,0,.98]
    ];
    const cols=skull?16:24;
    return rings.map(([y,width,depth,nose,v])=>{
      const row=[];
      for(let i=0;i<=cols;i++){
        const angle=(i/cols-.5)*PI,x=sin(angle);
        const u=.5+x*(skull?.49:.424)*width/(skull?11.4:9.8);
        const socket=Math.exp(-(((Math.abs(u)-.184)/.104)**2)-((v-(skull?.265:.31))/.078)**2);
        const bridge=nose*Math.exp(-((x*5)**2));
        const z=(1.5+(depth-1.5)*cos(angle)**.86)+bridge-socket*(skull?2.9:.76);
        row.push([x*width,y,z,u,v]);
      }
      return row;
    });
  }
  const human=faceGrid(false),skeleton=faceGrid(true);
  function hair(b,p){
    // Interleaved, tapered locks anchored under the diadem.
    b.ball(0,5.5,-2.4,10.85,10.35,11.5,0x92a1ad,6);
    for(let j=0;j<21;j++){
      const angle=1+j*.213,curvature=sin(j*6.71),locks=[];
      const length=27+cos(j*4.2)*3.9-4*cos(angle);
      for(let i=0;i<=8;i++){
        const v=i/8,sway=sin(v*4+p.time*2.9+j*.45)*v*v;
        const spread=(.21+.036*curvature)*(1-.96*v**5);
        const row=[];
        for(let k=0;k<=4;k++){
          const u=k/4,t=angle+spread*(u*2-1)+v*.064*curvature;
          const r=5+6.4*sin(min(1,v*2)*PI*.5)+v*v*2+sin(u*PI)*1.44;
          const x=sin(t)*r+v*v*(sway*1.91+curvature);
          const y=15-length*v+v*v*(sway+p.speed*6);
          const z=cos(t)*r-1-v*v*(p.speed*12+4+sway*1.72);
          row.push([x,y,z,.13+.16*(j%4)+u*.18,v]);
        }
        locks.push(row);
      }
      b.patch(locks,15);
    }
  }

  function guise(cls,plate,cloth,edge,gemA,fabric,mantle,shoulder){
    return {hero:true,regalia:true,cls,plate,cloth,edge,gemA,fabric,mantle,shoulder,
      shadow:(cloth&0xfefefe)>>>1,gemB:(gemA&0xfefefe)>>>1};
  }

  // Curved gold bands and crescent blades in the plane of the current attachment.
  function arc(b,x,y,z,r,width,from,to,color,mat=1,taper=false){
    const count=24;
    let a,c;
    for(let i=0;i<=count;i++){
      const t=i/count,angle=mix(from,to,t),w=width*(taper?sin(PI*t):1);
      const d=[x+(r+w)*cos(angle),y+(r+w)*sin(angle),z];
      const e=[x+(r-w)*cos(angle),y+(r-w)*sin(angle),z+1];
      if(i)panel(b,a,c,e,d,color,mat);
      a=d;c=e;
    }
  }

  function regalia(b,look,p){
    const {cls,cloth,plate,edge,gemA,shadow}=look,time=p.time;
    const masked=cls==='reaper'||cls==='sentinel'||cls==='geomancer'||cls==='necro';
    if(masked){
      b.ball(0,1,-1,12.5,14,12.2,cls==='necro'?shadow:plate,cls==='necro'?5:1);
      b.ball(0,.3,6,10.7,10,7.4,dark);
      for(const s of sides){
        b.rod([s*1,.8,13.7],[s*7,2,12],.84,1.1,gemA,2);
        b.rod([s*8,6,10],[s*7,-10,9],2,1.7,cls==='necro'?bone:edge,cls==='necro'?0:1);
      }
      if(cls==='necro'){
        b.ball(0,6,-4,14.8,14.5,15.4,shadow,5);
        b.rod([0,13,-4],[0,22,-22],10.5,1.4,cloth,5);
        for(const s of sides){
          b.rod([0,11,14],[s*12,5,8],2.6,3.1,cloth,5);
          b.rod([s*12,5,8],[s*13,-14,10],3.6,1.6,shadow,5);
          b.rod([s*6,-4,13],[s*3,-11,14],1.8,.5,bone);
          b.gem(s*9,12,7,2.4,6.5,2.4,gemA,2);
        }
        b.gem(0,14,12,3.2,8,2.6,bone,0);
        b.gem(0,12,13.5,1.8,4.2,1.4,gemA,2);
      }
    }else{
      b.patch(human,13);
      b.ball(0,0,-1.4,9.45,11.35,9.46,0xaf8069);
      b.ball(0,5.5,-2.1,10.9,10.3,11.5,shadow,6);
      for(const s of sides){
        b.ball(s*3.75,1,8.96,.82,.39,.51,gemA,2);
        for(let i=0;i<5;i++){
          const length=(cls==='monk'||cls==='gunslinger'?15:26)+5*sin(i*3.7);
          const end=[s*(12+i*1.7),10-length,-4-3.7*i-8*p.speed+sin(4*time+i)*1.9];
          const mid=[s*(10+i*.6),2,5-4*i];
          vane(b,[s*6,13,-1],mid,end,[s*1,0,4],[s*2,0,0],i%2?cloth:plate,shadow,6);
        }
      }
    }
    b.tube(0,6,0,11.9,12.2,2.1,edge,1);
    if(cls==='necro'){
      // Bone crown spikes mounted on hood
    }else if(cls==='stormranger'){
      b.ball(0,6,-3,13.5,13.2,14.2,cloth,5);
      b.rod([0,12,-2],[0,19,-18],9,1.2,plate,5);
      for(const s of sides){
        b.rod([0,9,13],[s*11,5,8],1.6,2.1,edge,1);
        for(let j=0;j<3;j++){
          vane(b,[s*(9+j),7+j*2,5-j*3],[s*(17+j*2),14+j*3,-5-j*4],[s*(23+j*2),22+j*3,-16-j*4],[1,3.4,1],[0,0,1.8],j===1?gemA:edge,cloth,2);
        }
      }
      b.gem(0,9,13.2,2.6,6.5,2,gemA,2);
    }else if(cls==='chrono'){
      for(let j=-3;j<=3;j++){
        const x=j*4.2,h=15-abs(j)*2.2;
        b.push(x,11.5,10.5-j*j*.9,.06,0,-.16*j);
        b.gem(0,0,0,2.2,h,2,j%2===0?edge:gemA,j%2===0?1:2);
        b.pop();
      }
      b.push(0,18+sin(time*2.6)*2,-3,.12,time*1.3,0);
      arc(b,0,0,0,16.5,1.4,0,PI*2,edge,1);
      for(let k=0;k<4;k++){
        const a=k*PI*.5;
        b.gem(17*cos(a),0,17*sin(a),2.4,4.5,2.4,gemA,2);
      }
      b.pop();
    }else if(cls==='ranger'||cls==='reaper'){
      const hood=cls==='ranger'?cloth:shadow;
      b.ball(0,6,-4,14,14,15,hood,5);
      b.rod([0,12,-3],[0,21,-21],10,1.2,hood,5);
      for(const s of sides){
        b.rod([0,10,14],[s*11,5,8],2.5,3,hood,5);
        b.rod([s*11,5,8],[s*13,-14,10],3.6,1.5,hood,5);
        b.rod([0,8,14],[s*10,4,10],.75,.9,edge,1);
        if(cls==='reaper'){
          b.rod([s*11,4,3],[s*18,13,-2],3,2,edge,1);
          b.rod([s*18,13,-2],[s*12,30,-8],2,.1,bone);
          b.rod([s*6,-3,13],[s*2,-10,14],2,.4,bone);
        }
      }
      if(cls==='ranger')vane(b,[8,9,6],[15,18,-6],[21,23,-23],[1,4,1],[2,0,1],gemA,cloth);
    }else if(cls==='bard'||cls==='gunslinger'||cls==='stormcaller'){
      const storm=cls==='stormcaller',bard=cls==='bard',w=bard?16:storm?22:21;
      b.push(0,7,0,.08,0,bard?.25:-.1);
      b.tube(0,0,0,w,w-.5,1.8,plate,5);
      b.tube(0,-.8,0,w+.5,w+.5,.83,edge,1);
      if(storm){
        b.rod([0,1,0],[1,16,-2],13,7,cloth,5);
        b.rod([1,16,-2],[10,27,-12],7.4,2,plate,5);
        b.rod([10,27,-12],[18,18,-16],2.3,.1,edge,1);
        b.gem(18,15,-16,2.4,4,2.4,gemA);
      }else if(bard){
        b.ball(3,4,-2,14,8,14,cloth,5);
        for(let j=0;j<3;j++)vane(b,[9,2,6],[19+j,15+j*2,-3],[28-j*4,21+3*j,-10],[1,3,1],[0,0,2],j===1?gemA:edge,cloth,6);
      }else{
        b.tube(0,6,0,12.4,10.3,14,shadow,5);
        b.tube(0,3,0,12.7,12,3.8,leather);
        b.gem(0,3,13,3,4,1.2,gemA);
        b.ball(0,-6,8,9.7,6,5,cloth,5);
      }
      b.pop();
    }else if(cls==='alchemist'){
      for(const s of sides){
        b.rod([s*5,2,9],[s*5,2,14],4.7,4.6,edge,1);
        b.rod([s*5,2,14],[s*5,2,14.6],3.5,3.5,gemA,2);
        b.rod([s*7,11,-5],[s*12,17,-9],2.9,1.1,edge,1);
      }
      b.rod([0,-4,9],[0,-12,21],5.6,1.5,plate,1);
    }else if(cls==='monk'){
      b.ball(0,17,-6,6.5,6,6,shadow,6);
      b.tube(0,13,-5,5.4,5.8,2.7,edge,1);
      b.tube(0,5,0,12.2,12.4,4,cloth,5);
      for(const s of sides){
        vane(b,[s*6,6,-7],[s*11,11,-18],[s*14,9+4*sin(time*4+s),-37],[0,3,1],[s*1.5,0,0],cloth,edge,5);
      }
    }else if(cls==='berserker'||cls==='druid'){
      for(const s of sides){
        const antler=cls==='druid',tip=[s*25,antler?33:21,-11];
        const base=[s*8,6,2],fork=[s*20,13,-4];
        b.rod(base,fork,antler?3.4:5,antler?2.4:4,antler?leather:bone);
        b.rod(fork,tip,antler?2.7:4,antler?1.2:2.6,edge,1);
        if(antler){
          b.rod([s*21,18,-6],[s*34,25,-8],2,.15,edge,1);
          b.rod([s*15,10,-2],[s*13,22,-2],1.9,.1,edge,1);
          vane(b,base,[s*17,7,4],[s*22,1,3],[1,3,1],[0,0,3],gemA,cloth,5);
        }else{
          b.rod(tip,[s*21,30,2],2.6,.1,bone);
          b.rod([s*7,3,8],[s*5,-8,11],1.5,.6,cloth,5);
        }
      }
    }else if(cls==='sentinel'){
      b.rod([0,7,12],[0,-9,14],3,1.1,edge,1);
      b.box(0,-6,11,12,8,4,plate,1);
      for(let j=-2;j<=2;j++)b.box(j*2,-6,13.2,.7,5,1,dark);
      for(let j=0;j<8;j++){
        vane(b,[0,12,7-2*j],[0,24,4-3*j],[0,28-j,1-4*j],[3,0,2],[0,2,0],j%2?silver:cloth,plate,6);
      }
    }else if(cls==='geomancer'||cls==='tide'){
      for(let j=-2;j<=2;j++){
        const x=j*5.6,h=13-Math.abs(j)*2;
        b.push(x,12,9-j*j*2,.05,0,-.21*j);
        b.gem(0,0,0,3.8,h,3.7,cls==='tide'?silver:plate,1);
        b.gem(0,0,3,1.7,h*.72,1.3,gemA);
        b.pop();
      }
      if(cls==='tide')for(const s of sides){
        for(let i=0;i<3;i++)vane(b,[s*9,3,-1],[s*16,7-i*3,-5],[s*24,18-i*6,-12],[0,3,-1],[2,0,1],gemA,cloth,5);
      }
    }else{
      const moon=cls==='oracle';
      b.push(0,8+sin(time*2)*1.6,-12,0,0,moon?.3:time*.32);
      arc(b,0,0,0,22,moon?4:1.4,moon?.11*PI:0,moon?1.89*PI:2*PI,edge,1,moon);
      for(let i=0;i<12;i++){
        const a=i*PI/6;
        b.gem(25*cos(a),25*sin(a),0,1.5,i%3?1.5:4,1.6,gemA);
      }
      b.pop();
      if(moon)b.box(0,1,10,18,4,2,plate,5);
    }
    b.gem(0,6,12.3,2.1,3.6,1.3,gemA);
  }

  function flask(b,look,scale){
    b.push(0,0,0,0,0,0,scale);
    b.tube(0,0,0,2.7,2.6,13,look.edge,1);
    b.tube(0,-6,0,7.2,3,6,look.plate,1);
    b.ball(0,-12,0,7.4,7.5,7.4,look.gemA,2);
    b.tube(0,-15,0,7,7.6,2.1,look.edge,1);
    b.gem(0,-20,0,3,5,3,look.plate,1);
    b.pop();
  }

  function mantleOrnament(b,look,p){
    const {cls,edge,cloth,plate,gemA,shadow}=look;
    if(cls==='ranger'||cls==='stormranger'){
      b.push(-8,22,-18,-.22,0,.54);
      b.tube(0,0,0,5,7,47,cls==='stormranger'?plate:leather);
      for(const y of [-21,13,22])b.tube(0,y,0,7,7.4,2,edge,1);
      for(let j=-2;j<=2;j++){
        const h=38+3*cos(j*1.8);
        b.rod([j*2,21,0],[j*2,h,0],.7,.7,edge,1);
        b.gem(j*2,h,j%2,1.5,6,2.2,gemA,cls==='stormranger'?2:5);
      }
      b.pop();
      if(cls==='stormranger'){
        for(const s of sides){
          vane(b,[s*11,30,-11],[s*21,36,-17],[s*30,44+sin(p.time*5)*3,-24],[0,3.2,1.2],[0,0,2],gemA,edge,2);
        }
      }
    }else if(cls==='necro'){
      for(const s of sides){
        const bob=sin(p.time*2.8+s*1.5)*4;
        b.push(s*24,38+bob,-17,0,s*.3+sin(p.time*1.4)*.25,0);
        b.orb(0,0,0,6.8,7.4,7.2,bone);
        b.gem(-2.4,1,6.8,1.5,1.2,1.2,gemA,2);
        b.gem(2.4,1,6.8,1.5,1.2,1.2,gemA,2);
        b.rod([0,-5,0],[0,-16-bob*.4,-3],4.5,.4,gemA,2);
        b.pop();
      }
    }else if(cls==='chrono'){
      // Dual counter-rotating golden celestial astrolabe rune rings behind back
      b.push(0,26,-27,0,0,p.time*.78);
      arc(b,0,0,0,38,2.4,0,PI*2,edge,1);
      arc(b,0,0,0,34,.95,0,PI*2,gemA,2);
      for(let j=0;j<12;j++){
        const a=j*PI/6,x=cos(a),y=sin(a);
        b.rod([x*32,y*32,0],[x*43,y*43,0],j%3?1.2:2.1,j%3?.6:1.1,j%3?edge:gemA,j%3?1:2);
        if(j%3===0)b.gem(x*38,y*38,1.5,3.2,3.2,2.2,gemA,2);
      }
      b.pop();
      b.push(0,26,-25,.36,.28,-p.time*1.25);
      arc(b,0,0,0,26,1.9,0,PI*2,edge,1);
      arc(b,0,0,0,22,.85,0,PI*2,gemA,2);
      b.rod([0,0,0],[24,0,0],1.6,.4,edge,1);
      b.rod([0,0,0],[0,18,0],1.9,.5,gemA,2);
      b.gem(0,0,0,5,5,3.5,gemA,2);
      b.pop();
    }else if(cls==='alchemist'){
      b.box(0,22,-21,28,27,11,leather);
      for(const s of sides){
        b.push(s*10,35,-27,.04,0,s*.08);
        flask(b,look,1.06);
        b.pop();
      }
    }else if(cls==='necro'){
      b.rod([0,40,0],[16,54,0],3.2,2.2,bone);
      b.rod([16,54,0],[14,72,0],2.2,1.2,bone);
      b.rod([14,72,0],[-6,78,0],2,.8,edge,1);
      b.rod([0,40,0],[-14,52,0],2.8,1.5,bone);
      b.rod([-14,52,0],[-10,68,0],1.6,.3,edge,1);
      b.rod([6,74,0],[6,60+throb*2,0],.9,.9,edge,1);
      b.gem(6,54+throb*2,0,7.5,11,7.5,gemA,2);
      b.orb(0,46,2,5.5,6,5.5,bone);
      tip=[6,54+throb*2,0];
    }else if(cls==='chrono'){
      b.push(0,62,0,0,time*1.1,PI*p.wind);
      arc(b,0,0,0,18,1.8,0,PI*2,edge,1);
      b.push(0,0,0,.45,time*1.6,0);
      arc(b,0,0,0,14,1.1,0,PI*2,gemA,2);
      b.pop();
      for(const s of sides){
        b.tube(0,s*12,0,9.5,9.5,2.6,edge,1);
        b.rod([0,0,0],[0,s*11,0],1.2,7.2,gemA,2);
        b.rod([s*8,-12,0],[s*8,12,0],1.1,1.1,edge,1);
      }
      b.gem(0,0,0,3.8,5.5,3.8,0xfff6c4,2);
      b.pop();
      tip=[0,78,0];
    }else if(cls==='chronist'){
      b.push(0,21,-26,0,0,p.time*.53);
      arc(b,0,0,0,28,1.75,0,PI*2,edge);
      arc(b,0,0,0,22,.8,0,PI*2,gemA,2);
      for(let j=0;j<12;j++){
        const x=cos(j*PI/6),y=sin(j*PI/6);
        b.rod([x*24,y*24,0],[x*32,y*32,0],1.4,.75,j%3?edge:gemA,j%3?1:2);
      }
      b.rod([0,0,0],[23,0,0],1.4,.3,edge,1);
      b.rod([0,0,0],[0,16,0],1.6,.45,edge,1);
      b.pop();
    }else if(cls==='monk'){
      for(let j=0;j<15;j++){
        const a=j*PI*2/15;
        b.orb(19*cos(a),31-12*sin(a),19*sin(a),3.6,3.6,3.6,j%3?leather:gemA,j%3?0:2);
      }
    }else if(cls==='druid'||cls==='tide'||cls==='reaper'){
      for(const s of sides)for(let j=0;j<4;j++){
        const y=39-j*6,spread=44-4*j+3*sin(p.time*2+j);
        vane(b,[s*9,y-4,-14],[s*23,y+4,-19],[s*spread,y+20-9*j,-29],[0,4.8,1],[0,1,-3],j%2?plate:cloth,shadow,5);
        b.rod([s*20,y+4,-20],[s*spread,y+20-9*j,-29],1,.1,edge,1);
      }
    }
    for(const s of sides){
      b.rod([0,16,16],[s*14,32,11],1.9,2.3,cloth,5);
      b.rod([0,15,17],[s*16,32,11],.65,.8,edge,1);
    }
  }

  function sidearm(b,look,p){
    const {plate,edge,gemA,cloth}=look;
    if(look.cls==='monk'){
      b.tube(0,1,0,8.1,10.2,12,plate,1);
      b.tube(0,-4,0,9.3,9.6,3,edge,1);
      b.tube(0,7,0,10.6,9.1,3,edge,1);
      b.ball(0,11,0,8.9,7.8,8.9,cloth,5);
      for(let i=0;i<5;i++){
        const t=i*PI*.4;
        b.gem(8*sin(t),10,8*cos(t),2,8,2,gemA);
      }
      return;
    }
    b.box(0,0,-3,5,8,16,leather);
    b.box(0,11,4,7,26,7,plate,1);
    b.tube(0,12,6.5,3.2,2.7,32,edge,1);
    b.tube(0,25,6.5,3.9,3.9,5,plate,1);
    b.tube(0,28,6.5,2,2,2,gemA,2);
    b.tube(0,8,1,5.4,5.4,8,edge,1);
    if(p.swing>.8)b.gem(0,36,6.5,3,10,3,gemA);
  }

  function offhand(b,look,p){
    const {cls,edge,plate,gemA}=look;
    if(cls==='monk'||cls==='gunslinger')sidearm(b,look,p);
    else if(cls==='sentinel'){
      b.push(0,0,6,-.3,-.2,-.3);
      for(const s of sides){
        const top=[0,31,7],side=[s*20,19,0],base=[s*15,-17,0],heel=[0,-32,7],hub=[0,2,12];
        b.tri(hub,top,side,plate,1);b.tri(hub,side,base,plate,1);b.tri(hub,base,heel,plate,1);
        b.rod(top,side,1.6,2.2,edge,1);b.rod(side,base,2.2,2,edge,1);b.rod(base,heel,2,1.1,edge,1);
        b.rod(hub,[s*14,12,5],2,1,gemA,2);
      }
      b.rod([0,24,9],[0,-26,10],2,1,edge,1);
      b.gem(0,2,13,6,13,4,gemA);
      b.pop();
    }else if(cls==='alchemist')flask(b,look,.8);
    else if(cls==='necro'){
      b.push(0,5+sin(p.time*4)*3,8,0,p.time*1.5,0);
      b.gem(0,0,0,6.5,8.5,6.5,gemA,2);
      arc(b,0,0,0,10,1.2,0,PI*2,edge,1);
      b.pop();
    }else if(cls==='chrono'){
      b.push(0,6+sin(p.time*3.2)*2.5,9,.3,p.time*2.2,0);
      arc(b,0,0,0,11,1.3,0,PI*2,edge,1);
      b.gem(0,0,0,4.5,6.5,4.5,gemA,2);
      b.pop();
    }
  }

  function relic(b,look,p,out){
    const {cls,edge,plate,cloth,gemA,gemB}=look;
    const time=p.time,throb=sin(time*4);
    if(cls==='gunslinger'||cls==='monk'){
      sidearm(b,look,p);
      out.tip=cls==='gunslinger'?b.point(0,29,6.5):b.point(0,17,0);
      return;
    }
    if(cls==='stormranger'){
      const pull=17*p.wind-9*p.swing;
      for(const s of sides){
        const a=[0,s*10,0],k=[0,s*36,5],tip=[0,s*58,-15+2.5*p.swing];
        b.rod([0,0,0],a,2.4,2.8,plate,1);
        b.rod(a,k,3.6,2.4,edge,1);b.rod(k,tip,2.4,.9,plate,1);
        b.rod(tip,[0,0,-14-pull],.65,.65,gemA,2);
        vane(b,a,[0,s*26,6],[0,s*46,12],[0,4,-5],[2.4,0,1.2],gemA,edge,2);
        b.gem(0,s*40,4,3.4,8,2.6,gemA,2);
      }
      b.rod([0,0,-14-pull],[0,0,40-pull],1.2,.9,gemA,2);
      b.gem(0,0,42-pull,3.4,4.2,12,edge,2);
      out.tip=b.point(0,0,49-pull);
      return;
    }
    if(cls==='ranger'){
      const pull=15*p.wind-8*p.swing;
      for(const s of sides){
        const a=[0,s*8,0],k=[0,s*31,3],tip=[0,s*49,-12+2*p.swing];
        b.rod([0,0,0],a,2,2.3,leather);
        b.rod(a,k,3.2,2,edge,1);b.rod(k,tip,2,.7,plate,1);
        b.rod(tip,[0,0,-12-pull],.46,.46,gemA,2);
        vane(b,a,[0,s*22,4],[0,s*39,9],[0,3,-4],[2,0,1],edge,cloth);
        b.gem(0,s*34,2,2.6,6,2,gemA);
      }
      b.rod([0,0,-12-pull],[0,0,33-pull],.9,.7,edge,1);
      b.gem(0,0,34-pull,2.2,3,9,gemA);
      out.tip=b.point(0,0,41-pull);
      return;
    }
    if(cls==='bard'){
      b.rod([0,0,0],[-26,2,0],4.4,6.1,edge,1);
      b.rod([-26,2,0],[-31,29,0],6,2.7,plate,1);
      b.rod([-31,29,0],[-27,37,0],2.7,1,edge,1);
      b.rod([-27,37,0],[0,44,0],1.7,3.8,edge,1);
      b.rod([0,0,0],[0,44,0],2,3.2,plate,1);
      for(let j=1;j<=6;j++){
        const x=-3.8*j;
        b.rod([x,4,0],[x,44-j,0],.38,.38,j%2?gemA:edge,2);
      }
      b.gem(0,46,0,4,8,4,gemA);
      out.tip=b.point(0,47,0);
      return;
    }
    if(cls==='alchemist'){
      b.tube(0,3,0,2.1,3.4,27,leather);
      b.tube(0,15,0,3.7,9.7,5,edge,1);
      b.push(0,36,0,0,0,throb*.07);
      flask(b,look,1.18);
      b.pop();
      for(let j=0;j<4;j++){
        const t=(time*.8+j*.25)%1;
        b.orb(sin(j*7+t)*5*t,44+18*t,cos(j*4+t)*4*t,1.8-t,2-t,1.8-t,gemA,2);
      }
      out.tip=b.point(0,42,0);
      return;
    }
    const short=cls==='sentinel'||cls==='geomancer';
    b.tube(0,short?12:4,0,short?2.6:1.9,2,short?63:98,cls==='druid'?leather:plate,1);
    for(const y of [short?-17:-39,-8,9,30,39])b.tube(0,y,0,2.7,2.9,2.2,edge,1);
    let tip=[0,60,0];
    if(cls==='stormcaller'){
      for(const s of sides){
        b.rod([0,43,0],[s*13,51,0],3,1.8,edge,1);
        b.rod([s*13,51,0],[s*15,65,0],2,.2,silver,1);
        b.rod([s*15,65,0],[s*7,55+throb*3,1],1,.7,gemA,2);
        b.rod([s*7,55+throb*3,1],[0,62,0],1,.8,gemA,2);
      }
      b.gem(0,61+throb,0,7,11,6,gemA);
      b.rod([0,69,0],[7,74,0],2.4,1.5,gemA,2);
      b.rod([7,74,0],[1,83,0],1.5,.1,silver,2);
      tip=[1,83,0];
    }else if(cls==='reaper'){
      b.push(0,0,0,0,-.4);
      arc(b,12,24,0,31,5.3,-.19*PI,.69*PI,plate,1,true);
      arc(b,12,24,0,31,1.2,-.19*PI,.69*PI,gemA,2);
      arc(b,12,24,0,33,2.6,.03*PI,.61*PI,edge,1,true);
      b.rod([-10,57,0],[16,54,0],.7,2.3,edge,1);
      b.gem(0,54,0,6,8,5,gemA);
      out.tip=b.point(38,8,0);
      b.pop();return;
    }else if(cls==='berserker'){
      // Heavy asymmetric axe with a hooked beard and a fire-red edge.
      const back=[-17,51,0],hub=[0,48,0],heel=[18,19,0],tipA=[28,67,0];
      for(const s of sides){
        const ridge=[18,47,6*s],outer=[31,44,0];
        b.tri(hub,tipA,ridge,plate,1);b.tri(hub,ridge,heel,plate,1);
        b.tri(ridge,tipA,outer,edge,1);b.tri(ridge,outer,heel,silver,1);
        b.rod([0,51,0],ridge,2,1,gemA,2);
      }
      b.rod(hub,back,6,.45,edge,1);
      b.rod(tipA,[31,44,0],1.1,1.5,gemA,2);b.rod([31,44,0],heel,1.5,.4,gemA,2);
      b.gem(0,48,0,7,11,7,gemA);
      tip=[31,44,0];
    }else if(cls==='tide'){
      b.gem(0,64,0,4,24,3,silver,1);
      for(const s of sides){
        b.rod([0,44,0],[s*14,54,0],3,2.2,edge,1);
        b.rod([s*14,54,0],[s*14,72,0],2.3,1.4,edge,1);
        b.gem(s*14,72,0,3.5,10,2.7,gemA);
      }
      b.gem(0,54,0,5,11,4,gemA);
      tip=[0,87,0];
    }else if(cls==='geomancer'){
      b.box(0,45,0,35,19,17,plate,1);
      for(const s of sides){
        b.box(s*16,45,0,5,23,20,edge,1);
        b.gem(s*18,45,0,8,10,9,gemB,1);
        b.gem(0,45,s*9,6,9,3,gemA);
      }
      b.rod([-14,55,0],[14,55,0],1,1,gemA,2);
      tip=[0,55,0];
    }else if(cls==='sentinel'){
      b.ball(0,42,0,10,13,10,plate,1);
      for(let j=0;j<6;j++){
        const a=j*PI/3,x=cos(a),z=sin(a);
        b.gem(10*x,42,10*z,4,14,4,j%2?edge:gemA,j%2?1:2);
      }
      b.gem(0,55,0,5,11,5,edge,1);
      tip=[0,65,0];
    }else if(cls==='druid'){
      for(const s of sides){
        b.rod([0,33,0],[s*13,52,0],3.8,2.5,leather);
        b.rod([s*13,52,0],[s*8,70,0],2.6,.3,edge,1);
        b.rod([s*13,52,0],[s*22,62,3],2,.1,edge,1);
        for(let j=0;j<3;j++){
          const y=46+6*j;
          vane(b,[s*10,y,0],[s*17,y+3,2],[s*26,y+6+throb,1],[0,4,-1],[1,0,3],cloth,gemA,5);
        }
      }
      b.ball(0,59+throb*1.7,0,7,7,7,gemA,2);
    }else if(cls==='necro'){
      b.rod([0,40,0],[16,54,0],3.2,2.2,bone);
      b.rod([16,54,0],[14,72,0],2.2,1.2,bone);
      b.rod([14,72,0],[-6,78,0],2,.8,edge,1);
      b.rod([0,40,0],[-14,52,0],2.8,1.5,bone);
      b.rod([-14,52,0],[-10,68,0],1.6,.3,edge,1);
      b.rod([6,74,0],[6,60+throb*2,0],.9,.9,edge,1);
      b.gem(6,54+throb*2,0,7.5,11,7.5,gemA,2);
      b.orb(0,46,2,5.5,6,5.5,bone);
      tip=[6,54+throb*2,0];
    }else if(cls==='chrono'){
      b.push(0,62,0,0,time*1.1,PI*p.wind);
      arc(b,0,0,0,18,1.8,0,PI*2,edge,1);
      b.push(0,0,0,.45,time*1.6,0);
      arc(b,0,0,0,14,1.1,0,PI*2,gemA,2);
      b.pop();
      for(const s of sides){
        b.tube(0,s*12,0,9.5,9.5,2.6,edge,1);
        b.rod([0,0,0],[0,s*11,0],1.2,7.2,gemA,2);
        b.rod([s*8,-12,0],[s*8,12,0],1.1,1.1,edge,1);
      }
      b.gem(0,0,0,3.8,5.5,3.8,0xfff6c4,2);
      b.pop();
      tip=[0,78,0];
    }else if(cls==='chronist'){
      b.push(0,58,0,0,time*.7,PI*p.wind);
      for(const s of sides){
        b.tube(0,s*14,0,11,11,3,edge,1);
        b.rod([0,0,0],[0,s*12,0],1.4,8,gemA,2);
        b.rod([s*9,-13,0],[s*9,13,0],1.1,1.1,plate,1);
      }
      b.pop();
      tip=[0,72,0];
    }else{
      arc(b,0,60,0,17,5,.35*PI,1.96*PI,edge,1,true);
      arc(b,0,60,0,17,1.1,.34*PI,1.96*PI,gemA,2);
      b.gem(2,60+throb*2,0,5.5,10,5.5,gemA);
      tip=[2,60+throb*2,0];
    }
    out.tip=b.point(...tip);
  }

  function head(b,look,p) {
    const {hero,boss,mage,guard,plate,edge,cloth,shadow}=look;
    const eye=hero?teal:0xff8137;
    const headScale=hero?.89:guard?.86:boss?.91:.96;
    b.push(0,51,guard?7:3,-.13-p.lean*.58+p.hurt*.38,-p.turn*.7,0,headScale);
    if(hero) {
      if(look.regalia){
        regalia(b,look,p);
      }else if(look.cls==='wraith'){
        // Playable Wraith Lord: horned obsidian helm & blazing crimson eyes
        b.ball(0,1,-1,12.7,14,12,0x2b2733,1);
        b.ball(0,-1,5,10,11,8,0x080711);
        b.rod([0,8,-2],[0,18,-11],9.6,1,0x4b111c,5);
        for(const s of sides){
          b.rod([s*2,0,13],[s*7,2,12],.95,1.2,0xff4824,2);
          b.rod([s*8,6,1],[s*18,12,-5],3.8,3.1,0xd19150,1);
          b.rod([s*18,12,-5],[s*22,22,-5],3.3,1.8,0xd19150,1);
          b.rod([s*22,22,-5],[s*17,31,-1],2.1,.2,0xd19150,1);
          b.rod([s*11,9,-2],[s*8,24,0],2,0,0xd19150,1);
        }
        b.rod([0,2,12],[0,20,4],2.8,.2,0xd19150,1);
      }else if(look.cls==='assassin'){
        // Shadow Assassin: sleek gothic hood + glowing violet eyes + mask
        b.ball(0,1,-1,11.6,12.6,11.6,0x1d172c,5);
        b.ball(0,-1,4,9.2,10,7.8,0x090710);
        b.rod([0,8,-2],[0,17,-12],8.6,1.2,0x2e224a,5);
        for(const s of sides){
          b.rod([0,7,12],[s*10,2,7],1.3,1.9,0xa982ff,1);
          b.rod([s*10,2,7],[s*7,-11,10],3.2,1,0x2e224a,5);
          b.ball(s*3.8,1.5,11.2,1.1,.55,.6,0xc97eff,2);
        }
        crest(b,0,0,12,11.5,2.4,9,0x9d7cff,0x4c2b8a,2);
      }else{
        b.patch(human,13);
        b.ball(0,0,-1.4,9.45,11.35,9.46,0xaf8069);
        hair(b,p);
        const eyeC=look.gemA||teal, eyeB=look.gemB||0x38bdfb, crownC=look.edge||gold;
        for(const s of sides){
          b.ball(s*3.75,1,8.96,.82,.39,.51,eyeC,2);
          b.rod([0,4.4,12],[s*8,6.8,9.5],.93,1.13,crownC,1);
          b.rod([s*8,6.8,9.5],[s*12,5,0],1.08,1.42,crownC,1);
          for(let j=0;j<3;j++){
            const root=[s*(6+j*2),5,10-j*3.2],ridge=[s*(9+j*2),10,7-j*4];
            const end=[s*(10+j*4),19-j*2,-5-j*5];
            vane(b,root,ridge,end,[1.4*s,-1,-2],[s,0,1.6],look.cls==='pyro'?0xff9b38:look.cls==='paladin'||look.cls==='valkyrie'?0xfff2c2:silver,look.cls==='pyro'?0xc43118:steel);
            b.rod(root,end,1.05,.05,crownC,1);
          }
        }
        crest(b,0,0,14,11,3.2,12,crownC,0xb9873f);
        crest(b,0,0,9,12.84,1.7,6,eyeC,eyeB,2);
        if(look.cls==='valkyrie'){
          // Rotating golden celestial halo above head
          b.push(0,22,-1,.18,p.time*1.6,0);
          for(let k=0;k<12;k++){
            const a0=k*PI/6,a1=(k+1)*PI/6;
            b.rod([cos(a0)*15,0,sin(a0)*15],[cos(a1)*15,0,sin(a1)*15],1.2,1.2,0xffe88c,2);
          }
          b.pop();
        }
      }
    }else if(guard){
      b.patch(skeleton,14);
      b.ball(0,4,-1.6,10.9,10.24,10.3,0xab9177);
      for(const s of sides){
        b.ball(s*4.82,2.2,7.9,1.01,.79,.82,eye,2);
        b.rod([s*6.7,-7,4],[s*9.7,.75,-1],1.38,1.72,bone);
      }
      if(p.variant!==0){
        b.push(0,7,-.6,-.12,0,.09*sin(p.phase));
        b.ball(0,1,0,11.6,9.5,11.6,plate,1);
        b.tube(0,-1,0,12.5,12.2,3.7,plate,1);
        b.tube(0,-2.5,0,12.8,12.35,1.3,edge,1);
        for(const s of sides){
          crest(b,s,s*9,0,7.4,2.6,13,edge,plate);
          if(p.variant===2){
            b.rod([s*8,1,0],[s*15,8,-3],2.8,2,plate,1);
            b.rod([s*15,8,-3],[s*14,17,-6],2,.06,edge,1);
          }
        }
        b.rod([0,0,12],[0,10,0],1.3,1.45,edge,1);
        b.pop();
      }
    }else{
      if(!look.lich&&!look.overlord){
        b.ball(0,1,-1,12.7,14,12,mage?shadow:plate,mage?5:1);
        b.ball(0,-1,5,10,11,8,0x080711);
        b.rod([0,8,-2],[0,18,-11],9.6,1,shadow,5);
        for(const s of sides){
          b.rod([0,7,13],[s*11,2,7],1.3,2,edge,1);
          b.rod([s*11,3,7],[s*8,-12,10],3.9,1,mage?cloth:plate,mage?5:1);
          b.rod([s*2,0,13],[s*7,2,12],.86,1.15,eye,2);
          if(mage){
            for(let j=0;j<4;j++){
              const x=s*(9+j*1.45);
              vane(b,[0,9+j*2,14-j*4],[x,5+j*.6,10-j*4],[s*(12+j*2),-16-j,7-j*3],
                [s*2,-1,-3],[s*2,0,2],cloth,shadow,5);
            }
            b.rod([0,8,14],[s*11,1,11],.7,.75,edge,1);
            b.rod([s*11,1,11],[s*13,-13,9],.77,.2,edge,1);
            crest(b,s,s*5,13,12,1.65,9,edge,plate);
            b.rod([s*2,-3,13],[s*5,-12,10],.7,.2,edge,1);
          }
        }
      }
      if(look.lich){
        b.patch(human,13);
        b.ball(0,0,-1.4,9.6,11.5,9.6,0xaecce0);
        b.ball(0,5.5,-2.2,11.2,10.5,11.8,0xd6f2ff,8);
        for(const s of sides)b.ball(s*3.75,1,9.0,1.0,.5,.6,0x94f8ff,2);
        for(let j=-3;j<=3;j++){
          const x=j*4.8,h=22-abs(j)*3.6;
          b.push(x,12,10-j*j*.9,.08,0,-.18*j);
          b.gem(0,0,0,3.2,h,2.8,j%2===0?0x94f8ff:0x42b4f2,8);
          if(j===0)b.gem(0,4,2.8,2.6,7.5,2,0xe8ffff,2);
          b.pop();
        }
        b.push(0,22,-4,.18,p.time*1.4,0);
        arc(b,0,0,0,18,1.5,0,PI*2,0x8ef8ff,2);
        b.pop();
      }else if(look.overlord){
        b.ball(0,1,-1,13.4,14.6,12.8,0x1a1420,1);
        b.ball(0,-1,5.5,10.6,11.4,8.2,0x08040a);
        for(const s of sides){
          b.rod([s*2,1,13.5],[s*8,3.2,12.4],1.2,1.5,0xff5218,2);
          b.rod([s*9,7,0],[s*22,15,-6],5.2,4.1,0x2a1b26,1);
          b.rod([s*22,15,-6],[s*30,30,-4],4.1,2.2,0x482228,1);
          b.rod([s*30,30,-4],[s*22,42,4],2.2,.25,0xff641c,2);
          b.rod([s*11,4,4],[s*21,10,8],2.6,.2,0xff8c2c,2);
        }
        b.rod([0,4,13],[0,26,5],3.6,.25,0xff6c24,2);
        b.gem(0,14,11.5,4.2,7.5,3.2,0xff9628,2);
      }else if(boss) {
        for(const s of sides){
          b.rod([s*8,6,1],[s*18,12,-5],4,3.4,edge,1);
          b.rod([s*18,12,-5],[s*22,21,-5],3.6,2.2,edge,1);
          b.rod([s*22,21,-5],[s*17,30,-1],2.4,.2,edge,1);
          b.rod([s*21,18,-5],[s*31,23,-9],2.1,1.6,edge,1);
          b.rod([s*31,23,-9],[s*32,29,-9],1.6,.12,edge,1);
          b.rod([s*11,9,-2],[s*8,25,0],2.1,0,edge,1);
          b.rod([s*6,-3,10],[s*2,-12,9],1.9,1,plate,1);
          for(let i=0;i<3;i++){
            crest(b,s,s*(2+i*2),-1-i*.4,11.9,1.3,12-i,steel,plate);
            b.rod([s*(6+2*i),7,8-i*3],[s*(9+3*i),18+3*i,-4-i*4],1.4,.07,steel,1);
          }
        }
        b.rod([0,2,12],[0,20,4],3.1,.2,edge,1);
        b.rod([0,4,13],[0,-7,15],1.7,.45,edge,1);
      }
    }
    b.pop();
  }

  function staff(b,out) {
    b.tube(0,2,0,1.75,1.65,94,0x38272a);
    b.tube(0,-38,0,2,2.3,9,steel,1);
    b.tube(0,-45,0,.17,2.6,7,gold,1);
    b.tube(0,30,0,2,2.35,26,steel,1);
    for(const y of [-32,-9,9,19,39,44])b.tube(0,y,0,2.64,2.56,2.4,gold,1);
    b.tube(0,44,0,3,7.4,6,gold,1);
    b.tube(0,-23,0,2.05,2.2,18,steel,1);
    for(const s of sides){
      b.rod([0,40,0],[s*10,50,0],2.8,2.35,steel,1);
      b.rod([s*10,50,0],[s*10,65,-2],2.5,.2,silver,1);
      b.rod([s*7,46,0],[s*16,56,0],1.85,.1,gold,1);
      for(let i=0;i<4;i++){
        vane(b,[0,35+3*i,0],[s*(7+i*1.2),46+i*2,0],[s*(20-i*3),54+i*5,-3],
          [s*2.5,-2.5,0],[0,0,2.1],silver,0x477e97);
      }
      for(let j=0;j<8;j++){
        const x=j*PI*.25;
        b.rod([s*2.3*sin(x),17+j*3.5,s*2.3*cos(x)],[s*2.3*sin(x+.786),20.5+j*3.5,s*2.3*cos(x+.786)],.49,.49,gold,1);
      }
      vane(b,[0,38,s*3],[0,47,s*6],[0,54,s*7],[2.6,0,0],[0,0,s*2.1],gold,silver);
    }
    for(let i=0;i<6;i++){
      const a=i*PI/3,c=(i+1)*PI/3;
      const l=[sin(a)*6.5,58,cos(a)*6.5],r=[sin(c)*6.5,58,cos(c)*6.5];
      b.tri(l,r,[0,48,0],i%2?0x0e7cd7:0x35c7f7,2);
      b.tri(l,r,[0,77,0],i%2?0x33b7fb:teal,2);
    }
    b.rod([0,52,4],[0,75,1],1.3,.2,0xecffff,2);
    out.tip=b.point(0,60,0);
  }

  function sword(b,out) {
    b.tube(0,0,0,1.6,1.7,21,leather);
    b.ball(0,-10,0,3,3,3,steel,1);
    b.rod([-10,8,0],[10,8,0],2.2,2.2,0xab7951,1);
    b.tube(0,10,0,4,3,5,0x716352,1);
    for(const s of sides){
      b.rod([s*8,8,0],[s*12,14,-2],2.45,.08,0x8f744b,1);
      b.rod([0,12,s*2],[0,55,s*.9],.82,.1,0x4d5c6b,1);
    }
    const a=[-4,12,0],r=[4,12,0],tip=[0,66,0];
    for(const s of sides){
      const h=[0,11,s*2.25],l=[-3,53,0],v=[3,53,0];
      b.tri(a,h,l,steel,1);b.tri(l,h,tip,steel,1);
      b.tri(h,r,v,silver,1);b.tri(h,v,tip,silver,1);
    }
    out.tip=b.point(0,65,0);
  }

  function greatsword(b,out){
    b.tube(0,-6,0,2.1,2.2,26,leather);
    b.ball(0,-19,0,4,4,4,0xf0c975,1);
    b.rod([-16,8,0],[16,8,0],3,2.5,0xf0c975,1);
    for(const s of sides){
      vane(b,[s*9,8,0],[s*16,13,0],[s*22,19,-2],[0,2,2],[0,0,1.5],0xffe69c,0xb8863c,1);
      b.rod([0,12,s*2.2],[0,76,s*1.0],1.1,.25,0xfff2b8,2);
    }
    const a=[-6,10,0],r=[6,10,0],tip=[0,90,0];
    for(const s of sides){
      const h=[0,11,s*3.2],l=[-4.6,72,0],v=[4.6,72,0];
      b.tri(a,h,l,0xdde6ee,1);b.tri(l,h,tip,0xfff6d2,2);
      b.tri(h,r,v,0xffffff,1);b.tri(h,v,tip,0xffe28a,2);
    }
    b.gem(0,11,0,4.5,5.5,4.5,0xffe47c,2);
    out.tip=b.point(0,88,0);
  }
  function dagger(b,out,main){
    b.tube(0,-2,0,1.4,1.5,16,0x251a33);
    b.rod([-7,6,0],[7,6,0],1.6,1.6,0xb388ff,1);
    const tip=[0,44,3];
    for(const s of sides){
      const h=[0,7,s*2],l=[-3.2,26,1],r=[3.2,26,1];
      b.tri([-3.5,6,0],h,l,0x48326b,1);b.tri(l,h,tip,0xcf94ff,2);
      b.tri(h,[3.5,6,0],r,0x6e4aa8,1);b.tri(h,r,tip,0xe8c4ff,2);
    }
    if(main)out.tip=b.point(0,44,3);
  }
  function pyroStaff(b,out,time){
    b.tube(0,2,0,1.8,1.7,94,0x2e1818);
    for(const y of [-30,0,26,42])b.tube(0,y,0,2.7,2.6,2.8,0xe6a852,1);
    for(const s of sides){
      b.rod([0,40,0],[s*12,51,0],2.8,2.2,0x4c2420,1);
      b.rod([s*12,51,0],[s*9,67,0],2.2,.2,0xe6a852,1);
    }
    b.ball(0,58,0,7.5,7.5,7.5,0xff5612,2);
    for(let j=0;j<6;j++){
      const a=j*PI/3+time*2.6;
      vane(b,[cos(a)*4,54,sin(a)*4],[cos(a)*8,64,sin(a)*8],[cos(a)*2,76+sin(time*7+j)*4,sin(a)*2],[2,0,2],[0,1,0],0xffa832,0xff3a0c,2);
    }
    out.tip=b.point(0,62,0);
  }
  function spear(b,out){
    b.tube(0,4,0,1.7,1.6,104,0xe8d5a8,1);
    for(const y of [-34,0,36,48])b.tube(0,y,0,2.6,2.6,2.5,0xffdc78,1);
    for(const s of sides){
      vane(b,[0,46,0],[s*12,56,0],[s*18,68,-2],[s*2,-2,0],[0,0,2],0xfff4c4,0xd6a64e,1);
    }
    b.gem(0,68,0,6,24,4,0xfff7cf,2);
    b.gem(0,54,0,5,6,5,0x8cf4ff,2);
    out.tip=b.point(0,88,0);
  }
  function lichScepter(b,out,time){
    b.tube(0,6,0,2.2,2.0,108,0x457ea6,8);
    for(const y of [-30,4,36,48])b.tube(0,y,0,3.2,3.2,2.8,0xc4f2ff,1);
    for(const s of sides){
      b.rod([0,44,0],[s*15,58,0],3,1.8,0x80e8ff,8);
      b.rod([s*15,58,0],[s*11,78,0],2,.2,0xd8fbff,2);
    }
    b.push(0,68+sin(time*3)*2,0,0,time*1.6,0);
    b.gem(0,0,0,9,18,9,0x7ceeff,8);
    b.gem(0,0,0,5,11,5,0xffffff,2);
    b.pop();
    out.tip=b.point(0,84,0);
  }
  function demonGreatsword(b,out,time){
    b.tube(0,-8,0,2.8,3.0,32,0x22161c);
    b.ball(0,-24,0,5.2,5.2,5.2,0xff641c,2);
    b.rod([-22,10,0],[22,10,0],4.2,3.2,0x2a1c28,1);
    for(const s of sides){
      vane(b,[s*11,10,0],[s*22,18,0],[s*30,27,-3],[0,3,2.5],[0,0,2],0xff6820,0x3c1a24,2);
      b.rod([0,14,s*3.2],[0,88,s*1.2],2.2,.5,0xff8224,2);
    }
    const a=[-9,12,0],r=[9,12,0],tip=[0,112,0];
    for(const s of sides){
      const h=[0,13,s*4.5],l=[-7,86,0],v=[7,86,0];
      b.tri(a,h,l,0x1d1624,1);b.tri(l,h,tip,0x321c28,1);
      b.tri(h,r,v,0x291c2d,1);b.tri(h,v,tip,0xff5218,2);
    }
    b.gem(0,16+sin(time*5)*1.5,0,6.5,8.5,6.5,0xffa62e,2);
    out.tip=b.point(0,110,0);
  }
  function lichOrbs(b,p){
    for(let k=0;k<6;k++){
      const a=k*PI/3+p.time*1.35;
      const ox=cos(a)*40,oy=26+sin(p.time*2.6+k)*9,oz=-8+sin(a)*26;
      b.push(ox,oy,oz,.25,a,0);
      b.gem(0,0,0,4.5,14,4.5,k%2?0x9ef8ff:0x4abaff,8);
      b.pop();
    }
    for(const s of sides){
      for(let j=0;j<3;j++){
        vane(b,[s*10,32-j*8,-12],[s*(26-j*2),42-j*10,-22],[s*(46-j*5),54-j*14,-32],[0,4.5,1.5],[0,0,2.5],0xa8f4ff,0x287ab8,8);
      }
    }
  }
  function demonWings(b,p){
    const flap=sin(p.time*2.6+p.phase)*.22+p.swing*.36+p.speed*.14;
    for(const s of sides){
      b.push(s*14,34,-14,.14,s*(-.38-flap),s*(.32+flap*.35));
      const root=[0,0,0],elbow=[s*32,26,-12],tip=[s*74,42,-28];
      b.rod(root,elbow,4.4,3.2,0x261824,1);
      b.rod(elbow,tip,3.2,1.2,0x361e2a,1);
      b.rod(elbow,[s*36,44,-14],2.6,.2,0xff6c24,2);
      for(let f=0;f<4;f++){
        const ribEnd=[s*(68-f*12),16-f*18,-22+f*4];
        b.rod(elbow,ribEnd,1.9,.4,0x221622,1);
        const nextEnd=[s*(56-f*12),-2-f*16,-16+f*4];
        vane(b,elbow,ribEnd,nextEnd,[0,3,2],[0,0,3],f<2?0x8c181a:0x540e16,0xff4616,f===0?2:5);
      }
      b.pop();
    }
    b.gem(0,22,18.5,6.8,9.5,4.2,0xff7a1e,2);
    b.gem(0,22,20.5,3.5,5.5,2.4,0xfff2a4,2);
  }
  function seraphWings(b,p){
    // 6 luminous feathered celestial wings (3 pairs) gently flapping behind the Valkyrie
    const flap=sin(p.time*3.2+p.phase)*.16+p.speed*.18+p.dash*.42;
    for(const s of sides){
      for(let tier=0;tier<3;tier++){
        const y=30-tier*8, spread=1.0-tier*.18;
        b.push(s*9,y,-12,(.12-tier*.1),s*(-.42-flap-tier*.08),s*(.36-tier*.26+flap*.35));
        for(let f=0;f<5;f++){
          const len=(52-f*6)*spread;
          const root=[s*2,-f*3,0], mid=[s*(len*.55),len*.24-f*4,-6-f*2], tip=[s*len,len*.36-f*7,-13-f*3];
          vane(b,root,mid,tip,[0,3.2,1.2],[0,0,2],f<2?0xfff9e2:0xffe49a,f<2?0xb8efff:0xd4a44c,2);
        }
        b.pop();
      }
    }
  }

  function axe(b,out,look) {
    b.tube(0,3,0,2.4,2,92,leather);
    b.tube(0,47,0,4,2.5,23,look.edge,1);
    b.tube(0,61,0,3.5,.2,14,steel,1);
    for(const y of [-41,-35,9,28,34,55])b.tube(0,y,0,3.3,3.5,3,look.edge,1);
    for(const s of sides){
      const spine=[0,46,0],hub=[s*14,47,0],upper=[s*21,66,0],outer=[s*28,47,0],lower=[s*20,22,0];
      for(const k of sides){
        const bevel=[s*18,46,5*k],root=[0,46,4*k];
        b.tri(root,[0,53,0],upper,look.plate,1);b.tri(root,upper,bevel,look.plate,1);
        b.tri(root,bevel,lower,look.plate,1);b.tri(root,lower,[0,39,0],look.plate,1);
        b.tri(upper,outer,bevel,steel,1);b.tri(outer,lower,bevel,silver,1);
        b.rod(root,bevel,1.4,.65,0xff410f,2);
        for(let j=-2;j<=2;j++){
          vane(b,[s*7,46+j*2,k*4],[s*13,46+j*4,k*3.2],[s*20,46+j*6,k*2.9],
            [0,1.3,0],[0,0,k*1.9],look.edge,steel);
        }
      }
      b.rod(spine,hub,3,4,look.edge,1);
    }
    b.ball(0,46,0,6,6,6,0xff4421,2);
    out.tip=b.point(0,48,0);
  }

  function pauldron(b,look,s,p){
    const {hero,boss,guard,mage,plate,edge,cloth,shadow}=look;
    const r=hero?11:boss?14:guard?(s>0?10:8):9;
    const rows=hero||boss?4:3;
    const n=hero||boss?12:8;
    b.push(0,0,0,0,0,-s*(.12+.3*p.wind));
    b.ball(0,0,0,r*.84,r*.6,r*.94,mage?cloth:plate,mage?5:1);
    for(let j=0;j<rows;j++){
      const y=8-j*3.8,off=j*1.85;
      let a,c,d;
      const engraved=[[],[]];
      for(let k=0;k<=n;k++){
        const angle=k*PI/n;
        const x=sin(angle),z=cos(angle),notch=.42*absCos(k,n);
        const u=[s*(off-2.6+r*.76*x),y+3.1*x,r*.83*z];
        const v=[s*(off-1.9+r*x),y-2.8+notch,r*1.01*z];
        const w=[v[0]+.28*s,v[1]-1.3,v[2]+.45*z];
        if(!mage){
          engraved[0].push([...u,k/n,j/rows]);
          engraved[1].push([...v,k/n,(j+1)/rows]);
        }
        if(k){
          if(mage)panel(b,a,c,v,u,j%2?cloth:shadow,5);
          panel(b,c,d,w,v,j===0||j===rows-1?edge:hero?silver:steel);
          if(!j)b.tri([0,6,0],a,u,hero?steel:mage?cloth:plate,mage?5:1);
        }
        a=u;c=v;d=w;
      }
      if(!mage)b.patch(engraved,hero||boss?11:12);
    }
    if(hero||boss){
      for(let i=-2;i<=2;i++){
        const j=Math.abs(i);
        const a=[s*2,7,4*i],knee=[s*9,10-j*1.1,5*i];
        const end=[s*(boss?18:16),boss?24-j*6:14-j*3,7*i-5];
        vane(b,a,knee,end,[0,1,3.5],[0,3,0],look.regalia?cloth:hero?silver:steel,plate);
        b.rod(knee,end,boss?2.6:1.07,.08,edge,1);
      }
      crest(b,s,s*4,8,r+.5,3.4,11,edge,steel);
      crest(b,s,s*4,6,r+2.3,2.2,6.5,look.gemA||(hero?teal:0xff5216),look.gemB||(hero?0x388dcc:0xba2816),2);
    }else if(guard){
      for(let i=-1;i<=1;i++){
        vane(b,[s*3,6,i*4],[s*8,8,i*5],[s*13,14+3*i,-1+i*7],[0,1,2.8],[0,2,0],edge,plate);
      }
    }
    b.pop();
  }

  function absCos(k,n){return Math.abs(cos(k*PI*4/n))}

  function arms(b,look,p,out) {
    const {hero,mage,boss,guard,plate,cloth,shadow,edge}=look;
    const {swing,wind,step,dash,skill,time,phase,death}=p;
    const nova=hero&&skill===1, spike=hero&&skill===2;
    let support=null;
    for(const s of [1,-1]){
      const main=s===1;
      const shoulder=[s*(boss?22:18),32,0];
      let hand=[s*(22+3*dash),4+5*step*s,13-16*step*s];
      let pitch=.38-.16*step,roll=-.32;
      if(mage){
        hand=[s*(23+8*wind),22+sin(time*2+phase+s)*3+22*wind+7*swing,21+14*swing];
      }else if(main&&hero){
        hand=blend([24,13+2*step,21-6*step],[27,20,1],wind);
        hand=blend(hand,nova?[16,56,16]:spike?[15,9,26]:[13,32,39],swing);
        pitch+=swing*(nova?-.51:spike?1.48:1.05)-wind*.76;
        roll+=swing*(nova?.44:.06)+wind*.36;
        pitch-=.22*(1-swing-wind);
        roll-=.1*(1-swing-wind);
      }else if(main){
        hand=blend([boss?15:24,14+step*4,24-step*7],[23,48,-8],wind);
        hand=blend(hand,[12,20,38],swing);
        pitch+=swing*1.47-wind*.98;
        roll+=swing*.74-wind*.48;
      }else if(support){
        hand=support;
      }else if(guard){
        hand=[-22-6*wind,9+step*6+8*swing,19+10*step];
      }else{
        hand=blend(hand,[-24,33,27],wind);
        hand=blend(hand,nova?[-23,46,19]:[-32,13,-11],swing);
      }
      if(hero&&look.regalia){
        if(look.cls==='ranger'||look.cls==='stormranger'){
          hand=main?blend([26,16,24],[11,33,37],min(1,wind+swing)):blend([-20,12,18],[-3,34,17+14*swing],min(1,wind+swing));
          pitch=.07-.15*wind;roll=-.22+.19*swing;
        }else if(look.cls==='gunslinger'||look.cls==='monk'){
          const close=look.cls==='monk';
          hand=blend([s*22,close?25:9,19-5*step*s],[s*14,34,main?39:31],swing);
          pitch=(close?1.2:.85)+swing*(close?.34:.68)-wind*.4;roll=-s*.06;
        }else if(!main&&look.cls==='sentinel'){
          hand=[-23,22+8*wind,21+9*swing];
        }else if(look.cls==='bard'){
          hand=main?[17+5*swing,9+13*swing,27]:[-8+5*swing,18+7*wind,31];
          roll=.11;pitch=.05+wind*.18;
        }
      }
      if(!mage)hand=blend(hand,[s*24,16,-24],dash*.87);
      if(death){
        hand=blend(hand,[s*40,6,2],death);
        pitch=mix(pitch,-.2,death);
        roll=mix(roll,-1.3,death);
      }
      const elbow=joint(shoulder,hand,[s*.78,-.6,-.88],20);
      const r=boss?7.65:guard?4.4:5.65;
      b.rod(shoulder,elbow,r,r*.78,mage?cloth:guard?bone:dark,guard?0:5);
      b.rod(elbow,hand,r*.82,r*.59,mage||guard?bone:leather);
      b.rod(blend(elbow,hand,.07),blend(elbow,hand,.76),r*1.16,r*(mage?1.7:.79),mage?cloth:plate,mage?5:1);
      b.rod(blend(elbow,hand,.68),blend(elbow,hand,.76),r*(mage?1.68:.88),r*(mage?1.75:.9),edge,1);
      if(!guard){
        b.rod(blend(elbow,hand,.11),blend(elbow,hand,.18),r*1.2,r*1.13,edge,1);
        b.rod(blend(shoulder,elbow,.39),blend(shoulder,elbow,.68),r*1.08,r*.99,mage?shadow:steel,mage?5:1);
      }
      b.ball(...hand,r*.74,r*.79,r*.86,guard||mage?bone:dark);
      for(let j=-1;j<=1;j++){
        const x=hand[0]+s*r*.46,z=hand[2]+j*2;
        b.rod([x,hand[1]+1,z],[x+s*.4,hand[1]-3.5,z+1.5],1.22,1.02,mage||guard?bone:steel,mage||guard?0:1);
      }
      b.push(shoulder[0],shoulder[1],shoulder[2],0,0,0,look.shoulder||1);
      pauldron(b,look,s,p);
      b.pop();
      if(!main){
        if(hero&&look.regalia){
          b.push(hand[0],hand[1],hand[2],pitch,0,roll);
          offhand(b,look,p);
          b.pop();
        }else if(hero&&look.cls==='assassin'){
          b.push(hand[0],hand[1],hand[2],pitch+.2,0,-roll);
          dagger(b,out,false);
          b.pop();
        }
        continue;
      }
      out.hand=b.point(hand[0],hand[1],hand[2]);
      b.push(hand[0],hand[1],hand[2],pitch,0,roll);
      if(hero){
        if(look.regalia)relic(b,look,p,out);
        else if(look.cls==='paladin')greatsword(b,out);
        else if(look.cls==='assassin')dagger(b,out,true);
        else if(look.cls==='pyro')pyroStaff(b,out,time);
        else if(look.cls==='wraith')axe(b,out,look);
        else if(look.cls==='valkyrie')spear(b,out);
        else staff(b,out);
      }
      if(guard)sword(b,out);
      if(boss){
        if(look.lich){
          lichScepter(b,out,time);
        }else if(look.overlord){
          const span=20;
          support=[hand[0]+span*sin(roll),hand[1]-span*cos(pitch)*cos(roll),hand[2]-span*sin(pitch)*cos(roll)];
          demonGreatsword(b,out,time);
        }else{
          const span=19;
          support=[hand[0]+span*sin(roll),hand[1]-span*cos(pitch)*cos(roll),hand[2]-span*sin(pitch)*cos(roll)];
          axe(b,out,look);
        }
      }
      if(mage){
        b.pop();b.push(hand[0],hand[1]+11,hand[2]);
        b.ball(0,2,0,5+wind*3,5+wind*3,5+wind*3,0xff500b,2);
        for(let j=0;j<7;j++){
          const v=j*PI/3.5+time,x=sin(v),z=cos(v);
          const length=13+wind*9+sin(7*time+j)*4;
          vane(b,[x,0,z],[x*5,6,z*5],[3*sin(time*7+j),length,z*4],[2*z,0,-2*x],[x,1,z],0xff5c0e,0xffb933,2);
        }
        out.tip=b.point(0,3,0);
      }
      b.pop();
    }
  }

  const heroLook={hero:true,cls:'frost',plate:0x425967,cloth:0x125068,shadow:0x102b4d,edge:gold,gemA:teal,gemB:0x29a6ff};
  const heroLooks={
    frost:heroLook,
    paladin:{hero:true,cls:'paladin',plate:0x9ea9b5,cloth:0x8a1c28,shadow:0x450d15,edge:0xf2c96b,gemA:0xffe678,gemB:0xffb838},
    assassin:{hero:true,cls:'assassin',plate:0x2a2438,cloth:0x2d184d,shadow:0x120a24,edge:0xa87cff,gemA:0xd48cff,gemB:0x7838ff},
    pyro:{hero:true,cls:'pyro',plate:0x4b2a24,cloth:0x9c1e16,shadow:0x450d0c,edge:0xf0a848,gemA:0xff8228,gemB:0xff3812},
    wraith:{hero:true,cls:'wraith',plate:0x39343e,cloth:0x971e2a,shadow:0x4b111c,edge:0xd19150,gemA:0xff4420,gemB:0xb81414},
    valkyrie:{hero:true,cls:'valkyrie',plate:0xd6dee6,cloth:0xf0e8d4,shadow:0x9a8c74,edge:0xffda6e,gemA:0xfff6b8,gemB:0x8ef2ff},
    ranger:guise('ranger',0x235246,0x23774b,0xc1e199,0x77e8a6,9,61,.77),
    stormcaller:guise('stormcaller',0x373f72,0x565dcc,0xc8d7fd,0x8c9aff,9,89,.93),
    reaper:guise('reaper',0x312447,0x513b82,0xcdc3de,0xbb8aff,9,94,.85),
    berserker:guise('berserker',0x66392d,0xb12421,0xf59e5e,0xff684e,10,44,1.24),
    tide:guise('tide',0x217582,0x239aad,0xd3d7ab,0x53ddff,9,83,.89),
    geomancer:guise('geomancer',0x645649,0x996344,0xd6af72,0xe1ae69,10,67,1.16),
    alchemist:guise('alchemist',0x344631,0x6c9131,0xe6bd83,0xb9ee60,9,57,.76),
    sentinel:guise('sentinel',0x42596b,0x507495,0xd2deeb,0x9fbede,9,81,1.3),
    bard:guise('bard',0x834569,0xbe4778,0xffd194,0xff97d7,10,72,.72),
    monk:guise('monk',0x875438,0xe26425,0xffc468,0xffb856,10,38,.73),
    druid:guise('druid',0x355b42,0x258850,0xc09a58,0x4ed396,9,74,.87),
    chronist:guise('chronist',0x376562,0x20968b,0xf6c561,0x77f0de,9,88,.92),
    gunslinger:guise('gunslinger',0x68443a,0x9b5530,0xd1a06c,0xffa277,10,79,.83),
    oracle:guise('oracle',0x665580,0xb477d2,0xffdb95,0xd99dff,11,91,.87),
    necro:guise('necro',0x243330,0x164a3e,0x9cf0c8,0x3ef7b8,9,90,.88),
    stormranger:guise('stormranger',0x1f365c,0x1a4c8a,0xffe278,0x5eeeff,9,64,.82),
    chrono:guise('chrono',0x2c3468,0x22387c,0xffd56b,0x72f4ff,11,95,.96)
  };
  const looks={
    mage:{mage:true,plate:0x46343c,cloth:0x702032,shadow:0x320e1c,edge:0xbe8c54},
    guard:{guard:true,plate:0x584e48,cloth:0x681e27,shadow:0x38141c,edge:0xa78b62},
    boss:{boss:true,plate:0x39343e,cloth:0x971e2a,shadow:0x4b111c,edge:0xd19150},
    lich:{boss:true,lich:true,plate:0x628cb5,cloth:0x164a78,shadow:0x0c2448,edge:0xc2ecff,gemA:0x8ef8ff,gemB:0x2ca4ff},
    overlord:{boss:true,overlord:true,plate:0x1e1824,cloth:0x701016,shadow:0x26060b,edge:0xff7828,gemA:0xff4414,gemB:0xffb830}
  };

  function eliteCrown(b,y,time){
    b.push(0,y,0,0,time*2.2);
    for(let i=0;i<4;i++){
      const a=i*PI*.5;
      b.gem(cos(a)*16,sin(time*4+i)*3,sin(a)*16,3.4,7.5,3.4,i%2?0xffd268:0xc878ff,2);
    }
    b.pop();
  }

  // Sculpted HD-styled Gothic horde rigs using smooth rods, balls, curved vanes & Frostfall PBR shaders.
  function drawSwarm(b,a,state){
    const type=a.type, {walk,time}=state, phase=state.seed*2.39996;
    const death=ease(state.death,0,.94);
    const frozen=a.frozen>0;
    const speed=frozen?0:state.speed*(1-death);
    const hurt=state.hurt*(1-death);
    const attack=frozen?0:state.attack;
    const swing=sin(attack*PI);
    const step=speed*sin((walk/102)*2*PI);
    const bob=abs(step)*4;
    const scale=(a.elite?1.24:1)*(type==='brute'?1.16:type==='bat'?.95:1);
    const out={tip:null,hand:null,feet:[]};
    if(type==='bat'){
      const hover=64+sin(time*5.2+phase)*11-death*58;
      const flap=frozen?.2:sin(time*14+phase)*.82;
      b.push(0,hover,0,death*1.2+.22*speed,0,hurt*.25,scale,scale,scale);
      b.orb(0,0,0,7.5,8.5,13,0x271936,5);
      b.orb(0,5,10,6.5,6,6.8,0x342147,5);
      b.gem(-2.8,5.8,15.5,1.5,1.2,1.2,0xff4632,2);
      b.gem(2.8,5.8,15.5,1.5,1.2,1.2,0xff4632,2);
      for(const s of sides){
        vane(b,[s*4,9,10],[s*6,14,9],[s*8,19,6],[s*1.5,0,1.5],[0,0,1.2],0x4a2c63,0x231430,5);
        const wy=sin(flap)*19, wx=s*(30+cos(flap)*6);
        const sh=[s*5,3,4], elbow=[s*17,6+wy*.5,2], tip=[wx,3+wy,-7], back=[s*13,-6+wy*.3,-13];
        vane(b,sh,elbow,back,[0,-2,3],[0,2,0],0x48265e,0x241333,5);
        vane(b,elbow,tip,back,[0,-2,2.5],[0,1.5,0],0x3b1f4f,0x1d0f29,5);
      }
      out.hand=b.point(0,0,12);
      out.tip=b.point(0,4,16);
      if(a.elite)eliteCrown(b,24,time);
      b.pop();
      return out;
    }
    b.push(0,death*14,0,-death*1.45,0,.14*death,scale,scale,scale);
    if(type==='acolyte'){
      const hover=14+sin(time*3.2+phase)*4;
      b.push(0,hover,0,.08+speed*.14-hurt*.25,0,0);
      b.tube(0,26,0,22,12,50,0x5c1828,5);
      b.tube(0,4,0,23,21.5,4,0xbe8c54,1);
      b.tube(0,55,0,12.5,15,22,0x6e1f30,5);
      b.orb(0,71,1,9.5,10.5,9.5,0x3e101c,5);
      b.orb(0,70,5.5,7.2,7.8,5.5,0x090710);
      b.gem(0,82,-5,6,9,7,0x4d1522,5);
      b.gem(-3,71,10.5,1.4,1.1,1.1,0xff7420,2);
      b.gem(3,71,10.5,1.4,1.1,1.1,0xff7420,2);
      for(const s of sides){
        b.orb(s*14,62,0,6.5,5.5,7,0x4f1522,5);
        b.rod([s*14,60,1],[s*16,44+swing*10,12+swing*7],4.2,5.6,0x6a1e2e,5);
      }
      b.push(16,48,16,-.32-.48*swing,0,0);
      b.tube(0,0,0,1.6,1.5,64,0x362420);
      b.orb(0,36,0,6+swing*2.2,6+swing*2.2,6+swing*2.2,0xff5610,2);
      for(let k=0;k<4;k++){
        const ang=k*PI*.5+time*3;
        vane(b,[cos(ang)*3,33,sin(ang)*3],[cos(ang)*6,41,sin(ang)*6],[cos(ang)*2,49,sin(ang)*2],[1.6,0,1.6],[0,1,0],0xffa634,0xff3c0c,2);
      }
      out.tip=b.point(0,36,0);
      out.hand=b.point(0,6,0);
      b.pop();
      if(a.elite)eliteCrown(b,98,time);
      b.pop();
      b.pop();
      return out;
    }
    const brute=type==='brute', ghoul=type==='ghoul';
    const legH=brute?46:41;
    for(const s of sides){
      const sw=step*s*(ghoul?15:11);
      const lift=max(0,sw*.48);
      const hip=[s*(brute?10:7.5),legH,0];
      const ankle=[s*(brute?11:8.5),4+lift,sw];
      const knee=joint(hip,ankle,[s*.15,0,1],brute?24:22);
      const r=brute?5.4:ghoul?3.8:3.4;
      b.rod(hip,knee,r,r*.78,brute?0x3e4450:ghoul?0x2e3a48:0x665848,brute?1:5);
      b.rod(knee,ankle,r*.85,r*.6,brute?0x4f5664:ghoul?0x3b4958:bone,brute?1:0);
      b.gem(ankle[0],3.5+lift,ankle[2]+3,r*.85,3.2,7.5,brute?0x2b2f38:0x221b18,brute?1:0);
      out.feet.push(b.point(ankle[0],2,ankle[2]));
    }
    const lean=(ghoul?.38:brute?.15:.16)+speed*.15+swing*.22-hurt*.26;
    b.push(0,legH+bob,0,lean,swing*.28,0);
    if(brute){
      b.tube(0,22,0,15,21,36,0x383d48,1);
      b.gem(0,24,18,5,7.5,3.5,0xff8e30,2);
      for(const s of sides){
        vane(b,[s*14,34,-9],[s*18,12,-17-speed*10],[s*22,-22,-24-speed*16],[s*7,0,2],[0,0,-3],0x521822,0x2a0c14,5);
        b.orb(s*21,34,0,9.5,8,10,0x4c5362,1);
        vane(b,[s*20,38,0],[s*25,44,-2],[s*30,52,-4],[0,2,2.8],[0,2,0],0xb89660,0x585f6e,1);
      }
      b.orb(0,49,2,10.5,10.5,10.5,0x323742,1);
      for(const s of sides){
        vane(b,[s*7,53,1],[s*16,60,-3],[s*14,70,-1],[0,2,2],[0,0,1.5],0xe6d4b2,0xb89660,1);
        b.gem(s*3.8,49,11.5,1.5,1.1,1.1,0xff5220,2);
      }
      const rHand=[22,12+swing*8,16+swing*14];
      const lHand=[-22,10-step*4,12+step*5];
      b.rod([-21,32,0],lHand,5.2,4.2,0x3c414d,1);
      b.rod([21,32,0],rHand,5.2,4.2,0x3c414d,1);
      out.hand=b.point(...rHand);
      b.push(rHand[0],rHand[1],rHand[2],.95+swing*1.2,0,.18);
      b.tube(0,0,0,1.8,1.8,18,leather);
      b.rod([-11,8,0],[11,8,0],2,2,0xb89660,1);
      b.gem(0,42,0,5.2,34,2.4,0xb8c6d4,1);
      out.tip=b.point(0,74,0);
      b.pop();
      if(a.elite)eliteCrown(b,76,time);
    }else if(ghoul){
      b.tube(0,18,0,10,13.5,28,0x2d3a49,5);
      for(const s of sides){
        vane(b,[s*9,30,-7],[s*12,10,-15-speed*10],[s*15,-18,-22-speed*16],[s*6,0,2],[0,0,-2.5],0x273545,0x16202b,5);
      }
      b.orb(0,38,3,8,8.5,8.5,0x3b4b5c,5);
      b.orb(0,37,6.5,6.5,6.8,5.8,0x131922);
      b.gem(-3,38,11.2,1.5,1.1,1.1,0x7cf0ff,2);
      b.gem(3,38,11.2,1.5,1.1,1.1,0x7cf0ff,2);
      for(const s of sides){
        const h=[s*13,10+swing*9,20+swing*10+s*step*4];
        b.rod([s*12,28,2],h,3.6,2.8,0x495b6e,5);
        vane(b,h,[h[0],h[1]-3,h[2]+8],[h[0],h[1]-7,h[2]+17],[2.2,0,0],[0,1.5,0],0xc8e4f0,0x698296,1);
        if(s>0){out.hand=b.point(...h);out.tip=b.point(h[0],h[1]-6,h[2]+16);}
      }
      if(a.elite)eliteCrown(b,56,time);
    }else{
      const isMinion=type==='minion';
      b.tube(0,18,0,9.5,13,27,isMinion?0x143832:0x2c323c,5);
      b.box(0,21,8,14,10,3,isMinion?0x8cf4cf:bone,isMinion?2:0);
      for(const s of sides){
        vane(b,[s*9,29,-6],[s*12,9,-14-speed*9],[s*15,-18,-21-speed*14],[s*6,0,2],[0,0,-2],isMinion?0x1f6b56:0x243b4d,isMinion?0x0d2b24:0x121e2b,5);
        b.orb(s*13,29,0,5.5,4.8,5.8,isMinion?0x38a88a:0x586370,1);
      }
      b.orb(0,39,2,7.5,8.2,7.8,isMinion?0xc8f4e2:0xd6cbb8);
      b.gem(-2.8,39.5,8.8,1.5,1.2,1.1,isMinion?0x4effc4:0x6beeff,2);
      b.gem(2.8,39.5,8.8,1.5,1.2,1.1,isMinion?0x4effc4:0x6beeff,2);
      const lHand=[-13,12-step*4,10+step*5], rHand=[13,12+swing*9,14+swing*10];
      b.rod([-12,28,1],lHand,2.8,2.2,bone);
      b.rod([12,28,1],rHand,2.8,2.2,bone);
      out.hand=b.point(...rHand);
      b.push(rHand[0],rHand[1],rHand[2],.95+swing*1.2,0,.12);
      b.box(0,0,0,2.2,12,2.2,leather);
      b.box(0,6,0,12,2.2,2.2,isMinion?0x6ef4c8:0xa88a58,1);
      b.gem(0,25,0,3.2,19,1.8,isMinion?0x4effc4:0x8ce8ff,isMinion?2:8);
      out.tip=b.point(0,44,0);
      b.pop();
      if(a.elite)eliteCrown(b,56,time);
    }
    b.pop();
    b.pop();
    return out;
  }

  function draw(b,a,state){
    if(a.type==='skeleton'||a.type==='bat'||a.type==='ghoul'||a.type==='acolyte'||a.type==='brute'||a.type==='minion'){
      return drawSwarm(b,a,state);
    }
    const look=a.type?(looks[a.type]||heroLook):(heroLooks[a.heroClass]||heroLook);
    const {hero,boss,mage,guard}=look;
    const {walk,moveYaw,yaw,skill,time}=state;
    const phase=state.seed*2.39996;
    const death=ease(state.death,0,.94),dash=sin(state.dash*PI);
    const frozen=a.frozen>0&&!boss;
    const speed=frozen?0:state.speed*(1-dash)*(1-death);
    const hurt=state.hurt*(1-death);
    const attack=frozen?0:state.attack;
    const peak=hero?.21:.75;
    const wind=ease(attack,0,peak*.66)*(1-ease(attack,peak*.66,peak+.02));
    const swing=ease(attack,peak*.6,peak)*(1-ease(attack,peak+.05,1));
    const angle=moveYaw-yaw;
    const back=cos(angle)<0;
    const cycle=(walk/(boss?210:guard?123:136))%1;
    const sideAngle=speed*Math.atan2(sin(angle)*(back?-1:1),Math.abs(cos(angle)));
    const step=speed*sin(cycle*2*PI)*(back?-1:1);
    const breath=frozen?0:sin(time*2.7+phase);
    const bob=3*speed*sin(cycle*4*PI-1.3)+1.1*breath;
    const lean=(guard?.23:.06)+speed*.16+dash*.66+swing*.21-wind*.14-hurt*.37;
    const turn=.12*step+.43*wind-.32*swing+hurt*.18;
    const height=(mage||look.lich?71+breath*4:guard?59:62)+bob-8*dash-swing*3-wind*3-hurt*4;
    const pose={time:frozen?0:time,phase,speed,cycle:back?1-cycle:cycle,sideAngle,step,dash,hurt,wind,swing,lean,turn,skill,death,variant:(a.id||state.seed)%3};
    const out={tip:null,hand:null,feet:[]};
    const scale=(look.overlord?1.58:look.lich?1.48:boss?1.49:guard?.91:mage?.9:1)*(a.elite?1.22:1)*(hero&&look.cls==='wraith'?1.12:1);
    b.push(0,death*16,0,-death*1.49,0,.15*death,scale*(boss?.97:hero?.86:.89),scale,scale);
    if(!mage&&!look.lich)legs(b,pose,look,height,out);
    coat(b,look,pose,height);
    b.push(step*1.5,height,0,lean,turn,-.05*step+.1*hurt,1,1.055,.95);
    torso(b,look,pose);
    if(look.regalia)mantleOrnament(b,look,pose);
    if(hero&&look.cls==='valkyrie')seraphWings(b,pose);
    if(look.lich)lichOrbs(b,pose);
    if(look.overlord)demonWings(b,pose);
    head(b,look,pose);
    arms(b,look,pose,out);
    if(a.elite)eliteCrown(b,88,time);
    b.pop();
    b.pop();
    return out;
  }
  return {draw};
}
