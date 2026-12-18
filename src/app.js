const $=id=>document.getElementById(id),TAU=2*Math.PI;
function clamp(x,min,max){return Math.max(min,Math.min(max,x))}
function ease(a,b,t){const v=clamp((t-a)/(b-a),0,1);return v*v*(3-2*v)}
const params=new URLSearchParams(location.search),scene=$('scene'),letter=$('letter'),nav=document.querySelector('nav'),hint=document.querySelector('footer');
const reduced=window.matchMedia('(prefers-reduced-motion:reduce)').matches;
let W,H,dpr,mobile,cx,cy,size,rotation=0,velocity=0,zoom=1,targetZoom=1,spread=0,loose=false,time=0,intro=reduced?9:0;
const defaults={name:'张欣宜',lines:['愿所有美好如期而至，','愿你的生活永远闪闪发光。','圣诞快乐，岁岁欢愉。']};
let card=defaults;
let heartAngle=0,morphRate=0,safeHeight=1,safeTop=0,pressTimer=0,blowing=false;
const morphSeconds=1.87;
function advanceMotion(dt){
  advanceMorph(dt);
  // The stars start drifting as the branches open, and are at full speed before arrival.
  orbit+=dt*(reduced?.25:1)*(1-ease(.07,.83,spread));
  if(spread>0)breeze.advance(dt,.3+.7*ease(.1,.68,spread))
}
function advanceMorph(dt){
  const direction=loose?1:-1;
  const speed=direction/(reduced?.35:morphSeconds);
  morphRate+=(speed-morphRate)*(1-Math.exp(-16*dt));
  spread=clamp(spread+morphRate*dt,0,1);
  if(spread===0||spread===1)morphRate=0;
}
const dedication=$('dedication');
function syncCaption(){
  dedication.style.opacity=ease(.72,1,spread)*(1-ease(1.02,1.15,zoom));
}
const fromURL=new URLSearchParams(location.hash.slice(1));
function parseCard(name,words){
  const lines=words.trim().split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
  if(!lines.length||lines.length>4||lines.some(l=>Array.from(l).length>16)||name.length>10)return null;
  return {name:name.trim(),lines}
}
if(fromURL.has('m'))card=parseCard(fromURL.get('to')||'',fromURL.get('m'))||defaults;
function showLetter(delay){
  dedication.textContent=(card.name?card.name+'，':'')+'圣诞快乐';
  letter.classList.remove('start');letter.textContent='';

  if(card.name){
    const first=document.createElement('p');first.id='to';
    first.textContent='祝'+card.name+'圣诞快乐，';letter.appendChild(first)
  }
  for(const line of card.lines){const p=document.createElement('p');p.textContent=line;letter.appendChild(p)}
  Array.from(letter.children).forEach((el,i)=>el.style.animationDelay=(delay+i*.385)+'s');
  void letter.offsetWidth;letter.classList.add('start');
}
function place(el,x,y,fs){
  el.style.left=x+'px';el.style.top=y+'px';if(fs)el.style.fontSize=fs+'px'
}
function layout(){
  W=scene.clientWidth;H=scene.clientHeight;if(!W||!H)return;

  mobile=W/H<.94;dpr=window.devicePixelRatio||1;
  const css=getComputedStyle(document.body),top=parseFloat(css.paddingTop)||0;
  const h=H-top-(parseFloat(css.paddingBottom)||0);
  safeHeight=h;safeTop=top;
  const right=mobile?W*.50:W*.738;
  const fs=mobile?Math.min(W*.138,h*.074):Math.min(W*.072,h*.126);
  place($('title'),right,top+h*(mobile?.078:.237),fs);
  const col=W*(mobile?.925:.462);
  place(letter,right,top+h*(mobile?.792:.527),Math.min(W*(mobile?.056:.029),h*(mobile?.025:.039),mobile?29:51));
  const fit=Math.min(1,col/Math.max(1,letter.offsetWidth),h*(mobile?.175:.34)/Math.max(1,letter.offsetHeight));
  if(fit<1)letter.style.fontSize=parseFloat(letter.style.fontSize)*fit+'px';
  const controlsY=mobile?top+h-Math.max(44,h*.076):top+h*.793;
  place(nav,right,controlsY);
  nav.style.transform='translate(-50%,-50%) scale('+Math.min(1,mobile?W/300:W/670,h/(mobile?655:435))+')';
  place(hint,mobile?W*.5:right,top+h-Math.max(12,h*(mobile?.021:.118)));
  hint.style.transform='translate(-50%,-50%) scale('+Math.min(1,mobile?W/352:W/790,h/465)+')';
  cx=W*(mobile?.50:.294);
  size=mobile?Math.min(W*.926,h*.384):Math.min(W*.49,h*.668);
  cy=top+h*(mobile?.394:.492)-size*.50;
  place(dedication,mobile?cx:W*.258,top+h*(mobile?.674:.955),Math.min(W*(mobile?.067:.032),h*(mobile?.028:.038)));
  dedication.style.fontSize=parseFloat(dedication.style.fontSize)*Math.min(1,W*(mobile?.9:.48)/dedication.offsetWidth)+'px';
  resolution()
}
let lastInteraction=performance.now(),controlsHidden=false,lastInput='touch';
function wake(e){
  if(e)lastInput=e.type==='keydown'?'keyboard':'touch';
  lastInteraction=performance.now();
  if(controlsHidden){scene.classList.remove('idle');controlsHidden=false}
}
function setIntro(){
  $('skip').hidden=intro>=7.65;scene.classList.toggle('intro',intro<7.65)
}
function skipIntro(){
  if(intro>=7.65)return;
  intro=9;letter.classList.remove('start');setIntro();wake()
}
$('skip').onclick=skipIntro;
for(const event of ['pointerdown','touchstart','wheel','keydown','pointermove'])window.addEventListener(event,wake,{passive:true});
let animation=0,previous=0,avg=0,samples=0,lastAdjust=0;
const maxQuality=()=>use2d?(weak?.53:.86):weak?.32:innerWidth<780?.69:1;
function frame(now){
  if(document.hidden)return;
  if(layoutPending){layoutPending=false;layout()}
  if(previous&&now-previous<(use2d||quality<.35?29:14)){animation=requestAnimationFrame(frame);return}
  const delta=previous?now-previous:16,dt=Math.min(.1,delta*.001);previous=now;
  time+=dt;
  if(intro<8){intro+=Math.min(.18,delta/1000);if(intro>=7.65&&!$('skip').hidden)setIntro()}
  if(!active.size){
    if(loose&&spread===1){heartAngle+=dt*velocity;heartAngle*=Math.exp(-1.29*dt)}
    if(spread<.72)rotation+=dt*((reduced?0:.091)+velocity)*(1-ease(.0,.72,spread));
    velocity*=Math.exp(-4*dt)
  }
  zoom+=(targetZoom-zoom)*(1-Math.exp(-14*dt));
  advanceMotion(dt);
  syncCaption();
  if(!controlsHidden&&now-lastInteraction>11500&&intro>=7.65&&overlay.hidden&&!active.size){
    if(document.activeElement.closest('nav')&&lastInput!=='keyboard')document.activeElement.blur();
    controlsHidden=true;scene.classList.add('idle')
  }
  letter.style.opacity=mobile?1-ease(1.02,1.15,zoom):1;
  $('title').style.opacity=mobile?1-ease(1.08,1.24,zoom):1;
  draw();
  if(delta<440){avg+=delta;samples++}
  if(samples>=26||avg>1350){
    const mean=avg/samples;let q=quality;
    if(mean>43||(!use2d&&quality>.42&&mean>34))q=Math.max(use2d?.21:.095,quality*(mean>66?.53:.79));
    else if(mean<21&&time-lastAdjust>5&&!use2d)q=Math.min(maxQuality(),quality+.07);
    if(q!==quality&&(spread===0||spread===1)){quality=q;resolution();lastAdjust=time}
    $('lights').dataset.fps=Math.round(1000/mean);
    avg=samples=0;
  }
  animation=requestAnimationFrame(frame)
}
const active=new Map();let lastTap=null,gesture=null;
function distance(){
  const p=Array.from(active.values());return Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)
}
function stopWind(){
  clearTimeout(pressTimer);blowing=false;breeze.release()
}
function pushWind(x,y,dx){
  const box=heartBox(),unit=1504/(box.D*zoom);
  breeze.blow((x-box.x)*unit,(y-box.y)*unit,dx)
}
function down(id,x,y){
  stopWind();
  active.set(id,{x,y});
  if(active.size===1){gesture={x,y,at:performance.now(),moved:false};velocity=0}
  else{gesture.moved=true;gesture.dist=Math.max(1,distance());gesture.z=targetZoom;lastTap=null}
  if(active.size===1&&loose&&spread===1){
    pressTimer=setTimeout(()=>{
      if(active.size===1&&!gesture.moved&&loose&&spread===1){
        blowing=true;gesture.moved=true;lastTap=null;pushWind(x,y,0)
      }
    },360)
  }
}
function move(id,x,y){
  if(!active.has(id))return;
  const old=active.get(id);active.set(id,{x,y});
  if(active.size>1){targetZoom=clamp(gesture.z*distance()/gesture.dist,.58,1.55);return}
  if(blowing){pushWind(x,y,x-old.x);return}
  if(Math.hypot(x-gesture.x,y-gesture.y)>7){gesture.moved=true;clearTimeout(pressTimer)}
  if(spread>0&&spread<1)return;
  if(gesture.moved){
    const angle=(x-old.x)*4.5/size;if(loose)heartAngle+=angle;else rotation+=angle;velocity=clamp(angle*34,-3,3)
  }
}
function toggle(){
  lastTap=null;loose=!loose;velocity=0;targetZoom=1;
  sparks=[];hearts=[];
  stopWind();
  // Retain the correspondence on an interruption. Only rematch at a stable endpoint.
  if((spread===0&&loose)||(spread===1&&!loose)){
    if(spread===0)heartAngle=0;
    breeze.anchor(spread===0);planFlight()
  }
  $('toggleHint').textContent=loose?'双击还原':'双击变爱心';
  skipIntro()
}
function up(id,x,y,cancel){
  if(!active.has(id))return;active.delete(id);stopWind();
  const now=performance.now();
  if(cancel||gesture.moved||now-gesture.at>420||Math.hypot(x-gesture.x,y-gesture.y)>10)return;
  const S=size*zoom,u=(y-cy-size*.5)/S+.5;
  const width=heartWidth()*zoom;
  const {x:hx,y:hy}=heartCenter();
  const box=heartBox(),px=Math.abs(x-hx)/(box.D*zoom),py=(y-box.y)/(box.D*zoom);
  const inHeart=(px<.29&&py>-.355&&py<.24)||(py>=.20&&py<.39&&px<.49);
  const crown=Math.hypot(x-cx,(u-HEART)*S)<Math.max(25,S*.085);
  const treeHit=crown||(u>-.2&&u<1.17&&Math.abs(x-cx)<S*(.16+.4*Math.max(0,u)));
  const hit=(spread>0&&inHeart)||(spread<1&&treeHit);
  if(intro<7.65)skipIntro();
  if(lastTap&&now-lastTap.at<365&&Math.hypot(lastTap.x-x,lastTap.y-y)<42&&lastTap.hit&&hit){
    lastTap=null;toggle();return
  }
  if(!hit){lastTap=null;burst(x,y);return}
  // A double tap should start the morph without firing the single-tap effect.
  const tap=lastTap={x,y,at:now,hit};
  setTimeout(()=>{
    if(tap!==lastTap||active.size||!overlay.hidden)return;
    lastTap=null;
    if(!loose&&crown)burst(cx,cy+.5*(size-S)+HEART*S,true);
    else burst(x,y,loose&&Math.hypot(x-hx,y-hy)<width*.23);
  },365);
}
function isButton(e){return e.target.closest('button')}
if(window.PointerEvent){
  scene.addEventListener('pointerdown',e=>{
    if(isButton(e)||e.button!==0)return;
    down(e.pointerId,e.clientX,e.clientY);
    try{scene.setPointerCapture(e.pointerId)}catch(_){}
  });
  scene.addEventListener('pointermove',e=>move(e.pointerId,e.clientX,e.clientY));
  for(const type of ['pointerup','pointercancel','lostpointercapture'])scene.addEventListener(type,e=>up(e.pointerId,e.clientX,e.clientY,type!=='pointerup'));
}else{
  for(const type of ['touchstart','touchmove','touchend','touchcancel'])scene.addEventListener(type,e=>{
    if(isButton(e))return;e.preventDefault();
    for(const p of Array.from(e.changedTouches))(type==='touchstart'?down:type==='touchmove'?move:up)(p.identifier,p.clientX,p.clientY,type==='touchcancel')
  },{passive:false});
  scene.onmousedown=e=>{if(!isButton(e))down(0,e.clientX,e.clientY)};
  window.onmousemove=e=>move(0,e.clientX,e.clientY);window.onmouseup=e=>up(0,e.clientX,e.clientY);
}
scene.addEventListener('wheel',e=>{e.preventDefault();targetZoom=clamp(targetZoom*Math.exp(-.0012*e.deltaY),.58,1.55)},{passive:false});
scene.addEventListener('gesturestart',e=>e.preventDefault());
$('replay').onclick=()=>{
  intro=0;rotation=velocity=spread=0;targetZoom=zoom=1;loose=false;lastTap=null;sparks=[];
  heartAngle=morphRate=orbit=0;stopWind();breeze.rewind();
  $('toggleHint').textContent='双击变爱心';hearts=[];setIntro();wake();showLetter(5.76);layout()
};
let toastTimer;
function toast(text){
  clearTimeout(toastTimer);$('toast').textContent=text;$('toast').hidden=false;
  toastTimer=setTimeout(()=>$('toast').hidden=true,2400)
}
const overlay=$('overlay'),form=overlay.querySelector('form'),online=/^https?:$/.test(location.protocol);
function fields(c){
  $('name').value=c.name;$('words').value=c.lines.join('\n');$('manual').hidden=true;
}
$('write').onclick=()=>{
  skipIntro();zoom=targetZoom=1;fields(card);overlay.hidden=false;$('copy').hidden=!online;
  $('note').textContent=online?'专属链接含姓名和祝福，拿到链接的人都能读到。请勿填写隐私信息。':'本地预览会将祝福保存在当前地址中。部署网页后，可在这里复制专属链接。';
  $('close').focus()
};
function closeForm(){overlay.hidden=true;wake();$('write').focus();setTimeout(layout,200)}
$('close').onclick=closeForm;
overlay.onclick=e=>{if(e.target===overlay)closeForm()};
$('reset').onclick=()=>fields(defaults);
form.oninput=()=>{$('manual').hidden=true};
function saveCard(){
  const next=parseCard($('name').value,$('words').value);
  if(!next){toast('请写 1 至 4 行祝福，每行最多 16 个字');return false}
  card=next;const hash=new URLSearchParams({to:card.name,m:card.lines.join('\n')});
  const url=location.href.split('#')[0]+'#'+hash.toString();
  try{history.replaceState(null,'',url)}catch(_){location.hash=hash.toString()}
  showLetter(.1);layout();return url;
}
form.onsubmit=e=>{e.preventDefault();if(saveCard())closeForm()};
$('copy').onclick=async()=>{
  const url=saveCard();if(!url)return;
  try{await navigator.clipboard.writeText(url)}
  catch(_){
    const input=$('manual');input.hidden=false;input.value=url;input.select();input.setSelectionRange(0,url.length);
    let ok=false;try{ok=document.execCommand('copy')}catch(_){}
    if(!ok){$('note').textContent='请长按下方的链接，选择复制。';return}
    input.hidden=true;
  }
  closeForm();toast('已复制专属链接')
};
document.addEventListener('keydown',e=>{
  if(!overlay.hidden){if(e.key==='Escape')closeForm();return}
  if(e.target.closest('button'))return;
  if(e.key==='Escape')skipIntro();
  if(e.key===' '){toggle();e.preventDefault()}
  if((spread===0||spread===1)&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){const angle=e.key==='ArrowLeft'?-.26:.26;if(loose)heartAngle+=angle;else rotation+=angle}
  if(e.key==='+'||e.key==='-')targetZoom=clamp(targetZoom+(e.key==='+'?.1:-.1),.58,1.55)
});
// A quiet music-box arrangement of Silent Night, synthesized only on user input.
let audio,playing=false,timer,index=0,nextNote=0,master;
const beats=[];
function musicPulse(){
  if(!playing||reduced)return 0;
  if(recording)return .5+.5*cos(recording.currentTime*TAU/1.53);
  while(beats.length>1&&beats[1]<=audio.currentTime)beats.shift();
  return beats.length&&audio.currentTime>=beats[0]?Math.exp(-4*(audio.currentTime-beats[0])):0
}
const melody=[[67,1.5],[69,.5],[67,1],[64,3],[67,1.5],[69,.5],[67,1],[64,3],[74,2],[74,1],[71,3],[72,2],[72,1],[67,3],[69,2],[69,1],[72,1.5],[71,.5],[69,1],[67,1.5],[69,.5],[67,1],[64,3],[69,2],[69,1],[72,1.5],[71,.5],[69,1],[67,1.5],[69,.5],[67,1],[64,3],[74,2],[74,1],[77,1.5],[74,.5],[71,1],[72,3],[76,3],[72,1],[67,1],[64,1],[67,1.5],[65,.5],[62,1],[60,5]];
// PCM fallback for engines with HTML audio but no Web Audio context.
let recording;
function musicBox(){
  const rate=16000,n=Math.ceil(melody.reduce((sum,p)=>sum+p[1]*.51,0)*rate);
  const bytes=new ArrayBuffer(44+n*2),head=new DataView(bytes),pcm=new Int16Array(bytes,44);
  function label(i,s){for(const ch of s)head.setUint8(i++,ch.charCodeAt(0))}
  function u32(i,v){head.setUint32(i,v,true)}
  label(0,'RIFF');u32(4,36+n*2);label(8,'WAVEfmt ');u32(16,16);
  u32(20,65537);u32(24,rate);u32(28,rate*2);u32(32,1048578);label(36,'data');u32(40,n*2);
  let at=0;
  for(const [note,d] of melody){
    const w=TAU*440*2**((note-69)/12)/rate;
    for(let i=0;i<rate*2.45&&at+i<n;i++){
      const t=i/rate,f=i*w;
      pcm[at+i]+=Math.min(1,t*48)*Math.exp(-3*t)*(4200*sin(f)+830*sin(f*2.004)+1600*sin(f*.5));
    }
    at+=Math.round(d*.51*rate)
  }
  const song=new Audio(URL.createObjectURL(new Blob([bytes],{type:'audio/wav'})));
  song.loop=true;song.setAttribute('playsinline','');return song;
}
function schedule(){
  if(!playing||document.hidden)return;
  nextNote=Math.max(nextNote,audio.currentTime+.02);
  while(nextNote<audio.currentTime+.8){
    const [n,d]=melody[index];beats.push(nextNote);
    for(const [octave,volume] of [[1,.115],[2.004,.022],[.5,.054]]){
      const osc=audio.createOscillator(),gain=audio.createGain();
      osc.frequency.value=440*2**((n-69)/12)*octave;osc.connect(gain);gain.connect(master);
      gain.gain.setValueAtTime(.0001,nextNote);gain.gain.exponentialRampToValueAtTime(volume,nextNote+.023);
      gain.gain.exponentialRampToValueAtTime(.0001,nextNote+2.6);osc.start(nextNote);osc.stop(nextNote+2.65)
    }
    nextNote+=d*.51;index=(index+1)%melody.length;
  }
  timer=setTimeout(schedule,320)
}
function musicState(v){
  playing=v;clearTimeout(timer);$('music').setAttribute('aria-pressed',String(v));
  $('music').title=v?'暂停音乐':'播放音乐';$('music').setAttribute('aria-label',$('music').title);
  if(v&&!recording)schedule();
}
$('music').onclick=async()=>{
  try{
    if(!window.AudioContext&&!window.webkitAudioContext){
      if(!recording)recording=musicBox();
      if(playing){recording.pause();musicState(false);return}
      await recording.play();musicState(true);return
    }
    if(!audio){audio=new (window.AudioContext||window.webkitAudioContext)();master=audio.createGain();master.connect(audio.destination)}
    if(playing){musicState(false);await audio.suspend();return}
    await audio.resume();if(audio.state!=='running')throw Error();musicState(true)
  }catch(e){musicState(false);toast(e.name==='NotSupportedError'?'当前浏览器不支持此音频，动画可以继续观看':'当前浏览器未开启声音，可再次点按音符')}
};
document.addEventListener('visibilitychange',()=>{
  stopWind();lastTap=null;
  cancelAnimationFrame(animation);active.clear();previous=0;clearTimeout(timer);
  if(document.hidden){if(playing){if(recording)recording.pause();else audio.suspend().catch(()=>{})}}
  else{
    if(playing&&recording)recording.play().catch(()=>musicState(false));
    else if(playing)audio.resume().then(()=>musicState(audio.state==='running')).catch(()=>musicState(false));
    animation=requestAnimationFrame(frame);
  }
});
let layoutPending=false;
// Reflow once before the very next render, including during a gesture or a slow software frame.
function resized(){layoutPending=true}
window.addEventListener('resize',resized);
window.addEventListener('orientationchange',resized);
if(window.ResizeObserver)new ResizeObserver(resized).observe(scene);
showLetter(reduced?0:5.76);initRenderer();layout();setIntro();if(document.fonts)document.fonts.ready.then(layout);
animation=requestAnimationFrame(frame);
