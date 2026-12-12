// All coordinates are in units of tree height. The portrait is a front view.
const ASPECT=572/596, EYE_X=.168, EYE_Y=-.281, EYE_R=.063;
const skin=$('portrait'), gaze={x:0,y:0};

function samplePortrait(budget){
  const cv=document.createElement('canvas');
  cv.width=572;cv.height=596;
  const c=cv.getContext('2d',{willReadFrequently:true});
  c.drawImage(skin,0,0);
  const pixels=c.getImageData(0,0,572,596).data;
  function read(x,y){
    const p=4*(Math.floor(572*(x+.5))+572*Math.floor(596*(y+.5)));
    return pixels.subarray(p,p+4)
  }
  // A staggered lattice keeps the silhouette evenly filled at every density.
  const spacing=Math.sqrt(.99/budget);
  const targets=[];
  for(let row=0,y=-.5+spacing*.45;y<.5;y+=spacing*.866,row++){
    for(let x=-.5+spacing*(.28+.5*(row%2));x<.5;x+=spacing){
      const p=read(x,y);
      if(p[3]<175)continue;
      const feature=Math.hypot(Math.abs(x)-EYE_X,y-EYE_Y)<.074 ||
        (Math.abs(x)<.13 && Math.abs(y+.19)<.036);
      const s=feature?read(x,-.375):p;
      const z=.21*Math.sqrt(Math.max(0,1-4*x*x-4*y*y));
      targets.push([x+spacing*.15*(rnd()-.5),y+spacing*.12*(rnd()-.5),z,0,skinTone(s),1.22+.13*rnd()]);
    }
  }
  // Separate, denser samples for the features. These also belong to the tree.
  const step=spacing*.48;
  for(const side of [-1,1]){
    for(let y=-EYE_R;y<=EYE_R;y+=step*.87){
      for(let x=-EYE_R;x<=EYE_R;x+=step){
        const u=side*EYE_X+x,v=EYE_Y+y,p=read(u,v);
        if(Math.hypot(x,y)>EYE_R||p[0]>p[1]+5)continue;
        targets.push([u,v,.26,side,p[1]<55?9:p[0]>175?11:p[1]>128?7:8,.72]);
      }
    }
  }
  for(let x=-.108;x<=.108;x+=step*.75){
    let min=256,y0=0;
    for(let y=-.201;y<-.158;y+=1/596){
      const p=read(x,y);if(p[1]<min){min=p[1];y0=y}
    }
    if(min<160)targets.push([x,y0,.265,2,10,.54]);
  }
  targets.sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
  targets.pitch=spacing;
  return targets
}
function skinTone(s){
  if(s[0]<188)return 6;
  if(s[1]<160)return 5;
  if(s[1]<184)return 4;
  if(s[1]<200)return 3;
  if(s[1]<217)return 0;
  return s[2]>127?2:1
}
let mood=0,moodStart=0,moodDuration=5,nextMood=1,pendingMood=-1;
const pose={eyes:[{},{}]};
function expression(random=false){
  mood=random?(mood+1+Math.floor(Math.random()*5))%6:nextMood;
  nextMood=(mood+1)%6;
  moodStart=time;moodDuration=3.85+Math.random()*1.7;pendingMood=-1
}
function updateFace(t,leaving){
  let age=reduced?0:time-moodStart;
  if(!leaving&&(age>moodDuration||pendingMood>=0&&time>pendingMood)){
    expression(pendingMood>=0||Math.random()<.18);age=0
  }
  const u=age/moodDuration,fade=leaving?1-ease(0,.48,t):1;
  const v=ease(0,.18,u)*(1-ease(.73,.96,u))*fade*
    (pendingMood<0?1:ease(0,.23,pendingMood-time));
  const gazeOnly=mood===0?v:0,question=mood===1?v:0,blank=mood===2?v:0;
  const shy=mood===3?v:0,joy=mood===4?v:0,angry=mood===5?v:0;
  const surprise=leaving&&!reduced?ease(0,.25,t):0;
  const blink=ease(.035,0,Math.abs(u-.75))*gazeOnly;
  const jump=clamp((u-.17)*3.25,0,2),arc=Math.abs(sin(Math.PI*jump));
  const tremble=blank*sin(4*Math.PI*clamp((u-.35)*5,0,1));
  const squash=joy*(.05*arc-.075*(1-arc)**6);
  pose.shy=shy;pose.joy=joy;
  pose.angle=.092*question+shy*.055*sin(10*u)+.012*tremble;
  pose.hop=.105*arc*joy;
  pose.w=.825*ASPECT*(1-squash*.72);
  pose.h=.825*(1+squash+(reduced?0:.006*sin(time*2.7))+.012*tremble);
  pose.x=angry*.012*sin(85*u)*ease(.6,.42,u);
  pose.y=.485-pose.h*.5-pose.hop;
  pose.o=Math.max(blank,surprise);
  pose.curve=.021+.02*shy+.027*joy-.05*angry;
  pose.slant=question*.02;
  for(let j=0;j<2;j++){
    const e=pose.eyes[j],side=j*2-1;
    e.w=1+question*(j?-.12:.21)+surprise*.14;
    e.h=(1+question*(j?-.65:.18)-.32*shy-.9*joy-.49*angry+.15*surprise)*(1-.94*blink);
    e.gx=.012*gaze.x+.02*gazeOnly*sin(TAU*clamp((u-.08)*2.5,0,1))-side*(.021*blank+.016*angry);
    e.gy=.009*gaze.y+side*.009*blank;
    e.tilt=-side*angry*.24
  }
}
function mouth(x){
  return -.189+pose.curve*(.55-(x/.108)**2)+pose.slant*x/.108
}
// A few translucent facial highlights over the actual sampled eye and lip particles.
function faceDetails(c,a){
  if(a<=0)return;
  c.save();c.translate(cx+S*pose.x,mid+S*pose.y);c.rotate(pose.angle);
  c.scale(S*pose.w,S*pose.h);c.globalAlpha=a;c.lineCap='round';
  for(let j=0;j<2;j++){
    const side=j*2-1,e=pose.eyes[j],x=side*EYE_X;
    if(pose.shy>0){c.globalAlpha=pose.shy*a;halo(c,x*1.31,-.182,.094,.046,'#ff789add')}
    c.save();c.translate(x,EYE_Y);c.rotate(e.tilt);c.scale(e.w,e.h);
    c.globalAlpha=a*(1-pose.joy)*.58;
    c.beginPath();c.arc(0,0,EYE_R,0,TAU);c.fillStyle='#76923c';c.fill();
    c.strokeStyle='#433311';c.lineWidth=.004;c.stroke();c.clip();
    c.translate(e.gx,e.gy);
    c.globalAlpha=a*(1-pose.joy)*.9;
    c.beginPath();c.arc(0,0,.036,0,TAU);c.fillStyle='#090b0a';c.fill();
    c.beginPath();c.arc(-.013,-.018,.006,0,TAU);c.fillStyle='white';c.fill();c.restore();
    if(pose.joy>0){
      c.globalAlpha=a*pose.joy;c.beginPath();c.moveTo(x-.056,EYE_Y+.011);
      c.quadraticCurveTo(x,EYE_Y-.061,x+.056,EYE_Y+.011);
      c.lineWidth=.013;c.strokeStyle='#362018';c.stroke()
    }
  }
  c.globalAlpha=a;c.beginPath();
  for(let j=0;j<=48;j++){
    const x=(j/24-1)*.106,angle=TAU*j/48;
    c.lineTo(mix(x,.022*sin(angle),pose.o),mix(mouth(x),-.18+.035*cos(angle),pose.o))
  }
  c.lineWidth=.0065;c.strokeStyle='#592911';c.stroke();
  c.restore();
  if(pose.shy>0)for(let j=0;j<3;j++){
    const u=((time-moodStart)*.43+j/3)%1;
    c.save();c.globalAlpha=a*pose.shy*sin(Math.PI*u);
    c.translate(cx+S*((j-1)*.155+.02*sin(u*5)),mid+S*(-.322-.18*u));
    c.scale(S*.019,S*.019);c.beginPath();c.moveTo(0,1);
    c.bezierCurveTo(-2,-.35,-.5,-1.4,0,-.5);c.bezierCurveTo(.5,-1.4,2,-.35,0,1);
    c.fillStyle='#ffb2bd';c.fill();c.restore()
  }
}
// Build a local blink layer once. Interpolate from the lit skin immediately
// outside each iris, preserving the source light direction as the lids close.
let closedSkin;
function blinkLayer(){
  if(closedSkin)return closedSkin;
  const cv=document.createElement('canvas');cv.width=572;cv.height=596;
  const c=cv.getContext('2d');c.drawImage(skin,0,0);
  const tile=c.getImageData(0,0,572,596),d=tile.data;
  for(const ex of [190,382]){
    for(let y=-45;y<=45;y++)for(let x=-45;x<=45;x++){
      const r=Math.hypot(x,y);
      if(r>=45)continue;
      const sx=Math.ceil(Math.sqrt(46*46-y*y)),sy=Math.ceil(Math.sqrt(46*46-x*x));
      const k=((131+y)*572+ex+x)*4;
      for(let j=k;j<k+3;j++){
        const h=mix(d[j-4*(x+sx)],d[j+4*(sx-x)],(x/sx+1)/2);
        const v=mix(d[j-2288*(y+sy)],d[j+2288*(sy-y)],(y/sy+1)/2);
        d[j]=mix((h+v)/2,d[j],ease(41,45,r))
      }
    }
  }
  c.putImageData(tile,0,0);closedSkin=cv;return cv
}
// Open/close the eyes locally. Only the travelling hero and topper use this sprite.
function hero(c,x,y,h,angle,squash,yaw,blink,confused,alpha){
  if(alpha<=0)return;
  const width=h*ASPECT*(1-.134*sin(yaw)**2)*(1-squash*.65);
  c.save();c.globalAlpha=alpha;c.translate(x,y);c.rotate(angle);
  c.scale(width/572,h*(1+squash)/596);c.translate(-286,-298);
  if(blink<.001&&confused<.001)c.drawImage(skin,0,0);
  else{
    c.drawImage(blinkLayer(),0,0);
    for(const side of [-1,1]){
      const ex=286+96*side,ey=131,k=clamp(1-blink-confused*side*.46,.04,1.16);
      c.save();c.translate(ex,ey);
      c.beginPath();c.ellipse(0,0,41,41*k,0,0,TAU);c.clip();
      c.drawImage(skin,ex-42,ey-41,84,82,-42,-41*k,84,82*k);c.restore();
      if(k<.36){
        c.globalAlpha=alpha*ease(.36,.05,k);
        c.beginPath();c.moveTo(ex-30,ey);c.quadraticCurveTo(ex,ey+9,ex+30,ey);
        c.lineWidth=5;c.lineCap='round';c.strokeStyle='#472907';c.stroke();c.globalAlpha=alpha
      }
    }
  }
  c.restore()
}
