// The heart is still. Three streams share one tilted orbital plane.
// A point keeps its own radius, phase and distance from the plane.
// Compute the three phase advances once per frame, including on Canvas.
const tracks=new Float32Array(6);
const speeds=[.631,.479,.759];
const beacons=[
  {lane:0,a:2.54,r:.533,h:0,light:1},
  {lane:0,a:2.54+Math.PI,r:.533,h:0,light:.83},
  {lane:1,a:.78,r:.509,h:.016,light:.63},
  {lane:2,a:4.02,r:.542,h:-.018,light:.46}
];
let orbitalTime=0;
function advanceOrbit(dt){
  if(spread===0)return;
  orbitalTime+=dt*(reduced?.18:1);
  for(let k=0;k<3;k++){
    const a=orbitalTime*speeds[k];
    tracks[2*k]=cos(a);tracks[2*k+1]=sin(a);
  }
}
function makeOrbit(n){
  const data=new Float32Array(n*STRIDE);
  const rand=randomSource(242509),grain=()=>rand()+rand()+rand()-1.5;
  for(let i=0;i<n;i++){
    const j=i*STRIDE,p=rand(),u=rand(),v=rand(),w=rand(),phase=rand()*TAU;
    let lane=p<.48?0:p<.76?1:2,a=rand()*TAU,r=.53,h=0;
    let size=2.28+3.02*v**2,energy,col=u<.65?7:u<.88?0:2,style=0;
    if(p<.22){
      // Bright dust shed by the moving stars. The trail broadens with age.
      const head=beacons[i%4],age=rand()**1.53;
      lane=head.lane;a=head.a+.81*age;
      r=head.r+grain()*(.003+.029*age);
      h=head.h+grain()*(.002+.030*age);
      col=u<.28?6:u<.55?4:1;
      energy=(.61+1.46*w**3)*(.20+.80*(1-age)**2)*head.light;
    }else if(p<.57){
      // Several thin, offset strands over a diffuse outer spray.
      lane=i%3;
      r=[.533,.509,.542][lane]+grain()*.008;
      h=[0,.016,-.018][lane]+grain()*(.004+.021*u**3);
      col=lane===2?0:lane===1?7:w<.55?2:6;
      energy=.295+1.25*w**4;
    }else{
      r=.521+.043*grain();h=grain()*(.028+.092*u*u);
      energy=.34+1.18*w**3;
    }
    if(rand()<.012){style=1;size=8+19*v*v;col=u<.58?5:6;energy=.55+.45*w}
    else if(rand()<.019){style=2;size=14+32*v;col=0;energy=.021+.031*w}
    data[j]=cos(a);data[j+1]=sin(a);data[j+2]=r;data[j+3]=size;
    for(let c=0;c<3;c++)data[j+4+c]=rgb[col][c]*energy;
    data[j+7]=phase;data[j+8]=style;data[j+9]=lane;
    data[j+10]=h;data[j+11]=grain();data[j+12]=grain();data[j+13]=rand();
  }
  return {kind:ORBIT,n,data}
}
// Match the projection used in the vertex shader. Fade the far arc behind
// the lobes even though the heart is made from additively blended points.
const projected={};
function orbitPoint(ca,sa,r,h,lane,g){
  const c=tracks[2*lane],s=tracks[2*lane+1];
  const a=ca*c+sa*s,b=sa*c-ca*s;
  const x=(a*g.hc+b*g.hs)*r,z=b*g.hc-a*g.hs;
  const y=(.385*b-.418*a)*r-.070+h;
  const edge=Math.min(.493,.445-.83*y-.71*y*y)*(.46+.54*Math.abs(g.hc));
  const back=.019+.83*ease(edge-.047,edge+.038,Math.abs(x));
  projected.x=x;projected.y=y;
  projected.light=(back+(1-back)*ease(-.11,.35,z))*(.52+.69*Math.abs(z));
  return projected
}
function orbitDust(c,g,f,gainScale,atlas){
  const d=f.data,D=g.diameter*g.S,cy=g.Y+g.alt*g.S;
  const compensation=clamp(Math.sqrt(850/f.count),.82,1.58);
  for(let i=0;i<f.count;i++){
    const j=i*STRIDE,phase=d[j+7],style=d[j+8];
    const a=ease(.24+.16*d[j+13],1,g.morph);
    if(!a)continue;
    const p=orbitPoint(d[j],d[j+1],d[j+2],d[j+10],d[j+9],g);
    if(p.light<.047)continue;
    const x=p.x*(.62+.38*a)+(1-a)*d[j+11]*.34;
    const y=p.y+(1-a)*d[j+12]*.42;
    const wave=.5+.5*sin(time*(1.35+.46*phase)+phase*7);
    const twinkle=style===1?.14+1.22*wave**4:.61+.48*wave;
    const r=d[j+3]*g.sc*(style===0?gainScale*compensation*.92:1);
    const alpha=d[j+4]*p.light*a*twinkle*(style===2?3.4:1.95);
    const col=f.colors[i],px=g.X+D*x,py=cy+D*y;
    if(style===0&&atlas[col]){
      const span=r*2.12;
      c.globalAlpha=Math.min(1,alpha*1.08);
      c.drawImage(atlas[col][i%5],px-span*.5,py-span*.5,span,span)
    }else sprite(c,px,py,r,col,alpha,style)
  }
}
function orbitLights(c,g){
  if(g.morph<=.51)return;
  const drift=ease(.32,1,g.morph),fade=ease(.51,.99,g.morph),D=g.S*g.diameter,Y=g.Y+g.alt*g.S;
  for(const star of beacons){
    const p=orbitPoint(cos(star.a),sin(star.a),star.r,star.h,star.lane,g);
    const strength=fade*p.light*star.light;
    if(strength<.018)continue;
    const x=g.X+D*p.x*(.62+.38*drift),y=Y+D*p.y;
    const r=clamp(D*.104,17,92)*(.79+.21*star.light)*(.94+.06*sin(time*3+star.a));
    sprite(c,x,y,r*1.61,0,.49*strength,2);
    sprite(c,x,y,r,6,strength,1);
    sprite(c,x,y,r*.57,5,strength,1);
    sprite(c,x,y,r*.22,8,strength);
  }
}
// pos.xy = unit phase, pos.z = radius, styleU.y = lane, heart.x = altitude.
// The remaining coordinates carry scatter during the reversible morph.
const orbitVertex=`
uniform vec2 tracks[3];
void orbitParticle(float s,float t){
  vec2 cs=styleU.y<.5?tracks[0]:(styleU.y<1.5?tracks[1]:tracks[2]);
  vec2 ab=vec2(dot(pos.xy,cs),pos.y*cs.x-pos.x*cs.y);
  float x=dot(ab,heartView.xy)*pos.z;
  float z=ab.y*heartView.x-ab.x*heartView.y;
  float y=dot(ab,vec2(-.418,.385))*pos.z-.070+heart.x;
  float edge=min(.493,.445-.83*y-.71*y*y)*(.46+.54*abs(heartView.x));
  float back=.019+.83*smoothstep(edge-.047,edge+.038,abs(x));
  float light=mix(back,1.,smoothstep(-.11,.35,z))*(.52+.69*abs(z));
  float f=smoothstep(.24+.16*heart.w,1.,s);
  vec2 p=vec2(x*(.62+.38*f),y)+(1.-f)*heart.yz*vec2(.34,.42);
  float phase=colorPhase.w;
  float wave=.5+.5*sin(t*(1.35+.46*phase)+phase*7.);
  float twinkle=shape>.5&&shape<1.5?.14+1.22*wave*wave*wave*wave:.61+.48*wave;
  float gain=shape>1.5?clip.w*clip.w:1.;
  tint=colorPhase.rgb*(light*twinkle*power*gain*f);
  vec2 screen=camera.xy+camera.z*(heartView.z*p+vec2(0.,heartView.w));
  gl_Position=vec4(screen*clip.xy+vec2(-1.,1.),0.,1.);
  gl_PointSize=max(1.23,clip.z*camera.w*pos.w*(shape<.5?clip.w:1.));
}
`;

