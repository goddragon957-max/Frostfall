'use strict';

// Geometry, projection, combat, and picking stay identical on machines without WebGL.
// Use reciprocal clip W as depth so it interpolates linearly in screen space.
function createSoftware(canvas, art) {
  const output=canvas.getContext('2d',{alpha:false});
  const low=document.createElement('canvas'), ctx=low.getContext('2d',{alpha:false});
  let width=0,height=0,frame,depth;
  function texture(image,size){
    const tex=document.createElement('canvas');
    tex.width=tex.height=size;
    const brush=tex.getContext('2d');
    brush.drawImage(image,0,0,size,size);
    return brush.getImageData(0,0,size,size).data;
  }
  const road=texture(art.cobble,512), rose=texture(art.rose,1024), stone=texture(art.stone,128);
  const silk=texture(art.regalia,512);
  const frost=texture(art.frost,512);
  const red=new Float32Array(65536),green=new Float32Array(65536),blue=new Float32Array(65536);
  const shade=new Float32Array(65536);

  // Build a small illumination grid in courtyard space, shared across all pixels.
  function illuminate(lights,actors) {
    red.fill(0);green.fill(0);blue.fill(0);shade.fill(0);
    for(const [x,y,z,r,R,G,B] of lights){
      if(!(r>0))continue;
      const x0=Math.max(0,Math.floor((x-r)/12+40)),x1=Math.min(255,Math.ceil((x+r)/12+40));
      const z0=Math.max(0,Math.floor((z-r)/12+40)),z1=Math.min(255,Math.ceil((z+r)/12+40));
      for(let j=z0;j<=z1;j++){
        const dz=(j-40)*12-z;
        for(let i=x0;i<=x1;i++){
          const dx=(i-40)*12-x, k=i+j*256;
          const a=Math.max(0,1-(dx*dx+dz*dz+y*y*.3)/(r*r));
          red[k]+=a*a*R;green[k]+=a*a*G;blue[k]+=a*a*B;
        }
      }
    }
    // Actor vertices projected onto the stone give a soft, directional contact penumbra.
    const d=actors.data;
    for(let i=0;i<actors.length;i+=120){
      const y=d[i+1];
      if(y<1||y>210||d[i+9]===2)continue;
      const col=((d[i]+y*.54)/12+40)|0,row=((d[i+2]+y*.37)/12+40)|0;
      if(col<1||row<1||col>=255||row>=255)continue;
      const k=col+row*256;
      shade[k]=.4;
      shade[k-1]=Math.max(.18,shade[k-1]);shade[k+1]=Math.max(.18,shade[k+1]);
      shade[k-256]=Math.max(.18,shade[k-256]);shade[k+256]=Math.max(.18,shade[k+256]);
    }
  }

  function floor(m,eye) {
    // Invert the 3x3 projective map from the ground (X, Z, 1) to (clipX, clipY, W).
    // This also handles close camera angles with ground triangles behind the eye.
    const a=m[0],b=m[8],c=m[12],d=m[1],e=m[9],f=m[13],g=m[3],h=m[11],i=m[15];
    const A=e*i-f*h,B=c*h-b*i,C=b*f-c*e,D=f*g-d*i,E=a*i-c*g,F=c*d-a*f;
    const G=d*h-e*g,H=b*g-a*h,I=a*e-b*d,inv=1/(a*A+b*D+c*G);
    const du=2*A*inv/width,dv=2*D*inv/width,dw=2*G*inv/width;
    const pixels=frame.data;
    for(let y=0,k=0;y<height;y++){
      const sy=1-(2*y+1)/height,sx=1/width-1;
      let u=(A*sx+B*sy+C)*inv,v=(D*sx+E*sy+F)*inv,w=(G*sx+H*sy+I)*inv;
      for(let x=0;x<width;x++,k++,u+=du,v+=dv,w+=dw){
        const out=k*4;
        pixels[out+3]=255;
        if(w<1/5500){
          depth[k]=0;pixels[out]=27;pixels[out+1]=34;pixels[out+2]=48;continue;
        }
        const z=1/w,X=u*z,Z=v*z;
        depth[k]=w;
        const rx=X-1050,rz=Z-945.946;
        const center=rx*rx+rz*rz<239*239;
        const ground=center?rose:road;
        const tile=center
          ? ((rx*1024/990+512|0)+((rz*1024/990+494|0)<<10))*4
          : (((rx*512/463+768|0)&511)+(((rz*512/463+768|0)&511)<<9))*4;
        const gx=X/12+39.5,gz=Z/12+39.5,col=gx|0,row=gz|0;
        const s=(col>=0&&col<255&&row>=0&&row<255)?row*256+col:0;
        const mist=Math.max(0,Math.min(1,(z-1800)/2450)),vignette=1-mist;
        const hx=(X-eye[0]+.6*eye[1])*.002,hz=(Z-eye[2]+.4*eye[1])*.002;
        const sheen=Math.max(0,ground[tile+1]-95)*(.11+.6/(1+hx*hx+hz*hz));
        const dx=gx-col,dz=gz-row;
        const shadeFactor=1-((1-dx)*shade[s]+dx*shade[s+1])*(1-dz)
                          -((1-dx)*shade[s+256]+dx*shade[s+257])*dz;
        const base=shadeFactor*.96;
        pixels[out]=(ground[tile]*(base*.81+red[s])+sheen)*vignette+27*mist;
        pixels[out+1]=(ground[tile+1]*(base*.94+green[s])+sheen)*vignette+34*mist;
        pixels[out+2]=(ground[tile+2]*(base*1.12+blue[s])+sheen*1.25)*vignette+48*mist;
      }
    }
  }

  function mesh(batch,cam,architecture){
    const m=cam.vp,d=batch.data,out=frame.data,mx=width/2,my=height/2;
    const [ex,ey,ez]=cam.eye;
    const [tx,,tz]=cam.target;
    const invRange=1/Math.max(1,Math.hypot(ex-tx,ez-tz));
    const acrossX=(ex-tx)*invRange,acrossZ=(ez-tz)*invRange;
    for(let i=0;i<batch.length;i+=30){
      const mat=d[i+9];
      if(mat===4)continue;
      const x=d[i],y=d[i+1],z=d[i+2];
      const x1=d[i+10],y1=d[i+11],z1=d[i+12],x2=d[i+20],y2=d[i+21],z2=d[i+22];
      const toward=(x-tx)*acrossX+(z-tz)*acrossZ;
      if(architecture&&y>85&&toward>120&&Math.abs((x-tx)*acrossZ-(z-tz)*acrossX)<260+.12*toward)continue;
      const wa=m[3]*x+m[7]*y+m[11]*z+m[15];
      const wb=m[3]*x1+m[7]*y1+m[11]*z1+m[15];
      const wc=m[3]*x2+m[7]*y2+m[11]*z2+m[15];
      if(wa<=1||wb<=1||wc<=1)continue;
      const ia=1/wa,ib=1/wb,ic=1/wc;
      const ax=mx*(1+(m[0]*x+m[4]*y+m[8]*z+m[12])*ia);
      const bx=mx*(1+(m[0]*x1+m[4]*y1+m[8]*z1+m[12])*ib);
      const cx=mx*(1+(m[0]*x2+m[4]*y2+m[8]*z2+m[12])*ic);
      const left=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),right=Math.min(width-1,Math.floor(Math.max(ax,bx,cx)-.5));
      if(left>right)continue;
      const ay=my*(1-(m[1]*x+m[5]*y+m[9]*z+m[13])*ia);
      const by=my*(1-(m[1]*x1+m[5]*y1+m[9]*z1+m[13])*ib);
      const cy=my*(1-(m[1]*x2+m[5]*y2+m[9]*z2+m[13])*ic);
      const top=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),bottom=Math.min(height-1,Math.floor(Math.max(ay,by,cy)-.5));
      if(top>bottom)continue;
      const area=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);
      if(Math.abs(area)<.03)continue;
      const ux=(cy-ay)/area,uy=(ax-cx)/area,vx=(ay-by)/area,vy=(bx-ax)/area;
      let nx=d[i+3],ny=d[i+4],nz=d[i+5];
      if(nx*(ex-x)+ny*(ey-y)+nz*(ez-z)<0){nx=-nx;ny=-ny;nz=-nz}
      const sun=Math.max(0,-.49*nx+.81*ny-.32*nz);
      const ambient=mat===7?1.38:(architecture?.49:.75)+sun*.6+ny*.11;
      const idx=((((z/12+40)|0)*256+((x/12+40)|0))&65535);
      const shine=mat===1||mat===11||mat===12?Math.pow(sun,10)*85:0;
      const fog=Math.min(.96,Math.max(0,(wa-1720)/2200));
      const tint=mat===3?.75+stone[4*((((x+z)|0)&127)+(((y|0)&127)<<7))]/290:1;
      const energy=255*tint*(1-fog);
      let r=d[i+6],g=d[i+7],b=d[i+8];
      if(mat>=9){
        const x=(6+((mat-9)%2)*256+(r+d[i+16]+d[i+26])*81)|0;
        const y=(6+((mat-9)%4>=2?256:0)+(g+d[i+17]+d[i+27])*81)|0;
        const offset=(x+y*512)*4;
        const material=mat>=13?frost:silk;
        r=material[offset]/222;g=material[offset+1]/217;b=material[offset+2]/208;
      }
      const R=energy*r*(mat===2?1.5:ambient*.91+red[idx]*.55)+shine+27*fog;
      const G=energy*g*(mat===2?1.5:ambient+green[idx]*.55)+shine+34*fog;
      const B=energy*b*(mat===2?1.5:ambient*1.14+blue[idx]*.55)+shine+48*fog;
      const px=left+.5-ax;
      for(let row=top;row<=bottom;row++){
        const py=row+.5-ay;
        let u=px*ux+py*uy,v=px*vx+py*vy;
        for(let col=left,k=row*width+left;col<=right;col++,k++,u+=ux,v+=vx){
          if(u<0||v<0||u+v>1)continue;
          const iz=ia+u*(ib-ia)+v*(ic-ia);
          if(iz<=depth[k])continue;
          depth[k]=iz;
          const j=k*4;
          out[j]=R;out[j+1]=G;out[j+2]=B;
        }
      }
    }
  }
  function render(world,actors,cam,lights){
    const scale=Math.min(1,Math.sqrt(380000/(canvas.width*canvas.height)));
    const w=Math.max(1,Math.round(canvas.width*scale)),h=Math.max(1,Math.round(canvas.height*scale));
    if(w!==width||h!==height){
      low.width=width=w;low.height=height=h;
      frame=ctx.createImageData(w,h);depth=new Float32Array(w*h);
    }
    illuminate(lights,actors);
    floor(cam.vp,cam.eye);
    mesh(world,cam,true);mesh(actors,cam,false);
    ctx.putImageData(frame,0,0);
    output.drawImage(low,0,0,canvas.width,canvas.height);
  }
  return {render};
}
