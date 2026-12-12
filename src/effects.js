// Two transparent effect layers bracket the depth-ordered character batch.
const air=$('air').getContext('2d'),magic=$('magic').getContext('2d');
const stars=Array.from({length:1800},()=>[rnd(),rnd(),rnd(),TAU*rnd(),rnd()]);
const sparks=Array.from({length:320},()=>({t:-10}));
const rings=Array.from({length:6},()=>({t:-10}));
let sparkIndex=0,ringIndex=0;
function burst(x,y,n=34,r=1){
  if(reduced){n=7;r=.34}
  for(let i=0;i<n;i++){
    const p=sparks[sparkIndex++%sparks.length],a=rnd()*TAU,v=r*(32+125*rnd());
    p.x=x;p.y=y;p.dx=v*cos(a);p.dy=v*sin(a)-45*r;p.t=time;
    p.d=.64+rnd()*.8;p.r=(.7+rnd()*1.3)*r;p.star=i%6===0
  }
}
function landing(x,y,strength){
  const p=rings[ringIndex++%rings.length];
  p.x=x;p.y=y;p.r=strength;p.t=time
}
function clearEffects(){
  for(const p of sparks)p.t=-10;
  for(const p of rings)p.t=-10;
  sparkIndex=ringIndex=0
}
function flare(c,x,y,r){
  halo(c,x,y,r*2.4,r*2.4,'#ffb44a67');
  glint(c,x,y,r,'#fff3c6');glint(c,x,y,r*.44,'white')
}
function speck(c,x,y,r){
  c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
}
function tiny(c,x,y,h){
  c.drawImage(atlas,0,0,128,128,x-h*ASPECT*.5,y-h*.5,h*ASPECT,h)
}
function atmosphere(){
  for(const c of [air,magic]){
    c.setTransform(scale,0,0,scale,0,0);c.globalAlpha=1;c.clearRect(0,0,W,H)
  }
  if(mode==='morph'){
    const u=ease(.5,2.45,elapsed)*(1-ease(3.3,5.7,elapsed));
    air.globalAlpha=u+.52*sin(Math.PI*ease(0,.55,elapsed));
    halo(air,cx,mid,S*.63,S*.63,'#ffb8334d');air.globalAlpha=1
  }
  if(mode==='intro')for(let j=0;j<impacts.length;j++){
    const age=elapsed-impacts[j];if(age<0||age>1.57)continue;
    // Reproject the contact point, never the moving subject or a cached pixel.
    flight(impacts[j],flightPoint);
    const x=flightPoint[0],z=flightPoint[2];
    ripple(projectX(x,z),projectY(FLOOR,z),age,(j?.82:1)/(1-.21*z))
  }
  for(const p of rings)if(time-p.t<1.57)ripple(p.x,p.y,time-p.t,p.r)
}
function ripple(x,y,age,strength){
  const c=air,unit=S*strength,life=1-ease(.24,1.55,age);
  const r=unit*(.063+.385*(1-(1-age/1.6)**2));
  c.save();c.translate(x,y);c.rotate(clamp((x-W*.5)/W,-.5,.5)*.17);
  c.globalAlpha=life*.69;
  halo(c,0,0,r*1.37,r*.32,'#ffa4238a');
  c.globalAlpha=1-ease(.02,.29,age);
  halo(c,0,0,r*1.42,r*.36,'#fff0ac');
  for(let j=0;j<3;j++){
    const a=age-.115*j;if(a<0)continue;
    const rad=unit*(.063+.385*(1-(1-a/1.6)**2));
    c.beginPath();c.ellipse(0,0,rad,.185*rad,0,0,TAU);
    c.strokeStyle=j?'#ffcc68':'#fff2c7';
    c.globalAlpha=life*(j?.58:.95);
    c.lineWidth=Math.max(1,unit*.0026);c.stroke();
    c.globalAlpha*=.21;c.lineWidth*=4;c.stroke();
    c.globalAlpha*=.43;c.lineWidth*=2;c.stroke()
  }
  for(let i=0;i<235*quality;i++){
    const p=stars[i],a=p[3]+age*(p[4]-.5),rad=r*(i%4?p[1]**.42:.99);
    c.globalAlpha=life*(.32+.68*sin(5*age+p[3])**2);
    c.fillStyle=i%2?'#ffd478':'#fff1c4';
    const px=rad*cos(a),py=rad*sin(a)*.185;
    if(i%43===0)flare(c,px,py,rad*.032);
    else speck(c,px,py,clamp(unit*.0018*p[2]+.5,.5,2.1))
  }
  for(let i=0;i<74;i++){
    const p=stars[i],u=age/(.42+.63*p[2]);if(u>=1)continue;
    const rad=unit*(.045+.26*p[1])*u;
    const px=rad*cos(p[3]),py=rad*.17*sin(p[3])-unit*.61*p[4]*u*(1-u);
    c.globalAlpha=(1-u*u)*.9;
    if(i%6===0)tiny(c,px,py,unit*(.008+.011*p[1]));
    else speck(c,px,py,clamp(.002*unit,.6,1.8))
  }
  c.restore()
}
function drawSparks(){
  for(const p of sparks){
    const u=(time-p.t)/p.d;if(u>1)continue;
    const v=u*(1.65-.75*u),x=p.x+v*p.dx,y=p.y+v*p.dy+65*u*u;
    magic.globalAlpha=1-u*u;
    if(p.star)flare(magic,x,y,5*p.r);
    else{magic.fillStyle='#ffdf95';speck(magic,x,y,p.r)}
  }
  magic.globalAlpha=1
}

// Sample a single world-space history for both the flight and its wake.
// This also reconstructs the trail after a resize, a slow frame or replay.
const trailHz=240,trail=new Float32Array(Math.ceil((APEX+1)*trailHz)*3);
for(let i=0;i<trail.length/3;i++){
  flight(i/trailHz,flightPoint);trail.set(flightPoint,i*3)
}
function comet(t){
  if(t<.36||t>OPEN+.42)return;
  const fade=1-ease(APEX,OPEN+.42,t),span=mix(.69,.45,ease(3,5.5,t));
  const factor=clamp(S/560,.69,1.42);
  for(let i=0;i<515*quality;i++){
    const p=stars[i],age=span*p[0],stamp=t-age;
    if(stamp<.36||stamp>APEX)continue;
    const q=stamp*trailHz,k=(q|0)*3,f=q%1;
    const x=mix(trail[k],trail[k+3],f),y=mix(trail[k+1],trail[k+4],f),z=mix(trail[k+2],trail[k+5],f);
    const scatter=S*(.003+.062*p[0])*(.08+p[1]**2);
    const px=projectX(x,z)+scatter*cos(p[3]+age);
    const py=projectY(y,z)+scatter*sin(p[3]+age)+S*.056*age*age;
    air.globalAlpha=fade*(1-p[0]**1.2)*(.48+.51*sin(p[3]+time*6)**2)*ease(.36,.55,stamp);
    if(i%10===0)tiny(air,px,py,factor*(4+7*p[2]));
    else if(i%47===0)flare(air,px,py,factor*(4+6*p[2]));
    else{air.fillStyle=i%3?'#ffce67':'#fff3c6';speck(air,px,py,factor*(.45+p[2]*1.12))}
  }
  air.globalAlpha=1
}
function ribbon(progress,opacity,paint){
  if(progress<=0||opacity<=0)return;
  const t=reduced?0:time,unit=clamp(S/520,.65,1.65);
  // Draw the near arc over the eggs and the far arc under them.
  const total=560;
  for(const c of [air,magic]){
    c.beginPath();let pen=false;
    for(let i=0;i<=progress*total;i++){
      pathPoint(i/total);
      if((point[2]>=0)!==(c===magic)){pen=false;continue}
      if(pen)c.lineTo(point[0],point[1]);else c.moveTo(point[0],point[1]);pen=true
    }
    c.strokeStyle='#ffe4a4';c.lineWidth=1.1*unit;
    c.globalAlpha=opacity*(c===air?.46:.74);c.stroke();
    c.lineWidth=5*unit;c.globalAlpha*=.16;c.stroke();
    c.lineWidth=13*unit;c.globalAlpha*=.32;c.stroke()
  }
  const n=Math.round((mobile?820:1560)*quality);
  for(let i=0;i<n;i++){
    const p=stars[i],u=1-(1-p[0])**.65;if(u>progress)continue;
    pathPoint(u);
    const z=point[2],c=z>0?magic:air,shine=(1+sin(p[3]+4*t-60*u))*.5;
    const loose=mode==='morph'?(1-opacity)*.2:0;
    const width=(.003+p[1]**4*(paint?.016:.058)+loose)*S;
    const x=point[0]+width*cos(p[3]+.3*t),y=point[1]+width*sin(p[3]+.3*t);
    c.globalAlpha=opacity*(.32+.66*shine);
    if(i%44===0)flare(c,x,y,(3+8*shine**4)*unit);
    else if(paint&&i%7===0)tiny(c,x,y,(4+5*p[2])*unit);
    else{
      c.fillStyle=i%3?'#ffdf91':'#fff5d8';speck(c,x,y,(.39+p[2]*.76)*unit)
    }
  }
  air.globalAlpha=magic.globalAlpha=1
}
function bloomLight(age){
  if(age<-.22||age>1.65)return;
  const y=mid+TIP*S,pulse=ease(-.22,.045,age)*(1-ease(.09,.72,age));
  air.save();magic.save();
  air.globalAlpha=pulse;
  halo(air,cx,y,.46*S,.46*S,'#ffb347be');
  if(age>0){
    const rad=S*bloomRadius(age),cy=y+.067*age*H;
    const ring=ease(0,.082,age)*(1-ease(.29,.71,age));
    // Light follows the projected equator, while the bright point stays
    // anchored at the tip. Only these accents use additive blending.
    air.globalAlpha=ring;
    halo(air,cx,cy,rad*1.26,rad*1.12,'#ffb33585');
    halo(air,cx,cy,rad*1.27,rad*.31,'#fff6bdcb');
    magic.globalCompositeOperation='lighter';
    magic.strokeStyle='#fff7dc';
    magic.beginPath();magic.ellipse(cx,cy,rad*1.008,.147*rad,0,0,TAU);
    magic.globalAlpha=ring*.58;magic.lineWidth=1;magic.stroke();
    magic.globalAlpha=ring*.17;magic.lineWidth=6;magic.stroke();
    magic.globalAlpha=ring*.085;magic.lineWidth=18;magic.stroke();
    // The opening light runs along a thin spherical rim and falls off
    // before the near faces reach their full size.
    const rim=ease(0,.054,age)*(1-ease(.11,.52,age));
    const ballY=y+.34*age*age*S;
    const edge=magic.createRadialGradient(cx,ballY,0,cx,ballY,rad*1.28);
    edge.addColorStop(0,'#fff9c590');edge.addColorStop(.68,'#ffe59935');
    edge.addColorStop(.78,'#fff8d852');edge.addColorStop(1,'#ffcb6d00');
    magic.globalAlpha=rim;magic.fillStyle=edge;
    magic.fillRect(cx-rad*1.3,ballY-rad*1.3,rad*2.6,rad*2.6);
    magic.globalAlpha=ring*.63;
    halo(magic,cx,cy,rad*1.32,rad*.224,'#fffacd9c');
    const shine=ease(0,.086,age)*(1-ease(.4,.81,age));
    for(let i=0;i<260*quality;i++){
      const p=stars[i],a=p[3]+.45*age;
      const lat=i%3?p[0]*1.24-.26:.047*(p[0]-.5);
      const r=rad*Math.sqrt(1-lat*lat);
      const z=r*cos(a),x=cx+r*sin(a)/(1-.18*z/S),py=(i%3?ballY:cy)+rad*lat+z*.147;
      magic.globalAlpha=shine*(.31+.68*p[4])*(.4+.6*sin(8*age+p[3])**2);
      if(i%11===0)flare(magic,x,py,rad*(.016+.031*p[1]));
      else glint(magic,x,py,.75+3.5*p[2],'#fff8e6')
    }
    const core=ease(0,.071,age)*(1-ease(.62,.9,age));
    const flash=Math.exp(-6*age);
    magic.globalAlpha=core;
    halo(magic,cx,y,S*(.21+.09*flash),S*(.21+.09*flash),'#ffa72f91');
    halo(magic,cx,y,S*.46,S*.019,'#fff1be73');
    halo(magic,cx,y,S*.084,S*.084,'#fff6c8c0');
    halo(magic,cx,y,S*.078,S*.078,'#fff4c8a4');
    flare(magic,cx,y,S*(.092+.025*flash));
    magic.save();magic.translate(cx,y);magic.rotate(.785+.12*age);
    glint(magic,0,0,S*(.064+.021*flash),'#fffee0');magic.restore();
    // Follow the falling hemisphere with a soft pool of light on the floor.
    const shower=ease(.31,.81,age)*(1-ease(.96,1.5,age));
    const drop=ease(.18,.955,age);
    const base=mid+S*mix(TIP+.23,.54,drop),width=S*mix(.134,.496,drop);
    magic.globalAlpha=shower*.64;
    halo(magic,cx,y+.195*S,S*.145,S*.31,'#ffde91ae');
    air.globalAlpha=shower;
    halo(air,cx,(base+y)*.5,width*.91,(base-y)*.69,'#ffc04877');
    halo(air,cx,base,width*1.36,S*.162,'#ffb53a9c');
    halo(air,cx,base,width,S*.053,'#fff0aaab');
    for(let i=0;i<172*quality;i++){
      const p=stars[i],angle=p[3]+age*.37;
      const r=width*(.45+.57*p[0]**.3);
      magic.globalAlpha=shower*(.27+.65*p[1]);
      const px=cx+r*cos(angle),py=base+r*sin(angle)*.128+S*.06*(p[2]-.5);
      if(i%13===0)flare(magic,px,py,4+9*p[4]);
      else glint(magic,px,py,.74+3.29*p[4],'#fff5d0')
    }
  }
  air.restore();magic.restore()
}
function groundDust(opacity){
  if(opacity<=0)return;
  const t=reduced?0:time;
  air.globalAlpha=opacity;halo(air,cx,mid+S*.565,S*.49,S*.048,'#ffbd4766');
  halo(air,cx,mid+S*.566,S*.19,S*.017,'#ffe19592');
  for(let i=0;i<530*quality;i++){
    const p=stars[i],a=p[3]+t*.085,r=.066+.51*p[0];
    const x=cx+S*r*cos(a),y=mid+S*(.561+.095*r*sin(a)+.019*(p[1]-.5));
    air.globalAlpha=opacity*(1-r)*(.61+.35*sin(2*t+p[3]));
    if(i%36===0)flare(air,x,y,3+6*p[2]);
    else{air.fillStyle='#ffdc93';speck(air,x,y,p[2]+.48)}
  }
  air.globalAlpha=1
}
