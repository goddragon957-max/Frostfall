'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),zlib=require('node:zlib'),crypto=require('node:crypto');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const out=path.resolve(__dirname,process.argv[2]||'../outputs');
let html=read('index.html');
const assets={};
for(const [dir,names,suffix,mime] of [
  ['art',['cobble','rose','regalia','frost','stone','globes','icons'],'webp','image/webp'],
  ['sound',['rain','shatter','bolt','rush','strike','crush','stride'],'mp3','audio/mpeg']
]){
  for(const n of names)assets[n]='data:'+mime+';base64,'+fs.readFileSync(path.join(__dirname,dir,n+'.'+suffix)).toString('base64');
}
// The offline edition is also the reproducible build input on a clean checkout.
const roster=require('./hero-sources.json'),clips=require('./hero-clips.cjs');
let embedded;
function readHero(id){
  const packed=path.resolve(__dirname,'../.omx',id==='paladin'?'paladin':'roster/'+id,'pack.json');
  let data;
  if(fs.existsSync(packed))data=JSON.parse(fs.readFileSync(packed,'utf8'));
  else{
    if(!embedded){
      const game=read('../outputs/Frostfall-HD.html');
      embedded=JSON.parse(game.match(/^const heroPacks=(.+);$/m)?.[1]||'{}');
      embedded.paladin=JSON.parse(game.match(/^const paladinPack=(.+);$/m)?.[1]||'null');
    }
    data=embedded[id];
  }
  if(!data||data.names?.length!==52||!data.low||!data.high||!data.texture||
    (data.source||'istra-bastion-of-caldera')!==roster[id].source||
    Object.entries(clips[id]).some(([key,name])=>data.clips?.[key]?.id!==name))
    throw Error('Missing or outdated game data for '+id+'. Run node work/pack-heroes.cjs '+id);
  return data;
}
const all=Object.fromEntries(Object.keys(roster).map(id=>[id,readHero(id)]));
function edition({paladin,...heroes}){
  return html.replace('/*ASSETS*/',()=>JSON.stringify(assets)+';\nconst paladinPack='+JSON.stringify(paladin)+
    ';\nconst heroPacks='+JSON.stringify(heroes));
}
const files=['combat','geometry','gpu','software','actors','abbey','audio','hero-model','hero-gear','render','sigils','app'];
html=html.replace('/*STYLE*/',()=>read('style.css'));
for(const name of files){
  html=html.replace('/*'+name.toUpperCase()+'*/',()=>read(name+'.js'));
}
const offline=edition(all);
if(/\/\*[A-Z-]+\*\//.test(offline))throw Error('Unresolved template slot');
const scripts=Array.from(offline.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1]);
if(scripts.length!==files.length+1)throw Error('Incomplete script set');
new vm.Script(scripts.join('\n'));
fs.mkdirSync(out,{recursive:true});
const game=path.join(out,'Frostfall-HD.html');
fs.writeFileSync(game,offline);

// Pure Node.js PNG generator for crisp gothic Frostfall PWA icons (192x192, 512x512).
function encodePng(size){
  const stride=size*4+1,raw=Buffer.alloc(stride*size);
  const cx=(size-1)*0.5,cy=(size-1)*0.5,inv=2/size;
  for(let y=0;y<size;y++){
    const row=y*stride;raw[row]=0;
    const ny=(y-cy)*inv;
    for(let x=0;x<size;x++){
      const nx=(x-cx)*inv,r=Math.hypot(nx,ny),ax=Math.abs(nx),ay=Math.abs(ny);
      // Deep gothic navy-obsidian radial background
      const bg=Math.max(0,1-r*0.78);
      let R=9+bg*16,G=11+bg*24,B=16+bg*38;
      // Subtle frost aura halo
      const halo=Math.exp(-r*r*3.8);
      R+=halo*12;G+=halo*48;B+=halo*76;
      // Outer gold octagonal ring
      const ringD=Math.abs(Math.max(ax,ay,(ax+ay)*0.7071)-0.78);
      if(ringD<0.028){
        const k=1-ringD/0.028;
        R=R*(1-k)+223*k;G=G*(1-k)+191*k;B=B*(1-k)+131*k;
      }
      // 8-point gothic star crest
      const starA=ax*0.52+ay*1.15,starB=ax*1.15+ay*0.52;
      const inStar=Math.min(starA,starB)<0.68;
      if(inStar){
        const edge=Math.min(0.68-Math.min(starA,starB),0.05)/0.05;
        R=R*(1-edge)+(20+halo*35)*edge;
        G=G*(1-edge)+(42+halo*72)*edge;
        B=B*(1-edge)+(64+halo*95)*edge;
        if(edge<0.55){R=223;G=191;B=131;}
      }
      // Center luminous ice diamond
      const diam=ax*1.35+ay*0.82;
      if(diam<0.38){
        const core=Math.max(0,1-diam/0.38);
        const facet=nx>0?0.88:1.06;
        R=Math.min(255,(115+core*140)*facet);
        G=Math.min(255,(215+core*40)*facet);
        B=Math.min(255,(245+core*10)*facet);
      }
      const p=row+1+x*4;
      raw[p]=Math.max(0,Math.min(255,R|0));
      raw[p+1]=Math.max(0,Math.min(255,G|0));
      raw[p+2]=Math.max(0,Math.min(255,B|0));
      raw[p+3]=255;
    }
  }
  const crcTable=new Uint32Array(256);
  for(let n=0;n<256;n++){
    let c=n;for(let k=0;k<8;k++)c=(c&1)?(0xedb88320^(c>>>1)):(c>>>1);crcTable[n]=c>>>0;
  }
  const crc32=buf=>{let c=0xffffffff;for(let i=0;i<buf.length;i++)c=crcTable[(c^buf[i])&255]^(c>>>8);return (c^0xffffffff)>>>0};
  const chunk=(type,data)=>{
    const len=Buffer.alloc(4);len.writeUInt32BE(data.length,0);
    const t=Buffer.from(type,'ascii');
    const crc=Buffer.alloc(4);crc.writeUInt32BE(crc32(Buffer.concat([t,data])),0);
    return Buffer.concat([len,t,data,crc]);
  };
  const ihdr=Buffer.alloc(13);
  ihdr.writeUInt32BE(size,0);ihdr.writeUInt32BE(size,4);ihdr[8]=8;ihdr[9]=6;
  return Buffer.concat([
    Buffer.from([137,80,78,71,13,10,26,10]),
    chunk('IHDR',ihdr),
    chunk('IDAT',zlib.deflateSync(raw,{level:9})),
    chunk('IEND',Buffer.alloc(0))
  ]);
}

const site=path.resolve(__dirname,'../site/dist');
if(!process.argv[2]){
  // Browser clients request only the selected character. Content addressing keeps
  // cached meshes, their rigs and motion data together across PWA upgrades.
  fs.mkdirSync(path.join(site,'heroes'),{recursive:true});
  const urls={};
  for(const [id,data] of Object.entries(all)){
    const bytes=zlib.deflateSync(JSON.stringify(data),{level:3});
    const key=crypto.createHash('sha256').update(bytes).digest('hex').slice(0,12);
    urls[id]='./heroes/'+id+'-'+key+'.bin';
    fs.writeFileSync(path.join(site,urls[id]),bytes);
  }
  const pwaHtml=edition(urls)
    .replace(/<link rel="apple-touch-icon"[^>]*>/,'<link rel="apple-touch-icon" href="./icon-192.png">')
    .replace(/<link rel="manifest"[^>]*>/,'<link rel="manifest" href="./manifest.webmanifest">');
  const hash=crypto.createHash('sha256').update(pwaHtml).digest('hex').slice(0,10);
  fs.writeFileSync(path.join(site,'index.html'),pwaHtml);
  fs.writeFileSync(path.join(site,'icon-192.png'),encodePng(192));
  fs.writeFileSync(path.join(site,'icon-512.png'),encodePng(512));
  fs.writeFileSync(path.join(site,'manifest.webmanifest'),JSON.stringify({
    name:'서리의 잔향 4.1 · 영웅의 서약',
    short_name:'서리의 잔향',
    description:'서로 다른 무기와 전투 동작을 갖춘 영웅 23명으로 5개 전장에 도전하는 3D 생존 액션 RPG',
    start_url:'./',
    scope:'./',
    display:'standalone',
    orientation:'any',
    background_color:'#090b0e',
    theme_color:'#090b0e',
    icons:[
      {src:'./icon-192.png',sizes:'192x192',type:'image/png',purpose:'any maskable'},
      {src:'./icon-512.png',sizes:'512x512',type:'image/png',purpose:'any maskable'}
    ]
  },null,2));
  const sw=`'use strict';
const CACHE='frostfall-pwa-${hash}';
const ASSETS=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('frostfall-pwa-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  // Hero data is cached by the game even on the first visit before SW control.
  if(new URL(e.request.url).pathname.startsWith('/heroes/'))return;
  e.respondWith(
    fetch(e.request).then(res=>{
      if(res&&res.status===200&&res.type==='basic'){
        const copy=res.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));
      }
      return res;
    }).catch(()=>caches.match(e.request).then(hit=>hit||caches.match('./index.html')))
  );
});
`;
  fs.writeFileSync(path.join(site,'sw.js'),sw);
  fs.writeFileSync(path.join(site,'vercel.json'),JSON.stringify({
    headers:[
      {source:'/heroes/(.*)',headers:[{key:'Cache-Control',value:'public, max-age=31536000, immutable'}]},
      {source:'/sw.js',headers:[{key:'Cache-Control',value:'no-cache, no-store, must-revalidate'}]},
      {source:'/manifest.webmanifest',headers:[{key:'Content-Type',value:'application/manifest+json; charset=utf-8'},{key:'Cache-Control',value:'no-cache'}]}
    ]
  },null,2));
  console.log('PWA assets written to',site,'(cache '+hash+')');
}
console.log(path.basename(game),fs.statSync(game).size,'bytes');
