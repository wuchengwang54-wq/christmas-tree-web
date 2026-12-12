// Shared projection and point sprites for both renderers. Based on scene.py (MIT).
const colors=['#ff538c','#ff90b8','#ffd3df','#fff2e9','#cc91ff','#ffd28b','#fff5bc','#fffaff','#fc6eac'];
const rgb=colors.map(s=>[1,3,5].map(n=>parseInt(s.slice(n,n+2),16)/255));
function gpu(cv){
  const g=cv.getContext('webgl',{alpha:true,depth:false,stencil:false,antialias:false,preserveDrawingBuffer:false,powerPreference:'low-power'});
  if(!g)throw Error('No WebGL');
  const program=g.createProgram();
  function compile(type,code){
    const s=g.createShader(type);g.shaderSource(s,code);g.compileShader(s);
    if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));
    g.attachShader(program,s);g.deleteShader(s);
  }
  compile(g.VERTEX_SHADER,`attribute vec4 point;attribute vec4 color;
    uniform vec3 view;varying lowp vec4 tint;varying mediump float kind;
    void main(){gl_Position=vec4(point.xy*view.xy+vec2(-1.,1.),0.,1.);
    gl_PointSize=max(1.,point.z*view.z);kind=point.w;tint=color;}`);
  compile(g.FRAGMENT_SHADER,`precision mediump float;
    varying lowp vec4 tint;varying mediump float kind;
    void main(){vec2 p=abs(2.*gl_PointCoord-1.);float d=dot(p,p);
    float a=exp(-d*6.)*.30+exp(-d*33.);
    if(kind>1.5)a=exp(-d*4.5)*.58;
    else if(kind>.5){float crossLight=pow(max(0.,1.-sqrt(p.x)-sqrt(p.y)),2.);
      a=exp(-d*7.)*.13+exp(-d*158.)+crossLight*2.5;}
    gl_FragColor=vec4(tint.rgb,min(1.,a*tint.a));}`);
  g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error('Shader link');
  g.useProgram(program);g.enable(g.BLEND);g.blendFuncSeparate(g.SRC_ALPHA,g.ONE,g.ONE,g.ONE_MINUS_SRC_ALPHA);
  const data=new Float32Array(8*50000),buf=g.createBuffer(),view=g.getUniformLocation(program,'view');
  g.bindBuffer(g.ARRAY_BUFFER,buf);g.bufferData(g.ARRAY_BUFFER,data.byteLength,g.DYNAMIC_DRAW);
  ['point','color'].forEach((n,i)=>{const id=g.getAttribLocation(program,n);g.enableVertexAttribArray(id);g.vertexAttribPointer(id,4,g.FLOAT,false,32,i*16)});
  let p=0;
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()},{once:true});
  return {
    start(){p=0;g.viewport(0,0,cv.width,cv.height);g.uniform3f(view,2/W,-2/H,scale);g.clear(g.COLOR_BUFFER_BIT)},
    dot(x,y,r,col,a,k=0){
      if(a<.006)return;const v=rgb[col];
      data[p++]=x;data[p++]=y;data[p++]=r;data[p++]=k;
      data[p++]=v[0];data[p++]=v[1];data[p++]=v[2];data[p++]=a
    },
    end(){g.bufferSubData(g.ARRAY_BUFFER,0,data.subarray(0,p));g.drawArrays(g.POINTS,0,p/8)}
  }
}
function cpu(cv){
  const c=cv.getContext('2d'),sprites=[];
  for(let k=0;k<3;k++)for(let color of colors){
    const tile=document.createElement('canvas'),n=k===0?16:64;
    tile.width=tile.height=n;const ctx=tile.getContext('2d'),r=n/2;
    const g=ctx.createRadialGradient(r,r,0,r,r,r);
    const stops=k===2?[[0,'b0'],[.5,'30'],[1,'00']]:k===1?[[0,'fa'],[.16,'35'],[.6,'06'],[1,'00']]:[[0,'ff'],[.14,'ef'],[.26,'78'],[.5,'1f'],[1,'00']];
    for(let [v,a] of stops)g.addColorStop(v,color+a);
    ctx.fillStyle=g;ctx.fillRect(0,0,n,n);if(k===1)glint(ctx,r,r,r*.66,color);
    sprites.push(tile);
  }
  return {start(){c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,W,H);c.globalCompositeOperation='lighter'},
    dot(x,y,r,col,a,k=0){
      if(a<.023)return;
      c.globalAlpha=Math.min(1,a);c.drawImage(sprites[k*colors.length+col],x-r*.5,y-r*.5,r,r)
    },end(){}};
}
let renderer,use2d=false,quality=1,scale=1;
const weak=(navigator.hardwareConcurrency||6)<=4||(navigator.deviceMemory||6)<=3;
function fallback(){
  if(use2d)return;
  const old=$('lights'),cv=old.cloneNode(false);old.parentNode.replaceChild(cv,old);
  use2d=true;renderer=cpu(cv);quality=weak?.38:.64;cv.dataset.renderer='canvas2d';resolution()
}
function resolution(){
  const cv=$('lights');
  scale=Math.min(dpr,quality<.55?1.2:quality<.82?1.6:2.2,Math.sqrt((use2d?1450000:3200000)/(W*H)));
  cv.width=Math.round(W*scale);cv.height=Math.round(H*scale);
}
function initRenderer(){
  try{
    if(params.get('render')==='2d')throw Error();
    renderer=gpu($('lights'));quality=weak?.49:1;$('lights').dataset.renderer='webgl';
  }catch(e){fallback()}
}
// Seven asymmetrical skirts, a helical ribbon and a front-facing heart.
const rnd=randomSource(1225),sin=Math.sin,cos=Math.cos;
const tiers=[0,.109,.227,.353,.492,.645,.809,1.006];
function noise(){return rnd()+rnd()+rnd()-1.5}
function cloud(n,kind){
  const pts=[];
  for(let i=0;i<n;i++){
    let u=rnd()**.59,a=rnd()*TAU,x,z,y,r,col,light,sprite=0;
    const pick=rnd(),spark=rnd(),phase=rnd()*TAU;
    if(kind===0){
      const v=u+.016*sin(3*a+10*u);
      let j=0;while(j<6&&v>tiers[j+1])j++;
      const l=clamp((v-tiers[j])/(tiers[j+1]-tiers[j]),0,1);
      const branch=.025*sin(13*a+37*u)+.033*sin(7*a+62*u);
      const reach=.475*(u+.015)**.89*(.64+.36*l**.81+branch);
      const radius=reach*(.19+.86*rnd()**.29)+.011*u*noise();
      x=radius*sin(a);z=radius*cos(a);y=u+.013*noise()*(.45+u)+.01*sin(7*a+u*18)*u;
      col=pick<.27?0:pick<.53?1:pick<.71?2:pick<.83?4:pick<.92?8:pick<.97?5:3;
      light=(.37+.79*rnd()**2)*(.53+.78*l*l);
      r=2.65+3.65*rnd()**2;
      if(spark>.959){r=6+rnd()*7;light=.89;col=pick<.3?5:pick<.62?3:1}
      if(spark>.995){r=15+26*rnd();sprite=1;light=1;col=pick>.5?6:3}
      if(spark<.017){sprite=2;r=32+44*rnd();light=.10;col=0}
    }else if(kind===1){
      u=rnd();const band=i%6===0?1:0;
      a=-1.75+TAU*4.58*(1-u)+.018*noise();
      const radius=.466*(u+.017)**.90*(1+.024*sin(27*u))+.014*noise();
      x=radius*sin(a);z=radius*cos(a);y=u*.99+(.007+.014*u)*noise()**3+band*.018;
      col=band?5:pick<.38?8:pick<.68?1:pick<.9?2:3;
      r=3.55+4.5*rnd();light=band?.92:.83;
      if(spark<.17){sprite=2;r=14+26*rnd();light=.255;col=band?5:0}
      if(spark>.987){sprite=1;r=14+rnd()*18;light=1;col=pick>.55?3:6}
    }else if(kind===2){
      const f=(pick<.4?Math.sqrt(rnd()):.98+.083*noise())*.00382;
      x=16*sin(a)**3*f;y=-(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))*f*.91;z=0;
      r=2.7+rnd()*3.4;light=pick<.4?.35:.69;col=i%5===0?2:pick<.4?0:1;
      if(spark>.989){sprite=1;r=17;col=3;light=.94}
    }else{
      const radius=.05+rnd()**1.3*.83;
      x=radius*sin(a);z=radius*cos(a);y=1.043+.017*noise();
      col=pick<.38?1:pick<.66?5:2;r=1.9+rnd()*4;light=(1-radius)*(.14+rnd()**3);
      if(spark>.989){r=18;sprite=1;light=.67}
    }
    const dist=.16+.57*rnd()**.6,theta=rnd()*TAU;
    pts.push({x,y,z,r,col,light,sprite,phase,speed:1.2+3.3*rnd(),dx:dist*sin(theta),dz:dist*cos(theta),dy:rnd()*1.3-.17});
  }
  return pts;
}
const groups=[cloud(21100,0),cloud(5600,1),cloud(1000,2),cloud(3000,3)];
const snow=Array.from({length:560},()=>[rnd(),rnd(),rnd()*TAU,rnd(),rnd()]);
let sparks=[];
function burst(x,y){
  for(let i=0;i<54;i++){
    const a=rnd()*TAU,v=34+Math.random()*115;
    sparks.push({x,y,dx:v*cos(a),dy:v*sin(a)-40,t:time,d:.65+rnd()*.83,r:4+rnd()*6,k:i%6===0?1:0});
  }
  if(sparks.length>378)sparks.splice(0,sparks.length-378)
}
function draw(){
  renderer.start();const dot=renderer.dot;
  const n=Math.min(560,Math.round((W*H/2700+84)*quality));
  for(let i=0;i<n;i++){
    const [a,b,p,f,q]=snow[i],x=a*(W+36)-18+sin(p+time*.37)*14;
    const y=(b*(H+50)+time*(7+19*f))%(H+50)-25;
    dot(x,y,(3+q**3*9)*(i%16?1:2.7),i%5?7:5,(.29+.38*f)*(.78+.22*sin(time*1.8+p)),i%16===0?2:0);
  }
  const S=size*zoom,X=cx,Y=cy+size*.5-S*.5,t=intro;
  const sc=clamp(S/460,.65,1.9),heart=1+.045*sin(time*3);
  const reveal=ease(.14,1.94,t),scatter=ease(0,1,spread);
  const glow=(1-scatter)*reveal;
  dot(X,Y+S*.58,S*1.22,0,.17*glow,2);
  dot(X,Y-S*.065,S*.31,0,.58*glow*ease(1.72,2.28,t),2);
  dot(X,Y+S*1.04,S*.37,1,.64*glow,2);
  let count=0;
  for(let j=0;j<4;j++){
    const pts=groups[j],density=quality*(use2d?.56:1)*(mobile?.76:1);
    const len=Math.floor(pts.length*density),gain=Math.min(2.1,Math.pow(1/density,.36));
    const angle=j===3?time*.052:rotation+(j===1?.29+.09*sin(time*.74):0);
    const ca=cos(angle),sa=sin(angle);
    const flash=j===2?ease(1.67,2.23,t):j===3?ease(.1,1.12,t):1;
    if(flash<=0)continue;
    count+=len;
    for(let i=0;i<len;i++){
      const p=pts[i],s=sin(p.phase+time*p.speed),k=p.sprite;
      let x=p.x*ca+p.z*sa,z=p.z*ca-p.x*sa,y=p.y+z*(j===3?.13:.147);
      let a=p.light*flash*(k===1?.09+1.16*((s+1)*.5)**4:.76+.24*s);
      if(j===0)a*=clamp(.81+z*1.24,.32,1.28);
      if(j===1)a*=(.18+1.12*ease(-.075,.064,z))*(.42+.72*p.y);
      if(j===2){x=p.x*heart;y=p.y*heart-.068}
      if(j<2&&t<2.28){
        const growth=j===0?ease(.13+(1-p.y)*.89,1.04+(1-p.y)*.92,t):ease(.54+(1-p.y)*1.21,1.02+(1-p.y)*1.21,t);
        const remain=1-growth,wind=remain*growth;
        x=x*growth+wind*(1.12*sin(p.phase+5*growth)+.54*sin(13*growth));
        y=y*growth+remain*1.04-wind*(.35+p.dx);a*=growth;
      }
      if(scatter>0&&j!==3){
        const f=scatter*(.95+.05*s),wind=sin(f*3.14);
        x+=(p.dx*ca+p.dz*sa-x)*f+.2*wind*sin(p.phase);
        y+=(p.dy-y)*f+.2*wind*cos(p.phase);a=a*(1-.46*f)+.13*f;
      }
      dot(X+x*S,Y+y*S,p.r*sc*(k===2?1:k===1?(use2d?.79:1):gain),p.col,a*(k===2?gain:use2d&&k===0?1.21:1),k);
    }
  }
  if(t<2.3){
    const head=ease(.12,2.07,t);
    for(let i=0;i<530;i++){
      const u=head-i*.00032;if(u<0)break;
      const r=.466*(1-u)**.9,x=sin(-1.46+TAU*4.58*u+rotation)*r;
      const y=1-u+.147*r*cos(-1.46+TAU*4.58*u+rotation);
      dot(X+S*x+noise()*i*.049,Y+S*y+noise()*i*.049,i?4:72,i%3?5:2,(1-i/530)*(.98-ease(1.94,2.3,t)),i?0:1)
    }
  }
  for(let i=sparks.length-1;i>=0;i--){
    const p=sparks[i],f=(time-p.t)/p.d;
    if(f>=1){sparks.splice(i,1);continue}
    const v=f*(1.53-.72*f);
    dot(p.x+v*p.dx,p.y+v*p.dy+64*f*f,p.r*(p.k?3.25:1.2)*(1-.6*f),i%2?5:6,1-f*f,p.k)
  }
  renderer.end();return count;
}
