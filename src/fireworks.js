// Each flake is launched from the traveller. No screen-wide fade-in or
// pre-existing snow layer. Times below are measured from the burst at OPEN.
const SNOW=0, FAN=1, SHELL=2, RAYS=3, RING=4;
let fire,fireCount,snowCount;
function seedFireworks(){
  const random=randomSource(61224);
  const budget=use2d?(mobile?2600:5200):weak?(mobile?5300:9900):(mobile?8700:18600);
  fireCount=Math.round(budget*Math.min(1,Math.sqrt(count/(mobile?2100:4200))));
  snowCount=Math.round(fireCount*(use2d?.18:.091));
  const rays=mobile?28:46;
  const spokes=Array.from({length:rays},(_,i)=>{
    const angle=Math.PI*((i+random()*.44)/rays);
    return {angle,range:.73+.53*random(),launch:.025+.105*random()}
  });
  // Structure of arrays. The permanent flakes are at the start so the
  // idle renderer can skip the spent fireworks without scanning the whole pool.
  const field=()=>new Float32Array(fireCount);
  fire={role:new Uint8Array(fireCount),sourceX:field(),sourceY:field(),start:field(),
    a:field(),b:field(),c:field(),size:field(),brightness:field(),phase:field(),
    tint:new Uint8Array(fireCount),speed:field(),drift:field()};
  for(let i=0;i<fireCount;i++){
    const f=fire,k=Math.floor(count*random())*3;
    f.sourceX[i]=.151*ASPECT*nailongPosition[k];f.sourceY[i]=.151*nailongPosition[k+1];
    const r=random(),phase=f.phase[i]=TAU*random(),depth=random();
    f.speed[i]=.7+.59*random();f.drift[i]=random();
    f.tint[i]=r<.18?11:r<.49?2:r<.71?1:0;
    if(i<snowCount){
      // Different drag distances, terminal velocities and lateral wind phases.
      f.role[i]=SNOW;f.start[i]=random()*.34;
      f.a[i]=random();f.b[i]=random();f.c[i]=1.04+.76*random();
      f.size[i]=1.75+3*depth+18*depth**12;
      f.brightness[i]=.23+.52*random();
      if(depth>.83){f.tint[i]=0;f.brightness[i]+=.16}
    }else if(i<fireCount*.34){
      // The dense, almost horizontal belt fans out beyond the crown.
      f.role[i]=FAN;f.start[i]=.078*random();
      f.a[i]=(random()<.5?-1:1)*(.16+.68*random());
      f.b[i]=.32*sin(phase)+.27*random()-.175;
      f.size[i]=1.6+3.2*depth+11*depth**10;
      f.brightness[i]=.38+.6*random()
    }else if(i<fireCount*.68){
      // Hollow expanding shell. The lower hemisphere sweeps down to the base.
      f.role[i]=SHELL;f.start[i]=.045*random();
      const belt=random()<.27;
      if(belt)f.role[i]=RING;
      const lat=belt?.047*(random()-.5):random()*1.23-.23;
      const radius=.96+.073*random()-(random()<.16?.22*random():0);
      const ring=radius*Math.sqrt(1-lat*lat);
      f.a[i]=ring*sin(phase);f.c[i]=ring*cos(phase);f.b[i]=lat*radius;
      f.size[i]=1.65+2.8*depth+7*depth**14;
      f.brightness[i]=.46+.53*random();
      if(belt||random()<.27)f.tint[i]=11
    }else{
      // Related launch directions create branching firework trails. Their
      // heads lead the smaller, slower eggs before gravity separates them.
      const ray=spokes[i%rays],head=random();
      const angle=ray.angle+(.008+.09*(1-head))*(random()+random()-1);
      const range=ray.range*(.32+.72*head);
      f.role[i]=RAYS;f.start[i]=ray.launch+.085+.135*(1-head);
      f.a[i]=range*cos(angle);f.b[i]=range*sin(angle);
      f.size[i]=1.2+2.15*depth+head**10*(4+13*depth);
      f.brightness[i]=.34+.43*head+.21*random();
      if(head>.95)f.tint[i]=1
    }
  }
  $('lights').dataset.bloom=bloomCount+fireCount;
  $('lights').dataset.fireworks=fireCount;
  $('lights').dataset.snow=snowCount
}

function drawFireworks(){
  const age=reduced?12:time-OPEN;
  if(age<=0)return;
  const f=fire,n=age>5.4?snowCount:fireCount;
  // After launch, the flakes float in the viewport while the camera reframes
  // the finished tree. They never get dragged sideways by its rotation.
  const sizeAtLaunch=launchScale();
  const originY=launchMid()+TIP*sizeAtLaunch;
  const unit=clamp(Math.min(W/1120,H/750),mobile?.69:.58,1.45);
  const dim=ease(1.46,3.12,age);
  const fadeCenter=mode==='morph'?1-.42*ease(0,1.4,elapsed)*(1-ease(4.4,6.5,elapsed)):1;
  for(let i=0;i<n;i++){
    const t=age-f.start[i];if(t<=0)continue;
    const role=f.role[i],a=f.a[i],b=f.b[i],c=f.c[i],d=f.drift[i],p=f.phase[i];
    let x,y,opacity=f.brightness[i],h=f.size[i]*unit;
    const ox=W*.5+sizeAtLaunch*f.sourceX[i],oy=originY+sizeAtLaunch*f.sourceY[i];
    if(role===SNOW){
      const u=Math.min(1,t/c);
      const spread=(1-(1-u)**3)*ease(0,mobile?.64:.49,t);
      const fall=Math.max(0,t-.24);
      const speed=(17+2.1*h)*f.speed[i]*clamp(H/760,.7,1.36);
      const breeze=sin(t*f.speed[i]+p)*(.01*W+6)+sin(2.5*t+p)*4;
      x=mix(ox,24+a*(W-48)+breeze,spread);
      // Wrap only after the first flight is complete.
      const target=b*(H+62)-31;
      y=mix(oy,target,spread)-H*.21*u*(1-u)+speed*fall*ease(0,.86,fall);
      if(u===1)y=(y+31)%(H+62)-31;
      opacity*=(.85+.15*sin(p+t*2.24))*(1-.21*dim);
    }else if(role===FAN){
      const u=Math.min(1,t/1.45);
      const spread=(1-(1-u)**2)*ease(0,.42,t);
      const band=Math.min(.76*W,1.29*H);
      const initial=sizeAtLaunch*bloomRadius(t);
      const lift=ease(.24,1.24,t);
      x=ox+a*mix(initial*1.19,band*spread,lift)+sin(p+t*1.6)*lift*(15+31*d);
      const fall=Math.max(0,t-.28);
      y=oy+b*mix(initial*.53,H*.76,lift)+H*fall*(.071+.174*d)*ease(0,.74,fall)
        +lift*sin(p+t*1.4)*H*.034;
      opacity*=(.78+.21*sin(p+t*5))*(1-ease(.58,1.8,t)*.55)*(1-ease(1.42,3.07+1.92*d,t));
    }else if(role===RING){
      // The equator stays up as the rest of the shell rolls down. It opens
      // out into a band of floating flakes, never following the tree inward.
      const rad=bloomRadius(t),drift=ease(.23,1.24,t);
      const px=rad*a/(1-.165*rad*c);
      x=mix(ox,W*.5,ease(0,.21,t))+sizeAtLaunch*px+drift*(d-.5)*W*.21;
      y=mix(oy,originY,ease(0,.21,t))+sizeAtLaunch*rad*(b+.147*c)
        +H*(.067*t+drift*(.22*(d-.5)+(.046+.084*d)*t));
      opacity*=(.9+.1*sin(p+12*t))*(1-ease(.47,1.4,t)*.68)*(1-ease(1.04,2.33+1.2*d,t));
    }else if(role===SHELL){
      if(t>1.43)continue;
      const rad=bloomRadius(t);
      const flow=ease(.485,.86+.132*d,t);
      const px=rad*a/(1-.165*rad*c);
      const bottom=.538+.056*c+.039*(d-.5);
      const groundX=(.37+.132*d)*sin(p);
      x=mix(ox,W*.5,ease(0,.28,t))+sizeAtLaunch*mix(px,groundX,flow);
      y=mix(oy,originY,ease(0,.23,t))+sizeAtLaunch*mix(rad*(b+.147*c)+.34*t*t,bottom-TIP,flow);
      opacity*=(1-ease(.78,1.04+.34*d,t))*(.87+.13*sin(8*t+p));
    }else{
      // An early, fast radial impulse loses speed and gives way to falling arcs.
      const u=Math.min(1,t/(.84+.3*d)),spread=1-(1-u)**2.25;
      const fanning=spread*(.68+.32*ease(.04,.72,t));
      const drag=Math.max(0,t-.38);
      const reachX=Math.min(W*.647,H*1.24);
      x=ox+reachX*a*fanning+fanning*(19+26*d)*sin(p+1.54*t)*ease(.37,1.26,t);
      const plunge=mobile?.42+.58*ease(.07,.97,t):.76+.24*ease(.08,.8,t);
      y=oy+(H-originY)*b*.84*spread*plunge-.104*H*u*(1-u)
        +H*.124*drag*(.56+d)*ease(0,.66,drag);
      opacity*=(.86+.14*cos(p+t*4.1))*(1-ease(.42,1.65,t)*.57)*(1-ease(1.02,1.94+2.7*d,t));
    }
    if(x< -28||x>W+28||y< -28||y>H+28||opacity<.012)continue;
    const behind=mobile?ease(.52,.64,y/viewH):ease(.48,.62,x/W);
    opacity*=1-.62*behind*dim;
    opacity*=ease(0,.095,t)*fadeCenter;
    h*=.51+.49*ease(.01,.41,t);
    renderer.egg(x,y,h,f.tint[i],opacity)
  }
}
