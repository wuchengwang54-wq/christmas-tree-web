// World coordinates are in tree heights. +y points down, +z towards the viewer.
const TURN=2.22, ORBIT=3.20, APEX=6.30, OPEN=6.50, FORMED=8.34, END=9.55;
const impacts=[1.30,TURN], FLOOR=.512, TIP=-.545, TURNS=4.85;
const shot={x:0},flightPoint=new Float64Array(3);

// Fifth-degree Hermite segment. Endpoint derivatives are in units per second,
// so neighbouring segments can share velocity and acceleration at any duration.
function join(t,from,to,p0,v0,a0,p1,v1,a1){
  const d=to-from,s=clamp((t-from)/d,0,1),v=v0*d,a=a0*d*d*.5;
  const p=p1-p0-v-a,b=v1*d-v-2*a,c=a1*d*d-2*a;
  return p0+s*(v+s*(a+s*(10*p-4*b+c*.5+s*(-15*p+7*b-c+s*(6*p-3*b+c*.5)))))
}
function gentle(a,b,t){return join(t,a,b,0,0,0,1,0,0)}
function spiralTime(t){
  if(t<4.85)return join(t,ORBIT,4.85,0,.112,.12,.373,.34,.14);
  if(t<5.98)return join(t,4.85,5.98,.373,.34,.14,.918,.47,-.48);
  return join(t,5.98,APEX,.918,.47,-.48,1,0,0)
}
function helix(u,out){
  const a=.28-TAU*TURNS*u,r=.508*Math.max(0,1-u)**.88;
  out[0]=r*sin(a);out[1]=mix(.434,TIP,u);out[2]=r*cos(a)
}
// Evaluate the actual orbit at the splice, including its one-sided derivatives.
const entry=(()=>{
  const delta=.0001,samples=[];
  for(let j=0;j<=3;j++){
    const p=new Float64Array(3);
    helix(spiralTime(ORBIT+j*delta),p);samples.push(p)
  }
  return [0,1,2].map(i=>{
    const [p,q,r,s]=samples.map(v=>v[i]);
    return {p,v:(-3*p+4*q-r)/(2*delta),a:(2*p-5*q+4*r-s)/(delta*delta)}
  })
})();
// Match the bottom of the compressed sprite to the ring at each depth.
const firstTouch=.433,secondTouch=.431;
function jumpHeight(t){
  if(t<.81)return join(t,.36,.81,.432,0,-24,-.036,0,4.1);
  if(t<1.30)return join(t,.81,1.30,-.036,0,4.1,firstTouch,0,-32);
  if(t<1.75)return join(t,1.30,1.75,firstTouch,0,-32,.097,0,3.6);
  return join(t,1.75,TURN,.097,0,3.6,secondTouch,0,-23)
}
function flight(t,out){
  if(t<TURN){
    const dt=t-TURN;
    out[0]=.47+.82*dt-.088*dt*dt;
    out[1]=jumpHeight(t);
    out[2]=-.21+.19*dt;
  }else if(t<ORBIT){
    const x=entry[0],y=entry[1],z=entry[2];
    out[0]=join(t,TURN,ORBIT,.47,.82,-.176,x.p,x.v,x.a);
    out[1]=t<2.48?join(t,TURN,2.48,secondTouch,0,-23,.35,0,1.15):
      join(t,2.48,ORBIT,.35,0,1.15,y.p,y.v,y.a);
    out[2]=join(t,TURN,ORBIT,-.21,.19,0,z.p,z.v,z.a)
  }else helix(spiralTime(t),out)
}
function projectX(x,z){return cx+S*(x-shot.x)/(1-.21*z)}
function projectY(y,z){return mid+S*(y+.136*z)}
function pathPoint(u){
  helix(u,point);
  const x=point[0]*cos(rotation)+point[2]*sin(rotation);
  const z=point[2]*cos(rotation)-point[0]*sin(rotation);
  point[0]=projectX(x,z);point[1]=projectY(point[1],z);point[2]=z
}
function launchMid(){
  // Preserve a full sprite and its halo on tablets close to square.
  return mobile?Math.max(.39*viewH,.116*viewH-TIP*launchScale()):.49*viewH
}
function launchScale(){return Math.min(viewH*.685,W*.834)}
function camera(t){
  if(mode!=='intro'){
    shot.x=0;cx=homeX;mid=homeY;S=size*zoom;return
  }
  // Track the two bounces with a small lag, then let the subject turn back
  // into frame. The second pull-back leaves headroom for the spherical bloom.
  shot.x=t<1.3?join(t,.36,1.3,-.76,.41,0,-.465,.58,.63):
    t<TURN?join(t,1.3,TURN,-.465,.58,.63,.191,.48,-.79):
    join(t,TURN,3.75,.191,.48,-.79,0,0,0);
  const orbit=gentle(2.04,4.54,t),pull=gentle(4.64,6.07,t),rain=gentle(7.04,8.42,t);
  const settle=gentle(8.22,END,t);
  const close=Math.min(viewH*.986,W*.74);
  const full=Math.min(viewH*.69,W*.85);
  const wide=launchScale();
  S=mix(mix(mix(close,full,orbit),wide,pull),full,rain);
  S=mix(S,size,settle);
  cx=mix(W*.5,homeX,settle);
  const floorLine=mobile?.646:.742;
  const opening=viewH*floorLine-close*.46;
  const middle=viewH*.505;
  const bloomY=launchMid();
  mid=mix(mix(mix(mix(opening,middle,orbit),bloomY,pull),mobile?bloomY:middle,rain),homeY,settle)
}
