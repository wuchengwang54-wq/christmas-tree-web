// Static buffers stay on the GPU. Only view, clock and gesture uniforms change.
const vertexSource=`
precision highp float;
attribute vec4 pos;
attribute vec2 landing;
uniform vec2 transit; // destination scale relative to tree height, orbital time
attribute vec4 colorPhase;
attribute vec2 styleU;
uniform vec4 camera; // center, top, size, sprite scaling
uniform vec4 clip;   // x and y projection, pixel density, density compensation
uniform vec3 anim;   // time, intro, morph
uniform vec4 spin;   // tree and disk
uniform int kind;
varying mediump vec3 tint;
varying mediump float shape;
void main(){
  float x=pos.x, y=pos.y, z=pos.z, phase=colorPhase.w, t=anim.x, start=anim.y;
  float u=styleU.y, s=anim.z, light=1.;
  shape=styleU.x;
  float wave=.5+.5*sin(t*(1.5+phase*.55)+phase*7.);
  float pulse=.63+.53*wave;
  if(shape>.5 && shape<1.5)pulse=.065+1.31*wave*wave*wave*wave;
  vec2 axis=spin.xy;
  if(kind==4){
    float phi=transit.y*(.21-.149*u);
    axis=vec2(cos(phi),sin(phi));
    float size=.89;
    x*=size;z*=size;
    float f=smoothstep(.08+u*.99,.62+u*1.67,start);
    x*=f;z*=f;light=f;
  }else if(kind==3){
    float f=smoothstep(5.22,5.98,start);
    x*=f;y=y*f-.079;axis=vec2(1.,0.);light=f;
  }else if(kind==6){
    float life=fract(transit.y*.157+pos.y);
    x*=1.-.76*life;z*=1.-.76*life;y=1.111-life*(.24+.78*u);
    light=4.*life*(1.-life)*smoothstep(.88,2.05,start);
  }
  vec2 rot=vec2(x*axis.x+z*axis.y,z*axis.x-x*axis.y);
  x=rot.x;z=rot.y;
  if(kind==4)y+=z*.125;
  else if(kind!=3){
    y+=z*.146;
    if(kind==2){
      light=(.115+.885*smoothstep(-.044,.052,z))*(.62+.58*u);
      light*=smoothstep(3.63,3.98,start-(1.-u)*1.84);
      light*=.89+.18*sin(t*2.+u*27.);
    }else if(kind!=6){
      light=clamp(.84+1.28*z,.34,1.27)*(.86+.14*sin(phase+y*15.+t*.5));
      if(start<4.7){
        float f=smoothstep(1.16,2.53,start-(1.-u)*2.04-.19*sin(phase));
        float wind=4.*f*(1.-f);
        float a=phase+f*4.+u*6.;
        float b=(1.-f)*(.25+.28*sin(phase*7.));
        x=x*f+sin(a)*b+wind*.12*sin(a*2.);
        y=mix(1.111+.11*b*cos(a),y,f)-wind*(.11+.09*cos(phase));
        light*=smoothstep(0.,.28,f);
      }
    }
  }
  tint=colorPhase.rgb*light*pulse;
  float radius=pos.w;
  if(s>0.){
    float shoulder=smoothstep(.10,.25,-landing.y);
    float f=smoothstep(0.,1.,s*1.14-.14*fract(phase*3.6)+s*(1.-s)*(.56*shoulder+.12));
    float arc=4.*f*(1.-f);
    vec2 a=vec2(x,y-.5)/transit.x;
    float sway=kind==4?.009:.016;
    vec2 bend=vec2((.106+.144*shoulder)*landing.x+sway*cos(phase)+.016*sin(6.*a.y+t*1.35),
                 -sway*(.95+.87*sin(phase))-.009*cos(phase*3.+t)+.063*shoulder*(1.-smoothstep(.0,.092,abs(landing.x))));
    vec2 q=(mix(a,landing,f)+arc*bend)*transit.x;
    x=q.x;y=q.y+.5;
    float lum=1.-smoothstep(.31,.955,s);
    if(shape>.5)lum*=1.-smoothstep(.195,.735,s);
    if(kind==2||kind==3)lum*=1.-.39*smoothstep(.13,.64,s);
    tint*=lum;
  }
  if(shape>1.5)tint*=clip.w*clip.w;
  float factor=shape<.5?clip.w:1.;
  vec2 screen=camera.xy+camera.z*vec2(x,y);
  gl_Position=vec4(screen*clip.xy+vec2(-1.,1.),0.,1.);
  gl_PointSize=max(1.23,clip.z*camera.w*radius*factor);
}`;
const fragmentSource=`
precision mediump float;
varying mediump vec3 tint;
varying mediump float shape;
void main(){
  vec2 p=abs(gl_PointCoord*2.-1.);
  float d=dot(p,p);
  float a;
  if(shape<.5)a=exp(-d*13.)+exp(-d*4.8)*.22;
  else if(shape>1.5)a=exp(-d*5.)*.86;
  else{
    float f=1.-max(p.x,p.y);
    float flare=max(0.,1.-min(p.x,p.y)*28./(.12+f));
    a=exp(-d*9.)*.18+1.25*exp(-d*164.)+flare*f*f*1.52;
  }
  gl_FragColor=vec4(tint*a,1.);
}`;
const weak=(navigator.hardwareConcurrency||6)<=4||(navigator.deviceMemory||6)<=3;
let renderer,use2d=false,quality=1,scale=1,field=[],air;
function density(kind){
  const q=quality;
  if(use2d)return [ .087,.097,.158,.095,.104,.25,.14,.15 ][kind]*q;
  return Math.min(1,kind===STARS||kind===RIBBON?q**.82:q);
}
function allocate(){
  field=populations.map((n,k)=>makeField(k,Math.ceil(n*density(k))));
  reserveMatch();
}
function gain(kind){
  return Math.min(2.86,Math.pow(populations[kind]/field[kind].count,.423));
}
function gpu(canvas){
  const gl=canvas.getContext('webgl',{alpha:false,depth:false,stencil:false,antialias:false,powerPreference:'low-power'});
  if(!gl)throw Error('WebGL unavailable');
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]]){
    const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  const loc={};
  for(const name of ['kind','camera','clip','spin','anim','transit'])loc[name]=gl.getUniformLocation(program,name);
  const attrs=['pos','colorPhase','styleU','landing'].map(s=>gl.getAttribLocation(program,s));
  allocate();
  for(const f of field){
    f.buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,f.buffer);
    gl.bufferData(gl.ARRAY_BUFFER,f.data,gl.STATIC_DRAW);
    f.path=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,f.path);gl.bufferData(gl.ARRAY_BUFFER,f.target.byteLength,gl.DYNAMIC_DRAW);f.epoch=-1;
  }
  breeze.setup(gl,canvas);
  if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('WebGL initialization failed');
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()},{once:true});
  return function renderGPU(g){
    gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT);
    if(g.morph<.955){
    gl.useProgram(program);gl.enable(gl.BLEND);
    for(const attr of attrs)gl.enableVertexAttribArray(attr);
    gl.uniform4f(loc.camera,g.X,g.Y,g.S,g.sc);
    gl.uniform3f(loc.anim,reduced?time*.25:time,intro,g.morph);
    gl.uniform2f(loc.transit,g.D/g.S,orbit);
    gl.uniform4f(loc.spin,g.ca,g.sa,0,0);
    for(const f of field){
      gl.uniform1i(loc.kind,f.kind);
      gl.uniform4f(loc.clip,2/W,-2/H,scale,gain(f.kind));
      gl.bindBuffer(gl.ARRAY_BUFFER,f.buffer);
      for(let a=0;a<3;a++)gl.vertexAttribPointer(attrs[a],a===2?2:4,gl.FLOAT,false,STRIDE*4,a*16);
      gl.bindBuffer(gl.ARRAY_BUFFER,f.path);
      if(g.morph>0&&f.epoch!==flightVersion){
        gl.bufferSubData(gl.ARRAY_BUFFER,0,f.target);f.epoch=flightVersion
      }
      gl.vertexAttribPointer(attrs[3],2,gl.FLOAT,false,8,0);
      gl.drawArrays(gl.POINTS,0,f.count)
    }
    for(const attr of attrs)if(attr!==0)gl.disableVertexAttribArray(attr);
    }
    breeze.draw(g);
  };
}
// Canvas follows the same screen-space matching and timing when WebGL is unavailable.
function cpu(canvas){
  const c=canvas.getContext('2d');
  breeze.setup(null,canvas);
  for(const f of field){
    f.colors=new Uint8Array(f.n);
    for(let i=0;i<f.n;i++){
      const j=i*STRIDE,l=f.data[j+4]||1;
      const green=f.data[j+5]/l,blue=f.data[j+6]/l;
      f.colors[i]=green>blue?6:green<.43?7:green<.55?0:green<.68?1:green<.79?2:green<.86?3:green<.93?4:5;
    }
  }
  return function render2D(g){
    const {X,Y,S,sc,morph:s}=g;
    c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,W,H);c.globalCompositeOperation='lighter';
    if(s<.955)for(const f of field){
      const d=f.data,k=f.kind,ca=g.ca,sa=g.sa;
      const m=gain(k);
      if((k===CROWN&&intro<5.22)||(k===RIBBON&&intro<3.63))continue;
      for(let i=0;i<f.count;i++){
        const j=i*STRIDE,phase=d[j+7],u=d[j+9];let style=d[j+8];
        const wave=.5+.5*sin(time*(1.5+phase*.55)+phase*7);
        let x=d[j]*ca+d[j+2]*sa,z=d[j+2]*ca-d[j]*sa,y=d[j+1]+.146*z;
        let lum=d[j+4]*(style===1?.065+1.31*wave**4:.63+.53*wave);
        if(k===CROWN){
          const a=ease(5.22,5.98,intro);x=d[j]*a;y=d[j+1]*a+HEART;lum*=a
        }else if(k===DISK){
          const a=ease(.08+u*.99,.62+u*1.67,intro),phi=orbit*(.21-.149*u);
          const r=a*.89;
          x=r*(d[j]*cos(phi)+d[j+2]*sin(phi));
          y=d[j+1]+r*.125*(d[j+2]*cos(phi)-d[j]*sin(phi));lum*=a
        }else if(k===RIBBON){
          lum*=(.115+.885*ease(-.044,.052,z))*(.62+.58*u)*ease(3.63,3.98,intro-(1-u)*1.84)
        }else if(k===UP){
          const life=(orbit*.157+d[j+1])%1;x*=1-.76*life;y=GROUND-life*(.24+.78*u)+z*.146;
          lum*=4*life*(1-life)*ease(.88,2.05,intro)
        }else{
          lum*=clamp(.84+1.28*z,.34,1.27);
          if(intro<4.79){
            const a=ease(1.16,2.53,intro-(1-u)*2.04-.19*sin(phase));
            if(!a)continue;
            const wind=4*a*(1-a),phi=phase+a*4+u*6,b=(1-a)*(.25+.28*sin(phase*7));
            x=x*a+sin(phi)*b+wind*.12*sin(phi*2);
            y=y*a+(GROUND+.11*b*cos(phi))*(1-a)-wind*(.11+.09*cos(phase));lum*=ease(0,.28,a)
          }
        }
        let col=k===DISK&&d[j+6]>d[j+4]?(u>.36?10:11):f.colors[i],radius=d[j+3];
        if(s>0){
          const tx=f.target[i*2],ty=f.target[i*2+1],sway=k===DISK?.009:.016;
          const shoulder=ease(.10,.25,-ty);
          const a=ease(0,1,s*1.14-.14*(phase*3.6%1)+s*(1-s)*(.56*shoulder+.12)),arc=4*a*(1-a);
          const t=reduced?time*.25:time,D=g.D/S;
          x+=(D*tx-x)*a+arc*D*((.106+.144*shoulder)*tx+sway*cos(phase)+.016*sin(6*(y-.5)/D+t*1.35));
          y+=(.5+D*ty-y)*a-arc*D*(sway*(.95+.87*sin(phase))+.009*cos(phase*3+t)-.063*shoulder*(1-ease(0,.092,Math.abs(tx))));
          lum*=1-ease(.31,.955,s);
          if(style)lum*=1-ease(.195,.735,s);
          if(k===RIBBON||k===CROWN)lum*=1-.39*ease(.13,.64,s);
        }
        const sizePx=radius*sc*(style===0?m*.89:style===1?.76:1);
        sprite(c,X+S*x,Y+S*y,sizePx,col,lum*(style===2?m*2.2:1.47),style)
      }
    }
    breeze.draw(g,c)
  }
}
function fallback(){
  if(use2d)return;
  const old=$('lights'),canvas=old.cloneNode(false);old.parentNode.replaceChild(canvas,old);
  use2d=true;quality=weak?.53:.86;
  allocate();
  renderer=cpu(canvas);canvas.dataset.renderer='canvas2d';resolution();
  if(spread>0&&spread<1)planFlight();
}
function initRenderer(){
  breeze=createBreeze();
  air=$('sky').getContext('2d');
  quality=weak?.32:innerWidth<780?.69:1;
  try{
    if(params.get('render')==='2d'){fallback();return}
    renderer=gpu($('lights'));$('lights').dataset.renderer='webgl';
  }catch(e){console.info('Using Canvas 2D',e.message);fallback()}
}
function resolution(){
  const canvas=$('lights'),airCanvas=$('sky');if(!W||!H)return;
  scale=Math.min(dpr,quality<.2?1.55:quality<.36?2:quality<.6?2.4:3,Math.sqrt((use2d?1660000:3500000)/(W*H)));
  for(const cv of [canvas,airCanvas]){
    const w=Math.round(W*scale),h=Math.round(H*scale);
    if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  }
  let total=0;
  for(const f of field){
    f.count=Math.min(f.n,Math.round(populations[f.kind]*density(f.kind)));
    total+=f.count
  }
  canvas.dataset.particles=total;
  breeze.resize();
}
