'use strict';
// Right-handed world. X and Z are measured along the paving, Y in height.
const V3 = {
  dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],
  add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],
  mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s],
  cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  unit(a){return this.mul(a,1/(Math.sqrt(this.dot(a,a))||1))},
  matrix(a,b){
    const m=new Float32Array(16);
    for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)m[i*4+j]+=a[k*4+j]*b[i*4+k];
    return m;
  },
  look(eye,at){
    const z=this.unit(this.sub(eye,at)),x=this.unit(this.cross([0,1,0],z)),y=this.cross(z,x);
    return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-this.dot(eye,x),-this.dot(eye,y),-this.dot(eye,z),1];
  },
  camera(eye,target,aspect,f){
    const near=22,far=6400,d=near-far;
    const projection=[f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/d,-1,0,0,2*far*near/d,0];
    const view=this.look(eye,target);
    return {eye,target,vp:this.matrix(projection,view),view,f,aspect};
  },
  project(cam,x,y,z,w,h){
    const a=cam.vp,q=a[3]*x+a[7]*y+a[11]*z+a[15];
    const sx=a[0]*x+a[4]*y+a[8]*z+a[12],sy=a[1]*x+a[5]*y+a[9]*z+a[13];
    return [(1+sx/q)*w*.5,(1-sy/q)*h*.5,cam.f*h*.5/q];
  },
  ground(cam,sx,sy,w,h){
    const a=cam.view,u=(2*sx/w-1)*cam.aspect/cam.f,v=(1-2*sy/h)/cam.f;
    const t=cam.eye[1]/Math.max(.015,a[6]-u*a[4]-v*a[5]);
    return {x:cam.eye[0]+t*(u*a[0]+v*a[1]-a[2]),y:.74*(cam.eye[2]+t*(u*a[8]+v*a[9]-a[10]))};
  }
};

// The static courtyard and the current poses are two contiguous vertex batches.
// Uniformly indexed templates avoid constructing one scene node per armour plate.
const solids=(()=>{
  const box=[],cube=[],orb=[],round=[],tube=[],rim=[];
  const octa=[[0,1,0],[1,0,0],[0,0,1],[-1,0,0],[0,0,-1],[0,-1,0]];
  const gemIdx=[0,2,1,0,3,2,0,4,3,0,1,4,5,1,2,5,2,3,5,3,4,5,4,1];
  const lowOrb=[],lowRound=[];
  for(let y=0;y<=3;y++){
    const b=Math.PI*(y/3-.5);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      lowOrb.push([Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)]);
      if(y<3){
        const l=y*6+i,r=y*6+(i+1)%6;
        if(y>0)lowRound.push(l,l+6,r);
        if(y<2)lowRound.push(r,l+6,r+6);
      }
    }
  }
  for(let i=0;i<8;i++)box.push([(i&1)-.5,((i>>1)&1)-.5,((i>>2)&1)-.5]);
  const face=(to,a,b,c,d)=>to.push(a,b,c,a,c,d);
  face(cube,0,2,3,1);face(cube,4,5,7,6);face(cube,0,4,6,2);
  face(cube,1,3,7,5);face(cube,2,6,7,3);face(cube,0,1,5,4);
  const n=8;
  for(let i=0;i<n;i++){
    const a=i*Math.PI*2/n,j=(i+1)%n;
    tube.push([Math.cos(a),-.5,Math.sin(a)]);
    face(rim,i,i+n,j+n,j);
  }
  // Keep the cap triangles separate from the smooth wall at the shared rim.
  const wallCount=rim.length;
  for(let i=1;i<n-1;i++)rim.push(0,i,i+1,n,n+i+1,n+i);
  for(let y=0;y<=5;y++){
    const b=Math.PI*(y/5-.5);
    for(let i=0;i<n;i++){
      const a=i*Math.PI*2/n;
      orb.push([Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)]);
      if(y<5){
        const l=y*n+i,r=y*n+(i+1)%n;
        if(y>0)round.push(l,l+n,r);
        if(y<4)round.push(r,l+n,r+n);
      }
    }
  }
  return {box,cube,orb,round,tube,rim,wallCount,octa,gemIdx,lowOrb,lowRound};
})();
class Geometry {
  constructor(capacity=65000){
    this.data=new Float32Array(capacity*30);this.length=0;
    this.stack=[];this.m=[1,0,0,0,1,0,0,0,1,0,0,0];
    this.temp=new Float64Array(150);
    this.normals=new Float64Array(150);
    this.patchData=new Float32Array(2048);
    this.cofactors=new Float64Array(9);
    this.normalFrame=null;
    this.orientation=1;
    this.tint=null;
  }
  push(x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx){
    const m=this.m;this.stack.push(m);
    const a=Math.cos(rx),b=Math.sin(rx),c=Math.cos(ry),d=Math.sin(ry),e=Math.cos(rz),f=Math.sin(rz);
    const v=[(c*e+d*b*f)*sx,a*f*sx,(-d*e+c*b*f)*sx,
      (-c*f+d*b*e)*sy,a*e*sy,(d*f+c*b*e)*sy,d*a*sz,-b*sz,c*a*sz,x,y,z];
    for(let j=0;j<12;j+=3){
      const i=v[j],k=v[j+1],l=v[j+2];
      for(let t=0;t<3;t++)v[j+t]=m[t]*i+m[3+t]*k+m[6+t]*l+(j===9?m[9+t]:0);
    }
    this.m=v;
  }
  pop(){this.m=this.stack.pop()}
  point(x,y,z){
    const m=this.m;
    return [m[0]*x+m[3]*y+m[6]*z+m[9],m[1]*x+m[4]*y+m[7]*z+m[10],m[2]*x+m[5]*y+m[8]*z+m[11]];
  }
  at(i,x,y,z){
    const a=this.temp,m=this.m;
    a[i]=m[0]*x+m[3]*y+m[6]*z+m[9];
    a[i+1]=m[1]*x+m[4]*y+m[7]*z+m[10];
    a[i+2]=m[2]*x+m[5]*y+m[8]*z+m[11];
  }
  // The cofactor columns are cross products of the transformed basis vectors.
  // They give the inverse transpose up to a common factor removed by normalization.
  prepareNormals(){
    const m=this.m,n=this.cofactors;
    if(this.normalFrame!==m){
      this.normalFrame=m;
      n[0]=m[4]*m[8]-m[5]*m[7];n[1]=m[5]*m[6]-m[3]*m[8];n[2]=m[3]*m[7]-m[4]*m[6];
      n[3]=m[7]*m[2]-m[8]*m[1];n[4]=m[8]*m[0]-m[6]*m[2];n[5]=m[6]*m[1]-m[7]*m[0];
      n[6]=m[1]*m[5]-m[2]*m[4];n[7]=m[2]*m[3]-m[0]*m[5];n[8]=m[0]*m[4]-m[1]*m[3];
      const det=m[0]*n[0]+m[1]*n[1]+m[2]*n[2];
      this.orientation=Math.abs(det)<1e-16?0:Math.sign(det);
    }
    return this.orientation!==0;
  }
  normalAt(i,x,y,z){
    const c=this.cofactors,n=this.normals;
    const a=c[0]*x+c[3]*y+c[6]*z,b=c[1]*x+c[4]*y+c[7]*z,d=c[2]*x+c[5]*y+c[8]*z;
    const inv=this.orientation/Math.sqrt(a*a+b*b+d*d);
    n[i]=a*inv;n[i+1]=b*inv;n[i+2]=d*inv;
  }
  get triangles(){return this.length/30}
  ensure(extra){
    const need=this.length+extra;
    if(need<=this.data.length)return;
    let size=this.data.length||3000;
    while(size<need)size=size*2+3000;
    const buffer=new Float32Array(size);buffer.set(this.data);this.data=buffer;
  }
  emit(indices,color,mat,smoothCount=0){
    const v=this.temp;
    this.ensure(indices.length*10);
    let p=this.length;
    const out=this.data;
    let r=((color>>>16)&255)/255,g=((color>>>8)&255)/255,b=(color&255)/255;
    if(this.tint){
      const t=this.tint;r+=t[3]*(t[0]-r);g+=t[3]*(t[1]-g);b+=t[3]*(t[2]-b);
    }
    for(let k=0;k<indices.length;k+=3){
      const a=indices[k]*3,i=indices[k+1]*3,j=indices[k+2]*3;
      const dx=v[i]-v[a],dy=v[i+1]-v[a+1],dz=v[i+2]-v[a+2];
      const ex=v[j]-v[a],ey=v[j+1]-v[a+1],ez=v[j+2]-v[a+2];
      let nx=dy*ez-dz*ey,ny=dz*ex-dx*ez,nz=dx*ey-dy*ex;
      const len=nx*nx+ny*ny+nz*nz;if(len<1e-11)continue;
      if(k>=smoothCount){
        const inv=(smoothCount?this.orientation:1)/Math.sqrt(len);nx*=inv;ny*=inv;nz*=inv;
      }
      for(let f=k;f<k+3;f++){
        const q=indices[f]*3;
        out[p++]=v[q];out[p++]=v[q+1];out[p++]=v[q+2];
        if(k<smoothCount){nx=this.normals[q];ny=this.normals[q+1];nz=this.normals[q+2]}
        out[p++]=nx;out[p++]=ny;out[p++]=nz;
        out[p++]=r;out[p++]=g;out[p++]=b;out[p++]=mat;
      }
    }
    this.length=p;
  }
  tri(a,b,c,col,mat=0){
    this.at(0,a[0],a[1],a[2]);this.at(3,b[0],b[1],b[2]);this.at(6,c[0],c[1],c[2]);
    this.emit([0,1,2],col,mat);
  }
  // A deformed grid shares tangent directions at each seam. Textured parts
  // carry (u,v,hit tint) in the existing paint channels.
  patch(grid,mat){
    const rows=grid.length-1,cols=grid[0].length-1;
    const need=this.length+rows*cols*60;
    if(this.data.length<need){
      const next=new Float32Array(Math.max(need,this.data.length*2));
      next.set(this.data);this.data=next;
    }
    const tint=!this.tint?0:this.tint[0]>1?1:this.tint[0]<.5?2:3;
    const stride=(cols+1)*10;
    if(this.patchData.length<(rows+1)*stride)this.patchData=new Float32Array((rows+1)*stride);
    const v=this.patchData,m=this.m;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const p=grid[j][i],k=j*stride+i*10;
      for(let t=0;t<3;t++)v[k+t]=m[t]*p[0]+m[t+3]*p[1]+m[t+6]*p[2]+m[t+9];
      v[k+6]=p[3];v[k+7]=p[4];v[k+8]=tint;v[k+9]=mat;
    }
    const d=this.data;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const k=j*stride+i*10;
      const a=i?k-10:k,b=i<cols?k+10:k,c=j?k-stride:k,e=j<rows?k+stride:k;
      const x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2];
      const X=v[e]-v[c],Y=v[e+1]-v[c+1],Z=v[e+2]-v[c+2];
      const nx=y*Z-z*Y,ny=z*X-x*Z,nz=x*Y-y*X;
      const len=Math.sqrt(nx*nx+ny*ny+nz*nz);
      v[k+3]=len?nx/len:0;v[k+4]=len?ny/len:1;v[k+5]=len?nz/len:0;
      if(i&&j){
        const out=this.length;
        for(let t=0;t<10;t++){
          d[out+t]=d[out+30+t]=v[k-stride-10+t];
          d[out+10+t]=v[k-stride+t];
          d[out+20+t]=d[out+40+t]=v[k+t];
          d[out+50+t]=v[k-10+t];
        }
        this.length+=60;
      }
    }
  }
  shape(x,y,z,w,h,d,col,mat,vertices,indices){
    const smooth=(vertices===solids.orb||vertices===solids.lowOrb)&&w!==0&&h!==0&&d!==0&&this.prepareNormals();
    for(let i=0;i<vertices.length;i++){
      const v=vertices[i];this.at(i*3,x+w*v[0],y+h*v[1],z+d*v[2]);
      if(smooth)this.normalAt(i*3,v[0]/w,v[1]/h,v[2]/d);
    }
    this.emit(indices,col,mat,smooth?indices.length:0);
  }
  box(x,y,z,w,h,d,col,mat=0){this.shape(x,y,z,w,h,d,col,mat,solids.box,solids.cube)}
  ball(x,y,z,w,h,d,col,mat=0){this.shape(x,y,z,w,h,d,col,mat,solids.orb,solids.round)}
  orb(x,y,z,w,h,d,col,mat=0){this.shape(x,y,z,w,h,d,col,mat,solids.lowOrb,solids.lowRound)}
  gem(x,y,z,rx,ry,rz,col,mat=2){this.shape(x,y,z,rx,ry,rz,col,mat,solids.octa,solids.gemIdx)}
  tube(x,y,z,r,s,h,col,mat=0){
    const smooth=h!==0&&this.prepareNormals();
    for(let i=0;i<8;i++){
      const v=solids.tube[i];
      this.at(i*3,x+r*v[0],y-h*.5,z+r*v[2]);this.at(i*3+24,x+s*v[0],y+h*.5,z+s*v[2]);
      if(smooth)this.normalAt(i*3,v[0],(r-s)/h,v[2]);
    }
    if(smooth)this.normals.copyWithin(24,0,24);
    this.emit(solids.rim,col,mat,smooth?solids.wallCount:0);
  }
  rod(a,b,r,s,col,mat=0){
    const delta=V3.sub(b,a),length=Math.sqrt(V3.dot(delta,delta));
    if(!length)return;
    const axis=V3.mul(delta,1/length),u=V3.unit(V3.cross(axis,Math.abs(axis[0])<.91?[1,0,0]:[0,1,0])),v=V3.cross(u,axis);
    const smooth=this.prepareNormals(),slope=(r-s)/length;
    for(let i=0;i<8;i++){
      const t=solids.tube[i],x=t[0]*u[0]+t[2]*v[0],y=t[0]*u[1]+t[2]*v[1],z=t[0]*u[2]+t[2]*v[2];
      this.at(i*3,a[0]+r*x,a[1]+r*y,a[2]+r*z);this.at(i*3+24,b[0]+s*x,b[1]+s*y,b[2]+s*z);
      if(smooth)this.normalAt(i*3,x+slope*axis[0],y+slope*axis[1],z+slope*axis[2]);
    }
    if(smooth)this.normals.copyWithin(24,0,24);
    this.emit(solids.rim,col,mat,smooth?solids.wallCount:0);
  }
}
