'use strict';
async function start() {
  const $=id=>document.getElementById(id);
  const art={};
  await Promise.all(['cobble','rose','regalia','frost','stone','icons','globes'].map(async name=>{
    const img=new Image();img.src=resources[name];await img.decode();art[name]=img;
    if(name==='icons'||name==='globes')document.documentElement.style.setProperty('--'+name,'url('+img.src+')');
  }));
  const field=$('field'),view=createView(field,$('map'),art,play),panel=document.querySelector('dialog');
  const stickKnob=$('stick').querySelector('div'), xpBar=$('xp').querySelector('div');
  const lobbyEl=$('lobby');
  const hasLobby=Boolean(lobbyEl&&typeof lobbyEl.getAttribute==='function'&&lobbyEl.getAttribute('data-lobby')==='1');
  const mobileLayout=matchMedia('(pointer:coarse), (max-width:540px), (max-width:960px) and (max-height:480px)');
  let coarse=mobileLayout.matches;
  const defaultSkills=[
    ['얼음 창','F','공격','좌클릭으로 직접 조준하거나 F를 길게 눌러 자동 조준합니다. 적중 시 마나가 3 회복됩니다.'],
    ['서리 폭발','Q','빙결','주변 적을 얼려 공격을 끊습니다. 얼어붙은 적은 추가 피해를 받습니다.'],
    ['얼음 가시','E','가시','조준한 곳에 거대한 얼음 가시를 솟아오르게 합니다.'],
    ['유령 걸음','Space','회피','이동 방향으로 빠르게 회피합니다. 잠시 피해를 받지 않습니다.'],
    ['체력 물약','R','물약','최대 체력의 45%를 회복합니다. 최대 5개까지 소지합니다.']
  ];
  let skills=defaultSkills;

  let meta=createGame.createMeta?createGame.createMeta():{gold:0,shards:0,totalGoldEarned:0,ranks:{},unlocked:['frost','paladin','assassin','pyro'],selectedClass:'frost',selectedRealm:'abbey',autoAttack:false,bgmVol:.45,sfxVol:.85,bestSurvival:0,bestClassic:0,totalKills:0,bossKills:0,evolutions:0,runs:0,maxCombo:0,ultUses:0,gearFound:0,maxGearPlus:0,gear:[],equipped:{weapon:null,armor:null,ring:null,relic:null},codex:{monsters:[],bosses:[],weapons:[],evolutions:[],stagesCleared:[]},achievements:{claimed:[]}};
  let muted=false,best=0,vibrateOn=true,inLobby=hasLobby,wakeLock=null;
  const heroModes={auto:'자동',high:'고화질',lite:'경량'};
  let heroQuality='auto';
  let crestTaps=0,valkTaps=0,chronoTaps=0,codexTab='achievements';
  const isBossEnemy=e=>Boolean(e&&(e.type==='boss'||e.type==='lich'||e.type==='overlord'));

  function loadStorage(){
    try{
      muted=localStorage.getItem('frost.muted')==='true';
      best=Number(localStorage.getItem('frost.best'))||0;
      const vib=localStorage.getItem('frost.vibrate');
      if(vib!==null)vibrateOn=vib==='true';
      const raw=localStorage.getItem('frost.meta.v1');
      if(raw&&createGame.createMeta)meta=createGame.createMeta(JSON.parse(raw));
      if(best&&(!meta.bestClassic||best<meta.bestClassic))meta.bestClassic=best;
    }catch{}
    // Migrate the 4.0 preference separately so a denied write never hides a save.
    try{
      const quality=localStorage.getItem('frost.heroQuality');
      if(quality&&Object.hasOwn(heroModes,quality))heroQuality=quality;
      else{
        const legacy=localStorage.getItem('frost.paladinQuality');
        if(legacy&&Object.hasOwn(heroModes,legacy)){
          heroQuality=legacy;
          localStorage.setItem('frost.heroQuality',legacy);
        }
      }
    }catch{}
  }
  function saveMeta(){
    try{
      localStorage.setItem('frost.meta.v1',JSON.stringify(meta));
      if(meta.bestClassic)localStorage.setItem('frost.best',String(meta.bestClassic));
    }catch{}
  }
  loadStorage();
  view.setHeroQuality?.(heroQuality);

  function vibrate(pattern){
    try{if(vibrateOn&&typeof navigator!=='undefined'&&navigator.vibrate)navigator.vibrate(pattern)}catch{}
  }
  async function acquireWakeLock(){
    try{
      if(typeof navigator!=='undefined'&&navigator.wakeLock&&!wakeLock&&!document.hidden){
        wakeLock=await navigator.wakeLock.request('screen');
        wakeLock.addEventListener?.('release',()=>{wakeLock=null});
      }
    }catch{}
  }
  function releaseWakeLock(){
    try{if(wakeLock){wakeLock.release().catch(()=>{});wakeLock=null}}catch{}
  }
  async function enterLandscapeFullscreen(){
    try{
      const el=document.documentElement;
      if(!document.fullscreenElement&&el.requestFullscreen)await el.requestFullscreen();
      const orientation=typeof screen!=='undefined'&&screen.orientation;
      if(orientation&&'lock' in orientation&&typeof orientation.lock==='function'){
        await orientation.lock('landscape');
      }
      toast('가로 전체화면 모드 적용');
    }catch{
      toast('휴대폰을 가로로 돌리면 넓은 양손 모드로 플레이됩니다');
    }
  }

  let currentMode='classic';
  function lobbyGame(){
    return createGame({heroClass:meta.selectedClass,realm:meta.selectedRealm,mapSize:'grand'});
  }
  let g=hasLobby?lobbyGame():createGame();
  let started=false,dialogMode='',hover=null,dest=null,pointer=null,moveId=null,stick=null;
  let fireId=null,rightId=null,queued={},keys=new Set(),last=0,noticeTime=0,unlocked=false;
  let auto=false,selection=[],drag=null,spikeDrag=null,stopTime=0,lastHit=-1,lastGemSfx=-1;
  const soundEngine=typeof createAudioEngine==='function'?createAudioEngine(resources):null;
  const rain=soundEngine?null:new Audio(resources.rain);
  if(rain){rain.loop=true;rain.volume=.8;}
  let context;
  const sounds={};
  if(soundEngine){
    soundEngine.setMuted(muted);
    soundEngine.setBgmVolume(meta.bgmVol??.45);
    soundEngine.setSfxVolume(meta.sfxVol??.85);
    soundEngine.setStage(meta.selectedRealm||'abbey');
  }
  function ambience(){
    if(soundEngine){
      soundEngine.setStage(g.realm||meta.selectedRealm||'abbey');
      const bossActive=!inLobby&&g.enemies.some(e=>isBossEnemy(e)||e.elite);
      soundEngine.setIntensity(inLobby?0:bossActive?2:1);
      if(muted||panel.open||document.hidden)soundEngine.stopBgm();
      else if(started||inLobby)soundEngine.startBgm();
      return;
    }
    if(muted||(!started&&!inLobby)||panel.open||document.hidden)rain.pause();
    else if(started)rain.play().catch(()=>{});
  }
  function activateSound(){
    if(soundEngine){
      soundEngine.unlock();
      if(!muted)ambience();
      return;
    }
    if(muted)return;
    if(!unlocked){
      unlocked=true;ambience();
      try{
        context=new AudioContext();
        for(const n of ['rush','shatter','bolt','strike','crush','stride']){
          const bytes=Uint8Array.from(atob(resources[n].split(',')[1]),v=>v.charCodeAt(0));
          context.decodeAudioData(bytes.buffer).then(buffer=>sounds[n]=buffer).catch(()=>{});
        }
      }catch{context=null}
    }
    if(context?.state==='suspended')context.resume().catch(()=>{});
  }
  function play(name,vol,rate=1){
    if(soundEngine){soundEngine.playSfx(name,vol,rate);return}
    if(muted||!sounds[name]||!context)return;
    const node=context.createBufferSource(),gain=context.createGain();
    node.buffer=sounds[name];node.playbackRate.value=rate;gain.gain.value=vol;
    node.connect(gain).connect(context.destination);node.start(0,name==='crush'?.084:0);
  }
  function soundButton(){
    $('audio').setAttribute('aria-pressed',String(!muted));
    $('audio').title=(muted?'소리 켜기':'소리 끄기')+' (M)';
    $('audio').setAttribute('aria-label',muted?'소리 켜기':'소리 끄기');
    if($('sAudioBtn'))$('sAudioBtn').textContent=muted?'🔇':'🔊';
    if($('btnLobbyAudio'))$('btnLobbyAudio').textContent=muted?'🔇 꺼짐':'🔊 소리';
  }
  function vibButton(){
    if($('btnLobbyVib'))$('btnLobbyVib').textContent=vibrateOn?'📳 진동':'📴 꺼짐';
  }
  function autoButton(){
    if($('sAutoBtn')){
      $('sAutoBtn').setAttribute('aria-pressed',String(Boolean(meta.autoAttack)));
      $('sAutoBtn').textContent=meta.autoAttack?'자동':'수동';
    }
  }
  function toggleSound(){
    muted=!muted;
    if(soundEngine)soundEngine.setMuted(muted);
    soundButton();activateSound();ambience();
    try{localStorage.setItem('frost.muted',String(muted))}catch{}
  }
  function toggleVibrate(){
    vibrateOn=!vibrateOn;vibButton();
    if(vibrateOn)vibrate(18);
    try{localStorage.setItem('frost.vibrate',String(vibrateOn))}catch{}
  }
  function toggleAutoAttack(){
    meta.autoAttack=!meta.autoAttack;saveMeta();autoButton();
    toast(meta.autoAttack?'자동 기본공격 켜짐 (스킬 Q/E/회피는 양손 수동)':'양손 수동 전투 모드 (오른손 버튼으로 직접 공격!)');
  }
  soundButton();vibButton();autoButton();

  const hint=$('hint');
  const fmtClock=t=>{
    const m=Math.floor(t/60),s=Math.floor(t%60);
    return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');
  };
  const timeText=t=>Math.floor(t/60)+'분 '+Math.floor(t%60)+'초';

  function syncClassSkills(){
    const cls=createGame.CLASSES&&createGame.CLASSES[g.heroClass||'frost'];
    skills=cls?cls.skills:defaultSkills;
    const ultDef=createGame.ULTIMATES&&createGame.ULTIMATES[g.heroClass||'frost'];
    if($('heroTitle')&&cls)$('heroTitle').textContent=cls.name;
    if($('sHeroBadge')&&cls)$('sHeroBadge').textContent=cls.glyph+' '+cls.name;
    slots.forEach(({button},i)=>{
      button.setAttribute('aria-label',skills[i][0]+' ('+skills[i][1]+')');
      button.querySelector('b').textContent=skills[i][coarse?2:1];
      if(hasLobby&&typeof skillSigil==='function'&&cls){
        const icon=button.querySelector('span');
        icon.classList.add('emblem');
        icon.style.setProperty('--tone',i===4?'#ff5c6c':cls.color);
        icon.innerHTML=skillSigil(cls.id,i);
        icon.style.filter='';
        icon.style.backgroundColor='';
        icon.style.backgroundBlendMode='';
      }
    });
    if(ultSlot&&cls){
      ultSlot.button.setAttribute('aria-label',(ultDef?ultDef.name:'궁극기')+' (V)');
      ultSlot.button.style.setProperty('--tone',cls.color);
      if(typeof skillSigil==='function'){
        ultSlot.icon.classList.add('emblem');
        ultSlot.icon.style.setProperty('--tone',cls.color);
        ultSlot.icon.innerHTML=skillSigil(cls.id,5);
      }
      ultSlot.label.textContent=coarse?'궁극기':'V';
    }
  }

  function layout(){
    coarse=mobileLayout.matches;
    const surv=currentMode==='survivors';
    $('game').classList.toggle('mobile',coarse);
    $('game').classList.toggle('survivors',surv);
    $('game').classList.toggle('inLobby',inLobby);
    if($('sHud'))$('sHud').hidden=!surv||inLobby;
    syncClassSkills();
    if(surv){
      hint.innerHTML=coarse?'왼손 이동 · 오른손 공격<br>상단에서 자동 공격 전환':'<span><kbd>WASD</kbd> 이동</span><span><kbd>좌클릭/F</kbd> 공격</span><span><kbd>Q/E</kbd> 스킬</span><span><kbd>Space</kbd> 회피</span>';
    }else{
      hint.innerHTML=coarse?'왼쪽 이동 · 공격 꾹 눌러 연사<br>'+skills[2][2]+' 버튼을 끌어 조준':'<span><kbd>WASD</kbd> 이동</span><span><kbd>F</kbd> 연사</span><span><kbd>우클릭 드래그</kbd> 회전</span><span><kbd>휠</kbd> 확대</span>';
    }
  }
  function toast(text){$('notice').textContent=text;$('notice').style.opacity='1';noticeTime=2.6}
  function begin(){
    if(inLobby)return;
    if(!started){started=true;hint.hidden=true;activateSound();ambience();acquireWakeLock()}
    else activateSound();
  }
  const pos=i=>'--pos:'+((i%4)*100/3)+'% '+(i<4?0:100)+'%';
  function tip(i){
    if(panel.open||coarse)return;
    const s=skills[i],p=g.p;
    $('tooltip').innerHTML='<strong>'+s[0]+'</strong><br>'+s[3]+'<small>'+(p.cost[i]?'마나 '+p.cost[i]+'　':'')+'재사용 '+Number(p.baseCd[i].toFixed(2))+'초</small>';
    $('tooltip').hidden=false;hint.style.visibility='hidden';
  }
  function noTip(){$('tooltip').hidden=true;hint.style.visibility=''}
  function clearInput(){
    keys.clear();fireId=rightId=stick=moveId=dest=drag=spikeDrag=null;queued={};auto=false;$('stick').hidden=true;
    $('game').classList.remove('aiming');
  }
  function useSkill(i,point=null){
    if(panel.open||inLobby)return;
    begin();queued[['fire','q','e','space','r'][i]]=true;
    if(i===2)queued.spikeAim=point||nearest(g.p);
    if(i===0)auto=true;
  }
  const slots=defaultSkills.map((s,i)=>{
    const button=document.createElement('button');button.className='skill';
    button.setAttribute('aria-label',s[0]+' ('+s[1]+')');
    button.innerHTML='<span class="iconArt" style="'+pos(i)+'"></span><span class="cool"></span><span class="seconds"></span><b>'+(coarse?s[2]:s[1])+'</b>'+(i===4?'<em>3</em>':'');
    button.onpointerenter=e=>{if(e.pointerType==='mouse')tip(i)};
    button.onpointerleave=noTip;button.onfocus=()=>tip(i);button.onblur=noTip;
    button.onpointerdown=e=>{
      if(e.button!==0)return;
      e.preventDefault();button.setPointerCapture(e.pointerId);
      if(i===2){
        if(spikeDrag||g.p.cd[2]>0)return;
        activateSound();
        spikeDrag={id:e.pointerId,...mouse(e),dx:0,dy:0};
        $('game').classList.add('aiming');noTip();return;
      }
      useSkill(i);
      if(i===0)fireId=e.pointerId;
    };
    button.onclick=e=>{if(!e.detail)useSkill(i)};
    $('skills').append(button);
    return {button,cool:button.getElementsByTagName('span')[1],seconds:button.querySelector('.seconds')};
  });
  function useUlt(){
    if(panel.open||inLobby)return;
    begin();
    if((g.p.ult||0)<(g.p.ultMax||100)){toast('궁극기 게이지 충전 중 ('+Math.floor(g.p.ult||0)+'%)');return}
    queued.ult=true;
  }
  const ultSlot=hasLobby?(()=>{
    const button=document.createElement('button');
    button.id='ultBtn';button.className='skill ultSkill';
    button.setAttribute('aria-label','궁극기 (V)');
    button.innerHTML='<span class="iconArt emblem"></span><span class="ultFill"></span><span class="seconds">0%</span><b>V</b>';
    button.onpointerenter=e=>{
      if(e.pointerType!=='mouse'||panel.open||coarse)return;
      const u=createGame.ULTIMATES?.[g.heroClass||'frost'];
      if(!u)return;
      $('tooltip').innerHTML='<strong>★ '+u.name+' (궁극기)</strong><br>'+u.desc+'<small>단축키 V 또는 Shift · 충전 '+Math.floor(g.p.ult||0)+'%</small>';
      $('tooltip').hidden=false;hint.style.visibility='hidden';
    };
    button.onpointerleave=noTip;
    button.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();useUlt()};
    button.onclick=e=>{if(!e.detail)useUlt()};
    $('skills').append(button);
    const spans=button.getElementsByTagName('span');
    return {button,icon:spans[0],fill:spans[1],seconds:spans[2],label:button.querySelector('b')};
  })():null;
  layout();mobileLayout.addEventListener('change',layout);

  function settleRun(){
    // Victory and endless share one run. Keep full totals for the HUD and pay only the difference.
    const paid=g.settlement;
    if(paid&&paid.endless===g.endless)return;
    const totals={
      endless:g.endless, gold:Math.max(0,Math.floor(g.goldEarned||0)), kills:g.kills||0,
      evolutions:g.evolutionsCount||0, ultUses:g.ultUses||0, gearCount:g.lootedGear?.length||0
    };
    g.settlement=totals;
    // Persist Codex discoveries, looted Diablo gear, combo & ult stats across both modes
    meta.codex=meta.codex||{monsters:[],bosses:[],weapons:[],evolutions:[],stagesCleared:[]};
    const addUniq=(arr,val)=>{if(val&&!arr.includes(val))arr.push(val)};
    if(g.encountered){
      for(const t of g.encountered){
        if(t==='boss'||t==='lich'||t==='overlord')addUniq(meta.codex.bosses,t);
        else addUniq(meta.codex.monsters,t);
      }
    }
    if(Array.isArray(g.weapons)){
      for(const w of g.weapons){
        addUniq(meta.codex.weapons,w.id);
        if(w.evolved)addUniq(meta.codex.evolutions,w.id);
      }
    }
    if(g.bossDefeated){
      addUniq(meta.codex.stagesCleared,g.realm||'abbey');
      addUniq(meta.codex.bosses,g.bossType||'boss');
    }
    const newGear=g.lootedGear?.slice(paid?.gearCount||0);
    if(newGear?.length){
      meta.gear=meta.gear||[];
      for(const item of newGear){
        if(!meta.gear.some(x=>x.uid===item.uid)&&meta.gear.length<60)meta.gear.push(item);
      }
      meta.gearFound=(meta.gearFound||0)+newGear.length;
    }
    meta.maxCombo=Math.max(meta.maxCombo||0,g.maxCombo||0);
    meta.ultUses+=totals.ultUses-(paid?.ultUses||0);
    meta.totalKills+=totals.kills-(paid?.kills||0);
    if(currentMode==='survivors'){
      const earned=totals.gold-(paid?.gold||0);
      meta.gold+=earned;
      meta.totalGoldEarned+=earned;
      meta.evolutions+=totals.evolutions-(paid?.evolutions||0);
      if(!paid){
        meta.runs++;
        if(g.bossDefeated)meta.bossKills++;
      }
      if(g.time>meta.bestSurvival)meta.bestSurvival=g.time;
    }else if(g.phase==='won'){
      meta.bossKills++;
      if(!best||g.time<best){best=g.time;meta.bestClassic=best}
    }
    if(createGame.checkUnlocks){
      const newly=createGame.checkUnlocks(meta);
      if(newly.length){
        const names=newly.map(id=>createGame.CLASSES[id].name).join(', ');
        toast('★ 히든 캐릭터 해금: '+names+'! ★');
        vibrate([30,40,30,40,60]);
      }
    }
    saveMeta();
  }

  function renderClassGrid(){
    if(!hasLobby||!$('classGrid')||!createGame.CLASSES)return;
    const unlockedSet=new Set(meta.unlocked||['frost','paladin','assassin','pyro']);
    if($('unlockCount'))$('unlockCount').textContent=unlockedSet.size+' / '+createGame.CLASS_IDS.length+' 해금';
    const grid=$('classGrid');
    grid.innerHTML='';
    const order=[...createGame.CLASS_IDS].sort((a,b)=>Number(createGame.CLASSES[a].hidden)-Number(createGame.CLASSES[b].hidden));
    for(const id of order){
      const def=createGame.CLASSES[id];
      const isUnlocked=unlockedSet.has(id);
      const isSelected=meta.selectedClass===id;
      const btn=document.createElement('button');
      btn.className='clsCard'+(isSelected?' selected':'')+(def.hidden?' hiddenCls':'')+(isUnlocked?'':' locked');
      btn.setAttribute('data-class',id);
      btn.setAttribute('aria-pressed',String(isSelected));
      btn.setAttribute('aria-label',isUnlocked?def.name:'잠긴 영웅 · '+def.unlockHint);
      btn.style.setProperty('--tone',isUnlocked?def.color:'var(--bronze)');
      btn.title=isUnlocked?def.role:def.unlockHint;
      if(isUnlocked){
        const short={assassin:'암살자',pyro:'화염술사',valkyrie:'발키리',oracle:'예언자',stormranger:'천둥궁수',chrono:'시간현자'};
        btn.innerHTML='<span class="clsGlyph">'+sigil(id)+'</span><strong>'+(short[id]||def.name)+'</strong>';
        btn.onclick=()=>{
          meta.selectedClass=id;saveMeta();
          g=lobbyGame();
          view.reset();view.setShowcase?.(true);
          for(const sibling of grid.children){
            sibling.classList.toggle('selected',sibling===btn);
            sibling.setAttribute('aria-pressed',String(sibling===btn));
          }
          describeSelection();
          play('shatter',.16,1.3);vibrate(12);
        };
      }else{
        btn.innerHTML='<span class="clsGlyph">'+sigil('lock')+'</span><strong>히든</strong>';
        btn.onclick=()=>{
          if(id==='valkyrie'){
            valkTaps++;
            if(valkTaps>=7&&createGame.unlockClass(meta,'valkyrie')){
              meta.selectedClass='valkyrie';saveMeta();
              g=lobbyGame();
              view.reset();view.setShowcase?.(true);
              renderClassGrid();
              play('shatter',.35,1.5);vibrate([25,35,25,35,60]);
              toast('★ 비밀 해금! 초희귀 히든 캐릭터「천상의 발키리」강림! ★');
              return;
            }
          }
          toast('히든 해금 조건: '+def.unlockHint);
        };
      }
      grid.append(btn);
    }
    describeSelection();
    grid.querySelector('.selected')?.scrollIntoView({block:'nearest',inline:'nearest'});
  }

  function describeSelection(){
    const region=createGame.REALMS[meta.selectedRealm];
    $('realmHint').textContent=region.hint;
    for(const button of $('realms').children)button.setAttribute('aria-pressed',String(button.getAttribute('data-realm')===meta.selectedRealm));
    const sel=createGame.CLASSES[meta.selectedClass]||createGame.CLASSES.frost;
    const ultDef=createGame.ULTIMATES?.[sel.id];
    $('classDesc').innerHTML='<span>'+sel.desc+'</span><small>체력 '+sel.hp+'　이동 '+sel.speed+'　치명타 '+Math.round(sel.crit*100)+'%'+(sel.revives?'　부활 +1':'')+(ultDef?'　★궁극: '+ultDef.name:'')+'</small>';
    $('showcaseTag').style.setProperty('--tone',sel.color);
    if($('showcaseRole'))$('showcaseRole').textContent=sel.role;
    if($('showcaseName'))$('showcaseName').textContent=sel.name;
    if($('showcaseSkills'))$('showcaseSkills').textContent='공격 '+sel.skills[0][0]+' · Q '+sel.skills[1][0]+' · E '+sel.skills[2][0]+' · ★V '+(ultDef?ultDef.name:'궁극기');
  }

  function updateLobby(){
    if(!hasLobby)return;
    $('lobby').hidden=!inLobby;
    $('game').classList.toggle('inLobby',inLobby);
    if($('sHud'))$('sHud').hidden=currentMode!=='survivors'||inLobby;
    if($('lobbyGold'))$('lobbyGold').textContent=String(meta.gold);
    if($('lobbyShards'))$('lobbyShards').textContent=String(meta.shards||0);
    if($('lobbyBestSurv'))$('lobbyBestSurv').textContent=fmtClock(meta.bestSurvival);
    if($('btnCodex')&&createGame.getAchievementsStatus){
      const claimable=createGame.getAchievementsStatus(meta).some(a=>a.done&&!a.claimed);
      $('btnCodex').innerHTML='📜 도감·업적'+(claimable?'<span class="dotBadge" aria-label="보상 가능"></span>':'');
    }
    if(inLobby){view.setShowcase?.(true);renderClassGrid();}
    else view.setShowcase?.(false);
    soundButton();vibButton();autoButton();
  }

  function startMode(mode){
    currentMode=mode==='survivors'?'survivors':'classic';
    inLobby=false;
    const heroClass=hasLobby?(meta.selectedClass||'frost'):'frost';
    g=createGame({mode:currentMode,heroClass,realm:meta.selectedRealm,mapSize:'grand',meta});
    if(hasLobby){
      const name=createGame.REALMS[g.realm].name;
      $('realmTitle').textContent=name;
      field.setAttribute('aria-label',name+' 전장. 왼쪽에서 이동하고 오른쪽 버튼으로 공격합니다. H 키로 조작법을 엽니다.');
    }
    started=currentMode==='survivors';
    selection=[];traySig='';pointer=null;hover=null;lastHit=-1;stopTime=0;
    view.setShowcase?.(false);view.reset();layout();updateLobby();
    if(panel.open)panel.close();
    dialogMode='';clearInput();last=performance.now();
    hint.hidden=false;noticeTime=0;$('notice').style.opacity='0';
    activateSound();ambience();
    if(started)acquireWakeLock();
    updateHud();
    const cls=createGame.CLASSES[heroClass];
    const region=createGame.REALMS[g.realm];
    toast(region.name+' · '+(g.realm==='abbey'?cls.name+' 출정':region.hint));
  }

  function returnToLobby(){
    settleRun();
    if(panel.open)panel.close();
    dialogMode='';clearInput();releaseWakeLock();
    inLobby=hasLobby;started=false;noticeTime=0;$('notice').style.opacity='0';
    currentMode='classic';
    g=lobbyGame();
    view.reset();layout();updateLobby();ambience();
  }

  function updateSkillButtons(){
    const p=g.p;
    const update=(node,v)=>{if(node&&node.textContent!==String(v))node.textContent=v};
    update($('skills').querySelector('em'),p.potions);
    const cdScale=g.getStats&&!(g.mode==='classic'&&g.heroClass==='frost')?g.getStats().cdMult:1;
    for(let i=0;i<5;i++){
      const t=p.cd[i],slot=slots[i];
      const base=Math.max(.05,p.baseCd[i]*cdScale);
      const remaining=Math.min(100,Math.round(t*94/base));
      slot.cool.style.height=remaining+'%';
      slot.cool.style.setProperty('--cd',(100-remaining)+'%');
      update(slot.seconds,i&&t>0?(t<1?t.toFixed(1):Math.ceil(t)):'');
      slot.button.classList.toggle('empty',p.cost[i]>p.mp||(i===4&&!p.potions));
    }
    if(ultSlot){
      const pct=Math.min(100,Math.floor(((p.ult||0)/Math.max(1,p.ultMax||100))*100));
      const ready=pct>=100;
      ultSlot.fill.style.height=pct+'%';
      ultSlot.button.classList.toggle('ready',ready);
      ultSlot.button.classList.toggle('empty',!ready);
      update(ultSlot.seconds,ready?'ULT':pct+'%');
    }
  }

  let traySig='';
  function updateSurvivorsHud(){
    const p=g.p;
    const update=(node,v)=>{if(node&&node.textContent!==String(v))node.textContent=v};
    if($('sXpFill'))$('sXpFill').style.width=Math.min(100,(p.xp/Math.max(1,p.nextXp))*100)+'%';
    update($('sLv'),'Lv. '+p.level);
    if($('sHpFill'))$('sHpFill').style.width=Math.max(0,(p.hp/Math.max(1,p.maxHp))*100)+'%';
    update($('sHpText'),Math.ceil(p.hp)+' / '+p.maxHp);
    update($('sTimer'),fmtClock(g.time));
    update($('sWave'),g.endless?'무한 W'+g.wave:'WAVE '+g.wave+' · '+createGame.REALMS[g.realm].short);
    update($('sKills'),g.kills);
    update($('sGold'),g.goldEarned);
    updateSkillButtons();

    const sig=g.weapons.map(w=>w.id+':'+w.lv+(w.evolved?'E':'')).join(',')+'|'+g.passives.map(x=>x.id+':'+x.lv).join(',');
    if(sig!==traySig&&$('sWeapons')&&$('sPassives')){
      traySig=sig;
      const W=createGame.WEAPONS,P=createGame.PASSIVES;
      let wh='',ph='';
      for(let i=0;i<6;i++){
        const w=g.weapons[i];
        if(w&&W[w.id]){
          const def=W[w.id];
          wh+='<div class="traySlot'+(w.evolved?' evo':'')+'" title="'+(w.evolved?def.evo.name:def.name)+'">'+(w.evolved?def.evo.glyph:def.glyph)+'<sub>'+(w.evolved?'★':w.lv)+'</sub></div>';
        }else wh+='<div class="traySlot empty"></div>';
      }
      for(let i=0;i<6;i++){
        const x=g.passives[i];
        if(x&&P[x.id]){
          const def=P[x.id];
          ph+='<div class="traySlot" title="'+def.name+'">'+def.glyph+'<sub>'+x.lv+'</sub></div>';
        }else ph+='<div class="traySlot empty"></div>';
      }
      $('sWeapons').innerHTML=wh;
      $('sPassives').innerHTML=ph;
    }

    const boss=g.enemies.find(isBossEnemy);
    $('boss').hidden=!boss;
    if(boss){
      $('boss').querySelector('span').style.width=boss.hp/boss.maxHp*100+'%';
      const bTitle=boss.name||g.bossName||'망령 군주';
      update($('bossName'),boss.enraged?'격노한 '+bTitle:bTitle);
    }
  }

  function updateHud(){
    if(currentMode==='survivors'){updateSurvivorsHud();return}
    const p=g.p;
    const update=(node,v)=>{if(node.textContent!==String(v))node.textContent=v};
    const ball=(id,val,max)=>{
      const b=$(id);update(b.querySelector('span'),Math.floor(val)+' / '+max);
      b.querySelector('div').querySelector('div').style.height=(1-val/max)*100+'%';
    };
    ball('health',p.hp,p.maxHp);ball('mana',p.mp,p.maxMp);
    update($('level'),'Lv. '+p.level);
    xpBar.style.width=p.xp/p.nextXp*100+'%';
    updateSkillButtons();
    const boss=g.enemies.find(isBossEnemy);
    $('boss').hidden=!boss;
    if(boss){
      $('boss').querySelector('span').style.width=boss.hp/boss.maxHp*100+'%';
      const bTitle=boss.name||g.bossName||'망령 군주';
      update($('bossName'),boss.enraged?'격노한 '+bTitle:bTitle);
    }
    update($('quest'),boss?(boss.name||g.bossName)+' 처치':'봉인 해제');
    update($('count'),boss?'':g.seals.filter(s=>s.done).length+' / 3');
    update($('detail'),boss?'붉은 공격 범위를 피하세요':'봉인 수호자 처치　'+Math.min(g.kills,15)+' / 15');
  }

  function resume(){
    if(panel.open)panel.close();
    dialogMode='';clearInput();last=performance.now();ambience();
    if(started&&!inLobby)acquireWakeLock();
    if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
  }
  function restart(){
    if(hasLobby){startMode(currentMode);return}
    g=createGame();started=false;selection=[];pointer=null;hover=null;lastHit=-1;stopTime=0;view.reset();resume();
    hint.hidden=false;noticeTime=0;$('notice').style.opacity='0';updateHud();
  }

  function renderShop(){
    const inner=$('inner');
    let cards='';
    for(const def of createGame.POWERUPS){
      const rank=meta.ranks[def.id]||0;
      const maxed=rank>=def.max;
      const cost=createGame.powerupCost(def.id,rank);
      let pips='';
      for(let i=0;i<def.max;i++)pips+='<span class="pip'+(i<rank?' on':'')+'"></span>';
      cards+='<div class="shopItem"><div class="shopTop"><span class="shopGlyph">'+def.icon+'</span><div><strong>'+def.name+' <small style="display:inline;color:#dfbf83">'+rank+'/'+def.max+'</small></strong><small>'+def.desc+'</small></div></div><div class="pips">'+pips+'</div><button class="shopBuy" data-buy="'+def.id+'"'+(maxed||meta.gold<cost?' disabled':'')+'>'+(maxed?'최대 강화':'강화 · '+cost+'G')+'</button></div>';
    }
    const spent=Object.values(meta.ranks).some(r=>r>0);
    inner.innerHTML='<div class="caption">영구 강화 · POWER-UPS</div><h2 id="panelTitle">잿빛 성소의 축복</h2><div class="rule"></div><div class="shopHeader"><span class="shopGold">🪙 보유 금화: '+meta.gold+'G</span><span style="font-size:12px;color:#b8c4d0">모든 직업의 서바이버즈 런에 영구 적용</span></div><div class="shopGrid">'+cards+'</div><div class="actions"><button id="shopRefund"'+(spent?'':' disabled')+'>전액 환불</button><button id="shopClose" class="primary">닫기</button></div>';
    inner.querySelectorAll('[data-buy]').forEach(btn=>{
      if(!(btn instanceof HTMLButtonElement))return;
      btn.onclick=()=>{
        const res=createGame.buyPowerup(meta,btn.getAttribute('data-buy'));
        if(res.ok){saveMeta();play('shatter',.2,1.35);vibrate(16);updateLobby();renderShop()}
      };
    });
    const refBtn=$('shopRefund');
    if(refBtn)refBtn.onclick=()=>{
      const back=createGame.refundPowerups(meta);
      if(back>0){saveMeta();play('shatter',.22,.9);vibrate(22);updateLobby();toast('금화 '+back+'G 전액 환불 완료');renderShop()}
    };
    const closeBtn=$('shopClose');
    if(closeBtn)closeBtn.onclick=()=>{panel.close();dialogMode='';updateLobby()};
  }

  function fmtAffixes(item){
    const eff=createGame.effectiveGearStats?createGame.effectiveGearStats(item):item.stats||{};
    const defs=createGame.GEAR_AFFIXES||[];
    return Object.entries(eff).map(([k,v])=>{
      const d=defs.find(x=>x.id===k);
      return '<span>'+(d?d.label:k)+' +'+(v)+(d?d.unit:'')+'</span>';
    }).join('');
  }

  function renderGearModal(){
    const inner=$('inner');
    const slotsDef=createGame.GEAR_SLOTS,rarDef=createGame.RARITIES;
    const bonus=createGame.getGearBonuses(meta);
    const chips=(createGame.GEAR_AFFIXES||[]).filter(a=>bonus[a.id]>0)
      .map(a=>'<span class="gearChip">'+a.label+' +'+bonus[a.id]+a.unit+'</span>').join('');
    const eqIds=new Set(Object.values(meta.equipped||{}).filter(Boolean));
    let eqHtml='';
    for(const slot of createGame.GEAR_SLOT_IDS){
      const sDef=slotsDef[slot];
      const uid=meta.equipped?.[slot];
      const item=uid?(meta.gear||[]).find(x=>x.uid===uid):null;
      if(!item){
        eqHtml+='<div class="equipSlot emptySlot"><small style="color:#9ea9b5">'+sDef.glyph+' '+sDef.name+' (비어 있음)</small></div>';
      }else{
        const r=rarDef[item.rarity]||rarDef.common;
        const cost=createGame.gearUpgradeCost(item);
        const canUp=(item.plus||0)<5&&meta.gold>=cost.gold&&(meta.shards||0)>=cost.shards;
        eqHtml+='<div class="equipSlot" data-rarity="'+item.rarity+'"><div class="gearTop"><strong style="color:'+r.color+'">'+sDef.glyph+' '+item.name+(item.plus?' +'+item.plus:'')+'</strong><span class="badge">'+r.name+'</span></div><div class="gearStats">'+fmtAffixes(item)+'</div><div class="gearBtns"><button class="primary" data-up="'+item.uid+'"'+(canUp?'':' disabled')+'>'+(item.plus>=5?'MAX':'강화 '+cost.gold+'G·'+cost.shards+'💎')+'</button><button data-unequip="'+slot+'">해제</button></div></div>';
      }
    }
    const inv=(meta.gear||[]).filter(x=>!eqIds.has(x.uid)).sort((a,b)=>(rarDef[b.rarity]?.rank||0)-(rarDef[a.rarity]?.rank||0)||(b.plus||0)-(a.plus||0));
    let invHtml='';
    if(!inv.length){
      invHtml='<p style="grid-column:1/-1;font-size:12px;padding:12px 0">보관 중인 미장착 장비가 없습니다. 엘리트·보스를 처치하거나 업적 보상을 수령하세요!</p>';
    }else{
      for(const item of inv){
        const r=rarDef[item.rarity]||rarDef.common,sDef=slotsDef[item.slot];
        const cost=createGame.gearUpgradeCost(item);
        const canUp=(item.plus||0)<5&&meta.gold>=cost.gold&&(meta.shards||0)>=cost.shards;
        invHtml+='<div class="gearCard" data-rarity="'+item.rarity+'"><div class="gearTop"><strong style="color:'+r.color+'">'+sDef.glyph+' '+item.name+(item.plus?' +'+item.plus:'')+'</strong><span class="badge">'+r.name+'</span></div><div class="gearStats">'+fmtAffixes(item)+'</div><div class="gearBtns"><button class="primary" data-equip="'+item.uid+'">장착</button><button data-up="'+item.uid+'"'+(canUp?'':' disabled')+'>'+(item.plus>=5?'MAX':'+'+(item.plus+1))+'</button><button data-salvage="'+item.uid+'">분해</button></div></div>';
      }
    }
    inner.innerHTML='<div class="caption">장비실 · 대장간</div><h2 id="panelTitle">심연의 무기고</h2><div class="rule"></div>'+
      '<div class="gearBar"><span class="shopGold">🪙 '+meta.gold+'G　💎 파편 '+(meta.shards||0)+'</span><span style="font-size:12px;color:#b8c4d0">보유 '+(meta.gear||[]).length+' / 60</span></div>'+
      (chips?'<div class="gearBonusStrip">'+chips+'</div>':'')+
      '<div class="equipGrid">'+eqHtml+'</div>'+
      '<div class="secTitle" style="margin:4px 0 6px">인벤토리 <small>엘리트·보스 처치 시 드랍</small></div>'+
      '<div class="gearInvList">'+invHtml+'</div>'+
      '<div class="actions"><button id="btnSalvageCommon">일반 일괄 분해</button><button id="btnSalvageRare">희귀 이하 분해</button><button id="gearClose" class="primary">닫기</button></div>';
    inner.querySelectorAll('[data-equip]').forEach(b=>b.addEventListener('click',()=>{
      if(createGame.equipGear(meta,b.getAttribute('data-equip'))){saveMeta();play('shatter',.22,1.3);vibrate(14);updateLobby();renderGearModal()}
    }));
    inner.querySelectorAll('[data-unequip]').forEach(b=>b.addEventListener('click',()=>{
      if(createGame.unequipGear(meta,b.getAttribute('data-unequip'))){saveMeta();play('rush',.18,1.1);updateLobby();renderGearModal()}
    }));
    inner.querySelectorAll('[data-up]').forEach(b=>b.addEventListener('click',()=>{
      const res=createGame.upgradeGear(meta,b.getAttribute('data-up'));
      if(res.ok){saveMeta();play('shatter',.3,1.45);vibrate([16,20,24]);toast('장비 강화 성공! +'+res.plus);updateLobby();renderGearModal()}
    }));
    inner.querySelectorAll('[data-salvage]').forEach(b=>b.addEventListener('click',()=>{
      const res=createGame.salvageGear(meta,b.getAttribute('data-salvage'));
      if(res.ok){saveMeta();play('strike',.22,1.2);toast('분해 완료: +'+res.gold+'G · 파편 +'+res.shards);updateLobby();renderGearModal()}
    }));
    const sc=$('btnSalvageCommon');if(sc)sc.onclick=()=>{
      const r=createGame.salvageByRarity(meta,'common');
      if(r.count){saveMeta();play('strike',.26,1.1);toast('일반 장비 '+r.count+'개 분해 (+'+r.gold+'G · 💎'+r.shards+')');updateLobby();renderGearModal()}
      else toast('분해할 미장착 일반 장비가 없습니다');
    };
    const sr=$('btnSalvageRare');if(sr)sr.onclick=()=>{
      const r=createGame.salvageByRarity(meta,'rare');
      if(r.count){saveMeta();play('strike',.28,1.0);toast('희귀 이하 '+r.count+'개 분해 (+'+r.gold+'G · 💎'+r.shards+')');updateLobby();renderGearModal()}
      else toast('분해할 미장착 희귀 이하 장비가 없습니다');
    };
    const gc=$('gearClose');if(gc)gc.onclick=()=>{panel.close();dialogMode='';updateLobby()};
  }

  function renderCodexModal(){
    const inner=$('inner');
    const achs=createGame.getAchievementsStatus(meta);
    let body='';
    if(codexTab==='achievements'){
      body='<div class="codexList">'+achs.map(a=>{
        const pct=Math.round((a.progress/Math.max(1,a.target))*100);
        const rw='🪙'+a.gold+'G · 💎'+a.shards+(a.legendary?' · ★전설장비':'');
        const btnTxt=a.claimed?'수령 완료':a.done?'보상 받기':a.progress+'/'+a.target;
        return '<div class="achCard'+(a.done?' done':'')+(a.claimed?' claimed':'')+'"><div class="achInfo"><strong>'+a.name+'</strong><p>'+a.desc+' · <span style="color:#ffe082">'+rw+'</span></p><div class="achProg"><div style="width:'+pct+'%"></div></div></div><button class="achBtn'+(a.done&&!a.claimed?' claimable':'')+'" data-claim="'+a.id+'"'+(!a.done||a.claimed?' disabled':'')+'>'+btnTxt+'</button></div>';
      }).join('')+'</div>';
    }else if(codexTab==='monsters'){
      const seenM=new Set([...(meta.codex?.monsters||[]),...(meta.codex?.bosses||[])]);
      body='<div class="codexGrid">'+(createGame.MONSTER_CODEX||[]).map(m=>{
        const seen=seenM.has(m.id);
        return '<div class="codexItem'+(m.boss?' bossItem':'')+(seen?'':' locked')+'"><strong>'+(seen?m.name:'??? (미조우)')+'</strong><small>'+(seen?m.desc:'전투에서 조우하면 도감에 기록됩니다.')+'</small></div>';
      }).join('')+'</div>';
    }else{
      const seenW=new Set(meta.codex?.weapons||[]),seenE=new Set(meta.codex?.evolutions||[]);
      body='<div class="codexGrid">'+createGame.WEAPON_IDS.map(id=>{
        const w=createGame.WEAPONS[id],pair=createGame.PASSIVES[w.pair],hasW=seenW.has(id),hasE=seenE.has(id);
        return '<div class="codexItem'+(hasW?'':' locked')+'"><strong>'+w.glyph+' '+w.name+' → '+(hasE?w.evo.glyph+' '+w.evo.name:'???')+'</strong><small>조합: '+pair.glyph+' '+pair.name+'<br>'+(hasE?w.evo.desc:w.desc)+'</small></div>';
      }).join('')+'</div>';
    }
    inner.innerHTML='<div class="caption">도감 & 업적 · CODEX</div><h2 id="panelTitle">대성당의 기록</h2><div class="rule"></div>'+
      '<div class="tabRow"><button data-tab="achievements"'+(codexTab==='achievements'?' class="active"':'')+'>🏆 업적 ('+achs.filter(a=>a.done).length+'/'+achs.length+')</button><button data-tab="monsters"'+(codexTab==='monsters'?' class="active"':'')+'>👹 몬스터·보스</button><button data-tab="weapons"'+(codexTab==='weapons'?' class="active"':'')+'>⚔ 무기·진화</button></div>'+
      body+
      '<div class="actions"><button id="codexClose" class="primary">닫기</button></div>';
    inner.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{codexTab=b.getAttribute('data-tab');renderCodexModal()}));
    inner.querySelectorAll('[data-claim]').forEach(b=>b.addEventListener('click',()=>{
      const res=createGame.claimAchievement(meta,b.getAttribute('data-claim'));
      if(res.ok){
        saveMeta();play('loot',.35,1.2);vibrate([20,30,40]);
        toast('업적 보상 획득! +'+res.gold+'G · 💎'+res.shards+(res.gear?' · ★전설 '+res.gear.name:''));
        updateLobby();renderCodexModal();
      }
    }));
    const cc=$('codexClose');if(cc)cc.onclick=()=>{panel.close();dialogMode='';updateLobby()};
  }

  function volumeSlidersHtml(){
    const bPct=Math.round((meta.bgmVol??.45)*100),sPct=Math.round((meta.sfxVol??.85)*100);
    return '<div class="volGroup">'+
      '<label class="volRow"><span>🎵 BGM 음량</span><input id="slBgm" type="range" min="0" max="100" value="'+bPct+'"><span id="valBgm">'+bPct+'%</span></label>'+
      '<label class="volRow"><span>🔊 효과음</span><input id="slSfx" type="range" min="0" max="100" value="'+sPct+'"><span id="valSfx">'+sPct+'%</span></label>'+
      '</div>';
  }
  function bindVolumeSliders(){
    const sb=$('slBgm'),ss=$('slSfx');
    if(sb instanceof HTMLInputElement)sb.oninput=()=>{
      const v=Number(sb.value)/100;meta.bgmVol=v;
      if($('valBgm'))$('valBgm').textContent=sb.value+'%';
      if(soundEngine)soundEngine.setBgmVolume(v);
      saveMeta();
    };
    if(ss instanceof HTMLInputElement)ss.oninput=()=>{
      const v=Number(ss.value)/100;meta.sfxVol=v;
      if($('valSfx'))$('valSfx').textContent=ss.value+'%';
      if(soundEngine)soundEngine.setSfxVolume(v);
      saveMeta();
    };
  }

  function updateHeroStatus(){
    const state=heroQuality==='lite'?'lite':view.stats?.()?.heroModel?.state;
    const badge=$('heroModelBadge');
    const label=state==='ready'?'HD':state==='loading'?'불러오는 중':state==='fallback'?'기본 모델':state==='lite'?'경량':'';
    if(badge&&badge.textContent!==label)badge.textContent=label;
    if(dialogMode!=='settings')return;
    const status=$('heroModelStatus');
    if(!status)return;
    const text=heroQuality==='lite'?'모든 영웅을 기존 모델과 동작으로 표시합니다.':
      state==='fallback'?'선택한 영웅의 HD 모델을 사용할 수 없어 기존 모델로 표시합니다.':
      state==='loading'?'선택한 영웅의 HD 모델을 불러오는 중입니다.':
      heroQuality==='high'?'로비와 전투에서 모든 영웅을 고화질로 표시합니다.':
      '기기와 전투 상황에 맞춰 영웅 모델의 품질을 조절합니다.';
    if(status.textContent!==text)status.textContent=text;
  }
  function setHeroQuality(quality){
    if(typeof quality!=='string'||!Object.hasOwn(heroModes,quality))return;
    heroQuality=quality;
    view.setHeroQuality?.(quality);
    try{localStorage.setItem('frost.heroQuality',quality)}catch{}
    if(dialogMode==='settings'){
      const input=$('quality-'+quality);
      if(input instanceof HTMLInputElement)input.checked=true;
    }
    updateHeroStatus();
  }
  function renderSettingsModal(){
    const inner=$('inner');
    inner.innerHTML='<div class="caption">FROSTFALL 4.1</div><h2 id="panelTitle">설정</h2><div class="rule"></div>'+
      '<div class="volGroup"><div class="qualityRow" role="radiogroup" aria-labelledby="qualityTitle" aria-describedby="heroModelStatus"><strong id="qualityTitle">영웅 모델</strong>'+
      Object.entries(heroModes).map(([id,label])=>'<label><input type="radio" id="quality-'+id+'" name="heroQuality" value="'+id+'"'+(heroQuality===id?' checked':'')+'><span>'+label+'</span></label>').join('')+
      '</div><small id="heroModelStatus" role="status"></small></div>'+
      volumeSlidersHtml()+
      '<div class="actions"><button id="setMute">'+(muted?'🔇 음소거 해제':'🔊 음소거')+'</button><button id="setVib">'+(vibrateOn?'📳 진동 켜짐':'📴 진동 꺼짐')+'</button><button id="setAuto">'+(meta.autoAttack?'공격: 자동':'공격: 양손 수동')+'</button><button id="setLand">↔ 가로 전체화면</button></div>'+
      '<div class="actions"><button id="setClose" class="primary">닫기</button></div>';
    bindVolumeSliders();
    inner.querySelectorAll('input[name="heroQuality"]').forEach(input=>{
      if(input instanceof HTMLInputElement)input.onchange=()=>setHeroQuality(input.value);
    });
    updateHeroStatus();
    $('setMute').onclick=()=>{toggleSound();renderSettingsModal()};
    $('setVib').onclick=()=>{toggleVibrate();renderSettingsModal()};
    $('setAuto').onclick=()=>{toggleAutoAttack();renderSettingsModal()};
    $('setLand').onclick=enterLandscapeFullscreen;
    $('setClose').onclick=()=>{panel.close();dialogMode='';updateLobby()};
  }

  function renderDpsReportHtml(){
    const entries=Object.entries(g.damageLog||{}).sort((a,b)=>b[1].dmg-a[1].dmg);
    const totalDmg=entries.reduce((s,[,v])=>s+v.dmg,0);
    const dps=Math.round(totalDmg/Math.max(1,g.time));
    const maxDmg=entries[0]?entries[0][1].dmg:1;
    const bars=entries.slice(0,6).map(([name,v])=>{
      const pct=Math.max(3,Math.round((v.dmg/maxDmg)*100));
      const share=totalDmg?Math.round((v.dmg/totalDmg)*100):0;
      return '<div class="dpsRow"><span class="dpsName" title="'+name+'">'+name+'</span><div class="dpsTrack"><div class="dpsFill" style="width:'+pct+'%"></div></div><span class="dpsVal">'+v.dmg.toLocaleString()+' ('+share+'%)</span></div>';
    }).join('')||'<p style="font-size:12px">기록된 피해 내역이 없습니다.</p>';
    const lootHtml=(g.lootedGear||[]).length
      ?'<div class="lootStrip">'+(g.lootedGear||[]).map(it=>{
        const r=createGame.RARITIES[it.rarity]||createGame.RARITIES.common;
        return '<span class="lootPill" style="border-color:'+r.color+';color:'+r.color+'">['+r.name+'] '+it.name+'</span>';
      }).join('')+'</div>':'';
    return '<div class="dpsReport"><div class="dpsMeta"><span>총 피해 <b>'+totalDmg.toLocaleString()+'</b></span><span>초당 DPS <b style="color:#8cf4ff">'+dps.toLocaleString()+'</b></span><span>최고 콤보 <b style="color:#ffe082">'+(g.maxCombo||0)+'</b></span></div>'+bars+lootHtml+'</div>';
  }

  function show(mode){
    clearInput();noTip();releaseWakeLock();dialogMode=mode;
    if(mode==='shop'){renderShop();if(!panel.open)panel.showModal();ambience();return}
    if(mode==='gear'){renderGearModal();if(!panel.open)panel.showModal();ambience();return}
    if(mode==='codex'){renderCodexModal();if(!panel.open)panel.showModal();ambience();return}
    if(mode==='settings'){renderSettingsModal();if(!panel.open)panel.showModal();ambience();return}
    let title='',copy='',sub=currentMode==='survivors'?'서리 서바이버즈':createGame.REALMS[g.realm].name,buttons=[];
    const btn=(label,action,primary=false,disabled=false)=>buttons.push({label,action,primary,disabled});

    if(mode==='pause'){
      title='일시 정지';
      const cls=createGame.CLASSES[g.heroClass||'frost'];
      if(currentMode==='survivors'){
        copy='<p>'+cls.glyph+' '+cls.name+'　·　생존 '+fmtClock(g.time)+'　·　Lv. '+g.p.level+'　·　처치 '+g.kills+'　·　+'+g.goldEarned+'G</p>'+volumeSlidersHtml();
        btn('계속하기',resume,true);
        btn(meta.autoAttack?'공격: 자동':'공격: 양손 수동',()=>{toggleAutoAttack();show('pause')});
        btn('↔ 가로 전체화면',()=>enterLandscapeFullscreen());
        btn('조작법',()=>show('help'));
        if(hasLobby)btn('로비로 (정산)',returnToLobby);
        else btn('처음부터',()=>show('confirm'));
      }else{
        copy='<p>'+cls.glyph+' '+cls.name+'　·　봉인 해제 '+g.seals.filter(s=>s.done).length+' / 3　·　처치 '+g.kills+'　·　'+timeText(g.time)+'</p>'+volumeSlidersHtml();
        if(selection.length)copy+='<p>선택한 강화　'+selection.join(' · ')+'</p>';
        btn('계속하기',resume,true);btn('조작법',()=>show('help'));
        if(hasLobby)btn('로비로',returnToLobby);else btn('처음부터',()=>show('confirm'));
      }
    }else if(mode==='confirm'){
      title='처음부터 시작할까요?';copy='<p>현재 전투와 선택한 강화가 초기화됩니다.</p>';
      btn('돌아가기',()=>show('pause'),true);btn('새로 시작',restart);
    }else if(mode==='help'){
      title='조작법';
      copy='<p>'+createGame.REALMS[g.realm].name+' · '+createGame.REALMS[g.realm].hint+'</p><dl>'+
        '<dt>왼손 이동</dt><dd>화면 왼쪽을 드래그하거나 WASD/방향키로 이동합니다.</dd>'+
        '<dt>오른손 공격 · 스킬 · 궁극기</dt><dd>기본 공격(F), Q 스킬, E 조준 스킬, 회피(Space), 물약(R)과 100% 충전 시 ★궁극기(V/Shift)를 발동합니다.</dd>'+
        '<dt>수동 / 자동 전환</dt><dd>서바이버즈 상단의 [수동/자동] 버튼으로 기본공격 자동 연사를 언제든 켜고 끌 수 있습니다.</dd>'+
        '<dt>장비 파밍 · 무기 진화 · 히든</dt><dd>엘리트·보스 처치 시 디아블로식 장비가 드랍되며, 무기 Lv.5+패시브로 진화합니다. 히든 영웅 3종을 해금하세요!</dd></dl>';
      btn('전투로 돌아가기',resume,true);btn('메뉴',()=>show('pause'));
    }else if(mode==='upgrade'){
      if(currentMode==='survivors'){
        sub='레벨 업　◆　Lv. '+g.p.level;title='축복을 선택하세요';
        copy='<div class="list"></div>';
        btn('🎲 리롤 ('+g.rerolls+')',()=>{if(g.reroll()){play('rush',.3,1.4);show('upgrade')}},false,g.rerolls<=0);
        btn('건너뛰기',()=>{if(g.skipUpgrade()){resume();updateHud();if(g.phase==='upgrade')show('upgrade')}});
      }else{
        sub='봉인 해제　◆　Lv. '+g.p.level;title='강화를 선택하세요';
        copy='<p>체력이 일부 회복되고 마나가 가득 찼습니다.</p><div class="list"></div>';
      }
    }else if(mode==='chest'&&g.chest){
      const tierNames={1:'보물상자 ★',3:'화려한 보물상자 ★★★',5:'전설의 대보물상자 ★★★★★'};
      sub='엘리트 전리품';title=tierNames[g.chest.tier]||'보물상자';
      copy='<div class="chestGold">🪙 보너스 금화 +'+g.chest.bonusGold+'G · 체력 20% 회복</div><div class="list"></div>';
      btn('모두 받기',()=>{
        if(!g.claimChest())return;
        play('shatter',.32,1.25);vibrate([20,30,25]);
        resume();updateHud();
        if(g.phase==='upgrade')show('upgrade');
      },true);
    }else{
      const win=mode==='won';
      settleRun();
      const bTitle=g.bossName||'망령 군주';
      if(currentMode==='survivors'){
        title=win?bTitle+' 격파!':'서리가 걷히다';
        sub=win?'10분 생존 승리':'생존 종료';
        const evos=g.weapons.filter(w=>w.evolved).map(w=>createGame.WEAPONS[w.id].evo.name);
        copy='<p>'+(win?createGame.REALMS[g.realm].name+'을(를) 지켜내고 '+bTitle+'을(를) 쓰러뜨렸습니다!':'획득한 금화와 장비가 정산되었습니다. 장비실·영구 강화 후 재도전해 보세요.')+'</p>'+
          '<p style="margin-top:6px">생존 <b>'+fmtClock(g.time)+'</b>　·　Lv. '+g.p.level+'　·　처치 <b>'+g.kills+'</b>　·　금화 <b style="color:#ffe28a">+'+g.goldEarned+'G</b></p>'+
          (evos.length?'<p style="margin-top:4px;color:#aef4ff">진화 무기: '+evos.join(' · ')+'</p>':'')+
          renderDpsReportHtml();
        if(win)btn('무한 모드 계속하기',()=>{if(g.continueEndless()){resume();updateHud()}},true);
        else btn('다시 도전',restart,true);
        btn('🛡 장비실',()=>{panel.close();inLobby=hasLobby;updateLobby();show('gear')});
        btn('⚔ 영구 강화',()=>{panel.close();inLobby=hasLobby;updateLobby();show('shop')});
        if(hasLobby)btn('로비로',returnToLobby);
      }else{
        title=win?'심연에 돌아온 새벽':'서리가 걷히다';
        sub=win?bTitle+' 처치':'전투 패배';
        copy='<p>'+(win?'세 봉인이 풀리고 '+bTitle+'이(가) 잠들었습니다.':'Q 기술과 궁극기(V)를 연계해 보스를 제압해 보세요.')+'</p>'+
          '<p style="margin-top:6px">Lv. '+g.p.level+'　·　처치 '+g.kills+'　·　'+timeText(g.time)+'</p>'+
          renderDpsReportHtml();
        btn(win?'다시 플레이':'다시 도전',restart,true);
        if(hasLobby)btn('로비 / 직업 변경',returnToLobby);
      }
    }

    $('inner').innerHTML='<div class="caption">'+sub+'</div><h2 id="panelTitle">'+title+'</h2><div class="rule"></div>'+copy+(buttons.length?'<div class="actions"></div>':'');
    if(mode==='pause')bindVolumeSliders();
    for(const b of buttons){
      let el=document.createElement('button');el.textContent=b.label;el.onclick=b.action;
      if(b.primary)el.className='primary';if(b.disabled)el.disabled=true;
      $('inner').querySelector('.actions').append(el);
    }

    if(mode==='upgrade'){
      const list=$('inner').querySelector('.list');
      g.choices.forEach((item,i)=>{
        let b=document.createElement('button');b.className='choice';
        if(currentMode==='survivors'){
          const isNew=item.badge&&item.badge.startsWith('NEW');
          const syn=item.synergy
            ?'<div class="synTag'+(item.synergy.ownedPair?' ready':'')+'">✦ '+item.synergy.withName+' 조합 → '+item.synergy.evolvesTo+(item.synergy.ownedPair?' (보유중!)':'')+'</div>'
            :'';
          b.innerHTML='<span class="glyphBox" style="color:'+(item.color||'#fff')+'">'+(item.glyph||'✦')+'</span><span class="cardBody"><strong>'+(i+1)+'. '+item.title+' <span class="badge'+(isNew?' new':'')+'">'+(item.badge||'')+'</span></strong><p>'+item.desc+'</p>'+syn+'</span>';
        }else{
          b.innerHTML='<span class="icon"><span class="iconArt" style="'+pos(item.icon)+'"></span></span><span class="cardBody"><strong>'+(i+1)+'. '+item.title+'</strong><p>'+item.desc+'</p></span>';
        }
        b.onclick=()=>{
          if(!g.upgrade(item.id))return;
          selection.push(item.title);play('shatter',.18,1.4);vibrate(14);resume();updateHud();
          if(g.phase==='upgrade')show('upgrade');else toast(item.title+' 적용');
        };
        list.append(b);
      });
    }else if(mode==='chest'&&g.chest){
      const list=$('inner').querySelector('.list');
      g.chest.items.forEach(item=>{
        const div=document.createElement('div');
        div.className='chestCard'+(item.kind==='evolve'?' evo':'');
        const badge=item.kind==='evolve'?'<span class="badge evo">★ 무기 진화 ★</span>':'<span class="badge">'+(item.badge||'')+'</span>';
        const extra=item.kind==='evolve'?'<div class="synTag ready">'+item.fromName+' + '+item.pairName+' 진화 완료!</div>':'';
        div.innerHTML='<span class="glyphBox" style="color:'+(item.color||'#ffd978')+'">'+(item.glyph||'★')+'</span><span class="cardBody"><strong>'+item.title+' '+badge+'</strong><p>'+item.desc+'</p>'+extra+'</span>';
        list.append(div);
      });
    }

    if(!panel.open)panel.showModal();
    panel.querySelector('button')?.focus({preventScroll:true});ambience();
  }

  function escape(){
    if(inLobby){
      if(panel.open&&(dialogMode==='shop'||dialogMode==='gear'||dialogMode==='codex'||dialogMode==='settings')){panel.close();dialogMode='';updateLobby()}
      return;
    }
    if(!panel.open)show('pause');
    else if(dialogMode==='pause'||dialogMode==='help')resume();
    else if(dialogMode==='confirm')show('pause');
  }
  panel.oncancel=e=>{e.preventDefault();escape()};
  $('audio').onclick=toggleSound;$('pause').onclick=escape;$('help').onclick=()=>show('help');
  if($('sAudioBtn'))$('sAudioBtn').onclick=toggleSound;
  if($('sPauseBtn'))$('sPauseBtn').onclick=escape;
  if($('sAutoBtn'))$('sAutoBtn').onclick=toggleAutoAttack;
  if($('sLandBtn'))$('sLandBtn').onclick=enterLandscapeFullscreen;

  if(hasLobby){
    for(const [id,realm] of Object.entries(createGame.REALMS)){
      const button=document.createElement('button');
      button.dataset.realm=id;
      if(realm.stage<=3)button.dataset.stage=String(realm.stage);
      button.textContent=(realm.stage<=3?realm.stage+'. ':'')+realm.short;
      button.title=realm.name+' · '+realm.hint;
      button.onclick=()=>{
        if(meta.selectedRealm===id)return;
        meta.selectedRealm=id;saveMeta();
        g=lobbyGame();view.reset();view.setShowcase(true);describeSelection();ambience();vibrate(12);
      };
      $('realms').append(button);
    }
    $('btnPlaySurvivors').onclick=()=>startMode('survivors');
    $('btnPlayClassic').onclick=()=>startMode('classic');
    $('btnShop').onclick=()=>show('shop');
    if($('btnGear'))$('btnGear').onclick=()=>show('gear');
    if($('btnCodex'))$('btnCodex').onclick=()=>show('codex');
    if($('btnSettings'))$('btnSettings').onclick=()=>show('settings');
    if($('btnLandscape'))$('btnLandscape').onclick=enterLandscapeFullscreen;
    if($('btnLobbyVib'))$('btnLobbyVib').onclick=toggleVibrate;
    if($('btnLobbyAudio'))$('btnLobbyAudio').onclick=toggleSound;
    if($('classDesc')){
      $('classDesc').style.cursor='pointer';
      $('classDesc').onclick=()=>{
        chronoTaps++;
        vibrate(10);
        if(chronoTaps>=9&&createGame.unlockClass(meta,'chrono')){
          meta.selectedClass='chrono';saveMeta();
          g=lobbyGame();
          view.reset();view.setShowcase?.(true);
          renderClassGrid();
          play('timestop',.38,1.0);vibrate([30,30,30,30,70]);
          toast('★ 비밀 해금! 초희귀 히든 3「시간의 대현자」강림! ★');
        }else if(chronoTaps>=3&&!(meta.unlocked||[]).includes('chrono')){
          toast('시공간의 틈이 흔들립니다… ('+chronoTaps+'/9)');
        }
      };
    }
    if($('lobbyCrestBtn')){
      $('lobbyCrestBtn').onclick=()=>{
        crestTaps++;
        vibrate(10);
        if(crestTaps>=5&&createGame.unlockClass(meta,'wraith')){
          meta.selectedClass='wraith';saveMeta();
          g=lobbyGame();
          view.reset();view.setShowcase?.(true);
          renderClassGrid();
          play('shatter',.35,.8);vibrate([30,40,30,40,70]);
          toast('★ 비밀 해금! 히든 캐릭터「망령 군주」가 깨어납니다! ★');
        }else if(crestTaps>=2&&!(meta.unlocked||[]).includes('wraith')){
          toast('성당의 문장이 울립니다… ('+crestTaps+'/5)');
        }
      };
    }
    updateLobby();

    // Register offline Service Worker & native PWA install button
    let deferredInstall=null;
    const installBtn=$('btnInstallPwa');
    const isStandalone=Boolean((typeof matchMedia==='function'&&matchMedia('(display-mode: standalone)').matches)||(typeof navigator!=='undefined'&&navigator.standalone));
    const isIos=typeof navigator!=='undefined'&&/iPad|iPhone|iPod/.test(navigator.userAgent||'');
    try{
      if(typeof location!=='undefined'&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')){
        if(document.querySelector('link[rel="manifest"][href="./manifest.webmanifest"]') && typeof navigator!=='undefined' && navigator.serviceWorker){
          navigator.serviceWorker.register('./sw.js').catch(()=>{});
        }
      }
      if(!isStandalone&&installBtn){
        window.addEventListener('beforeinstallprompt',e=>{
          e.preventDefault();deferredInstall=e;installBtn.hidden=false;installBtn.textContent='📲 앱 설치';
        });
        window.addEventListener('appinstalled',()=>{deferredInstall=null;installBtn.hidden=true;toast('홈 화면에 앱이 설치되었습니다!')});
        if(isIos){installBtn.hidden=false;installBtn.textContent='📲 앱 추가';}
        installBtn.onclick=async()=>{
          if(deferredInstall){
            deferredInstall.prompt();
            try{await deferredInstall.userChoice}catch{}
            deferredInstall=null;installBtn.hidden=true;
          }else{
            toast('Safari 하단 공유(↑) 버튼 → "홈 화면에 추가"를 눌러 앱처럼 실행하세요');
          }
        };
      }
    }catch{}
  }

  window.addEventListener('keydown',e=>{
    const k=e.code;
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    if(k==='Escape'){if(!panel.open&&!inLobby){e.preventDefault();show('pause')}else if(panel.open){e.preventDefault();escape()}return}
    if(k==='KeyM'&&!e.repeat){toggleSound();return}
    if(panel.open){
      if(k==='KeyH'&&dialogMode==='help')resume();
      if(dialogMode==='upgrade'&&/^Digit[1234]$/.test(k)&&!e.repeat){
        const choice=panel.querySelectorAll('.choice')[+k.at(-1)-1];
        if(choice instanceof HTMLButtonElement)choice.click();
      }
      return;
    }
    if(inLobby)return;
    if(k==='KeyH'&&!e.repeat){show('help');return}
    if(k==='KeyC'){view.center();return}
    if(k==='KeyZ'||k==='KeyX'){keys.add(k);return}
    if(k==='Equal'||k==='Minus'){view.zoom(k==='Equal'?1.12:.89);return}
    if(k==='Space'&&document.activeElement?.matches('button:focus-visible'))return;
    if(!['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyF','KeyQ','KeyE','KeyR','KeyV','ShiftLeft','ShiftRight','Space'].includes(k))return;
    e.preventDefault();if(e.repeat)return;
    begin();keys.add(k);
    if(k==='KeyV'||k==='ShiftLeft'||k==='ShiftRight'){useUlt();return}
    const action={KeyQ:'q',KeyE:'e',KeyR:'r',Space:'space',KeyF:'fire'}[k];
    if(k==='KeyE'){
      queued.e=true;
      queued.spikeAim=pointer&&(view.pick(pointer,g.enemies)||view.toWorld(pointer.x,pointer.y));
    }else if(action)queued[action]=true;else dest=null;
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  const mouse=e=>({x:e.clientX,y:e.clientY});
  field.addEventListener('wheel',e=>{
    e.preventDefault();view.zoom(Math.exp(-Math.sign(e.deltaY)*.145));
  },{passive:false});
  function orbitStart(e,button){
    e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
    rightId=e.pointerId;drag={...mouse(e),moved:false,button};
  }
  function orbitMove(e){
    if(!drag||rightId!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<4)return;
    drag.moved=true;view.rotate(-dx*.007,dy*.005);drag.x=e.clientX;drag.y=e.clientY;
  }
  $('camera').onpointerdown=e=>orbitStart(e,true);
  $('camera').onpointermove=orbitMove;
  $('camera').onclick=e=>{if(e.detail===0)view.center()};
  field.oncontextmenu=e=>e.preventDefault();
  field.onpointerdown=e=>{
    if(panel.open||inLobby||![0,2].includes(e.button))return;
    if(e.button===2){orbitStart(e,false);return}
    e.preventDefault();field.setPointerCapture(e.pointerId);begin();
    // Two-hand mobile controls: left 48% is floating thumb joystick in BOTH modes!
    if((e.pointerType==='touch'||coarse)&&e.clientX<innerWidth*.48&&moveId===null){
      stick={...mouse(e),dx:0,dy:0};moveId=e.pointerId;
      $('stick').hidden=false;$('stick').style.left=stick.x+'px';$('stick').style.top=stick.y+'px';
      stickKnob.style.transform='none';return;
    }
    pointer=mouse(e);auto=false;
    dest=null;fireId=e.pointerId;queued.fire=true;
  };
  field.onpointermove=e=>{
    if(e.pointerId===rightId){orbitMove(e);return}
    if(e.pointerId===moveId&&stick){
      let dx=e.clientX-stick.x,dy=e.clientY-stick.y,d=Math.hypot(dx,dy);
      stick.dx=d>6?dx:0;stick.dy=d>6?dy:0;
      stickKnob.style.transform='translate('+dx/Math.max(1,d/30)+'px,'+dy/Math.max(1,d/30)+'px)';
    }else if(e.pointerType!=='touch'||fireId===e.pointerId){
      pointer=mouse(e);
    }
  };
  function aimDrag(e){
    if(spikeDrag?.id!==e.pointerId)return;
    spikeDrag.dx=e.clientX-spikeDrag.x;spikeDrag.dy=e.clientY-spikeDrag.y;
  }
  window.addEventListener('pointermove',aimDrag);
  function targetSpike(){
    const {dx,dy}=spikeDrag;
    if(Math.hypot(dx,dy)<8)return nearest(g.p)||g.p;
    return view.dragTarget(g.p,dx,dy);
  }
  function release(e){
    if(spikeDrag?.id===e.pointerId){
      if(e.type==='pointerup'){aimDrag(e);useSkill(2,targetSpike())}
      spikeDrag=null;$('game').classList.remove('aiming');
    }
    if(fireId===e.pointerId){
      fireId=null;
      if(!queued.fire)auto=false;
      if(e.pointerType==='touch'&&!queued.fire)pointer=null;
    }
    if(rightId===e.pointerId){
      if(drag&&!drag.moved&&e.type==='pointerup'){
        if(drag.button)view.center();
        else{begin();dest=view.toWorld(drag.x,drag.y)}
      }
      rightId=null;drag=null;
    }
    if(moveId===e.pointerId){moveId=null;stick=null;$('stick').hidden=true}
  }
  window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);
  function leave(){
    clearInput();releaseWakeLock();
    if(started&&!inLobby&&!panel.open&&g.phase==='play')show('pause');
  }
  window.addEventListener('blur',leave);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)leave();
    else if(started&&!inLobby&&!panel.open)acquireWakeLock();
  });
  window.addEventListener('resize',()=>{
    view.resize();
    if(panel.open)view.draw(g,0,hover,dest);
  });
  function nearest(at){
    let target=null,best=Infinity;
    for(const e of g.enemies){
      const d=Math.hypot(e.x-at.x,(e.y-at.y)/.74);
      if(e.hp>0&&d<best){best=d;target=e}
    }
    return target;
  }
  const down=(a,b)=>Number(keys.has(a)||keys.has(b));
  function step(dt){
    const p=g.p;
    let mx=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),my=down('KeyS','ArrowDown')-down('KeyW','ArrowUp');
    if(stick){mx=stick.dx;my=stick.dy}
    if(mx||my)({mx,my}=view.input(mx,my));
    if(dest&&!mx&&!my){
      if(Math.hypot(dest.x-p.x,dest.y-p.y)<6)dest=null;
      else{mx=dest.x-p.x;my=dest.y-p.y}
    }
    const surv=currentMode==='survivors';
    const autoFireNow=surv&&Boolean(meta.autoAttack);
    const fire=keys.has('KeyF')||fireId!==null||queued.fire||autoFireNow;
    const assisted=keys.has('KeyF')||auto||autoFireNow||(!pointer&&(fire||queued.space));
    const manual=hover||(pointer&&view.toWorld(pointer.x,pointer.y));
    let spikeAim=queued.spikeAim;
    if(queued.e&&!spikeAim){
      const distance=Math.hypot(mx,my/.74);
      spikeAim=distance?{x:p.x+320*mx/distance,y:p.y+320*my/distance}:nearest(p);
    }
    const aim=(!fire&&spikeAim)||(assisted?nearest(p):manual);
    g.step(dt,{...queued,spikeAim,fire,manualBasic:surv&&!autoFireNow,ax:aim?.x??p.x,ay:aim?.y??p.y,mx,my});
    if(fireId===null)auto=false;
    queued={};
    let strongestHit=0;
    for(let e of g.events.splice(0)){
      view.signal(e);
      if(e.type==='toast')toast(e.text);
      if(e.type==='cast'&&e.skill===0)play('bolt',surv?.18:.23,.95+Math.random()*.12);
      if(e.type==='hit'||e.type==='death'){
        const kill=e.type==='death',hard=e.heavy||e.boosted;
        if(!surv)stopTime=Math.max(stopTime,kill?.068:hard?.045:.019);
        else if(kill&&(e.target==='boss'||hard))stopTime=Math.max(stopTime,e.target==='boss'?.085:.024);
        strongestHit=Math.max(strongestHit,kill?3:hard?2:1);
      }
      if(e.type==='dash'){play('rush',.5);if(surv)vibrate(12)}
      if(e.type==='swing')play('rush',.2,.57);
      if(e.type==='lightning')play('shatter',.24,e.evolved?1.45:1.25);
      if(e.type==='nova'||e.type==='spikes')play('shatter',.35,e.type==='nova'?1.12:.76);
      if(e.type==='ult'){play('ult',.65,1.0);vibrate([25,35,55])}
      if(e.type==='timestop'){play('timestop',.75,1.0);vibrate([30,40,30,60])}
      if(e.type==='loot'){play('loot',.42,1.15);vibrate([18,22,26])}
      if(e.type==='gem'&&g.time-lastGemSfx>.08){play('bolt',.08,1.55+e.tier*.22);lastGemSfx=g.time}
      if(e.type==='levelup'){play('shatter',.3,1.5);vibrate([16,24,20])}
      if(e.type==='chest'){play('shatter',.36,1.3);vibrate([22,28,22,28,42])}
      if(e.type==='damage'&&e.target==='player'){play('strike',.85,.63);stopTime=Math.max(stopTime,surv?.035:.058);vibrate(24)}
    }
    if(strongestHit&&(g.time-lastHit>(surv?.09:.076)||(!surv&&strongestHit===3))){
      play(strongestHit>1?'crush':'strike',[0,surv?.48:.78,surv?.28:.34,surv?.38:.51][strongestHit],.91+Math.random()*.19);
      lastHit=g.time;
    }
  }
  let tick=0;
  function frame(){
    const now=performance.now();
    if(document.hidden||now-last<6)return;
    const elapsed=Math.min(.25,(now-last)/1000);last=now;
    if(inLobby){
      if(noticeTime>0&&(noticeTime-=elapsed)<=0)$('notice').style.opacity='0';
      view.draw(g,elapsed,null,null,null);
      if(now-tick>250){updateHeroStatus();tick=now}
      return;
    }
    if(!panel.open){
      view.rotate((Number(keys.has('KeyX'))-Number(keys.has('KeyZ')))*elapsed*1.88);
      hover=pointer?view.pick(pointer,g.enemies):null;
      const freeze=Math.min(elapsed,stopTime);
      stopTime-=freeze;
      let animationTime=elapsed-freeze;
      if(started){
        let remaining=animationTime;
        while(remaining>1e-6&&g.phase==='play'){
          const dt=Math.min(1/60,remaining);step(dt);remaining-=dt;
          if(stopTime>0){const skip=Math.min(stopTime,remaining);remaining-=skip;animationTime-=skip;stopTime-=skip}
        }
      }
      if(noticeTime>0&&(noticeTime-=elapsed)<=0)$('notice').style.opacity='0';
      view.draw(g,animationTime,hover,dest,spikeDrag?g.spikeCenter(targetSpike()):null);
      if(now-tick>50||g.phase!=='play'){
        updateHud();
        if(soundEngine){
          const intense=g.enemies.some(e=>isBossEnemy(e)||e.elite);
          soundEngine.setIntensity(intense?2:1);
        }
        tick=now;
      }
      if(g.phase!=='play')show(g.phase);
    }
  }
  function animate(){frame();requestAnimationFrame(animate)}
  setInterval(()=>{if(!panel.open&&performance.now()-last>45)frame()},32);
  if(typeof window!=='undefined'){
    window.__FROSTFALL__={
      getGame:()=>g,
      getMeta:()=>meta,
      stats:()=>view.stats?view.stats():null,
      audioState:()=>soundEngine?soundEngine.getState():null,
      startMode,
      openShop:()=>show('shop'),
      openGear:()=>show('gear'),
      openCodex:()=>show('codex'),
      openSettings:()=>show('settings'),
      setHeroQuality,
      setPaladinQuality:setHeroQuality,
      triggerUlt:()=>useUlt(),
      returnToLobby,
      saveMeta,
      selectRealm:id=>{
        if(createGame.REALMS[id]){
          meta.selectedRealm=id;saveMeta();
          g=lobbyGame();view.reset();view.setShowcase?.(true);describeSelection();ambience();
        }
      },
      selectClass:id=>{
        if(createGame.CLASSES[id]&&(meta.unlocked||[]).includes(id)){
          meta.selectedClass=id;saveMeta();
          g=lobbyGame();
          view.reset();view.setShowcase?.(true);renderClassGrid();
        }
      }
    };
  }
  $('loading').hidden=true;updateHud();requestAnimationFrame(animate);
}
start().catch(err=>{document.getElementById('loading').textContent='게임을 불러오지 못했습니다. 브라우저에서 파일을 다시 열어 주세요.';console.error(err)});
