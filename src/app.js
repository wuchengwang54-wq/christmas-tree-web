const defaults={name:'',lines:['想你了，张洪彪小哥哥']};
let card=defaults;
const fromURL=new URLSearchParams(location.hash.slice(1));
function parseCard(name,words){
  const lines=words.trim().split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
  if(!lines.length||lines.length>4||lines.some(l=>Array.from(l).length>16)||name.length>10)return null;
  return {name:name.trim(),lines}
}
if(fromURL.has('m'))card=parseCard(fromURL.get('to')||'',fromURL.get('m'))||defaults;
let letterAt=0;
function showLetter(){
  letterAt=time;
  letter.textContent='';
  let n=0;
  const lines=card.name?[card.name,...card.lines]:card.lines;
  for(const line of lines){
    const p=document.createElement('p');if(!n&&card.name)p.id='to';
    for(const ch of line){
      const span=document.createElement('span');span.textContent=ch;
      if(n>=4&&line===defaults.lines[0])span.className='gold';
      span.revealAt=n++*Math.min(.142,2.88/lines.join('').length);span.style.opacity=0;p.appendChild(span)
    }
    letter.appendChild(p)
  }
  letter.glyphs=letter.querySelectorAll('span')
}
function displayCard(intro,moving,t){
  const zoomFade=1-ease(mobile?1.08:1.14,mobile?1.28:1.45,zoom);
  const veil=moving?ease(0,1.75,t)*(1-ease(4.15,6.42,t)):0;
  nav.style.opacity=intro?.42*ease(.18,.74,t)*(1-ease(8.45,9.22,t)):
    (reduced?1:ease(END,END+.63,time))*(1-.45*veil);
  hint.style.opacity=intro?0:(reduced?1:ease(END+.33,END+1.2,time))*(1-.92*veil);
  letter.style.opacity=zoomFade*(intro?0:moving?1-ease(0,.5,t):1);
  const age=time-letterAt;
  if(!intro)for(const span of letter.glyphs){
    if(span.style.opacity==='1')continue;
    const p=reduced?1:ease(span.revealAt,span.revealAt+.87,age);
    span.style.opacity=p;span.style.transform='translateY('+.31*(1-p)+'em)'
  }
  $('flourish').style.opacity=+letter.style.opacity*(reduced?1:ease(.66,2,age));
  const title=$('title'),write=intro?ease(8.45,END,t):1;
  title.style.opacity=zoomFade*ease(0,.27,write)*(1-.94*veil);
  const edge=write*122-20;
  title.style.maskImage=write<1?'linear-gradient(90deg,#000 '+edge+'%,transparent '+(edge+20)+'%)':'none'
}
function place(el,x,y,fs){
  el.style.left=x+'px';el.style.top=y+'px';if(fs)el.style.fontSize=fs+'px'
}
let W,H,dpr,mobile,cx,mid,size,S,viewH,homeX,homeY;
function layout(){
  W=scene.clientWidth;H=scene.clientHeight;if(!W||!H)return;
  dpr=window.devicePixelRatio||1;mobile=W/H<.98;
  const h=H-(parseFloat(getComputedStyle(document.body).paddingBottom)||0);
  viewH=h;
  homeX=W*(mobile?.5:.302);homeY=h*(mobile?.335:.509);
  size=mobile?Math.min(W*.846,h*.427):Math.min(W*.492,h*.654);
  camera(elapsed);
  const col=W*(mobile?.5:.739),title=$('title');
  const multi=card.lines.length+(card.name?1:0)>1;
  place(title,col,h*(mobile?.626:multi?.285:.336),Math.min(W*(mobile?.123:.061),h*(mobile?.065:.115)));
  const width=W*(mobile?.88:.41),maxH=h*(mobile?.118:.246);
  place(letter,col,h*(mobile?(multi?.769:.741):multi?.504:.495),Math.min(W*(mobile?.071:.031),h*(mobile?.042:.053)));
  const titleWidth=title.getBoundingClientRect().width;
  const available=W*(mobile?.875:.478);
  if(titleWidth>available)title.style.fontSize=parseFloat(title.style.fontSize)*available/titleWidth+'px';
  const fit=Math.min(1,width/Math.max(1,letter.offsetWidth),maxH/Math.max(1,letter.offsetHeight));
  if(fit<1)letter.style.fontSize=parseFloat(letter.style.fontSize)*fit+'px';
  const tail=$('flourish');tail.style.display=multi?'none':'';
  place(tail,col,h*(mobile?.797:.572));tail.style.width=Math.min(W*(mobile?.34:.156),h*.26)+'px';
  place(nav,col,h*(mobile?.87:multi?.718:.684));
  nav.style.transform='translate(-50%,-50%) scale('+Math.min(1,W/(mobile?280:610),h/(mobile?600:425))+')';
  place(hint,W*.5,h-(mobile?Math.max(18,.043*h):Math.max(16,.048*h)));
  hint.style.transform='translate(-50%,-50%) scale('+Math.min(1,W/294,h/425)+')';
  resolution()
}
let animation=0,previous=0,avg=0,samples=0,ready=false,initialBudget=0;
function frame(now){
  if(document.hidden)return;
  const delta=previous?now-previous:16;
  if((reduced&&idle()&&delta<65)||delta<10){animation=requestAnimationFrame(frame);return}
  previous=now;
  advance(Math.min(.085,delta*.001));
  if(delta<230&&!reduced){avg+=delta;samples++}
  if(samples>=48){
    const mean=avg/samples;
    $('lights').dataset.fps=Math.round(1000/mean);
    // Resolve the budget before particles become visible, then keep IDs stable
    // across all morphs. During play only adjust ambient density and resolution.
    if(mode==='intro'&&elapsed<5.9&&mean>31&&count>initialBudget*.79){
      seedParticles(Math.round(initialBudget*.68))
    }
    const q=mean>38?Math.max(.46,quality*.8):mean<20?Math.min(1,quality+.08):quality;
    if(q!==quality){quality=q;resolution()}
    avg=samples=0
  }
  render();animation=requestAnimationFrame(frame)
}
const active=new Map();let lastTap=null,gesture=null;
function distance(){
  const p=Array.from(active.values());return Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)
}
function down(id,x,y){
  active.set(id,{x,y});
  if(active.size===1){gesture={x,y,at:performance.now(),moved:false};if(idle())velocity=0}
  else{gesture.moved=gesture.pinched=true;gesture.dist=Math.max(1,distance());gesture.z=targetZoom;lastTap=null}
}
function move(id,x,y){
  if(!ready)return;
  gaze.x=clamp((x-cx)/(S*.42),-1,1);gaze.y=clamp((y-mid)/(S*.4),-1,1);
  if(!active.has(id))return;
  const old=active.get(id);active.set(id,{x,y});
  if(active.size>1){if(idle())targetZoom=clamp(gesture.z*distance()/gesture.dist,.64,1.57);return}
  if(gesture.pinched)return;
  if(Math.hypot(x-gesture.x,y-gesture.y)>7){gesture.moved=true;lastTap=null}
  if(gesture.moved&&mode==='tree'){
    const angle=(x-old.x)*4.5/S;rotation+=angle;gesture.lastMove=performance.now();velocity=reduced?0:clamp(angle*34,-3,3)
  }
}
function up(id,x,y,cancel){
  if(!active.has(id))return;active.delete(id);
  const now=performance.now();
  if(gesture.moved&&now-gesture.lastMove>90)velocity=0;
  if(cancel||gesture.moved||now-gesture.at>420||Math.hypot(x-gesture.x,y-gesture.y)>10)return;
  const u=(y-mid)/S+.5,dx=Math.abs(x-cx)/S;
  const hit=mode==='egg'?Math.hypot(dx,(y-mid)/S-.064)<.448:
    mode==='tree'&&u>-.15&&u<1.12&&dx<.125+.47*Math.max(0,u);
  if(lastTap&&now-lastTap.at<345&&Math.hypot(lastTap.x-x,lastTap.y-y)<42&&lastTap.hit&&hit){
    lastTap=null;toggle()
  }else{
    lastTap={x,y,at:now,hit};burst(x,y);
    if(mode==='egg'&&hit&&!reduced)pendingMood=time+.36
  }
}
scene.addEventListener('pointerdown',e=>{
  if(!ready||e.target.closest('button')||e.button!==0)return;
  down(e.pointerId,e.clientX,e.clientY);move(e.pointerId,e.clientX,e.clientY);
  scene.setPointerCapture(e.pointerId)
});
scene.addEventListener('pointermove',e=>move(e.pointerId,e.clientX,e.clientY));
for(const type of ['pointerup','pointercancel','lostpointercapture'])
  scene.addEventListener(type,e=>up(e.pointerId,e.clientX,e.clientY,type!=='pointerup'));
scene.addEventListener('wheel',e=>{
  e.preventDefault();if(idle())targetZoom=clamp(targetZoom*Math.exp(-.0012*e.deltaY),.64,1.57)
},{passive:false});
scene.addEventListener('gesturestart',e=>e.preventDefault());
$('replay').onclick=()=>{if(ready)replay()};
$('morph').onclick=toggle;
document.addEventListener('keydown',e=>{
  if(!overlay.hidden){if(e.key==='Escape')closeForm();return}
  if(e.target.closest('button')||!idle())return;
  if(e.key===' '){toggle();e.preventDefault()}
  if(mode==='tree'&&(e.key==='ArrowLeft'||e.key==='ArrowRight'))rotation+=e.key==='ArrowLeft'?-.26:.26;
  if(e.key==='+'||e.key==='-')targetZoom=clamp(targetZoom+(e.key==='+'?.1:-.1),.64,1.57)
});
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
  fields(card);overlay.hidden=false;scene.inert=true;$('copy').hidden=!online;
  $('note').textContent=online?'专属链接含姓名和祝福，拿到链接的人都能读到。请勿填写隐私信息。':'本地预览会将祝福保存在当前地址中。部署网页后，可在这里复制专属链接。';
  $('close').focus()
};
function closeForm(){overlay.hidden=true;scene.inert=false;$('write').focus();layout()}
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
  showLetter();layout();return url;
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
  cancelAnimationFrame(animation);active.clear();lastTap=null;previous=0;clearTimeout(timer);
  if(document.hidden){if(playing){if(recording)recording.pause();else audio.suspend().catch(()=>{})}}
  else{
    if(playing&&recording)recording.play().catch(()=>musicState(false));
    else if(playing)audio.resume().then(()=>musicState(audio.state==='running')).catch(()=>musicState(false));
    if(ready)animation=requestAnimationFrame(frame);
  }
});

async function load(){
  await Promise.all([skin.decode(),document.fonts.ready]);
  showLetter();layout();initRenderer();blinkLayer();
  initialBudget=mobile?(use2d?1450:weak?1780:2450):(use2d?2700:weak?3550:4850);
  seedParticles(initialBudget);ready=true;replay();
  window.addEventListener('resize',layout);
  if(window.ResizeObserver)new ResizeObserver(layout).observe(scene);
  if(!document.hidden)animation=requestAnimationFrame(frame)
}
load().catch(error=>{console.error(error);toast('素材加载失败，请重新打开完整网页')});
