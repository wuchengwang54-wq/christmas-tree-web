// One RGBA atlas for both the WebGL batch and Canvas fallback. All tiles
// retain the photographed eyes, mouth, highlights and transparent silhouette.
const tones=[[1,1,1],[1.07,1.08,1.15],[1.13,1.17,1.6],[.99,.94,.91],
 [.93,.86,.75],[.83,.74,.6],[.69,.56,.44],[.52,.71,.55],
 [.36,.5,.34],[.06,.07,.16],[.37,.17,.22],[1.4,1.6,3.4],
 [.76,.53,.48],[.54,.33,.48],[.96,.75,.67],[1.05,1.12,1.46]];
function makeAtlas(){
  const cv=document.createElement('canvas');cv.width=cv.height=512;
  const c=cv.getContext('2d',{willReadFrequently:true});
  c.imageSmoothingQuality='high';
  c.drawImage(skin,2,2,124,124);
  const original=c.getImageData(0,0,128,128),tile=c.createImageData(128,128);
  for(let j=0;j<tones.length;j++){
    const color=tones[j],d=tile.data,src=original.data;
    for(let i=0;i<d.length;i+=4){
      for(let k=0;k<3;k++)d[i+k]=src[i+k]*color[k];
      d[i+3]=src[i+3]
    }
    c.putImageData(tile,(j%4)*128,(j>>2)*128)
  }
  return cv
}
let atlas,renderer,use2d=false,scale=1,quality=1;
const weak=(navigator.hardwareConcurrency||6)<=4||(navigator.deviceMemory||6)<=3;
function gpu(cv){
  const g=cv.getContext('webgl',{alpha:true,depth:false,stencil:false,antialias:false});
  if(!g)throw Error('WebGL unavailable');
  const program=g.createProgram();
  function compile(type,code){
    const s=g.createShader(type);g.shaderSource(s,code);g.compileShader(s);
    if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));
    g.attachShader(program,s);g.deleteShader(s)
  }
  compile(g.VERTEX_SHADER,`attribute vec4 vertex;attribute float opacity;
    uniform vec2 view;varying mediump vec2 uv;varying lowp float alpha;
    void main(){gl_Position=vec4(vertex.xy*view+vec2(-1.,1.),0.,1.);
      uv=vertex.zw;alpha=opacity;}`);
  compile(g.FRAGMENT_SHADER,`precision mediump float;
    varying mediump vec2 uv;varying lowp float alpha;uniform sampler2D image;
    void main(){gl_FragColor=texture2D(image,uv)*alpha;}`);
  g.linkProgram(program);
  if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program));
  g.useProgram(program);g.enable(g.BLEND);
  g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
  const texture=g.createTexture();g.bindTexture(g.TEXTURE_2D,texture);
  g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,atlas);
  g.generateMipmap(g.TEXTURE_2D);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
  const view=g.getUniformLocation(program,'view'),data=new Float32Array(8000*30);
  g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,data.byteLength,g.DYNAMIC_DRAW);
  ['vertex','opacity'].forEach((name,i)=>{
    const id=g.getAttribLocation(program,name);g.enableVertexAttribArray(id);
    g.vertexAttribPointer(id,i?1:4,g.FLOAT,false,20,i*16)
  });
  let p=0;
  // Reuse one bounded vertex buffer even on a full fireworks frame.
  function flush(){
    if(!p)return;
    g.bufferSubData(g.ARRAY_BUFFER,0,data.subarray(0,p));
    g.drawArrays(g.TRIANGLES,0,p/5);p=0
  }
  function vertex(x,y,u,v,a){data[p++]=x;data[p++]=y;data[p++]=u;data[p++]=v;data[p++]=a}
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()},{once:true});
  return {
    start(){p=0;g.viewport(0,0,cv.width,cv.height);g.uniform2f(view,2/W,-2/H);g.clear(g.COLOR_BUFFER_BIT)},
    egg(x,y,h,k,a){
      if(p+30>data.length)flush();
      const w=h*ASPECT*.5,r=h*.5,u=(k%4)*.25,v=(k>>2)*.25;
      vertex(x-w,y-r,u,v,a);vertex(x+w,y-r,u+.25,v,a);vertex(x-w,y+r,u,v+.25,a);
      vertex(x+w,y-r,u+.25,v,a);vertex(x+w,y+r,u+.25,v+.25,a);vertex(x-w,y+r,u,v+.25,a)
    },
    end:flush
  }
}
function cpu(cv){
  const c=cv.getContext('2d');
  return {
    start(){c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,W,H)},
    egg(x,y,h,k,a){
      c.globalAlpha=a;c.drawImage(atlas,k%4*128,(k>>2)*128,128,128,x-h*ASPECT/2,y-h/2,h*ASPECT,h)
    },
    end(){c.globalAlpha=1}
  }
}
function fallback(){
  const old=$('lights'),cv=old.cloneNode(false);old.replaceWith(cv);
  use2d=true;renderer=cpu(cv);cv.dataset.renderer='canvas2d';resolution();
  if(fire)seedFireworks()
}
function initRenderer(){
  atlas=makeAtlas();
  if(params.get('render')==='2d')return fallback();
  try{renderer=gpu($('lights'));$('lights').dataset.renderer='webgl'}catch(e){fallback()}
}
function resolution(){
  scale=Math.min(dpr,quality<.6?1.3:2,Math.sqrt((use2d?1800000:3500000)/(W*H)));
  for(const id of ['lights','magic','air']){
    const cv=$(id);cv.width=Math.round(W*scale);cv.height=Math.round(H*scale)
  }
}
// The same cone function is used for the flight, ribbon and star trail.
const tiers=[0,.112,.234,.366,.508,.662,.826,1.001];
const point=new Float32Array(3),bins=new Int32Array(192);
let count,pitch,treePosition,nailongPosition,scatterPosition,startPosition,currentPosition,
  color,phase,delay,speed,feature,radius,alpha,screen,links,band,drift;
function seedParticles(budget){
  const targets=samplePortrait(budget);count=targets.length;pitch=targets.pitch;
  const floats=(n=1)=>new Float32Array(count*n);
  treePosition=floats(3);nailongPosition=floats(3);scatterPosition=floats(3);
  currentPosition=floats(3);startPosition=floats(3);screen=floats(4);
  color=floats(2);phase=floats();delay=floats();speed=floats();
  feature=floats();radius=floats(2);alpha=floats();band=floats();drift=floats();
  links=new Int32Array(count);
  const trees=[],ribbons=Math.round(count*.15/.85);
  for(let i=0;i<count;i++){
    let x,y,z,b=-1,r;
    if(i<ribbons){
      b=1-Math.pow(1-(i+.5)/ribbons,.64);
      helix(b,point);
      x=point[0];y=point[1];z=point[2];r=.005+.006*rnd()+.009*(i%11===0)
    }else{
      const u=((i-ribbons+rnd())/(count-ribbons))**.563;
      const a=i*2.399963+rnd()*.24;
      let j=0;while(j<6&&u>tiers[j+1])j++;
      const l=(u-tiers[j])/(tiers[j+1]-tiers[j]);
      const edge=.474*(u+.021)**.884*(.63+.37*l**.87+.017*sin(9*a+31*u));
      const reach=edge*(.46+.55*rnd()**.36);
      x=reach*sin(a);z=reach*cos(a);
      y=u*.955-.478+.008*sin(4*a+12*u)+.006*sin(11*a+24*u)*u;
      r=(.0065+.011*rnd()**2+(rnd()<.105?.012+.014*rnd():0))*(.82+.24*u)
    }
    trees.push([x,y,z,r,b])
  }
  trees.sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
  for(let i=0;i<count;i++){
    const f=targets[i],p=trees[i],k=i*3;
    for(let j=0;j<3;j++){treePosition[k+j]=p[j];nailongPosition[k+j]=f[j]}
    feature[i]=f[3];band[i]=p[4];
    radius[2*i]=p[3]*Math.sqrt(4000/count)**.62;
    radius[2*i+1]=f[5]*pitch*.825;
    color[2*i]=p[4]>=0?15:rnd()<.34?3:0;color[2*i+1]=f[4];
    phase[i]=TAU*rnd();delay[i]=rnd();speed[i]=.95+2*rnd();drift[i]=rnd();
    const angle=TAU*rnd(),range=.27+.7*rnd()**.65;
    scatterPosition[k]=range*cos(angle);
    scatterPosition[k+1]=p[1]*.68+(rnd()-.5)*.86;
    scatterPosition[k+2]=range*sin(angle)
  }
  seedBloom();seedFireworks();
  $('lights').dataset.particles=count
}
function projectParticles(){
  bins.fill(-1);
  const ca=cos(rotation),sa=sin(rotation),pa=cos(pose.angle),pb=sin(pose.angle);
  const isIntro=mode==='intro',moving=mode==='morph',t=elapsed;
  const age=isIntro?t-OPEN:4,emerging=age<1.84;
  const driftAngle=.26*t,sc=cos(driftAngle),ss=sin(driftAngle);
  // Capture the live, projected positions at the end of anticipation. Delayed
  // particles retain these poses until their own departure time.
  if(moving&&!reduced&&t>=.5&&lastElapsed<.5)startPosition.set(currentPosition);
  const scatterX=Math.min(1,(mobile?.86:.74)*W/S);
  const scatterY=Math.min(1,.74*H/S);
  for(let i=0;i<count;i++){
    const k=i*3,j=i*4,h=i*2,ph=phase[i],d=delay[i];
    const pulse=sin(ph+(reduced?0:time)*speed[i]),u=treePosition[k+1]+.5;
    let out=0,into=0;
    if(moving){
      const edge=Math.min(1,Math.hypot(nailongPosition[k],nailongPosition[k+1])*2);
      const wait=reverse?.6*(1-edge)+.24*d:.72*d;
      out=ease(.5+wait,1.62+wait,t);
      const arrive=3.3+.93*d+.42*(reverse?1-u:1-edge);
      into=ease(arrive,arrive+1.76,t)
    }
    if(moving&&reduced){out=into=ease(.45,6.3,t)}
    const cloud=reduced?0:out*(1-into),body=reverse&&moving?1-out:mode==='egg'?1:moving?into:0;
    const crown=1-cloud-body;
    let x=0,y=0,z=0;
    if(crown>0){
      const tx=treePosition[k],tz=treePosition[k+2];
      z=tz*ca-tx*sa;
      const depth=1/(1-.21*z);
      x=(tx*ca+tz*sa)*depth;
      y=treePosition[k+1]+.136*z+.0027*pulse;
    }
    const front=ease(-.15,.32,z),ribbon=band[i]>=0;
    let r=radius[h]*(.75+.51*front)*(.97+.047*pulse);
    let tone=ribbon?15:z<-.16?13:z<-.04?12:z<.055?14:color[h];
    let light=(ribbon?.98:.95)*(.42+.58*ease(-.28,.13,z))*(.94+.06*pulse);
    if(!ribbon&&radius[h]>.027&&z>.02){light=1;tone=0}
    if(emerging){
      const f=joinTree(i,age,u),p=bloomPoint(i,age);
      // The shell folds inward first, following a shallow tangent as it falls.
      const wind=f*(1-f),fold=f+.83*wind;
      x=mix(p.x,x,fold)+.24*p.z*wind;
      y=mix(p.y,y,f);z=mix(p.z,z,fold)-.24*p.x*wind;
      r=mix(p.r,r,f);
      light=ease(-.08,0,age)*mix(p.light,light,f);
      if(f<.55)tone=p.tone
    }
    if(body>0){
      let bx=nailongPosition[k],by=nailongPosition[k+1];
      const f=feature[i];
      if(f===2){
        const theta=TAU*(bx/.216+.5);
        const lipOffset=by-(-.189+.021*(.55-(bx/.108)**2));
        by=mix(mouth(bx)+.35*lipOffset,-.18+.035*cos(theta),pose.o);
        bx=mix(bx,.022*sin(theta),pose.o)
      }else if(f){
        const e=pose.eyes[f===1?1:0],ex=bx-f*EYE_X,pupil=color[h+1]===9||color[h+1]===11;
        bx=f*EYE_X+ex*e.w+(pupil?e.gx:0);
        by=EYE_Y+(by-EYE_Y+(pupil?e.gy:0))*e.h+ex*e.tilt-.026*pose.joy*(1-(ex/.062)**2)
      }
      const dx=bx*pose.w,dy=by*pose.h;
      x=x*crown+(pose.x+dx*pa-dy*pb)*body;
      y=y*crown+(pose.y+dx*pb+dy*pa)*body;
      z=z*crown+nailongPosition[k+2]*body;
      r=mix(r,radius[h+1]*(1+.02*pulse),body);
      light=mix(light,1,body);
      if(body>.22+.65*drift[i])tone=color[h+1]
    }else{x*=crown;y*=crown;z*=crown}
    if(moving&&!reduced&&t>=.5&&into===0){
      const held=1-out;
      x=startPosition[k]*held;y=startPosition[k+1]*held;z=startPosition[k+2]*held
    }
    if(cloud>0){
      const sx=scatterPosition[k],sz=scatterPosition[k+2];
      const wind=sin(Math.PI*cloud);
      x+=cloud*scatterX*(sx*sc+sz*ss)+wind*.115*sin(ph+out*2);
      y+=cloud*scatterY*(scatterPosition[k+1]+.028*pulse)-wind*.16*drift[i];
      z+=cloud*(sz*sc-sx*ss);
      r=mix(r,(.009+.016*drift[i])*(1+.38*z),cloud);
      light=mix(light,.65+.29*sin(ph+t),cloud);
      if(cloud>.32)tone=z<0?14:0
    }
    currentPosition[k]=x;currentPosition[k+1]=y;currentPosition[k+2]=z;
    const px=cx+x*S,py=mid+y*S;
    if(px< -40||px>W+40||py< -40||py>H+40)continue;
    screen[j]=px;screen[j+1]=py;screen[j+2]=r*S;screen[j+3]=tone;alpha[i]=light;
    // Draw lower rows last to keep the tops of the tiny faces visible.
    const order=mix(z,feature[i]?.84:.92*nailongPosition[k+1]+.03*z,body);
    const bucket=clamp((order*92+90)|0,0,191);links[i]=bins[bucket];bins[bucket]=i
  }
  renderer.start();drawFireworks();
  for(let b=0;b<bins.length;b++){
    for(let i=bins[b];i>=0;i=links[i]){
      const j=i*4;renderer.egg(screen[j],screen[j+1],screen[j+2],screen[j+3],alpha[i])
    }
  }
  if(isIntro)bloomExtras(age);
  renderer.end()
}
