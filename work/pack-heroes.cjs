'use strict';
// Build-only GLB reader for the pinned OpenGame roster. Ship only the finished game.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { deflateSync } = require('node:zlib');
const { execFileSync } = require('node:child_process');
const roster=require('./hero-sources.json');
const motions=require('./hero-clips.cjs');

function build(hero) {
  const expected=roster[hero],clipNames=motions[hero];
  assert.ok(Object.hasOwn(roster,hero)&&clipNames,'Unknown hero '+hero);
  const cache=path.resolve(__dirname,'../.omx',hero==='paladin'?'paladin':'roster/'+hero);
  const read = name => fs.readFileSync(path.join(cache, name));
  const pack = bytes => deflateSync(bytes, { level: 9 }).toString('base64');
  const source = read('source.glb');
  assert.equal(createHash('sha256').update(source).digest('hex'),expected.sha256,'Wrong source GLB for '+hero);
  const size = source.readUInt32LE(12);
  const doc = JSON.parse(source.toString('utf8', 20, 20 + size));
  const bin = source.subarray(28 + size);
  const { joints, inverseBindMatrices } = doc.skins[0];
  const nodes = joints.map(id => doc.nodes[id]);
  const armature = doc.nodes.find(n => n.children?.includes(joints[0]));
  const scale = armature.scale[0];
  assert.equal(nodes.length, 52);
  assert.ok(Math.abs(armature.rotation[0] - Math.SQRT1_2) < 1e-5);
  const names = nodes.map(n => n.name.split(':').pop());
  const parent = joints.map((id, i) => {
    const p = nodes.findIndex(n => n.children?.includes(id));
    assert.ok(i ? p >= 0 && p < i : p === -1);
    return p;
  });
  function accessor(id) {
    const a = doc.accessors[id], v = doc.bufferViews[a.bufferView];
    const count = a.count * ({ SCALAR:1, VEC3:3, VEC4:4, MAT4:16 })[a.type];
    const offset = bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0);
    assert.ok(!v.byteStride && !a.sparse);
    if (a.componentType === 5126) return new Float32Array(bin.buffer, offset, count);
    assert.ok(a.componentType === 5122 && a.normalized);
    return Float32Array.from(new Int16Array(bin.buffer, offset, count), v => v / 32767);
  }

  // Resample each channel independently, including constant and STEP tracks.
  function track(sampler, width) {
    const times = accessor(sampler.input), values = accessor(sampler.output);
    let frame = 0;
    return t => {
      while (frame + 1 < times.length && times[frame+1] <= t) frame++;
      const next = Math.min(frame + 1, times.length - 1);
      const u = next === frame || sampler.interpolation === 'STEP' ? 0 :
        Math.max(0,(t - times[frame]) / (times[next] - times[frame]));
      const a = values.slice(frame*width,(frame+1)*width);
      const b = values.subarray(next*width,(next+1)*width);
      const sign = width === 4 && a.reduce((sum,x,k)=>sum+x*b[k],0)<0 ? -1 : 1;
      return a.map((x,k)=>x+(b[k]*sign-x)*u);
    };
  }
  const clips = {};
  for (const [name,id] of Object.entries(clipNames)) {
    const animation = doc.animations.find(a=>a.name===id);
    assert.ok(animation,hero+' missing '+id);
    const rotations = [];
    let position, seconds = 0;
    for (const channel of animation.channels) {
      const joint = joints.indexOf(channel.target.node);
      const sampler = animation.samplers[channel.sampler];
      seconds = Math.max(seconds,doc.accessors[sampler.input].max[0]);
      if (channel.target.path === 'translation') {
        assert.equal(joint,0);
        position = track(sampler,3);
      } else {
        assert.equal(channel.target.path,'rotation');
        rotations[joint] = track(sampler,4);
      }
    }
    assert.ok(position&&joints.every((_,i)=>rotations[i]),hero+' incomplete animation '+id);
    const frames = Math.round(seconds * (hero==='paladin'?30:24)) + 1;
    const stride = 3 + joints.length*4;
    const samples = new Int16Array(stride*frames);
    for (let f=0;f<frames;f++) {
      const t = seconds*f/(frames-1);
      // Remove horizontal root motion. Movement and collision belong to combat.js.
      const z = position(t)[2];
      samples.set([0,Math.round(-z*scale*8192),0], f*stride);
      rotations.forEach((readRotation,i)=>{
        const [a,b,c,d]=readRotation(t);
        // Fold the armature's +90 degree X rotation into the hip.
        const q = i ? [a,b,c,d] : [a+d,b-c,b+c,d-a];
        const norm = 32767/Math.hypot(...q);
        samples.set(q.map(v=>Math.round(v*norm)),f*stride+3+i*4);
      });
    }
    clips[name] = {id, seconds, frames, data:pack(Buffer.from(samples.buffer))};
  }
  const bind = accessor(inverseBindMatrices);
  // Bake uniform armature scale into local translations and inverse bind matrices.
  const offsets = nodes.flatMap(n=>n.translation.map(x=>x*scale));
  for(let i=0;i<bind.length;i++) if(i%4!==3) bind[i]*=scale;
  const color = doc.bufferViews[doc.images[doc.textures[doc.materials[0].pbrMetallicRoughness.baseColorTexture.index].source].bufferView];
  const jpeg = bin.subarray(color.byteOffset,color.byteOffset+color.byteLength);
  const texture = execFileSync('ffmpeg', ['-loglevel','error','-i','pipe:0','-vf','scale='+(hero==='paladin'?1536:1024)+':-2:flags=lanczos',
    '-c:v','libwebp','-quality',hero==='paladin'?'88':'83','-frames:v','1','-f','webp','pipe:1'], {input:jpeg,maxBuffer:5000000});
  const bundle = {
    source:expected.source, names, parent, offsets, inverse:pack(Buffer.from(bind.buffer, bind.byteOffset, bind.byteLength)),
    texture:'data:image/webp;base64,'+texture.toString('base64'), clips,
    low:pack(read('low.mesh')), high:pack(read('high.mesh'))
  };
  const output = JSON.stringify(bundle);
  fs.writeFileSync(path.join(cache,'pack.json'),output);
  console.log(hero,Object.keys(clips).length,'clips,',texture.length,'texture bytes,',output.length,'packed bytes');
}

const ids=process.argv.slice(2);
for(const hero of ids.length?ids:Object.keys(roster))build(hero);
