const $=id=>document.getElementById(id),TAU=2*Math.PI;
function clamp(x,min,max){return Math.max(min,Math.min(max,x))}
function ease(a,b,t){const v=clamp((t-a)/(b-a),0,1);return v*v*(3-2*v)}
const params=new URLSearchParams(location.search),scene=$('scene'),letter=$('letter'),nav=document.querySelector('nav'),hint=document.querySelector('footer');
const reduced=window.matchMedia('(prefers-reduced-motion:reduce)').matches;
let W,H,dpr,mobile,cx,cy,size,base,rotation=0,velocity=0,zoom=1,targetZoom=1,spread=0,loose=false,time=0,intro=reduced?3:0;
const defaults={name:'亲爱的你',lines:['愿所有美好如期而至，','愿你的生活永远闪闪发光。','圣诞快乐，岁岁欢愉。']};
let card=defaults;
const fromURL=new URLSearchParams(location.hash.slice(1));
function parseCard(name,words){
  const lines=words.trim().split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
  if(!lines.length||lines.length>4||lines.some(l=>Array.from(l).length>16)||name.length>10)return null;
  return {name:name.trim()||defaults.name,lines}
}
if(fromURL.has('m'))card=parseCard(fromURL.get('to')||'',fromURL.get('m'))||defaults;
function showLetter(delay){
  letter.classList.remove('start');letter.textContent='';
  const to=document.createElement('div');to.id='to';
  const leaf='<svg viewBox="0 0 72 22" fill="currentColor"><path d="M0 11Q40 10 65 12Q47 6 45 1Q54 1 62 10L69 11L62 13Q55 21 46 21Q52 13 60 12Q32 13 0 11M25 11Q17 10 15 5Q22 5 25 11M38 11Q33 17 27 17Q30 12 38 11"/></svg>';
  to.innerHTML=leaf+'<i>To</i><span></span>'+leaf;to.querySelector('span').textContent=card.name;letter.appendChild(to);
  for(const line of card.lines){const p=document.createElement('p');p.textContent=line;letter.appendChild(p)}
  Array.from(letter.children).forEach((el,i)=>el.style.animationDelay=(delay+i*.48)+'s');
  void letter.offsetWidth;letter.classList.add('start');
}
function place(el,x,y,fs){
  el.style.left=x+'px';el.style.top=y+'px';if(fs)el.style.fontSize=fs+'px'
}
function layout(){
  W=scene.clientWidth;H=scene.clientHeight;if(!W||!H)return;
  mobile=W/H<.89;dpr=window.devicePixelRatio||1;
  const title=$('title'),cv=$('gifts');
  const safe=parseFloat(getComputedStyle(document.body).paddingBottom)||0;
  const h=H-safe;
  const fs=mobile?Math.min(W*.134,h*.075):Math.min(W*.085,h*.131);
  place(title,W*.5,h*(mobile?.081:.114),fs);
  const long=Math.max(...card.lines.map(l=>Array.from(l).length),12);
  const col=mobile?W*.89:W*.415;
  place(letter,W*(mobile?.50:.717),h*(mobile?.745:.494),Math.min(col/(long*1.12),h*(mobile?.0245:.037),mobile?25:44));
  // Fit custom Latin text and system fallback glyphs too.
  const maxH=mobile?h*.182:h*.348;
  const fit=Math.min(1,col/Math.max(1,letter.offsetWidth),maxH/Math.max(1,letter.offsetHeight));
  if(fit<1)letter.style.fontSize=parseFloat(letter.style.fontSize)*fit+'px';
  const controlsY=mobile?h- Math.max(50,h*.078):h*.72;
  place(nav,W*(mobile?.5:.717),controlsY);
  nav.style.transform='translate(-50%,-50%) scale('+Math.min(1,mobile?W/300:W/660,h/(mobile?645:435))+')';
  place(hint,W*.5,h-Math.max(15,h*(mobile?.023:.046)));
  hint.style.transform='translate(-50%,-50%) scale('+Math.min(1,W/345,h/470)+')';
  cx=W*(mobile?.5:.31);
  size=mobile?Math.min(W*.86,h*.395):Math.min(W*.442,h*.575);
  cy=h*(mobile?.405:.54)-size*.50;base=cy+size;
  const gw=size*.39;
  cv.width=Math.round(gw*Math.min(dpr,2));cv.height=Math.round(cv.width*180/320);
  cv.style.width=gw+'px';cv.style.height=gw*180/320+'px';
  place(cv,cx-gw*.5,base-size*.116);
  resolution();scenery();presents(intro);moveGifts();
}
function moveGifts(){
  $('gifts').style.transform='translateY('+(size*.49*(zoom-1))+'px) scale('+zoom+')';
  $('gifts').style.opacity=1-ease(0,1,spread)*.74;
  letter.style.opacity=mobile?1-ease(1.03,1.15,zoom):1;
  $('title').style.opacity=1-ease(mobile?1.08:1.12,mobile?1.22:1.32,zoom);
}
let animation=0,previous=0,avg=0,samples=0,lastAdjust=0;
function frame(now){
  if(document.hidden)return;
  if(previous&&now-previous<(use2d||quality<.54?30:14)){animation=requestAnimationFrame(frame);return}
  const delta=previous?now-previous:16,dt=Math.min(.075,delta*.001);previous=now;
  time+=dt;intro+=dt;
  if(!active.size){rotation+=dt*((reduced?0:.13)+velocity);velocity*=Math.exp(-4*dt)}
  zoom+=(targetZoom-zoom)*(1-Math.exp(-14*dt));
  spread=clamp(spread+(loose?1:-1)*dt*.88,0,1);
  if(intro<1.32)presents(intro);
  moveGifts();
  const count=draw();
  if(delta<240){avg+=delta;samples++}
  if(samples>=40){
    const mean=avg/samples;let q=quality;
    if(mean>41 || (!use2d && quality>.56 && mean>34))q=Math.max(.23,quality*.74);
    else if(mean<21&&time-lastAdjust>6&&!weak&&!use2d)q=Math.min(1,quality+.08);
    if(q!==quality){quality=q;resolution();lastAdjust=time;draw()}
    $('lights').dataset.particles=count;$('lights').dataset.fps=Math.round(1000/mean);
    avg=samples=0;
  }
  animation=requestAnimationFrame(frame)
}
const active=new Map();let lastTap=null,gesture=null;
function distance(){
  const p=Array.from(active.values());return Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)
}
function down(id,x,y){
  active.set(id,{x,y});
  if(active.size===1){gesture={x,y,at:performance.now(),moved:false};velocity=0}
  else{gesture.moved=true;gesture.dist=Math.max(1,distance());gesture.z=targetZoom;lastTap=null}
}
function move(id,x,y){
  if(!active.has(id))return;
  const old=active.get(id);active.set(id,{x,y});
  if(active.size>1){targetZoom=clamp(gesture.z*distance()/gesture.dist,.58,1.55);return}
  if(Math.hypot(x-gesture.x,y-gesture.y)>7)gesture.moved=true;
  if(gesture.moved){
    const angle=(x-old.x)*4.5/size;rotation+=angle;velocity=clamp(angle*34,-3,3)
  }
}
function toggle(){
  loose=!loose;$('toggleHint').textContent=loose?'双击聚合':'双击散开';
  if(intro<2.3){intro=2.4;presents(intro)}
}
function up(id,x,y,cancel){
  if(!active.has(id))return;active.delete(id);
  const now=performance.now();
  if(cancel||gesture.moved||now-gesture.at>420||Math.hypot(x-gesture.x,y-gesture.y)>10)return;
  const S=size*zoom,u=(y-cy-size*.5)/S+.5;
  const hit=loose||(u>-.2&&u<1.17&&Math.abs(x-cx)<S*(.16+.4*Math.max(0,u)));
  if(lastTap&&now-lastTap.at<345&&Math.hypot(lastTap.x-x,lastTap.y-y)<42&&lastTap.hit&&hit){
    lastTap=null;toggle()
  }else{lastTap={x,y,at:now,hit};burst(x,y)}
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
  $('toggleHint').textContent='双击散开';showLetter(1.55);layout()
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
  fields(card);overlay.hidden=false;$('copy').hidden=!online;
  $('note').textContent=online?'专属链接含姓名和祝福，拿到链接的人都能读到。请勿填写隐私信息。':'本地预览会将祝福保存在当前地址中。部署网页后，可在这里复制专属链接。';
  $('close').focus()
};
function closeForm(){overlay.hidden=true;$('write').focus();setTimeout(layout,200)}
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
  if(e.key===' '){toggle();e.preventDefault()}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')rotation+=e.key==='ArrowLeft'?-.26:.26;
  if(e.key==='+'||e.key==='-')targetZoom=clamp(targetZoom+(e.key==='+'?.1:-.1),.58,1.55)
});
// A quiet music-box arrangement of Silent Night, synthesized only on user input.
let audio,playing=false,timer,index=0,nextNote=0,master;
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
    const [n,d]=melody[index];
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
  cancelAnimationFrame(animation);active.clear();previous=0;clearTimeout(timer);
  if(document.hidden){if(playing){if(recording)recording.pause();else audio.suspend().catch(()=>{})}}
  else{
    if(playing&&recording)recording.play().catch(()=>musicState(false));
    else if(playing)audio.resume().then(()=>musicState(audio.state==='running')).catch(()=>musicState(false));
    animation=requestAnimationFrame(frame);
  }
});
let resizeTimer;
function resized(){clearTimeout(resizeTimer);resizeTimer=setTimeout(layout,60)}
window.addEventListener('resize',resized);
window.addEventListener('orientationchange',resized);
if(window.ResizeObserver)new ResizeObserver(resized).observe(scene);
showLetter(1.55);initRenderer();layout();if(document.fonts)document.fonts.ready.then(layout);
animation=requestAnimationFrame(frame);
