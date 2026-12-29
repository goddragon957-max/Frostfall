'use strict';

// Reuse the original relics in their local (+Y along the handle) frame. The
// animated skeleton already contains the actor's position, scale and facing.
function heroGear(b,rig,actors,id,s){
  const {bones,index}=rig,world=b.m;
  const {sub,add,mul,dot,cross}=V3;
  const unit=v=>V3.unit(v);
  const right=world.slice(0,3),up=world.slice(3,6),forward=world.slice(6,9);
  const R=index.RightHand,L=index.LeftHand;
  function column(joint,offset){
    const k=joint+offset;
    return [bones[k],bones[k+1],bones[k+2]];
  }
  function axis(joint,offset){return unit(column(joint,offset))}
  function blend(a,c,t){return add(mul(a,1-t),mul(c,t))}
  function grip(joint,middle){
    return blend(column(joint,12),column(middle,12),.62);
  }
  // Roll a long bow or the pistol grip clear of the floor during a slide.
  function clearance(hand,length){
    return Math.acos(Math.max(0,Math.min(1,(hand[1]-world[10]-3)/length)));
  }
  // Orthonormalize the socket after mixing wrist and aiming directions.
  function mount(origin,along,across,scale=1){
    const y=unit(along);
    if(Math.abs(dot(y,across))>.99)across=Math.abs(dot(y,right))>.9?forward:right;
    const z=unit(cross(across,y)),x=cross(y,z);
    b.m=[...mul(x,scale),...mul(y,scale),...mul(z,scale),...origin];
  }
  const r=grip(R,index.RightHandMiddle1),l=grip(L,index.LeftHandMiddle1);
  const t=s.attack||0;
  const swing=Math.max(0,Math.min(1,(t-.1)/.11,(1-t)/.72));
  const wind=Math.max(0,Math.min(1,t/.12,(.23-t)/.11));
  const p={...s,phase:0,swing,wind},out={hand:r,tip:r};
  if(id==='ranger'||id==='stormranger'){
    // A raised bow is drawn between the two hand sockets. Lower it back to
    // the travelling pose as the archer releases the string.
    const span=sub(l,r),length=Math.hypot(...span);
    const raised=Math.max(0,Math.min(1,(dot(span,forward)-26)/26,(l[1]-world[10]-90)/27));
    const aim=unit(blend(forward,unit(span),raised));
    const across=unit(cross(up,aim));
    mount(l,cross(aim,across),across);
    out.hand=l;
    const short=id==='ranger';
    p.draw=Math.min(61,Math.max(0,length-(short?12:14)))*raised;
    b.push(0,0,0,0,0,-clearance(l,short?49:58));
    actors.weapon(b,id,p,out);
    b.pop();
  }else if(id==='monk'||id==='gunslinger'||id==='assassin'){
    for(const main of [true,false]){
      const joint=main?R:L,sign=main?1:-1,hand=main?r:l;
      if(id==='monk'){
        mount(column(joint,12),axis(joint,4),axis(joint,8),.79);
      }else if(id==='gunslinger'){
        const aim=add(forward,mul(right,-sign*.16));
        const barrel=blend(aim,axis(joint,4),.32-.23*swing);
        mount(hand,barrel,unit(cross(barrel,up)),.87);
        b.push(0,0,0,0,sign*clearance(hand,12));
      }else{
        const blade=mul(axis(joint,0),sign);
        mount(hand,blend(blade,forward,.69*swing),axis(joint,8),.92);
      }
      actors.weapon(b,id,p,out,main);
      if(id==='gunslinger')b.pop();
    }
  }else{
    if(id==='valkyrie'){
      mount(column(index.Spine2,12),axis(index.Spine2,4),axis(index.Spine2,0));
      b.push(0,-22,0);
      actors.seraphWings(b,p);
      b.pop();
    }
    if(id==='wraith'||id==='berserker'||id==='reaper'||id==='geomancer'){
      // Short two-hand grips can collapse to almost a point during a blend.
      // Ease back to the wrist axis whenever the hands separate or cross.
      const shaft=axis(R,0),gap=sub(r,l),distance=Math.hypot(...gap);
      const support=Math.max(0,Math.min(1,(38-distance)/15,dot(gap,shaft)/10));
      mount(r,blend(shaft,unit(gap),support),axis(R,8),.94);
    }else if(id==='sentinel'||id==='valkyrie'){
      const cant=id==='valkyrie'?.4*(1-swing)*(1-s.speed):0;
      mount(r,add(axis(R,0),mul(right,-cant)),axis(R,8),.91);
    }else{
      // A spellcasting palm can rotate freely. Keep the staff outside the
      // body, then tip it toward the target with the casting gesture.
      const height=r[1]-world[10];
      const high=Math.max(0,Math.min(1,(height-106)/40));
      const low=Math.max(0,Math.min(.94,(65-height)/42));
      const tilt=add(up,mul(right,-.32-high*.91));
      const aim=blend(tilt,forward,Math.max(low,swing*(s.skill===1?.18:.73)));
      const harp=id==='bard';
      mount(r,blend(aim,axis(R,0),.14),harp?mul(right,-1):right,harp?.89:.84);
    }
    actors.weapon(b,id,p,out);
    if(id==='sentinel'){
      const normal=blend(forward,mul(axis(L,8),-1),.45);
      mount(l,up,unit(cross(up,normal)));
      actors.weapon(b,id,p,out,false);
    }else if(id==='alchemist'||id==='necro'||id==='chrono'){
      mount(l,up,right,.88);
      actors.weapon(b,id,p,out,false);
    }
  }
  b.m=world;
  return out;
}
