let mode='loading',elapsed=0,reverse=false,time=0,lastElapsed=0;
let rotation=0,velocity=0,zoom=1,targetZoom=1,spin=0;
function transition(next){
  if(next!=='intro')scene.classList.remove('opening');
  mode=next;elapsed=lastElapsed=0;
  if(next==='tree'||next==='egg'){
    showLetter();
    $('morph').title=next==='tree'?'变身奶龙':'变回圣诞树';
    $('morph').setAttribute('aria-label',$('morph').title);
    if(next==='egg'){mood=0;moodStart=time;moodDuration=5;nextMood=1;pendingMood=-1}
  }
  $('morph').disabled=!idle()
}
function idle(){return mode==='tree'||mode==='egg'}
function toggle(){
  if(!idle())return;
  reverse=mode==='egg';lastTap=null;pendingMood=-1;
  active.clear();gesture=null;
  transition('morph')
}
function replay(){
  avg=samples=0;time=spin=rotation=velocity=0;targetZoom=zoom=1;reverse=false;
  lastTap=gesture=null;active.clear();clearEffects();previous=0;
  mood=nextMood=moodStart=0;pendingMood=-1;gaze.x=gaze.y=0;
  letter.style.opacity=0;
  transition('intro');$('morph').title='变身奶龙';$('morph').setAttribute('aria-label','变身奶龙');
  scene.classList.add('opening');nav.style.opacity=0;
  $('title').style.opacity=$('flourish').style.opacity=hint.style.opacity=0;
  camera(0)
}
function advance(dt){
  time+=dt;lastElapsed=elapsed;elapsed+=dt*(reduced&&mode==='morph'?6:1);
  if(reduced&&mode==='intro')elapsed=END;
  if(mode==='intro'&&elapsed>=END)transition('tree');
  else if(mode==='morph'&&elapsed>=6.5)transition(reverse?'tree':'egg');
  if(mode==='tree'&&!active.size&&!reduced)spin=mix(spin,TAU/34,1-Math.exp(-3*dt));
  else spin*=Math.exp(-9*dt);
  if(!active.size){
    rotation+=(velocity+spin)*dt;
    velocity*=Math.exp(-dt*(mode==='morph'?10:4.6))
  }
  zoom=mix(zoom,targetZoom,1-Math.exp(-14*dt));camera(elapsed);
  if(mode==='egg'||(mode==='morph'&&reverse)){
    updateFace(elapsed,mode==='morph');
    if(mood===4&&mode==='egg'&&!reduced){
      const u=(time-moodStart)/moodDuration;
      for(let j=1;j<=2;j++){
        const trigger=.17+j/3.25;
        if(u>=trigger&&u-dt/moodDuration<trigger)landing(cx,mid+.485*S,1.1)
      }
    }
  }else updateFace(0,true);
}
function traveller(t){
  if(t<.36||t>OPEN)return;
  flight(t,flightPoint);
  const x=flightPoint[0],y=flightPoint[1],z=flightPoint[2];
  const px=projectX(x,z),py=projectY(y,z);
  const squeeze=ease(.127,0,Math.abs(t-1.3))+ease(.115,0,Math.abs(t-TURN));
  const stretch=ease(.14,0,Math.abs(t-.51))+ease(.12,0,Math.abs(t-1.46));
  const squash=-.141*squeeze+.084*stretch-.089*(1-ease(.36,.46,t));
  const charge=ease(APEX-.075,APEX+.075,t)*(1-ease(APEX+.075,OPEN,t));
  const h=S*(.204-.08*gentle(TURN,4.6,t)+.027*gentle(5.74,APEX,t))*(1+.255*z)*(1+.083*charge);
  const bank=ease(2.1,2.83,t),u=spiralTime(t);
  const tilt=(1-bank)*.143*sin(6.74*(t-.35))+bank*(1-u)*(.279*x-.09*z);
  const yaw=bank*(x*1.5);
  const blink=ease(.073,0,Math.abs(t-1.325))+ease(.064,0,Math.abs(t-2.23));
  const alpha=ease(.36,.52,t)*(1-ease(OPEN-.08,OPEN,t));
  const c=z<0?air:magic;
  c.globalAlpha=alpha;
  halo(c,px,py,h*1.18,h*1.18,'#ffc34d67');
  c.globalAlpha=1;
  hero(c,px,py,h,tilt,squash,yaw,blink,0,alpha)
}
function topper(k){
  if(k<=0)return;
  const intro=mode==='intro',breath=reduced?0:sin(time*2.32);
  const prep=mode==='morph'&&!reverse?ease(0,.37,elapsed)*(1-ease(.5,1.4,elapsed)):0;
  const blink=reduced?0:ease(.118,0,Math.abs((time+.27)%4.3-1.5));
  // The same helix endpoint supplies position, yaw and scale after the return.
  pathPoint(1);
  const spread=intro?0:1-k;
  const x=point[0]+spread*S*.26*sin(elapsed*2);
  const y=point[1]+S*(.004*breath*k+.42*spread);
  const growth=intro?.53+.47*ease(7.21,7.87,elapsed):1;
  const h=S*CORE_SIZE*growth*(1-.88*spread)*(1+.012*breath);
  const tilt=.075*sin(rotation)+(reduced?0:.14*Math.max(0,sin(time*.85))**12)+prep*.087*sin(time*36);
  magic.globalAlpha=k;
  halo(magic,x,y,h*1.37,h*1.37,'#ffad318b');
  for(let i=0;i<11;i++){
    const p=stars[i],a=TAU*i/11+(reduced?0:time)*.096,r=h*(.62+.29*p[0]);
    magic.globalAlpha=k*(.56+.42*sin(p[3]+(reduced?0:time)*2.3));
    flare(magic,x+r*cos(a),y+r*sin(a),h*(.047+.072*p[2]))
  }
  magic.globalAlpha=1;
  hero(magic,x,y,h,tilt,0,rotation,blink,prep,k);
  magic.globalAlpha=k*.28*Math.abs(sin(rotation));
  halo(magic,x-h*.3*sin(rotation),y-.17*h,h*.31,h*.35,'#fff8ce');
  magic.globalAlpha=1
}
function introState(t){
  if(t<.36)return 'BLACK_SKY';
  if(t<TURN)return 'NAILONG_JUMP';
  if(t<ORBIT)return 'GROUND_TURN';
  if(t<APEX)return 'SPIRAL_ASCENT';
  if(t<OPEN)return 'APEX_CHARGE';
  if(t<7.15)return 'SPHERICAL_BLOOM';
  if(t<FORMED)return 'PARTICLE_RAIN';
  return 'TREE_FORMATION'
}
function render(){
  const t=elapsed,intro=mode==='intro',moving=mode==='morph';
  const tree=mode==='tree'?1:mode==='egg'?0:intro?ease(6.92,7.89,t):
    reverse?ease(3.35,6.47,t):1-ease(.5,2.48,t);
  const face=mode==='egg'?1:moving?(reverse?1-ease(.55,1.45,t):ease(5.82,6.5,t)):0;
  atmosphere();groundDust(tree);
  if(intro){
    comet(t);
    const stroke=.58*ease(ORBIT,3.95,t)*(1-ease(6.28,6.83,t));
    ribbon(spiralTime(t),Math.max(stroke,tree),t<7);
    bloomLight(t-OPEN)
  }else ribbon(1,tree,false);
  if(!intro||t>=OPEN-.08)projectParticles();
  else{renderer.start();renderer.end()}
  if(intro&&t<OPEN)traveller(t);
  topper(intro?ease(7.28,7.48,t):tree);
  faceDetails(magic,face);drawSparks();
  displayCard(intro,moving,t);
  scene.dataset.state=intro?introState(t):
    moving?(t<2.5?(reverse?'NAILONG_SCATTER':'TREE_SCATTER'):t<3.3?'PARTICLE_NEBULA':reverse?'TREE_GATHER':'NAILONG_GATHER'):
    mode==='egg'?'NAILONG_IDLE':'TREE_IDLE'
}
