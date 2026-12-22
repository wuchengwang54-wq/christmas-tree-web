// Geometry uses tree height as its unit. Positive z faces the viewer.
const sin=Math.sin, cos=Math.cos, pow=Math.pow;
function randomSource(seed){
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
}
const palette=['#ff749f','#ff9dbc','#ffbad1','#ffd1e1','#ffe3ee','#fff6fb','#ffe2b8','#ff5d8e','#ffffff','#ffcbd4'];
const rgb=palette.map(s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255));
const R=randomSource(1225),jitter=()=>R()+R()+R()-1.5;
const HEART=-.079,GROUND=1.111;
const WOOD=0,TIPS=1,RIBBON=2,CROWN=3,DISK=4,STARS=5,UP=6,HAZE=7,ORBIT=8;
const STRIDE=14;
const populations=[90000,25000,18000,5000,40000,2000,1200,1450,24000];
// Each tier has a distinct fan of leaders. Twigs follow the leaders' lateral sweep.
const skirts=[.083,.17,.266,.366,.474,.586,.706,.833,.964];
const leaders=skirts.map((h,l)=>{
  const n=13+3*l;
  return Array.from({length:n},(_,i)=>({
    a:(i+R()*.39)*TAU/n+l*2.422,
    span:TAU/n, reach:.91+.14*R(), curl:jitter()*.94,
    slope:jitter()*.029, h, w:.446*pow(h+.012,.918)
  }))
});
function spiralPoint(u,offset=0){
  const a=-1.82+TAU*4.44*(1-u),r=.447*pow(u+.009,.91)+.015*u+.005+offset;
  return [r*sin(a),u*.969,r*cos(a)]
}
// One half of the silhouette, from the central notch through the shoulder to the tip.
function silhouette(t){
  const upper=t<.49,b=upper?t/.49:(t-.49)/.51,a=1-b;
  const x=upper?3*a*a*b*.19+3*a*b*b*.5+b*b*b*.5:
    .5*a*a*a+3*a*a*b*.5+3*a*b*b*.164;
  const y=upper?-.245*a*a*a-3*a*a*b*.529-3*a*b*b*.412-.179*b*b*b:
    -.179*a*a*a+3*a*a*b*.054+3*a*b*b*.253+.437*b*b*b;
  return [x,y]
}
const hr=randomSource(21425),noise=()=>hr()+hr()+hr()-1.5;
function destination(d,j,k){
  if(k===DISK||k===UP)return;
  // Rose silk. Sample the folds once, keeping every point still after the morph.
  const layer=hr()*.812,side=hr()<.5?1:-1;
  let t=hr(),r=Math.sqrt(hr()),depth=hr()*2-1,energy=.32;
  if(layer<.29){
    r=.94+.055*hr()+noise()*(.016+.12*hr()**3);
    depth*=.56;energy=.429;
  }else if(layer<.46){
    // Offset strands turn towards the cleft, then taper into the lower cusp.
    const strand=Math.floor(hr()*6),v=strand/5;
    const fold=sin(Math.PI*t);
    r=.945-fold*(.07+.26*v+.057*sin(t*5+side*.91+v*2))
      +noise()*(.012+.051*hr()**2);
    depth=.62+.29*v;energy=.358;
  }else if(layer<.54){
    r=1+.29*hr()**2;depth*=.48;energy=.36;
  }else{
    r=hr()**.36;energy=.245;
  }
  const [x,y]=silhouette(t);
  const z=.244*Math.sqrt(Math.max(.016,1-r*r))*depth;
  d[j+10]=x*side*r;d[j+11]=y*r;d[j+12]=z;

  d[j+13]=energy*(.24+3.25*hr()**4);
}
// Pair height quantiles without reordering the render buffer. A prefix of the
// buffer must still span the whole figure when the device lowers quality.
function pairHeights(data,n){
  function order(offset,shift){
    const counts=new Int32Array(96),buckets=new Uint8Array(n),ids=new Uint32Array(n);
    for(let i=0;i<n;i++){
      const b=clamp(Math.floor((data[i*STRIDE+offset]+shift+noise()*.071)*82),0,95);
      buckets[i]=b;counts[b]++;
    }
    for(let i=1;i<96;i++)counts[i]+=counts[i-1];
    for(let i=n-1;i>=0;i--)ids[--counts[buckets[i]]]=i;
    return ids
  }
  const src=order(1,.05),dst=order(11,.53),points=new Float32Array(n*4);
  for(let i=0;i<n;i++){
    const index=dst[i]*STRIDE+10;
    for(let j=0;j<4;j++)points[i*4+j]=data[index+j];
  }
  for(let i=0;i<n;i++){
    const index=src[i]*STRIDE+10;
    for(let j=0;j<4;j++)data[index+j]=points[i*4+j];
  }
}
function makeField(kind,n){
  const data=new Float32Array(n*STRIDE);
  for(let i=0;i<n;i++){
    const p=R(),v=R(),q=R(),a=R()*TAU;
    let x,y,z,col,lum,r,style=0,u=0;
    if(kind===WOOD||kind===TIPS||kind===STARS||kind===HAZE){
      const tier=Math.floor(9*pow(R(),.56)),set=leaders[tier],b=set[Math.floor(R()*set.length)];
      const h=b.h,w=b.w;
      let t=.06+.94*pow(R(),.47);
      if(kind===TIPS)t=.78+.23*pow(R(),.52);
      if(kind===STARS)t=.43+.59*pow(R(),.55);
      // Smaller side-branches and irregular upturned tips give the silhouette depth.
      const delta=(R()-.5)*1.95;
      const needle=sin(43*t+delta*3+tier)*.021;
      const phi=b.a+b.span*(b.curl*(1-t)+delta*(.53-.31*t))+jitter()*.023;
      const reach=w*b.reach*(t+needle-.055*delta*delta+.058*jitter());
      const depth=.063+h*.205;
      const droop=.052*w*sin(b.a*3+tier)+b.slope*(.38+h)*.75;
      y=h-depth*pow(Math.max(0,1-t),1.32)+droop*t-.043*w*pow(t,12)
        +(.007+.020*h)*jitter()+w*(.046*delta*delta-.009*cos(67*t));
      if(tier===0)y=Math.max(0,y-.025*(1-t));
      x=reach*sin(phi);z=reach*cos(phi);
      if(kind===WOOD && R()<.40){
        // Soft underlayer between the outer sprays.
        y=clamp(h-(.093+.052*h)*R(),.002,.959);
        const rr=.384*pow(y,.91)*pow(R(),.37);
        x=rr*sin(a);z=rr*cos(a);
      }
      u=clamp(y,0,1);
      col=p<.21?0:p<.49?1:p<.75?2:p<.94?3:4;
      if(t>.80&&q>.31)col=2+Math.floor(4*R());
      lum=(.15+.69*pow(v,3))*(.65+.53*t*t);
      r=1.96+2.94*pow(q,1.58);
      if(kind===TIPS){
        r=1.65+2.55*v;lum=.20+.62*q*q;col=p<.33?0:p<.69?2:p<.92?3:5;
        y+=.017*jitter();x+=.009*jitter();
      }else if(kind===STARS){
        col=p<.10?6:p<.29?2:p<.55?4:5;
        style=q<.145?1:0;r=style?14+34*v:4+7*v*v;lum=.62+R()*.8;
      }else if(kind===HAZE){
        style=2;r=31+71*q;col=p<.93?7:1;lum=.021+.039*v;
      }
    }else if(kind===RIBBON){
      u=pow(R(),.79);
      const fine=p<.21, mist=p>.74;
      const width=(.35+u)*(mist?.024:fine?.0017:.006);
      [x,y,z]=spiralPoint(u,jitter()*width);
      y+=jitter()*width+(fine?(.009+.012*u)*(.87+.34*sin(28*u)):0);
      col=fine?(q<.6?6:5):q<.27?1:q<.54?3:5;
      r=2.1+v*3.36;lum=(fine?.76:.67)*(.69+.67*u);
      if(mist){r*=1.2;lum*=.75;col=q>.7?4:1}
      if(!fine&&v>.90){r=14+23*R();col=0;lum=.128;style=2}
      if(v<.006){style=1;r=13+27*q;col=5;lum=1.4}
    }else if(kind===CROWN){
      const fill=p<.55?.975+.058*jitter():Math.sqrt(v)*.959;
      x=.066*powSigned(sin(a))*fill;
      y=-(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))*.00377*fill;
      z=.018*jitter();r=1.48+q*1.94;
      col=p<.55?(q>.62?4:2):q<.22?2:0;
      lum=p<.55?.53:.22;style=0;
      if(v>.988){style=1;r=10+R()*22;lum=.97;col=5}
      if(q<.044){style=2;r=10+16*v;col=7;lum=.06}
    }else if(kind===DISK){
      // A thin orbital edge, a pair of spiral arms and loose dust on a tilted plane.
      let radius=.012+.765*pow(v,1.17),angle=a;
      if(p<.48){
        angle=radius*9.6+(i%2)*Math.PI+jitter()*(q<.46?.12:.66);
        radius+=.012*jitter();
      }else if(p<.67){
        radius=(p<.58?.445:.55)+(.004+.028*pow(q,4))*jitter();
        angle=a;
      }
      x=radius*sin(angle);z=radius*cos(angle)*1.16;
      y=GROUND+jitter()*(.009+.012*radius)+.004*sin(angle*2+radius*21);
      col=q<.25?1:q<.65?3:q<.93?5:6;
      r=1.62+3.43*pow(R(),2);
      lum=(.17+.86*pow(R(),3))*(1-ease(.42,.805,radius))*(.9+.20*cos(angle*3));
      u=radius;
      if(q<.008){style=1;r=10+R()*23;col=5;lum=.77*(1-ease(.38,.78,radius))}
      if(q>.985){style=2;r=14+24*R();lum*=.076;col=0}
    }else{
      const radius=.14+.38*v;
      x=radius*sin(a);z=radius*cos(a);y=q;u=R();
      lum=.20+.65*R();r=1.75+4*pow(R(),3);col=p<.52?2:5;
    }
    const j=i*STRIDE,c=rgb[col];
    data[j]=x;data[j+1]=y;data[j+2]=z;data[j+3]=r;
    data[j+4]=c[0]*lum;data[j+5]=c[1]*lum;data[j+6]=c[2]*lum;
    data[j+7]=R()*TAU;data[j+8]=style;data[j+9]=u;
    destination(data,j,kind);
  }
  if(kind!==DISK&&kind!==UP&&kind!==CROWN)pairHeights(data,n);
  for(let j=0;j<data.length;j+=STRIDE){
    if(data[j+8]===1)data[j+13]=1.12;
    if(data[j+8]===2)data[j+13]=.032;
  }
  return {kind,n,data}
}
function powSigned(x){return x*x*x}
function makeFlake(){
  const cv=document.createElement('canvas');cv.width=cv.height=72;
  const c=cv.getContext('2d');c.translate(36,36);c.strokeStyle='#fffaff';c.lineCap='round';c.lineWidth=2.6;
  for(let i=0;i<6;i++){
    c.rotate(TAU/6);c.beginPath();c.moveTo(0,0);c.lineTo(0,-32);
    for(let s of [-1,1]){
      c.moveTo(0,-21);c.lineTo(s*5,-26);
      c.moveTo(0,-13);c.lineTo(s*8,-21);
      c.moveTo(0,-10);c.lineTo(s*8.66,-5);
    }
    c.stroke();
  }
  return cv;
}
function glowSprite(col,style){
  const cv=document.createElement('canvas');const w=style?64:20;
  cv.width=cv.height=w;const g=cv.getContext('2d');g.translate(w/2,w/2);g.scale(w/2,w/2);
  const fill=g.createRadialGradient(0,0,0,0,0,1);
  const stops=style===1?[[0,'ff'],[.115,'90'],[.28,'2a'],[.56,'08'],[1,'00']]:
    style===2?[[0,'cc'],[.33,'76'],[.62,'1b'],[1,'00']]:[[0,'ff'],[.18,'fc'],[.32,'ad'],[.53,'31'],[.78,'09'],[1,'00']];
  for(const [pos,alpha] of stops)fill.addColorStop(pos,col+alpha);
  g.fillStyle=fill;g.fillRect(-1,-1,2,2);
  if(style===1){
    g.beginPath();g.moveTo(0,-1);
    for(let j=0;j<4;j++){g.bezierCurveTo(.018,-.075,.075,-.018,1,0);g.rotate(Math.PI/2)}
    g.fillStyle=col;g.fill()
  }
  return cv;
}
const flake=makeFlake(),sprites=[0,1,2].map(k=>palette.map(col=>glowSprite(col,k)));
const snowRandom=randomSource(505);
const snow=Array.from({length:2710},(_,i)=>{
  const f=snowRandom(),d=f<.55?0:f<.85?1:f<.977?2:3;
  return {d,x:snowRandom(),y:snowRandom(),p:snowRandom()*TAU,
    speed:[7,15,28,41][d]*(.72+snowRandom()*.57),radius:[2.7,4.05,6.48,14][d]*(.72+snowRandom()*.66),
    crystal:d===3&&i%3!==0||d===2&&i%11===0};
});
function celebration(c,g){
  if(reduced)return;
  const X=g.X,Y=g.Y+g.S*g.alt,D=g.S*g.diameter;
  if(g.morph>.88){
    for(let i=0;i<8;i++){
      const t=(time*.216+i*.38197)%1,a=i*2.399;
      const x=X+D*((i%2?1:-1)*(.25+.26*sin(a)**2)+.05*sin(a+t*5));
      const y=Y+D*(.44-.99*t);
      const w=(.008+.012*cos(a)**2)*D;
      c.globalAlpha=.52*sin(Math.PI*t)**2*ease(.88,1,spread);
      c.strokeStyle='#ff93bb';c.lineWidth=1.24*g.sc;
      c.beginPath();c.moveTo(x,y+w);
      for(const side of [1,-1]){
        if(side<0)c.moveTo(x,y+w);
        c.bezierCurveTo(x+side*2*w,y-.4*w,x+side*.63*w,y-1.47*w,x,y-.52*w)
      }
      c.stroke();
    }
  }
}
let sparks=[],hearts=[];
function burst(x,y,crown=false){
  const n=crown?144:54;
  for(let i=0;i<n;i++){
    const a=i*TAU/n,v=(crown?48:29)+Math.random()*(crown?118:94);
    sparks.push({x,y,dx:v*cos(a),dy:v*sin(a)-26,t:time,d:.69+R()*.8,col:crown||loose?i%2?2:4:6,r:4+R()*6,k:i%8===0?1:0})
  }
  if(crown){
    for(let i=-3;i<=3;i++)hearts.push({x,y,t:time,dx:i*29,dy:-31-R()*55,s:5+R()*7});
  }
  if(sparks.length>520)sparks.splice(0,sparks.length-520);
  if(hearts.length>35)hearts.splice(0,hearts.length-35);
}
function sprite(c,x,y,r,col,alpha,k=0){
  if(alpha<.008||r<.1)return;
  c.globalAlpha=Math.min(1,alpha);
  c.drawImage(sprites[k][col],x-r/2,y-r/2,r,r)
}
function atmosphere(c,g){
  const {X,Y,S,sc}=g;
  c.globalCompositeOperation='lighter';
  const n=Math.round((use2d?.32:weak?.56:mobile?.76:1)*Math.min(2710,677+W*H/472)*(.50+.50*quality));
  const sf=clamp(Math.min(W,H)/705,.74,1.45);
  for(let i=0;i<n;i++){
    const f=snow[i],p=f.p,t=time*(reduced?.21:1),k=f.d;
    const x=(f.x*(W+94)+27*sin(.3*t+p)+t*(1.2+k*.54)+W+94)%(W+94)-47;
    const y=(f.y*(H+80)+f.speed*t)%(H+80)-40;
    const near=Math.abs(x-X)<.47*S&&y>Y&&y<Y+S;
    let alpha=(.67+.29*sin(p+time*1.29))*[.68,.95,.98,.65][k];
    if(near)alpha*=.55-.25*spread;
    const inText=mobile?y>H*.692&&y<H*.88:y>H*.21&&y<H*.72&&x>W*.54;
    if(inText)alpha*=.33;
    if(f.crystal){
      const r=f.radius*sf*(k===2?1.8:1.31);
      c.save();c.translate(x,y);c.rotate(p+t*.4);c.globalAlpha=alpha*.88;
      c.drawImage(flake,-r/2,-r/2,r,r);c.restore();
    }else sprite(c,x,y,f.radius*sf,near?3:8,alpha,k===3?2:0)
  }
  // The first light sweeps round the disk, then winds along the tree.
  const floorY=Y+S*GROUND;
  // Two interrupted, slowly orbiting glints in the stellar disk.
  const orbit=ease(.24,1.79,intro);
  if(orbit>0){
    c.save();c.translate(X,floorY);
    for(let k=0;k<(use2d?2:3);k++){
      const rx=S*[.548,.447,.32][k]*orbit,ry=rx*.166;
      const angle=time*(k===0?.16:-.24)+[.36,3.68,1.98][k];
      const path=(r,h,start,end)=>{
        c.beginPath();c.ellipse(0,0,r,h,0,start,end);c.stroke();
      };
      c.lineWidth=sc*.88;c.strokeStyle='#ffc0dc';c.globalAlpha=.14*orbit;
      path(rx,ry,0,TAU);
      const tail=1.93,segments=use2d?8:weak?12:19;
      for(let j=0;j<segments;j++){
        const start=angle-(j+1)*tail/segments;
        c.globalAlpha=.68*orbit*(1-j/segments);c.lineWidth=sc*1.19;
        path(rx,ry,start,start+tail/segments+.001);
        c.globalAlpha=.08*orbit*(1-j/segments);c.lineWidth=sc*5;
        path(rx,ry,start,start+tail/segments+.001);
      }
      sprite(c,cos(angle)*rx,sin(angle)*ry,22*sc,5,.89*orbit,1);
    }
    c.restore();
  }
  let flash=(.84+.16*cos(time*2.1))*ease(0,1.12,intro);
  c.save();c.translate(X,floorY);c.scale(1,.092);
  sprite(c,0,0,S*.97,7,.42*flash,2);
  sprite(c,0,0,S*.57,2,.62*flash,2);
  sprite(c,0,0,S*.19,5,.95*flash,2);
  c.restore();
  sprite(c,X,floorY,S*.21,1,.68*flash,2);
  sprite(c,X,floorY,S*.051,5,.83*flash,1);
  if(intro<1.98){
    for(let i=0;i<110;i++){
      const t=Math.max(0,intro-i*.005),a=t*6.7,r=.55*ease(.18,1.62,t);
      const x=X+S*r*sin(a),y=floorY+S*r*cos(a)*.144;
      sprite(c,x,y,i===0?57*sc:(10-i*.065)*sc,5,(1-i/110)*(1-ease(1.3,1.98,intro)),i===0?1:0);
    }
  }
  const travel=ease(3.67,5.74,intro);
  const fly=(1-ease(5.72,6.24,intro))*ease(3.56,3.88,intro)+(intro>7?pow(Math.max(0,sin(time*.43)),3)*.84:0);
  if(fly>.01&&spread<1){
    const q=intro<7?travel:((time*.43%TAU)/Math.PI);
    for(let i=0;i<139;i++){
      const u=1-q+i*.00067;if(u>1||u<0)continue;
      const [x,y,z]=spiralPoint(u),px=x*g.ca+z*g.sa,pz=z*g.ca-x*g.sa;
      const l=fly*(1-spread)*(1-i/139)*(.23+.77*ease(-.11,.06,pz));
      sprite(c,X+S*px,Y+S*(y+.146*pz),i===0?53*sc:sc*(7.4-.037*i),i%2?6:5,l,i===0?1:0)
    }
  }
  const cy=Y+S*HEART,shine=ease(5.24,5.98,intro)*(1-spread);
  sprite(c,X,cy,.275*S,0,shine*.56,2);
  sprite(c,X,Y-.012*S,sc*16,5,shine*.92,1);
  sprite(c,X+.049*S,cy-.038*S,sc*21,5,shine*(.59+.41*sin(time*2)),1);
  sprite(c,X,cy,.45*S,3,.71*(1-ease(5.72,6.43,intro))*ease(5.38,5.72,intro),2);
  if(spread>.74){
    // A few pinpricks of light in the folds. Never trace the outline.
    const D=S*g.diameter;
    for(let i=0;i<7;i++){
      const f=Math.max(0,cos(time*(.96+.092*i)+i*4.8))**9;
      if(f<.018)continue;
      const pt=silhouette([.135,.25,.408,.738,.614,.902,.304][i]);
      const px=pt[0]*(i%2?.966:-.947),py=pt[1]*.958;
      const dx=px*g.hc+.07*g.hs,dz=.07*g.hc-px*g.hs;
      const alpha=f*ease(.74,1,spread)*ease(-.14,.07,dz);
      const ax=X+D*dx,ay=Y+S*g.alt+D*(py+.057*dz);
      sprite(c,ax,ay,D*.123,1,.27*alpha,2);
      sprite(c,ax,ay,D*.075,5,.96*alpha,1)
    }
  }
  orbitLights(c,g);
  celebration(c,g);
  for(let i=sparks.length-1;i>=0;i--){
    const p=sparks[i],f=(time-p.t)/p.d;if(f>=1){sparks.splice(i,1);continue}
    const v=f*(1.53-.72*f);
    sprite(c,p.x+v*p.dx,p.y+v*p.dy+64*f*f,p.r*(p.k?3.25:1.2)*(1-.6*f),p.col,1-f*f,p.k)
  }
  for(let i=hearts.length-1;i>=0;i--){
    const h=hearts[i],f=(time-h.t)/1.55;if(f>=1){hearts.splice(i,1);continue}
    const x=h.x+h.dx*Math.sqrt(f),y=h.y+h.dy*f+Math.abs(h.dx)*f*.42;
    for(let j=0;j<40;j++){
      const a=TAU*j/40;
      sprite(c,x+h.s*powSigned(sin(a)),y-h.s*(.77*cos(a)-.31*cos(2*a)-.11*cos(3*a)-.06*cos(4*a)),3.2,2,(1-f)*.89)
    }
  }
  c.globalAlpha=1;
}
