'use strict';

// Each bay is aligned to the walkable paving. In bay space +Z faces the court.
function buildAbbey(b, boundary, realm = 'abbey') {
  if (realm === 'grove' || realm === 'forge') return buildFrontier(b, boundary, realm);
  if (realm === 'crypt' || realm === 'sanctum') return buildAbyssBiome(b, boundary, realm);
  const fires = [], pi = Math.PI;
  const shale = 0x444b59, grey = 0x626c79, chalk = 0x87909a, slate = 0x343a46;
  const iron = 0x292837, brass = 0xb18a51, gold = 0xe7ba6a, soot = 0x1c1d26;
  const stone = [grey, 0x525c68, 0x727779, 0x5a606d, 0x465263, 0x635f62, 0x6a6b63, 0x485353];
  const ivory = 0xb2aba0, lead = 0x282332, wine = 0x642732;
  const amber = 0xf58139, ruby = 0xd74c2d, azure = 0x437da7, teal = 0x438b94;
  let seed = 4859;
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const range = (lo, hi) => lo + (hi - lo) * rand();
  const pick = colors => colors[Math.floor(rand() * colors.length)];
  const rock = () => pick(stone);
  const block = (x,y,z,w,h,d,col = rock()) => b.box(x,y,z,w,h,d,col,3);
  const shaft = (x,y,z,r,t,h,col = grey) => b.tube(x,y,z,r,t,h,col,3);
  const bar = (a,c,r=2,col=iron,t=r) => b.rod(a,c,r,t,col,1);
  const stud = (x,y,z,s,col = brass) => b.tube(x,y,z,s,.15,s*3,col,1);
  function quad(a,p,q,d,col,mat) {
    b.tri(a,p,q,col,mat);
    b.tri(a,q,d,col,mat);
  }

  // Narrow raised leading and mouldings run around the glass, independently
  // of the shader's small-scale pattern. This keeps them legible at distance.
  function strip(p,q,z,r,color,mat=1) {
    const dx = q[0]-p[0], dy = q[1]-p[1], k = r/Math.hypot(dx,dy);
    quad([p[0]-dy*k,p[1]+dx*k,z],[p[0]+dy*k,p[1]-dx*k,z],
      [q[0]+dy*k,q[1]-dx*k,z],[q[0]-dy*k,q[1]+dx*k,z],color,mat);
  }
  function glass(x,base,z,r,h,tint,broken=false) {
    const peak=base+h, root=peak-r*1.46;
    const p=(u,v=0,d=0)=>[x+r*u,root+r*v,z+d];
    const bottom=(u,d=0)=>[x+r*u,base,z+d];
    const bands=[-1,-.79,-.21,.21,.79,1];
    for(let i=0;i<5;i++) {
      const l=bands[i], a=bands[i+1];
      const col=i===2 ? amber : i===0||i===4 ? ruby : tint;
      if (broken && i===3) {
        b.tri(bottom(l),bottom(a),p(l,-.48),col,7);
        b.tri(p(a),p(l),p(a,-.76),col,7);
      } else quad(bottom(l),bottom(a),p(a),p(l),col,7);
      if (i) strip(bottom(l),p(l),z+1,.94,lead);
    }
    const point=(side,t)=>p(side*(1-1.58*(1-Math.cos(t))),1.58*Math.sin(t),0);
    for(const side of [-1,1]) {
      for(let j=0;j<8;j++) {
        const a=point(side,1.195*j/8),d=point(side,1.195*(j+1)/8);
        b.tri(p(0),a,d,j%4===0?amber:tint,7);
        strip(a,d,z+1.3,2,brass);
        if(!(j%2)) strip(p(0),a,z+1.2,1.25,lead);
      }
      block(x+side*(r+2),(root+base)*.5,z+2,5,root-base,9,shale);
    }
    const panes=Math.max(1,Math.round((root-base)/(r*1.15)));
    for(let i=0;i<panes;i++){
      const lo=base+(root-base)*i/panes, hi=base+(root-base)*(i+1)/panes, mid=(lo+hi)*.5;
      for(const s of [-1,1]) {
        strip([x,lo],[x+s*r*.78,mid],z+1.6,1,lead);
        strip([x,hi],[x+s*r*.78,mid],z+1.6,1,lead);
      }
      strip([x-r,hi],[x+r,hi],z+1.9,1.3,iron);
      b.tri([x,mid+r*.28,z+2.2],[x-r*.22,mid-r*.12,z+2.2],[x+r*.22,mid-r*.12,z+2.2],gold,7);
    }
    block(x,base-3,z,2*r+16,7,20,chalk);
  }

  // Carved annular tracery, with an inner trefoil and alternating pieces
  // of amber and sapphire glass set behind the stone ribs.
  function foil(x,y,z,r,n=4) {
    const at=(a,d,f=0)=>[x+Math.cos(a)*d,y+Math.sin(a)*d,z+f];
    for(let j=0;j<24;j++){
      const a=pi*j/12, d=pi*(j+1)/12;
      const p=at(a,r),q=at(d,r);
      b.tri([x,y,z],p,q,j%6<3?azure:amber,7);
      strip(p,q,z+1.2,r*.113,chalk,3);
      strip(at(a,r*(.5+.22*Math.cos(a*n))),at(d,r*(.5+.22*Math.cos(d*n))),z+2,r*.078,brass);
    }
  }

  // The bell towers rise behind the closer wall. Gaps and different heights
  // make room for the sky between the broken upper storeys.
  function tower(x,z,height,ruin) {
    b.push(x,0,z,0,range(-.19,.19));
    block(0,height*.5,0,142,height,138,slate);
    for(const dy of [19,height*.42,height-34,height]) {
      block(0,dy,0,166,12,165,shale);
      block(0,dy+8,0,173,5,174,grey);
    }
    for(let i=0;i<4;i++) {
      b.push(0,0,0,0,i*pi/2);
      const colH=height+(ruin?range(7,110):88);
      block(66,colH/2,66,28,colH,29,grey);
      block(66,39,68,49,77,51,shale);
      shaft(66,colH+35,66,21,1.8,72,slate);
      if(i!==2) {
        glass(0,height*.55,70,22,height*.34,i===1?azure:amber,ruin);
        lancet(0,height*.89-32,73,26,10,15,false,ruin&&i===3?1:0);
      }
      b.pop();
    }
    if (!ruin) {
      shaft(0,height+25,0,88,78,40,grey);
      shaft(0,height+148,0,85,4,215,0x25313d);
      for(let j=0;j<8;j++){
        const a=j*pi/4;
        bar([85*Math.cos(a),height+41,85*Math.sin(a)],[0,height+267,0],3.5,0x82715a,1);
      }
      stud(0,height+268,0,13);
    } else {
      for(let i=0;i<5;i++) {
        const h=range(13,62);
        block((i-2)*25,height+h/2,50,24,h,32);
      }
    }
    b.pop();
  }

  function buttress(x,z,h,side=1) {
    b.push(x,0,z,0,side*.08);
    block(0,h*.5,0,62,h,84,shale);
    block(0,h*.31,46,46,h*.62,65,grey);
    for(let i=0;i<4;i++) {
      const y=(i+1)*h*.192;
      block(0,y,43,63-i*5,10,98-i*12,chalk);
      block(0,y+8,44,59-i*5,7,88-i*12,shale);
    }
    for(const s of [-1,1]) shaft(s*20,h*.31,77,7,6,h*.62,chalk);
    b.push(0,h*.72,54,-.79);
    block(0,0,0,44,79,24,grey);
    b.pop();
    shaft(0,h+47,0,41,1.4,102,shale);
    stud(0,h+104,0,8);
    b.pop();
  }

  // A pair of arcs with an offset centre meets at a pointed crown.
  function lancet(cx, y, z, span, width, depth, trim, breakSide = 0) {
    const rad = span * 1.63, end = Math.acos((rad-span)/rad), n = 7;
    for (const side of [-1,1]) {
      const count = breakSide ? (side === breakSide ? 1 : 4) : n;
      for (let j = 0; j < count; j++) {
        const angle = (j+.5)*end/n;
        const x = cx+side*(span-rad+rad*Math.cos(angle));
        const dy = y+rad*Math.sin(angle);
        b.push(x,dy,z,0,0,angle*side);
        const h = 2*(rad+width*.3)*Math.tan(end/(2*n));
        block(0,0,0,width,h,depth,j%3?grey:chalk);
        if (trim) {
          block(-side*width*.42,0,depth*.54,width*.35,h,depth*.22,shale);
          b.box(side*width*.34,0,depth*.545,3.5,h,3.5,brass,1);
        }
        b.pop();
      }
    }
    if (!breakSide) {
      const peak = y + rad*Math.sin(end);
      block(cx,peak,z,width*1.12,width*1.52,depth*1.15,chalk);
      if (trim) stud(cx,peak+width*1.5,z,8);
    }
  }

  function column(x,z,h,scale,spire) {
    b.push(x,0,z,0,0,0,scale);
    const top = h / scale;
    block(0,7,0,80,14,84,shale);
    block(0,19,0,73,10,74,grey);
    block(0,37,0,61,28,63,shale);
    block(0,55,0,68,8,71,chalk);
    shaft(0,64,0,31,25,12);
    shaft(0,(top+64)*.5,0,23,20,top-64,shale);
    for (let i=0; i<6; i++) {
      const a = i*pi/3, dx = Math.sin(a)*22, dz = Math.cos(a)*22;
      shaft(dx, (top+64)/2, dz, 7.4, 5.5, top-64, i%2 ? grey : chalk);
      shaft(dx, top-7, dz, 6, 10, 12);
    }
    for (const pos of [71,top-23]) b.tube(0,pos,0,30,30,4,brass,1);
    shaft(0,top+7,0,30,39,16,shale);
    block(0,top+19,0,74,8,73,chalk);
    if (spire) {
      block(0,top+34,0,51,22,53,shale);
      block(0,top+47,0,59,5,59);
      shaft(0,top+95,0,32,3,94,slate);
      for (const side of [-1,1]) {
        bar([side*23,top+49,19],[side*3,top+133,2],2.3,brass,1);
        shaft(side*28,top+56,26,8,1,59,chalk);
      }
      stud(0,top+148,0,5,gold);
    }
    b.pop();
  }

  function fence(x,z,base,width,h,damaged) {
    const count = Math.max(3,Math.round(width/22));
    for (const dy of [.18,.78]) b.box(x,base+h*dy,z,width,6,7,iron,1);
    for (let j=0; j<=count; j++) {
      const offset = x + width*(j/count-.5);
      const height = h*(damaged&&j>1&&j<count-1?range(.54,1.18):1);
      b.push(offset,base,z,0,0,damaged?range(-.08,.08):0);
      b.box(0,height/2,0,4,height,4,iron,1);
      stud(0,height+6,0,5,j%3===0?brass:iron);
      if (j%2===0) b.box(0,h*.78,0,7,7,8,brass,1);
      b.pop();
    }
  }

  function rose(x,y,z,r) {
    const point = (a,d) => [x+Math.cos(a)*d,y+Math.sin(a)*d,z];
    for (let i=0; i<16; i++) {
      const a = pi*i/8, v = pi*(i+1)/8;
      b.tri([x,y,z-4],point(a,r),point(v,r),i%4<2?amber:ruby,7);
      bar(point(a,r), point(v,r), 4.2,brass);
      bar(point(a,r*.4), point(v,r*.4), 2.2,brass);
      if (!(i%2)) bar(point(a,r*.4), point(a,r), 2.4, gold, 1.8);
      const p = point(a+.19635,r*.68);
      bar(point(a,r*.4), p, 1.3,brass);
      bar(p, point(v,r), 1.3,brass);
    }
    b.ball(x,y,z,r*.26,r*.26,r*.12,0xff9c3d,2);
  }

  function candles(x,y,z,count) {
    for(let j=0;j<count;j++){
      const X=x+range(-4,4)+j*6,Z=z+range(-6,6),h=range(6,18);
      b.tube(X,y+h/2,Z,2.65,2.5,h,0xcbb38c);
      b.tube(X,y+h+2,Z,1.8,.18,5.3,0xffcf73,2);
    }
  }

  function saint(x,z,scale) {
    b.push(x,0,z,0,x<0?.3:-.3,0,scale);
    block(0,8,0,55,16,47,shale);
    block(0,19,0,48,6,42,chalk);
    // A continuous fluted robe, cut with twisted channels toward the hem.
    const rings = [[21,21,17],[27,20,16],[56,14,12],[68,11,10],[83,17,11],[88,9,9]];
    const pt=(i,j)=>{
      const [y,rx,rz]=rings[i],a=j*pi/14+.11*i;
      const d=(j%2 ? 1 : .78) * (1+.05*Math.sin(j*2.71+i));
      return [Math.cos(a)*rx*d,y,Math.sin(a)*rz*d+2];
    };
    for(let i=0;i<rings.length-1;i++) for(let j=0;j<28;j++){
      quad(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),j%2?0x8f9294:0xa9a7a0,3);
    }
    shaft(0,87,0,7,7,14,ivory);
    b.ball(0,97,2,10,14,11,chalk,3);
    b.ball(0,95,8,7.3,9,6.7,0x56545a,3);
    b.ball(0,94,11,6.2,7.2,5.8,ivory,3);
    b.ball(0,98,15,6.5,1.7,1.8,0x6c6868,3);
    shaft(0,106,2,10.9,10.4,3,brass);
    for(const s of [-1,1]) {
      // Layered carved feathers on each of the two backswept wings.
      for(let j=0;j<9;j++) {
        const x=s*(26+j*1.92),h=77+j*3.7;
        const root=[s*8,54+j*2,-8],a=[x,h,-16-j*1.4],edge=[x-s*7,h-15,-14-j*1.4];
        const ridge=[x*.7,h-11,-7-j*1.42];
        b.tri(root,ridge,edge,grey,3);b.tri(ridge,a,edge,ivory,3);
        b.tri(root,a,ridge,chalk,3);
      }
      b.rod([s*13,82,0],[s*18,66,8],7.2,6.3,ivory,3);
      b.rod([s*18,66,8],[s*5,75,18],6.6,4.9,chalk,3);
      b.ball(s*4,75,18,4.4,4.4,4.6,ivory,3);
      b.rod([s*8,102,4],[s*14,80,0],4,5.4,chalk,3);
    }
    bar([0,30,18],[0,85,18],2.3,brass);
    b.box(0,69,18,21,4,4,brass,1);
    b.ball(0,86,18,4.3,5.7,4.3,0xffb952,2);
    b.pop();
  }

  function gate() {
    for (let i=0; i<5; i++) {
      const depth = -28-i*31, h=10+i*10;
      for(let j=0;j<5;j++) {
        const w=(291-i*9)/5;
        block((j-2)*w,h/2,depth,w-.85,h,32);
      }
      b.box(0,h+.65,depth,86,1,31,wine);
      b.box(0,h-4.4,depth+16.4,86,10,1.5,0x351622);
      for(const s of [-1,1]){
        b.box(s*36,h+1.3,depth,2.1,.5,31,brass,1);
        b.box(s*32,h+1.3,depth,1,.5,31,brass,1);
        b.push(s*8,h+1.3,depth,0,s*.81);
        b.box(0,0,0,2,.6,20,brass,1); b.pop();
      }
    }
    block(0,24,-210,287,48,116,shale);
    block(0,136,-244,230,175,42,soot);
    fence(0,-175,47,202,163,false);
    for (const side of [-1,1]) {
      column(side*126,-126,224,1.32,true);
      block(side*127,107,-200,85,214,100,shale);
      shaft(side*92,136,-114,10,8,173,chalk);
      b.box(side*7,137,-169,9,182,9,brass,1);
      bar([side*10,49,-168],[side*96,174,-168],3,brass);
      lancet(side*47,216,-138,41,9,15,false);
      glass(side*47,57,-158,39,218,side===1?ruby:azure);
      saint(side*119,-66,1.04);
      candles(side*80-7,31,-90,4);
      candles(side*76-10,11,-24,3);
    }
    lancet(0,225,-126,121,39,67,true);
    rose(0,305,-142,54);
  }

  function masonry(x,z,width,rows,fall=0) {
    for (let row=0; row<rows; row++) {
      const count = Math.max(2, Math.round(width / 75) + row%2);
      const w = width/count;
      for (let i=0; i<count; i++) {
        const t = (i+.5)/count;
        if (row && fall && (row/rows > (fall<0?t:1-t) * .82 + range(.03,.28))) continue;
        const crumbled = row===rows-1 && fall;
        b.push(x+(t-.5)*width,17+row*34,z+range(-2.3,2.3),0,range(-.025,.025),crumbled?range(-.13,.13):0);
        block(0,0,0,w-1,33,range(49,57));
        if (row===rows-1 && !fall) block(0,21,0,w-2,10,63,chalk);
        b.pop();
      }
    }
  }

  function arcade(width,broken,mirror) {
    const span = width/2 - 32, spring=broken?169:219;
    const hand = mirror ? -1 : 1;
    b.push(0,0,-97);
    column(-span*hand,0,spring,.86,!broken);
    column(span*hand,0,spring,.73,false);
    lancet(0,spring,0,span,25,43,true,broken?hand:0);
    masonry(0,-11,width-62,2,broken?hand:0);
    if (!broken) {
      const inner = span*.5-10;
      for (const side of [-1,1]) {
        const x=side*(inner+1);
        lancet(x,spring-3,-2,inner,10,15,false);
        glass(x,76,-16,inner-3,spring-79+inner*1.45,side<0?azure:teal,side<0);
      }
      foil(0,spring+span*.98,-4,span*.29);
      shaft(0,148,0,8,6,146,chalk);
      fence(0,-5,76,width-99,69,false);
      candles(-span*.64,6,53,4);
    } else {
      block((-span+23)*hand,34,0,42,69,49);
      block((-span+18)*hand,76,0,34,19,45);
    }
    b.pop();
  }

  function tomb(x,z,yaw,s) {
    b.push(x,0,z,0,yaw,0,s);
    block(0,7,0,84,14,152,shale);
    block(0,30,0,69,40,136,slate);
    block(0,54,0,86,10,152,grey);
    block(0,63,0,76,8,144);
    b.box(0,68,0,8,5,87,brass,1);
    b.box(0,69,-20,46,5,8,brass,1);
    for (const side of [-1,1]) {
      for (let j=-1; j<2; j++) block(side*35,29,j*54,9,39,10,grey);
    }
    b.pop();
  }

  function graves(x,z,n) {
    for (let i=0;i<n;i++) {
      b.push(x+(i-(n-1)*.5)*74,0,z+range(-46,46),range(-.09,.09),range(-.35,.35),range(-.22,.22));
      const h=range(51,88);
      block(0,7,0,48,14,28);
      if (rand()<.5) {
        block(0,h/2,0,14,h,13,chalk);
        block(0,h*.73,0,44,12,13,chalk);
      } else {
        block(0,h/2,0,34,h,17);
        shaft(0,h+7,0,18,3,15,grey);
        b.box(0,h*.62,9,5,24,1.5,brass,1);
        b.box(0,h*.68,9,15,5,1.5,brass,1);
      }
      b.pop();
    }
  }

  function ash(x,z,scale) {
    const bark=0x352c30;
    b.push(x,0,z,0,rand()*pi,0,scale);
    const fork = (p,d,r,levels) => {
      const q = [p[0]+d[0],p[1]+d[1],p[2]+d[2]];
      b.rod(p,q,r,r*(levels ? .64 : .06),bark);
      if (!levels) return;
      const a=rand()*2*pi;
      fork(q,[d[0]*.55+range(-26,26),d[1]*range(.54,.97),d[2]*.6+range(-25,25)],r*.65,levels-1);
      fork(q,[d[0]*.38+Math.cos(a)*levels*14,d[1]*range(.1,.73),d[2]*.38+Math.sin(a)*levels*14],r*.48,levels-1);
    };
    fork([0,0,0],[15,98,-5],22,5);
    for(let i=0;i<6;i++) b.rod([0,28,0],[Math.cos(i)*54,0,Math.sin(i)*54],12,.5,bark);
    b.pop();
  }

  function brazier(x,z) {
    b.push(x,0,z);
    shaft(0,6,0,24,22,12,shale);
    b.tube(0,16,0,16,10,10,brass,1);
    b.tube(0,34,0,10,7,33,iron,1);
    b.tube(0,49,0,10,14,5,brass,1);
    b.tube(0,60,0,13,25,19,iron,1);
    b.tube(0,70,0,27,27,5,brass,1);
    b.tube(0,73,0,24,20,4,0xff8321,2);
    for(let j=0;j<8;j++) {
      const s=Math.sin(j*pi/4),c=Math.cos(j*pi/4);
      bar([14*s,51,14*c],[29*s,84,29*c],2.3,iron,1.2);
    }
    b.pop();
  }

  // The lower chapel choir sits directly behind the pair of ruined arcades.
  function choir(x,z,w,ruin) {
    b.push(x,0,z);
    block(0,93,-38,w,186,43,soot);
    const n=Math.round(w/66), bay=w/n;
    for(let i=0;i<n;i++) {
      const offset=(i+.5)*bay-w/2;
      const h=ruin&&i===n-1?116:188;
      glass(offset,22,-8,bay*.325,h,i%2?ruby:azure,ruin&&i>0);
      lancet(offset,h+22-bay*.51,-3,bay*.36,7,15,false,h<160?1:0);
      shaft(offset-bay*.5,104,0,6,5,206,grey);
      b.tube(offset-bay*.5,111,0,7,7,5,brass,1);
    }
    for(const s of [-1,1]) {
      buttress(s*(w/2+8),-20,ruin&&s===1?132:227,s);
    }
    if (!ruin) {
      block(0,216,-36,w,44,46,shale);
      block(0,232,-24,w,13,75,chalk);
      lancet(0,177,-30,w/2,28,53,true);
      foil(0,261,0,w*.153,6);
    }
    b.pop();
  }

  // A broken face is a pair of uneven rings. Unlike a rotated stone block,
  // these fragments taper to different slopes and do not repeat their profile.
  function fragment(x,z,r,y) {
    const bottom=[], cap=[], n=5;
    for(let i=0;i<n;i++){
      const a=i*pi*2/n, dx=r*Math.cos(a)*range(.74,1.2),dz=r*Math.sin(a)*range(.53,1);
      bottom.push([x+dx,y-.9,z+dz]);
      cap.push([x+dx*.71+r*.11,y+r*range(.28,.8),z+dz*.82]);
    }
    const color=rock();
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      quad(bottom[i],cap[i],cap[j],bottom[j],color,3);
      b.tri(cap[j],cap[i],[x,y+r*.82,z],color,3);
    }
  }
  function scrub(x,z,s) {
    const base=z<5?6:1;
    for(let j=0;j<17;j++){
      const a=rand()*pi*2,dx=Math.cos(a),dz=Math.sin(a);
      const d=s*range(.33,1.22), h=s*range(.44,1.44);
      const p=[x+d*dx*.22,base,z+d*dz*.22], q=[x+d*dx,base+h,z+d*dz];
      const col=pick([0x564436,0x635445,0x824729,0x734124,0x534f41]);
      b.tri(p,[p[0]+dz*2.4,base,p[2]-dx*2.4],q,col,3);
      b.tri([p[0]+dx*1.2,base,p[2]+dz*1.2],p,q,col);
      if (j%3===0) {
        const mid=[(p[0]+q[0])/2,base+h*.54,(p[2]+q[2])/2];
        b.tri(mid,[mid[0]+1.8,mid[1]-1,mid[2]+.7],[q[0]+dz*d*.65,q[1]*.82,q[2]-dx*d*.65],col);
      }
    }
  }

  const xs=boundary.map(p=>p[0]);
  const grand=(Math.max(...xs)-Math.min(...xs))>2200;
  const lights=grand
    ?[[.22,.78],[.5],[.25,.75],[.17,.83],[.5],[.32,.72],[.5],[.5],[.28,.72],[.35,.68],[.28,.55,.8],[.5],[.5],[.38,.74]]
    :[[.25],[],[.3],[.17,.83],[],[.64],[],[],[.35],[.54],[.52],[],[],[.38]];
  for (let i=0;i<boundary.length;i++) {
    const [x,y]=boundary[i], [ex,ey]=boundary[(i+1)%boundary.length];
    const z=y/.74,dx=ex-x,dz=(ey-y)/.74,w=Math.hypot(dx,dz),angle=Math.atan2(dz,dx);
    b.push(x+dx/2,0,z+dz/2,0,-angle);
    const count = Math.ceil(w/(grand?110:67)), unit=w/count;
    for(let j=0;j<count;j++) {
      const t=(j+.5)*unit-w/2;
      block(t,2,-30,unit-1,range(5,9),64);
      if (i!==3 && j%3) block(t,1,17,unit-1,range(1.8,3.3),30,shale);
    }
    switch(i){
      case 0: arcade(w,true,false); ash(-14,-221,1.06); tower(-79,-371,313,true); break;
      case 1:
        masonry(0,-89,w,6,-1); buttress(-36,-145,273); saint(24,-46,.92);
        candles(-33,6,-18,5); break;
      case 2: arcade(w,false,false); tower(-22,-301,366,false); break;
      case 3:
        gate();
        if(grand){
          b.push(-w*.34,0,-12);choir(0,-92,220,false);b.pop();
          b.push(w*.34,0,-12);choir(0,-92,220,false);b.pop();
        }
        break;
      case 4:
        choir(0,-99,grand?Math.min(w*.62,380):211,false); ash(53,-273,1.27);
        candles(-21,6,-28,7); break;
      case 5:
        b.push(-w*.25,0,0); arcade(w*.5,false,false); b.pop();
        b.push(w*.25,0,0); arcade(w*.5,true,true); b.pop();
        graves(96,-221,4); tower(-124,-296,422,true); break;
      case 6:
        masonry(0,-92,w,7,1); buttress(56,-149,235); ash(-34,-208,.96);
        candles(-52,6,-32,5); break;
      case 7: choir(0,-112,grand?240:144,true); graves(0,-221,3); break;
      case 8: arcade(w,true,true); tomb(-28,-241,-.33,1.2); break;
      case 9:
        masonry(-133,-87,207,3,1); tomb(52,-122,1.72,.97); graves(82,-252,5);
        column(194,-109,114,.86,false); ash(-155,-282,.91); tower(0,-408,295,false); break;
      case 10:
        masonry(-300,-80,290,2,1); masonry(322,-90,242,3,-1);
        tomb(61,-179,.49,1.13); graves(-108,-272,6);
        tomb(-296,-219,-.32,.9); choir(101,-399,217,true);
        tower(-218,-475,378,true); ash(295,-302,1.25); break;
      case 11: masonry(0,-94,w,2,-1); break;
      case 12: tomb(-19,-119,1.81,1.1); ash(21,-241,.91); break;
      case 13:
        masonry(88,-99,232,3,-1); column(-49,-84,113,.98,false);
        fence(-141,-87,6,136,92,true); graves(-24,-245,6); break;
    }
    for(const t of lights[i]) {
      brazier((t-.5)*w,-30);
      fires.push([x+t*dx+30*dz/w,83,z+t*dz-30*dx/w]);
    }
    if (i!==3) {
      for(let j=0;j<w/(grand?78:33);j++){
        const rx=range(-.5,.5)*w,rz=range(-25,38);
        scrub(rx,rz,range(7,25));
        for(let k=0;k<3;k++) {
          const tx=rx+range(-23,23),tz=rz+range(-40,18);
          fragment(tx,tz,range(2,tz<0?16:6),tz<4?5:1);
        }
      }
    }
    for(let j=0;j<w/(grand?110:48);j++){
      const x0=range(-.5,.5)*w, z0=range(-53,49);
      if (i!==3) {
        const size=range(6,28);
        b.push(x0,size*.36,range(-143,-41),range(-.5,.5),rand()*pi,range(-.5,.5));
        block(0,0,0,size*1.56,size,size*1.32);
        b.pop();
      }
      for(let k=0;k<(grand?5:10);k++){
        const cx=x0+range(-46,46),cz=z0+range(0,79);
        const r=range(2,7), h=cz<35?6:1.8;
        const col=pick([0x7c4129,0xa15826,0x50382b,0x95733c,shale]);
        b.tri([cx-r,h,cz-r],[cx-r*.42,h,cz+r*.39],[cx+r,h+1,cz],col);
      }
    }
    b.pop();
  }
  if(grand){
    // Four inner cathedral plaza sanctuary pillars & lanterns give depth and landmarks across the huge map.
    const cz=700/.74;
    for(const [ox,oz] of [[-580,-420],[580,-420],[-580,420],[580,420]]){
      const lx=1050+ox,lz=cz+oz;
      b.push(lx,0,lz);
      block(0,7,0,66,14,66,shale);
      brazier(0,0);
      candles(24,14,22,4);
      b.pop();
      fires.push([lx,83,lz]);
    }
  }
  return fires;
}

// Each outer bay has its own local frame. Positive Z always points onto the
// playable floor. Keep the skyline behind the rim and the interior below knee
// height apart from the four landmarks, so a player can cross the entire map.
function buildFrontier(b, boundary, realm) {
  const grove = realm === 'grove', fires = [];
  const {sin,cos,PI,hypot,atan2} = Math, tau = PI*2, cx = 1050, cz = 700/.74;
  let seed = grove ? 8507 : 1987;
  const random = (low,high) => {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0;
    return low+(high-low)*seed/4294967296;
  };
  const boulder = grove ? [0x43595e,0x5f746f,0x364654,0x596c75] : [0x392f37,0x454453,0x725149,0x272630];
  const stone = () => boulder[Math.floor(random(0,4))];
  const iron = 0x37323c, bronze = 0x995331, brass = 0xe69647, bark = 0x4c3a3c;
  const moss = 0x527448, fern = 0x6aa56c, ice = 0x2ccdc5, moon = 0xb2fffa;
  const slag = 0x352633, lava = 0xf84211, coal = 0x281e2b;
  const block = (x,y,z,w,h,d,c=stone(),m=3) => b.box(x,y,z,w,h,d,c,m);
  const slab = (p,q,r,s,col,mat) => {
    b.tri(p,q,r,col,mat);
    b.tri(p,r,s,col,mat);
  };
  const around = (a,r,y) => [r*cos(a),y,r*sin(a)];
  function leaves(x,z,size) {
    for(let i=0;i<8;i++) {
      const a=i*tau/8+random(0,.55), h=random(.3,1)*size;
      const pt=(r,y,t)=>[x+r*cos(a)-t*sin(a),y,z+r*sin(a)+t*cos(a)];
      const base=pt(0,0,0), tip=pt(size*.85,h*.76,0);
      for(const side of [-1,1]){
        const shoulder=pt(size*.44,h*.88,side*size*.13);
        b.tri(base,shoulder,pt(size*.4,h,0),side<0?0x236553:fern);
        b.tri(pt(size*.4,h,0),shoulder,tip,side<0?0x488552:0x80b76e);
      }
    }
  }
  function crystal(x,y,z,h,tilt=0) {
    b.push(x,y,z,.04,random(0,tau),tilt);
    const radius=h*.19;
    for(let i=0;i<5;i++) {
      const a=tau*i/5, d=tau*(i+1)/5;
      const left=around(a,radius,.72*h),right=around(d,radius,.72*h);
      slab(around(a,radius*.7,0),left,right,around(d,radius*.7,0),i%2?0x2177ac:0x30a2af,8);
      b.tri(left,[0,h,0],right,i%2?moon:ice,2);
    }
    b.pop();
  }
  // A gently domed parasol, with scalloped luminous gills and spots set into
  // the curved surface. The smaller caps use the same profile as the giants.
  function mushroom(x,y,z,h,tilt) {
    b.push(x,y,z,0,random(0,tau),tilt,h);
    b.tube(0,.38,0,.115,.055,.76,0x85c4a3);
    const rim=a=>around(a,.51,.82+.025*cos(4*a));
    for(let j=0;j<12;j++){
      const a=tau*j/12, d=tau*(j+1)/12;
      const l=around(a,.28,1.025),r=around(d,.28,1.025);
      b.tri([0,.665,0],rim(d),rim(a),j%2?ice:0x248883,2);
      slab(rim(a),l,r,rim(d),j%2?0x306a8a:0x285980,5);
      b.tri(l,[0,1.08,0],r,0x5495ad,5);
      if(j%3===1)b.gem(.26*cos(a),1.034,.26*sin(a),.055,.021,.055,moon,2);
    }
    b.pop();
  }
  function tree(x,z,height) {
    b.push(x,0,z,0,random(0,tau),0,height/305);
    const bend=random(-52,42),knee=[bend,106,9],heart=[bend-28,211,0];
    b.rod([0,-7,0],knee,54,27,bark,3);
    b.rod(knee,heart,30,19,0x423640,3);
    for(let j=0;j<5;j++) {
      const a=j*tau/5, u=cos(a),v=sin(a);
      b.rod([0,27,0],[104*u,0,104*v],28,2,bark,3);
      const root=j%2?heart:knee;
      const elbow=[bend+86*u,188+18*j,69*v];
      const end=[bend+146*u,231+20*j,134*v];
      b.rod(root,elbow,19,11,0x533e39,3);
      b.rod(elbow,end,12,3,bark,3);
      b.orb(end[0],end[1],end[2],123,56,112,j%2?0x194644:0x214052,3);
      b.orb(end[0]-24,end[1]+23,end[2],96,44,83,j%2?0x417656:0x326261,3);
      for(let k=-1;k<=1;k++) {
        const l=end[0]+k*33, h=end[1], d=end[2]+70;
        b.tri([l-6,h,d],[l+6,h,d],[l+21,h-random(55,140),d-8],k?0x41775b:0x1c4e44);
      }
    }
    b.pop();
  }
  function moonGate() {
    for(const s of [-1,1]){
      for(let i=0;i<5;i++)block(s*121,20+40*i,0,51,39,66,i===4?moss:stone());
      block(121*s,14,0,81,28,97);
      block(121*s,184,0,73,18,84);
      b.rod([185*s,2,51],[114*s,155,46],18,8,bark,3);
      crystal(s*121,195,0,43,.28*s);
    }
    for(let i=0;i<15;i++){
      const a=PI*(i+.5)/15;
      b.push(120*cos(a),197+120*sin(a),0,0,0,a);
      block(0,0,0,46,24,61);
      if(i%3)block(25,0,0,6,27,68,moss);
      block(-4,0,32,3,25,3,ice,2);
      if(!(i%4))block(7,0,33,15,5,4,moon,2);
      b.pop();
    }
    b.rod([0,300,0],[0,257,0],1,1,0xc5a56e,1);
    b.gem(0,225,0,18,36,18,ice,8);
    fires.push(b.point(0,223,0));
  }
  function woodland(width,i) {
    if(i%5===1)moonGate();
    else {
      tree(random(-55,55),-108,random(267,460));
      b.push(-width*.28,0,31,0,random(-.4,.4),random(-.3,.3));
      const h=random(90,180);
      for(let j=0;j<3;j++)block(0,(j+.5)*h/3,0,66,h/3-1,72);
      block(0,h,0,72,10,78,moss);
      block(0,h*.7,37,4,39,3,ice,2);
      b.pop();
    }
    mushroom(width*.29,0,15,random(77,155),-.3);
    mushroom(width*.2,0,62,random(35,79),.16);
    for(let j=0;j<5;j++){
      const x=width*random(-.45,.45),z=random(37,86),size=random(22,56);
      b.orb(x,6,z,size,size*.58,size*.74,stone(),3);
      b.orb(x,7+size*.29,z,size*.89,size*.36,size*.7,moss,3);
      leaves(x+13,z+32,random(17,36));
    }
    if(i%2===0){
      crystal(-29,0,55,80,.22);
      crystal(-12,0,62,47,-.45);
      fires.push(b.point(-28,64,57));
    }
  }
  // Interlocking iron links follow a parabolic sag between two hoists.
  function chain(width) {
    const n=Math.ceil(width/21);
    for(let i=0;i<n;i++){
      const t=(i+.5)/n, y=161-241*t*(1-t);
      b.push((t-.5)*width,y,60,i%2?.95:-.35,0,atan2(241*(2*t-1),width));
      const loop=(a,r)=>[cos(a)*(12+r),sin(a)*(5+r),0];
      for(let j=0;j<8;j++){
        const a=tau*j/8,d=tau*(j+1)/8;
        slab(loop(a,0),loop(d,0),loop(d,3),loop(a,3),j<4?bronze:iron,1);
      }
      b.pop();
    }
  }
  function chimney(x,z,h) {
    b.tube(x,h*.5,z,82,51,h,0x584349,3);
    for(const t of [.4,.78,.95])b.tube(x,h*t,z,96-t*33,96-t*33,22,iron,1);
    b.tube(x,h+1,z,47,45,6,lava,2);
    for(let k=0;k<6;k++) {
      const a=tau*k/6;
      b.push(x,0,z,0,a);
      block(0,h*.59,74,20,h*.26,8,coal,1);
      block(0,h*.59,79,9,h*.23,3,0xf3611f,2);
      b.tube(0,h+15,53,10,1,52,bronze,1);
      b.pop();
    }
  }
  function foundry(width,i) {
    // Cooling crusts break up a continuous lava race under the battlements.
    block(0,1,24,width,2,176,0x8e2417,2);
    for(let j=0;j<10;j++){
      const x=width*(j/10-.5), end=x+width/10;
      const z=random(34,96);
      b.tri([x,2.5,21],[x,2.5,z],[end+44,2.5,57],j%3?lava:0xff8729,2);
      b.orb(x,3,z,random(12,39),random(5,14),random(11,23),slag,3);
    }
    block(0,54,-55,width-1,108,134,0x423540);
    block(0,102,-55,width+4,16,152,bronze,1);
    for(let j=0;j<5;j++){
      const at=width*((j+.5)/5-.5);
      block(at,125,-47,width*.14,34,106);
      block(at,70,19,46,38,8,iron,1);
      for(let k=-1;k<=1;k++)block(at+11*k,70,25,5,28,6,lava,2);
      b.rod([at,133,-25],[at,195,3],14,.5,iron,1);
    }
    const span=width*.77;
    for(const side of [-1,1]) {
      const x=side*span/2;
      b.tube(x,86,60,28,19,172,iron,1);
      b.tube(x,162,60,27,26,12,brass,1);
      b.tube(x,194,60,18,1,53,bronze,1);
    }
    chain(span);
    if(i%2===0){
      chimney(0,-174,random(304,430));
      chimney(width*.37,-240,random(213,357));
      fires.push(b.point(0,67,65));
    } else {
      for(let j=0;j<8;j++){
        const h=random(110,302);
        b.tube((j-3.5)*width/8,h*.45,-161,46,random(15,36),h,stone(),3);
      }
    }
  }
  function firepit() {
    b.tube(0,6,0,51,49,12,iron,1);
    for(let j=0;j<12;j++){
      b.push(0,0,0,0,tau*j/12);
      block(0,6,50,14,10,16,bronze,1);
      b.tube(0,16,39,3,3,7,brass,1);
      b.pop();
    }
    b.tube(0,18,0,28,23,14,bronze,1);
    b.tube(0,31,0,23,32,15,iron,1);
    b.tube(0,40,0,31,31,4,lava,2);
    for(let i=0;i<7;i++){
      const a=tau*i/7;
      b.gem(21*cos(a),39,21*sin(a),8,7,8,slag,3);
    }
  }
  function outcrop(x,z,landmark) {
    b.push(x,0,z,0,random(0,tau));
    for(let j=0;j<8;j++){
      const a=tau*j/8, r=random(38,88), size=random(9,27);
      const u=r*cos(a),v=r*sin(a);
      b.orb(u,0,v,size,size*.32,size*.74,stone(),3);
      if(grove){
        leaves(u,v,random(9,21));
        if(j%2===0)mushroom(u+14,0,v+8,random(10,21),.21);
      }else{
        b.push(u,0,v,0,a);
        b.tri([0,.65,0],[7,.65,5],[49,.65,-23],0xc34213,2);
        b.tri([6,.69,3],[5,.69,6],[22,.69,24],0xfa7a23,2);
        b.pop();
      }
    }
    if(grove){
      b.orb(0,0,0,48,12,36,moss,3);
      if(landmark){
        crystal(0,7,0,66);
        for(let j=0;j<5;j++){
          b.push(0,0,0,0,tau*j/5);
          crystal(17,4,0,random(27,43),-.5);
          b.pop();
        }
      } else mushroom(0,3,0,21,-.2);
    } else if(landmark)firepit();
    else {
      b.tube(0,2,0,49,48,4,iron,1);
      b.tube(0,5,0,39,39,3,0xb23514,2);
      for(let k=-3;k<=3;k++)block(k*10,8,0,6,4,Math.sqrt(1600-k*k*100)*2,iron,1);
    }
    if(landmark)fires.push(b.point(0,grove?54:50,0));
    b.pop();
  }

  let bay=0;
  for(let i=0;i<boundary.length;i++){
    const [x,y]=boundary[i], [u,v]=boundary[(i+1)%boundary.length];
    const dx=u-x,dz=(v-y)/.74,length=hypot(dx,dz);
    const n=Math.max(1,Math.round(length/404)),width=length/n;
    for(let j=0;j<n;j++){
      const t=(j+.5)/n;
      b.push(x+t*dx,0,y/.74+t*dz,0,-atan2(dz,dx));
      // Low worn kerbs mark the exact movement boundary.
      for(let k=0;k<6;k++){
        const pos=((k+.5)/6-.5)*width;
        block(pos,3,-15,width/6-1,random(6,11),34);
        if(!grove)block(pos,7,-9,width/6-6,4,3,bronze,1);
      }
      b.push(0,0,-124);
      if(grove)woodland(width,bay);
      else foundry(width,bay);
      b.pop();
      b.pop();
      bay++;
    }
  }
  // Offset two of the landmarks from the diagonal spring and vent routes.
  // The western seal lies nearer the forest interior than the forge wall.
  for(const sx of [-1,1])for(const sz of [-1,1]){
    outcrop(cx+sx*452,cz+sz*(sx===sz?436:300),true);
    const westSeal = grove && sx<0 && sz>0;
    outcrop(cx+sx*(westSeal?910:1210),cz+sz*519,false);
    outcrop(cx+sx*475,cz+sz*989,false);
  }
  for(const side of [-1,1]){
    outcrop(cx+side*844,cz-39,false);
    outcrop(cx+side*273,cz+side*695,false);
  }
  return fires;
}

// Frostfall 3.0 Biomes: Stage 2 (빙결의 지하 납골당 - crypt) & Stage 3 (심연의 용암 성소 - sanctum).
// Keeps all seals, geysers and lava rings clear of props while creating dramatic gothic 3D skylines.
function buildAbyssBiome(b, boundary, realm) {
  const crypt = realm === 'crypt', fires = [];
  const { sin, cos, PI, hypot, atan2 } = Math, tau = PI * 2, cx = 1050, cz = 700 / 0.74;
  let seed = crypt ? 31337 : 66613;
  const random = (lo, hi) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return lo + (hi - lo) * seed / 4294967296;
  };
  const pal = crypt
    ? [0x3c5268, 0x4c6882, 0x2e4156, 0x628099]
    : [0x261e2a, 0x342430, 0x1d1622, 0x472830];
  const rock = () => pal[Math.floor(random(0, 4))];
  const block = (x, y, z, w, h, d, c = rock(), m = 3) => b.box(x, y, z, w, h, d, c, m);
  const accent = crypt ? 0x46dcff : 0xff3d12;
  const accentHot = crypt ? 0xc4f8ff : 0xffa638;
  const trim = crypt ? 0x9ec6de : 0x8f4c3a;
  const boneCol = 0xcbbca4;

  function iceSpire(x, y, z, h, lean = 0) {
    b.push(x, y, z, 0.05, random(0, tau), lean);
    const r = h * 0.21;
    for (let i = 0; i < 6; i++) {
      const a = tau * i / 6, d = tau * (i + 1) / 6;
      const p0 = [r * 0.8 * cos(a), 0, r * 0.8 * sin(a)];
      const p1 = [r * cos(a), h * 0.65, r * sin(a)];
      const p2 = [r * cos(d), h * 0.65, r * sin(d)];
      const p3 = [r * 0.8 * cos(d), 0, r * 0.8 * sin(d)];
      b.tri(p0, p1, p2, i % 2 ? 0x359fd6 : 0x5cc8ff, 8);
      b.tri(p0, p2, p3, i % 2 ? 0x247bb0 : 0x42aee8, 8);
      b.tri(p1, [0, h, 0], p2, i % 2 ? accentHot : accent, 2);
    }
    b.pop();
  }

  function skullPillar(x, z, h) {
    b.push(x, 0, z, 0, random(-0.2, 0.2));
    block(0, 12, 0, 68, 24, 68, 0x2a3b4e);
    b.tube(0, h * 0.5, 0, 24, 21, h, rock(), 3);
    block(0, h + 10, 0, 62, 20, 62, 0x3d556e);
    // Embedded ossuary skulls & frost crystal bands
    for (let lv = 1; lv <= 3; lv++) {
      const yy = h * (lv * 0.24);
      b.tube(0, yy, 0, 26, 26, 5, trim, 1);
      for (let k = 0; k < 4; k++) {
        const a = k * PI * 0.5 + lv * 0.4;
        b.orb(cos(a) * 23, yy + 10, sin(a) * 23, 8, 9, 8, boneCol);
        b.gem(cos(a) * 29, yy + 11, sin(a) * 29, 2.2, 2.2, 2.2, accent, 2);
      }
    }
    iceSpire(0, h + 16, 0, 68, random(-0.18, 0.18));
    b.pop();
  }

  function obsidianObelisk(x, z, h) {
    b.push(x, 0, z, 0, random(0, tau));
    block(0, 14, 0, 74, 28, 74, 0x1b1521);
    b.tube(0, h * 0.45, 0, 28, 12, h * 0.9, 0x221a28, 1);
    // Pointed obsidian pyramid cap + pulsing magma rune strips
    const top = [0, h + 38, 0], y0 = h * 0.9;
    for (let i = 0; i < 4; i++) {
      const a = i * PI * 0.5 + PI * 0.25, d = a + PI * 0.5;
      b.tri([15 * cos(a), y0, 15 * sin(a)], top, [15 * cos(d), y0, 15 * sin(d)], i % 2 ? 0x18121e : 0x2c1d2b, 1);
      const midA = (a + d) * 0.5;
      block(cos(midA) * 20, h * 0.48, sin(midA) * 20, 4, h * 0.58, 4, accent, 2);
      b.gem(cos(midA) * 22, h * 0.78, sin(midA) * 22, 4, 9, 4, accentHot, 2);
    }
    b.pop();
  }

  function shrineBrazier(x, z) {
    b.push(x, 0, z);
    block(0, 8, 0, 56, 16, 56, rock());
    b.tube(0, 32, 0, 20, 14, 34, crypt ? 0x3b536b : 0x251c28, 1);
    b.tube(0, 54, 0, 24, 30, 14, trim, 1);
    b.tube(0, 62, 0, 25, 25, 4, accent, 2);
    for (let k = 0; k < 6; k++) {
      const a = k * PI / 3;
      b.gem(cos(a) * 14, 66, sin(a) * 14, 4.5, 11, 4.5, k % 2 ? accentHot : accent, 2);
    }
    fires.push(b.point(0, 74, 0));
    b.pop();
  }

  let bay = 0;
  for (let i = 0; i < boundary.length; i++) {
    const [x, y] = boundary[i], [u, v] = boundary[(i + 1) % boundary.length];
    const dx = u - x, dz = (v - y) / 0.74, length = hypot(dx, dz);
    const n = Math.max(1, Math.round(length / 410)), width = length / n;
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n;
      b.push(x + t * dx, 0, y / 0.74 + t * dz, 0, -atan2(dz, dx));
      // Low carved rim curb marking walkable polygon edge
      for (let k = 0; k < 5; k++) {
        const pos = ((k + 0.5) / 5 - 0.5) * width;
        block(pos, 4, -18, width / 5 - 2, random(7, 12), 34);
        block(pos, 10, -14, width / 5 - 10, 3, 4, accent, 2);
      }
      b.push(0, 0, -135);
      if (crypt) {
        // Frozen Catacomb Crypt wall with arched bone niches & glacier crystal clusters
        block(0, 74, -40, width - 2, 148, 86, rock());
        block(0, 152, -36, width + 6, 14, 96, 0x5c7c98);
        if (bay % 2 === 0) {
          skullPillar(-width * 0.3, 18, random(175, 245));
          iceSpire(width * 0.24, 0, 26, random(140, 235), 0.24);
          iceSpire(width * 0.34, 0, 42, random(75, 125), -0.32);
          shrineBrazier(0, 48);
        } else {
          iceSpire(-width * 0.22, 0, 20, random(165, 260), -0.2);
          iceSpire(0, 0, 5, random(210, 315), 0.08);
          skullPillar(width * 0.32, 22, random(165, 225));
        }
        // Hanging icicle teeth along upper cornice
        for (let k = -3; k <= 3; k++) {
          b.tube(k * width * 0.12, 134, 6, 5, 0.3, random(24, 52), 0x8ae8ff, 8);
        }
      } else {
        // Abyssal Molten Sanctum: lava moat, charred obsidian battlements, obelisks & magma spikes
        block(0, 1.5, 28, width, 3, 150, 0x991f0c, 2);
        block(0, 62, -48, width - 2, 124, 118, 0x201824, 1);
        block(0, 128, -42, width + 6, 14, 128, trim, 1);
        // Glowing lava waterfall vents carved into the perimeter wall
        for (let k = -1; k <= 1; k++) {
          block(k * width * 0.28, 62, 13, 16, 108, 4, accent, 2);
          block(k * width * 0.28, 64, 15, 7, 102, 2, accentHot, 2);
        }
        if (bay % 2 === 0) {
          obsidianObelisk(-width * 0.28, 12, random(220, 320));
          obsidianObelisk(width * 0.28, -14, random(170, 255));
          shrineBrazier(0, 54);
        } else {
          obsidianObelisk(0, -18, random(255, 360));
          for (const side of [-1, 1]) {
            b.rod([side * width * 0.3, 128, -10], [side * width * 0.34, 215, 18], 11, 0.5, 0x2b2030, 1);
          }
        }
      }
      b.pop();
      b.pop();
      bay++;
    }
  }

  // 4 inner arena sanctuary landmarks safely clear of all seals & sites
  for (const [ox, oz] of [[-520, -470], [520, -470], [-520, 470], [520, 470]]) {
    shrineBrazier(cx + ox, cz + oz);
    if (crypt) iceSpire(cx + ox + (ox > 0 ? 38 : -38), 0, cz + oz, 92, ox > 0 ? 0.26 : -0.26);
    else obsidianObelisk(cx + ox + (ox > 0 ? 44 : -44), cz + oz, 125);
  }
  return fires;
}
