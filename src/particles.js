// Static buffers stay on the GPU. Only view, clock and gesture uniforms change.
const vertexSource=`
precision highp float;
attribute vec4 pos;
attribute vec4 heart;
uniform vec4 heartView; // cos, sin, diameter, altitude
uniform float power;
attribute vec4 colorPhase;
attribute vec2 styleU;
uniform vec4 camera; // center, top, size, sprite scaling
uniform vec4 clip;   // x and y projection, pixel density, density compensation
uniform vec3 anim;   // time, intro, morph
uniform vec4 spin;   // tree and disk
uniform int kind;
varying mediump vec3 tint;
varying mediump float shape;
${orbitVertex}
void main(){
  float x=pos.x, y=pos.y, z=pos.z, phase=colorPhase.w, t=anim.x, start=anim.y;
  float u=styleU.y, s=anim.z, light=1.;
  shape=styleU.x;
  if(kind==8){orbitParticle(s,t);return;}
  float wave=.5+.5*sin(t*(1.5+phase*.55)+phase*7.);
  float pulse=.63+.53*wave;
  if(shape>.5 && shape<1.5)pulse=.065+1.31*wave*wave*wave*wave;
  vec2 axis=spin.xy;
  if(s<1.||kind==4||kind==6){
  if(kind==4){
    axis=spin.zw;
    float f=smoothstep(.08+u*.99,.62+u*1.67,start);
    x*=f;z*=f;light=f;
  }else if(kind==3){
    float f=smoothstep(5.22,5.98,start);
    x*=f;y=y*f-.079;axis=vec2(1.,0.);light=f;
  }else if(kind==6){
    float life=fract(t*.157+pos.y);
    x*=1.-.76*life;z*=1.-.76*life;y=1.111-life*(.24+.78*u);
    light=4.*life*(1.-life)*smoothstep(.88,2.05,start)*(1.-s);
  }
  vec2 rot=vec2(x*axis.x+z*axis.y,z*axis.x-x*axis.y);
  x=rot.x;z=rot.y;
  if(kind==4)y+=z*.144;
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
  }else{tint=vec3(0.);}
  float radius=pos.w;
  if(kind!=4&&kind!=6){
    if(s>0.){
      float f=s>=1.?1.:smoothstep(0.,1.,clamp(s*1.2-.2*fract(phase*3.6),0.,1.));
      float arc=4.*f*(1.-f);
      vec3 h=heart.xyz;
      float hz=h.z*heartView.x-h.x*heartView.y;
      vec2 target=vec2(h.x*heartView.x+h.z*heartView.y,h.y+hz*.057)*heartView.z;
      target.y+=heartView.w;
      if(s>=1.){x=target.x;y=target.y;}else{
      x=mix(x,target.x,f)+arc*(.118*target.x+.029*cos(phase));
      y=mix(y,target.y,f)-arc*(.011+.027*sin(phase));
      }
      float hot=clamp(.24+hz*1.7+.21*(h.x-h.y)+.34*fract(phase*7.),0.,1.);
      vec3 pink=mix(vec3(1.,.082,.31),vec3(1.,.67,.81),hot);
      if(shape>.5&&shape<1.5)pink=vec3(1.,.846,.71);
      vec3 love=pink*heart.w*(.94+hz*1.3)*pulse*power;
      tint=mix(tint,love,f);
      if(shape<.5)radius=mix(radius,1.84+2.55*fract(phase*9.4),f);
    }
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
  if(use2d)return [ .087,.097,.158,.095,.104,.25,.14,.15,.083 ][kind]*q;
  return Math.min(1,kind===STARS||kind===RIBBON?q**.82:q);
}
function allocate(){
  field=populations.map((n,k)=>{
    const count=Math.ceil(n*density(k));
    return k===ORBIT?makeOrbit(count):makeField(k,count)
  });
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
  for(const name of ['kind','camera','clip','spin','anim','heartView','power'])loc[name]=gl.getUniformLocation(program,name);
  loc.tracks=gl.getUniformLocation(program,'tracks[0]');
  const attrs=['pos','colorPhase','styleU','heart'].map(s=>gl.getAttribLocation(program,s));
  for(const attr of attrs)gl.enableVertexAttribArray(attr);
  allocate();
  for(const f of field){
    f.buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,f.buffer);
    gl.bufferData(gl.ARRAY_BUFFER,f.data,gl.STATIC_DRAW);
    // The fallback builds a separate, much smaller field if the context is lost.
    f.data=null;
  }
  if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('WebGL initialization failed');
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()},{once:true});
  return function renderGPU(g){
    gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform4f(loc.camera,g.X,g.Y,g.S,g.sc);
    gl.uniform3f(loc.anim,time,intro,g.morph);
    gl.uniform4f(loc.heartView,g.hc,g.hs,g.diameter,g.alt);
    gl.uniform1f(loc.power,g.power);
    gl.uniform2fv(loc.tracks,tracks);
    gl.uniform4f(loc.spin,g.ca,g.sa,g.fc,g.fs);
    for(const f of field){
      if((f.kind===ORBIT&&g.morph<=.24)||(f.kind===UP&&g.morph===1))continue;
      gl.uniform1i(loc.kind,f.kind);
      gl.uniform4f(loc.clip,2/W,-2/H,scale,gain(f.kind));
      gl.bindBuffer(gl.ARRAY_BUFFER,f.buffer);
      for(let a=0;a<4;a++)gl.vertexAttribPointer(attrs[a],a===2?2:4,gl.FLOAT,false,STRIDE*4,a===3?40:a*16);
      gl.drawArrays(gl.POINTS,0,f.count)
    }
  };
}
// Same parametric geometry for browsers with disabled or lost GPU contexts.
// A small atlas turns each Canvas draw into a varied spray of fine particles.
// The WebGL path still renders every point individually.
function dustAtlas(){
  const rnd=randomSource(165);
  return [0,1,2,3,4,5,6,7].reduce((groups,col)=>{
    groups[col]=Array.from({length:5},()=>{
      const img=document.createElement('canvas');img.width=img.height=56;
      const c=img.getContext('2d');
      c.globalCompositeOperation='lighter';
      sprite(c,28,28,15,col,.95);
      for(let i=0;i<10;i++){
        const a=rnd()*TAU,r=3+19*Math.sqrt(rnd());
        sprite(c,28+r*cos(a),28+r*sin(a),4+6*rnd(),i%5?col:1,.49+.51*rnd());
      }
      return img
    });
    return groups
  },{})
}
function cpu(canvas){
  const atlas=dustAtlas();
  const c=canvas.getContext('2d');
  for(const f of field){
    f.colors=new Uint8Array(f.n);
    for(let i=0;i<f.n;i++){
      const j=i*STRIDE,l=f.data[j+4]||1;
      const green=f.data[j+5]/l,blue=f.data[j+6]/l;
      f.colors[i]=green>blue?6:green<.43?7:green<.55?0:green<.68?1:green<.79?2:green<.86?3:green<.93?4:5;
    }
  }
  // Freeze only the quiet dust layer. Stars and the galaxy still animate.
  const dust=document.createElement('canvas'),dc=dust.getContext('2d');
  let stamp='';
  return function render2D(g){
    const {X,Y,S,sc,morph:s}=g;
    c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,W,H);c.globalCompositeOperation='lighter';
    const steady=s===1&&Math.abs(heartAngle)<.0005&&Math.abs(zoom-targetZoom)<.0005&&!active.size;
    const key=steady?[W,H,scale,quality,targetZoom,X,Math.round(Y),g.alt].join('/'):'';
    const reuse=steady&&stamp===key;
    stamp=key;
    if(steady&&!reuse){
      dust.width=canvas.width;dust.height=canvas.height;
      dc.setTransform(scale,0,0,scale,0,0);dc.globalCompositeOperation='lighter';
    }
    for(const f of field){
      if(f.kind===ORBIT){
        if(s>.24)orbitDust(c,g,f,gain(ORBIT),atlas);
        continue
      }
      const cache=steady&&f.kind!==DISK&&f.kind!==STARS;
      if((reuse&&cache)||(s===1&&f.kind===UP))continue;
      const d=f.data,k=f.kind,ca=k===DISK?g.fc:g.ca,sa=k===DISK?g.fs:g.sa;
      const m=gain(k);
      if((k===CROWN&&intro<5.22)||(k===RIBBON&&intro<3.63))continue;
      for(let i=0;i<f.count;i++){
        const j=i*STRIDE,phase=d[j+7],style=d[j+8],u=d[j+9];
        const wave=.5+.5*sin(time*(1.5+phase*.55)+phase*7);
        let x=d[j]*ca+d[j+2]*sa,z=d[j+2]*ca-d[j]*sa,y=d[j+1]+.146*z;
        let lum=d[j+4]*(style===1?.065+1.31*wave**4:.63+.53*wave);
        if(k===CROWN){
          const a=ease(5.22,5.98,intro);x=d[j]*a;y=d[j+1]*a+HEART;lum*=a
        }else if(k===DISK){
          const a=ease(.08+u*.99,.62+u*1.67,intro);x*=a;lum*=a
        }else if(k===RIBBON){
          lum*=(.115+.885*ease(-.044,.052,z))*(.62+.58*u)*ease(3.63,3.98,intro-(1-u)*1.84)
        }else if(k===UP){
          const life=(time*.157+d[j+1])%1;x*=1-.76*life;y=GROUND-life*(.24+.78*u)+z*.11;
          lum*=4*life*(1-life)*ease(.88,2.05,intro)*(1-s)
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
        let col=f.colors[i],radius=d[j+3];
        if(k!==DISK&&k!==UP){
          if(s>0){
            const a=ease(0,1,s*1.2-.2*(phase*3.6%1)),arc=4*a*(1-a);
            const hx=d[j+10],hy=d[j+11],hz=d[j+12],z2=hz*g.hc-hx*g.hs;
            const tx=(hx*g.hc+hz*g.hs)*g.diameter;
            x+=(tx-x)*a+arc*(.118*tx+.029*cos(phase));
            y+=((hy+.057*z2)*g.diameter+g.alt-y)*a-arc*(.011+.027*sin(phase));
            const glow=d[j+13]*(.86+z2*1.42)*g.power;
            const p=style===1?.065+1.31*wave**4:.63+.53*wave;
            lum+=(glow*p-lum)*(a);
            if(a>.35)col=style===1?6:phase<2.8?7:phase<4.4?0:phase<5.4?1:2;
            if(style===0)radius+=(2.24+2.75*(phase*9.4%1)-radius)*a;
          }
        }
        const sizePx=radius*sc*(style===0?m*.89:style===1?.76:1);
        const out=cache?dc:c,px=X+S*x,py=Y+S*y;
        if(s>.56&&style===0&&k!==DISK&&k!==UP&&atlas[col]){
          const fade=ease(.56,.88,s);
          const span=sizePx*2.49;
          out.globalAlpha=Math.min(1,lum*.91*fade);
          out.drawImage(atlas[col][i%5],px-span*.5,py-span*.5,span,span);
          if(fade===1)continue;
          lum*=1-fade;
        }
        sprite(out,px,py,sizePx,col,lum*(style===2?m*1.85:1.47),style)
      }
    }
    if(steady){
      c.globalAlpha=1;c.setTransform(1,0,0,1,0,0);c.drawImage(dust,0,0)
    }
  }
}
function fallback(){
  if(use2d)return;
  const old=$('lights'),canvas=old.cloneNode(false);old.parentNode.replaceChild(canvas,old);
  use2d=true;quality=weak?.32:.54;
  allocate();
  renderer=cpu(canvas);canvas.dataset.renderer='canvas2d';resolution();
}
function initRenderer(){
  air=$('sky').getContext('2d');
  quality=weak?.22:innerWidth<780?.34:1;
  try{
    if(params.get('render')==='2d'){fallback();return}
    renderer=gpu($('lights'));$('lights').dataset.renderer='webgl';
  }catch(e){console.info('Using Canvas 2D',e.message);fallback()}
}
function resolution(){
  const canvas=$('lights'),airCanvas=$('sky');if(!W||!H)return;
  scale=Math.min(dpr,quality<.17?1.16:quality<.29?1.54:quality<.6?1.92:2.35,Math.sqrt((use2d?1250000:2900000)/(W*H)));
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
}
function heartWidth(){return Math.min(W*(mobile?.882:.447),size*(mobile?1.195:1.18))}
function heartCenter(){
  const f=ease(0,1,spread);
  return {x:cx-(mobile?0:.036*W)*f,y:cy+size*.5-size*(mobile?.028:.052)*f}
}
function draw(){
  const pulse=musicPulse()*(1-ease(0,1,spread));
  const S=size*zoom*(1+.0045*pulse),{x:X,y:center}=heartCenter(),Y=center-.5*S;
  const width=heartWidth(),diameter=width/size,alt=.445,yaw=heartAngle;
  const power=clamp((width/size)**1.65,.62,1.48)*(use2d?1.33:1.02)*clamp((use2d?.53:.22)/quality,1,1.88);
  const g={diameter,alt,hc:cos(yaw),hs:sin(yaw),power,S,X,Y,ca:cos(rotation),sa:sin(rotation),fc:cos(time*.083),fs:sin(time*.083),
    sc:clamp(S/520,.41,2.1)*(1+.026*pulse),morph:spread};
  renderer(g);
  air.setTransform(scale,0,0,scale,0,0);air.clearRect(0,0,W,H);atmosphere(air,g);
}
