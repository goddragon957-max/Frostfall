'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {V3,Geometry}=Function(readFileSync(join(__dirname,'geometry.js'),'utf8')+';return {V3,Geometry}')();

function model(mirror=1){
  const b=new Geometry(4);
  b.push(1.2,3.4,-2.1,.41,1.12,-.37,1.5,.62,mirror*2.1);
  b.push(-.3,2.8,.74,-1.07,.2,.28,.6,1.25,2);
  return b;
}
function checkUnitNormals(b){
  assert.ok(b.length>0&&b.length%30===0);
  const vertices=[];
  for(let i=0;i<b.length;i+=10){
    const p=Array.from(b.data.subarray(i,i+3)),n=Array.from(b.data.subarray(i+3,i+6));
    assert.ok(p.every(Number.isFinite)&&Math.abs(V3.dot(n,n)-1)<1e-6);
    vertices.push({p,n});
  }
  return vertices;
}
function at(vertices,p){
  return vertices.filter(v=>Math.hypot(...V3.sub(v.p,p))<.00001).map(v=>v.n);
}
// The local tangent plane must remain perpendicular to the world normal, even
// when nested rotations and unequal scales introduce shear.
function localNormal(b,n){
  const o=b.point(0,0,0);
  return V3.unit([[1,0,0],[0,1,0],[0,0,1]].map(v=>V3.dot(n,V3.sub(b.point(...v),o))));
}
function parallel(a,b){
  assert.ok(V3.dot(a,b)>1-1e-6,'expected '+a+' to point along '+b);
}

test('ellipsoid normals follow the gradient through mirrored, rotated and scaled seams',()=>{
  for(const mirror of [1,-1]){
    const b=model(mirror);
    b.ball(2,0,1,2,3,4,0xaabcde,1);
    const vertices=checkUnitNormals(b);
    for(const angle of [0,.4*Math.PI,.6*Math.PI,Math.PI]){
      const c=Math.cos(angle),s=Math.sin(angle);
      const normals=at(vertices,b.point(2+2*s,3*c,1));
      assert.ok(normals.length>=3);
      for(const n of normals)parallel(localNormal(b,n),V3.unit([s/2,c/3,0]));
    }
    for(let i=0;i<b.length;i+=10){
      assert.equal(b.data[i+9],1);
      assert.deepEqual([6,7,8].map(k=>Math.round(255*b.data[i+k])),[170,188,222]);
    }
  }
});

test('tapered tube and oblique rod have smooth walls, with separate hard end caps',()=>{
  for(const mirror of [1,-1])for(const rod of [false,true]){
    const b=model(mirror),a=[0,-2,0],end=rod?[3,2,-1]:[0,2,0];
    const axis=V3.unit(V3.sub(end,a)),length=Math.hypot(...V3.sub(end,a));
    const radial=rod?V3.unit(V3.cross(axis,[1,0,0])):[1,0,0];
    if(rod)b.rod(a,end,2,1,0x559999);else b.tube(0,0,0,2,1,4,0x559999);
    const vertices=checkUnitNormals(b);
    for(const [centre,r,sign] of [[a,2,-1],[end,1,1]]){
      const p=V3.add(centre,V3.mul(radial,r)), normals=at(vertices,b.point(...p));
      const cap=V3.mul(axis,sign),side=V3.unit(V3.add(radial,V3.mul(axis,1/length)));
      let sides=0,caps=0;
      for(const n of normals){
        const local=localNormal(b,n);
        if(V3.dot(cap,local)>.999999)caps++;
        else { parallel(local,side);sides++ }
      }
      assert.ok(sides>=2&&caps>=1);
    }
  }
});

test('flat primitives retain face normals and collapsed tips stay finite',()=>{
  const b=model();
  b.box(0,0,0,1,2,3,0x123456);
  b.tri([0,1,0],[1,0,0],[0,0,1],0x123456);
  const vertices=checkUnitNormals(b);
  for(let i=0;i<vertices.length;i+=3){
    const [a,c,d]=vertices.slice(i,i+3);
    const expected=V3.unit(V3.cross(V3.sub(c.p,a.p),V3.sub(d.p,a.p)));
    for(const v of [a,c,d])parallel(v.n,expected);
  }
  b.length=0;
  b.tube(1,2,3,0,2,6,0x111111);
  b.rod([1,2,3],[2,3,4],1,0,0x222222);
  b.ball(1,2,3,0,2,3,0x333333);
  b.push(0,0,0,.1,.2,.3,1,0,2);
  b.tube(0,0,0,1,1,3,0x444444);
  checkUnitNormals(b);
});

test('deforming an embroidered surface keeps its UVs and tint independent of the pose',()=>{
  const b=model(-1);
  const cloth=t=>Array.from({length:16},(_,j)=>
    Array.from({length:21},(_,i)=>[i,16-j,Math.sin(i*.5+j*.2+t),i/20,j/15]));
  b.patch(cloth(0),9);
  const first=checkUnitNormals(b);
  assert.equal(first.length,20*15*6);
  const original=b.data.slice(0,b.length);
  b.length=0;b.tint=[.19,.76,1,.56];b.patch(cloth(2),9);
  checkUnitNormals(b);
  assert.notEqual(b.data[2],original[2]);
  for(let i=0;i<b.length;i+=10){
    for(const j of [6,7]){
      assert.equal(b.data[i+j],original[i+j]);
      assert.ok(b.data[i+j]>=0 && b.data[i+j]<=1);
    }
    assert.equal(b.data[i+8],2);
    assert.equal(b.data[i+9],9);
  }
});
