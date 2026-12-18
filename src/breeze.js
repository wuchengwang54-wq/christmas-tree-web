// Dynamic point emitters from 微风爱心. No texture frames or video decoding.
function createBreeze(){
 const MAX=20000,state=new Float32Array(MAX*7),pose=new Float32Array(MAX*7),ids=new Uint32Array(MAX);
 let n=0,fx=0,fy=0,force=0,still=0,tick=1,hot=false,sc=0,cc=1,angle=0;
 let clock=0,windTime=0,renderSide=0,renderer,touched=false;
 let phase=0,lag=0,flowA=0,flowB=0,flowC=0,loadVersion=0;
 const first=Uint8Array.from(atob('__POSE__'),s=>s.charCodeAt(0));
 let bin=first,view=new DataView(bin.buffer),live=[new Uint32Array(2*first.length/7)],ready=false;
 for(let i=0;i<live[0].length;i+=2){live[0][i]=i/2*7|0x3000000;live[0][i+1]=i/2}
 let gust,active,depth,stagger,births;
 const closeBirths=new Map();
 function reserve(count){
  gust=new Float32Array(count*4);active=new Int32Array(count);
  depth=new Float32Array(count);stagger=new Float32Array(count);
  for(let i=0,r=786697;i<count;i++){
   r=Math.imul(1664525,r)+1013904223>>>0;depth[i]=(r>>>8)/8388608-1;stagger[i]=(r&65535)/65536
  }
 }
 reserve(first.length/7);
 // Decode in bounded chunks while the opening animation continues.
 function load(){
  const tag=$('paths');if(!tag)return;
  let b64=tag.textContent.trim(),full=new Uint8Array(Math.floor(b64.length*3/4)),idx=0,pos=0;
  tag.remove();
  function piece(){
   const start=performance.now();
   do{
    const chunk=atob(b64.slice(idx,idx+131072));idx+=131072;
    for(let u=0;u<chunk.length;u++)full[pos++]=chunk.charCodeAt(u)
   }while(idx<b64.length&&performance.now()-start<4);
   if(idx<b64.length){setTimeout(piece,0);return}
   b64=null;
   if(full[3]!==51||full.length>=0x1000000)return;
   const all=new DataView(full.buffer),K=full[4],counts=new Uint32Array(K);
   let count=0,head=5;
   for(let o=head;o<pos;){
    const k=full[o++],life=full[o++];
    if(!life||k>=K||life>=K||o+life*7>pos)return;
    for(let i=k;i<k+life;i++)counts[i%K]++;
    count++;o+=life*7;
   }
   const rows=Array.from(counts,v=>new Uint32Array(v*2));
   counts.fill(0);
   let off=head,id=0;
   function indexPaths(){
    const until=performance.now()+4;
    while(off<pos){
     const start=full[off++],life=full[off++];
     // A very long trajectory may be reborn within a single display tick.
     // Keep the forces and departure of each incarnation independent.
     const adjacent=life>=K-4;
     if(adjacent)closeBirths.set(id,{start,alt:count+closeBirths.size});
     for(let i=0;i<life;i++){
      const slot=(start+i)%K,row=rows[slot],p=counts[slot];
      row[p]=off|(adjacent?0x8000000:0)|(i===0?0x1000000:0)|(i===life-1?0x2000000:i===life-2?0x4000000:0);
      row[p+1]=id;counts[slot]+=2;off+=7;
     }
     id++;
     if(!(id%1024)&&performance.now()>until){setTimeout(indexPaths,0);return}
    }
    births=rows.map(row=>{
     const a=[];for(let i=0;i<row.length;i+=2)if(row[i]&0x1000000)a.push(row[i],row[i+1]);
     return Uint32Array.from(a)
    });
    // Retain the first-pose IDs if the visitor was already moving the tree during download.
    const initial=rows[0];
    const oldDepth=depth,oldStagger=stagger;
    bin=full;view=all;live=rows;reserve(count+closeBirths.size);
    if(windTime>0){
     for(let i=0;i<initial.length;i+=2){const id=initial[i+1];depth[id]=oldDepth[i/2];stagger[id]=oldStagger[i/2]}
    }
    for(const [id,r] of closeBirths){stagger[r.alt]=stagger[id];depth[r.alt]=depth[id]}
    loadVersion++;ready=true;$('scene').dataset.tracks='ready'
   }
   setTimeout(indexPaths,0)
  }
  setTimeout(piece,0)
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',load,{once:true});else load();
 function clearWind(){force=0;hot=false;touched=false;still=0;active.fill(0)}
function tangent(back,front){
 return back*front<=0?0:(2*back*front)/(back+front)
}
function emit(row,i,h,fade,dt){
 let key=row[i],id=row[i+1],o=key&0xffffff,xy=view.getUint32(o,true);
 let x=(xy&16383)*.1,y=((xy>>>14)&16383)*.1,r=(xy>>>28)*.025-.024;
 let a=bin[o+4]*1.4,b=bin[o+5],s=bin[o+6]&31,c=(bin[o+6]>>5)*.03125-.05;
 if(h>0){
  if(key&0x2000000)fade*=1-h;
  else{
   const v=view.getUint32(o+7,true),x1=(v&16383)*.1,y1=((v>>>14)&16383)*.1;
   const dx=x1-x,dy=y1-y;
   let vx=dx,vy=dy,wx=dx,wy=dy;
   if(!(key&0x1000000)){
    const p=view.getUint32(o-7,true);
    vx=tangent(x-(p&16383)*.1,dx);vy=tangent(y-((p>>>14)&16383)*.1,dy)
   }
   if(!(key&0x4000000)){
    const p=view.getUint32(o+14,true);
    wx=tangent(dx,(p&16383)*.1-x1);wy=tangent(dy,((p>>>14)&16383)*.1-y1)
   }
   const blend=h*h*(3-2*h),f=h*(1-h)*(1-h),g=h*h*(h-1);
   x+=dx*blend+vx*f+wx*g;y+=dy*blend+vy*f+wy*g;
   r+=((v>>>28)*.025-.024-r)*h;
   a+=(bin[o+11]*1.4-a)*h;b+=(bin[o+12]-b)*h;
   s+=((bin[o+13]&31)-s)*h;c+=((bin[o+13]>>5)*.03125-.05-c)*h
  }
 }
 x-=751.5;y-=751.5;
 // Long-lived gusts run on absolute time. The crown remains steady and the skirts catch more wind.
 const d0=depth[id],seed=stagger[id],T=windTime;
 const air=sin(flowA+x*.0103+y*.0063+d0*.7);
 const ripple=cos(flowB+y*.022-x*.0037);
 if(y<314){
  const sway=2.4+6.7*ease(-216,26,y);
  x+=sway*(air+.48*ripple+.27*sin(flowC+seed*TAU));
  y+=sway*(.46*sin(flowB+x*.018+seed*3.1)+.15*air);
 }else{
  x+=3.7*air+2.2*ripple;
  y+=2.2*sin(flowC+x*.013)+.9*air
 }
 const flicker=1+.083*sin(2.05*T+7*d0+air)+.055*ripple;
 fade*=flicker;
 if(key&0x8000000){
  const r=closeBirths.get(id);
  if((Math.floor((phase+lag*stagger[id]+1-r.start)/live.length)+1)&1)id=r.alt
 }
 if(angle){
  // Monocular depth estimate, exactly neutral in the front view.
  const d=depth[id];
  const disk=ease(252,370,y);
  const ring=Math.sqrt(Math.max(4000,420000-x*x));
  const base=clamp((y-434)*6.22+d*80,-ring,ring);
  const span=Math.max(.12,1-x*x/119000-(y+207)*(y+207)/96000);
  const z=(1-disk)*d*(22+229*Math.sqrt(span))+disk*base;
  y+=disk*.148*(z*cc-x*sc-z);
  x=x*cc+z*sc
 }
 if(hot){
  const k=id*4;
  let ox=0,oy=0,ux=0,uy=0;
  if(active[id]===tick-1){ox=gust[k];oy=gust[k+1];ux=gust[k+2];uy=gust[k+3]}
  const u=x+ox-fx,v=y+oy-fy,d=depth[id];
  const power=force*Math.exp(-(u*u+v*v)/26800)*(.88+d*.36);
  ux+=dt*(power-34*ox-7.7*ux);
  uy+=dt*(-Math.abs(power)*(.38+d*.24)-34*oy-7.7*uy);
  ox+=dt*ux;oy+=dt*uy;
  active[id]=tick;gust[k]=ox;gust[k+1]=oy;gust[k+2]=ux;gust[k+3]=uy;
  x+=ox;y+=oy
 }
 ids[n]=id;
 const j=7*n++;
 state[j]=x;state[j+1]=y;state[j+2]=(1.37*a+.78*b)*fade/255;state[j+3]=.86*b*fade/255;
 state[j+4]=.77*(s/11.5+1.56);state[j+5]=r;state[j+6]=c;
}

 // Stagger the sampling instants across trajectories, including births and deaths.
 // A trajectory ending in the next row is interpolated just like any other pair.
 function sample(dt=0){
  angle=heartAngle;sc=sin(angle);cc=cos(angle);
  flowA=windTime*1.112+.34*sin(windTime*.54);
  flowB=-windTime*1.65+sin(windTime*.317);
  flowC=windTime*.719+.45*sin(windTime*.841);
  tick++;n=0;
  if(!ready){
   const r=live[0];for(let i=0;i<r.length;i+=2)emit(r,i,0,1,dt);
   return
  }
  const step=Math.floor(phase),k=step%live.length,h=phase-step;
  const row=live[k],next=live[(k+1)%live.length],born=births[(k+2)%live.length];
  for(let i=0;i<row.length;i+=2){
   const u=h+lag*stagger[row[i+1]];
   if(u<1)emit(row,i,u,1,dt)
  }
  for(let i=0;i<next.length;i+=2){
   const u=h+lag*stagger[next[i+1]];
   if(u>=1)emit(next,i,u-1,1,dt);
   else if(next[i]&0x1000000)emit(next,i,0,u,dt)
  }
  for(let i=0;i<born.length;i+=2){
   const u=h-1+lag*stagger[born[i+1]];
   if(u>0)emit(born,i,0,u,dt)
  }
 }
 function advance(dt,speed=1){
  if(!touched&&hot){
   force*=Math.exp(-8*dt);
   if((still+=dt)>2.1)clearWind()
  }
  const ds=dt*speed*(reduced?.45:1);
  windTime+=ds;
  if(ready){
   clock+=ds;
   // Only the data address wraps. The wind, motion phase and attached forces keep advancing.
   phase=clock*21+.94*sin(clock*1.42)+1.76*sin(clock*.671)+.69*sin(clock*2.38);
   lag=.94*ease(0,.55,clock)
  }
  sample(Math.min(.04,dt))
 }
 function anchor(start){
  if(start){clearWind();sample()}
  pose.set(state.subarray(0,7*n));touched=false
 }
 function rewind(){
  clock=windTime=phase=lag=0;clearWind()
 }
 function blow(x,y,dx){
  fx=x;fy=y;force=clamp(4600+dx*600,-8100,8100);still=0;hot=touched=true
 }
 function setup(gl,canvas){
  renderer=gl?gpu(gl,canvas):cpu();
  renderSide=gl?(weak?1128:1880):(weak?564:846);
  renderer.size()
 }
 function draw(g,c){
  const alpha=ease(.17,.855,g.morph);
  if(alpha<=0)return;
  renderer.draw(g,alpha,c)
 }
 function resize(){
  const desired=use2d?(quality<.46?564:846):quality<.20?940:weak?1128:quality<.48?1504:1880;
  if(renderer&&renderSide!==desired){renderSide=desired;renderer.size()}
 }
function gpu(gl,canvas){
 function program(a,b){
  const p=gl.createProgram();
  function attach(type,src){
   const sh=gl.createShader(type);
   gl.shaderSource(sh,src);gl.compileShader(sh);
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
   gl.attachShader(p,sh);gl.deleteShader(sh)
  }
  attach(gl.VERTEX_SHADER,a);attach(gl.FRAGMENT_SHADER,b);gl.bindAttribLocation(p,0,"pos");gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  return p
 }
 const star=program(`
 precision highp float;
 attribute vec2 pos;
 attribute vec3 lamp;
 attribute vec2 ink;
 uniform vec2 view;
 varying highp vec4 kernel;
 varying highp vec2 hue;
 void main(){
  gl_Position=vec4(pos*vec2(view.x,-view.x),0.0,1.0);
  float diameter=max(2.,ceil(7.2*lamp.z*view.y));
  gl_PointSize=diameter;
  kernel=vec4(lamp.xy,diameter/view.y,-.5/(lamp.z*lamp.z));
  hue=ink*vec2(2.4,4.0)+vec2(.1,.22);
 }`,`
 precision highp float;
 varying highp vec4 kernel;
 varying highp vec2 hue;
 void main(){
  vec2 v=(gl_PointCoord-.5)*kernel.z;
  float d=dot(v,v);
  float light=dot(kernel.xy,exp(vec2(-.69252,kernel.w)*d));
  gl_FragColor=vec4(light,light*hue,1.);
 }`);
 const grade=program(`
 attribute vec2 pos;
 uniform vec4 rect;
 varying highp vec2 uv;
 void main(){gl_Position=vec4(rect.xy+rect.zw*pos,0.,1.);uv=pos*.5+.5;}`,`
 precision highp float;
 uniform sampler2D lightMap;
 varying highp vec2 uv;
 uniform float halfPixel;
 uniform float exposure;
 vec3 tone(vec2 p){
  vec3 f=texture2D(lightMap,p).rgb;
  float a=f.r;
  float red=min(1.,a+(f.g-a*.1)*(.4166667)*(1.+.58*exp(-6.4*a)-.8*a*a*a*a));
  float blue=min(1.,a+(f.b-a*.22)*.25*(1.28-.99*a+.76*exp(-8.*a)));
  return vec3(red,3.*a-red-blue,blue);
 }
 void main(){
  if(any(greaterThan(uv,vec2(1.)))) discard;
  if(halfPixel<.000001)gl_FragColor=vec4(exposure*tone(uv),1.);
  else{
   vec2 d=vec2(halfPixel,-halfPixel);
   gl_FragColor=vec4(exposure*.25*(tone(uv+d.xx)+tone(uv+d.xy)+tone(uv+d.yx)+tone(uv+d.yy)),1.);
  }
 }`);
 const rect=gl.getUniformLocation(grade,'rect'),light=gl.getUniformLocation(grade,'exposure');
 const locHalf=gl.getUniformLocation(grade,'halfPixel');
 const locView=gl.getUniformLocation(star,'view'),locLamp=gl.getAttribLocation(star,'lamp'),locInk=gl.getAttribLocation(star,'ink');
 const quad=gl.createBuffer(),data=gl.createBuffer(),tex=gl.createTexture(),fbo=gl.createFramebuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 gl.bindBuffer(gl.ARRAY_BUFFER,data);gl.bufferData(gl.ARRAY_BUFFER,state.byteLength,gl.DYNAMIC_DRAW);
 gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.disable(gl.DITHER);gl.disable(gl.DEPTH_TEST);gl.enableVertexAttribArray(0);
 gl.blendFunc(gl.ONE,gl.ONE);gl.clearColor(0,0,0,1);
 return {
  size(){
   gl.bindTexture(gl.TEXTURE_2D,tex);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,renderSide,renderSide,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
   gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE||gl.getError()!==gl.NO_ERROR)throw Error('Light buffer unavailable');
   gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  },
  draw(g,alpha){
   gl.viewport(0,0,renderSide,renderSide);
   gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.bindTexture(gl.TEXTURE_2D,null);
   gl.enable(gl.BLEND);gl.clear(gl.COLOR_BUFFER_BIT);
   gl.useProgram(star);
   gl.uniform2f(locView,1/752,renderSide/1504);
   gl.bindBuffer(gl.ARRAY_BUFFER,data);gl.bufferSubData(gl.ARRAY_BUFFER,0,state.subarray(0,n*7));
   gl.vertexAttribPointer(0,2,gl.FLOAT,false,28,0);
   gl.enableVertexAttribArray(locLamp);gl.vertexAttribPointer(locLamp,3,gl.FLOAT,false,28,8);
   gl.enableVertexAttribArray(locInk);gl.vertexAttribPointer(locInk,2,gl.FLOAT,false,28,20);
   gl.drawArrays(gl.POINTS,0,n);
   gl.disableVertexAttribArray(locLamp);gl.disableVertexAttribArray(locInk);
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);
   gl.bindTexture(gl.TEXTURE_2D,tex);gl.useProgram(grade);
   gl.viewport(0,0,canvas.width,canvas.height);gl.uniform1f(locHalf,renderSide>1.38*g.D*scale?.5/renderSide:0);
   gl.uniform4f(rect,g.X*2/W-1,1-g.middle*2/H,g.D/W,g.D/H);
   gl.uniform1f(light,alpha);
   gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,3)
  }
 }
}
// Conservative Canvas 2D fallback. Both layers of every point still respond to gestures.
function cpu(){
 const canvas=document.createElement('canvas');
 const ctx=canvas.getContext('2d',{alpha:false});
 if(!ctx)throw Error('Canvas 2D unavailable');
 const exp=new Float32Array(4096),red=new Float32Array(256),blue=new Float32Array(256);
 for(let i=0;i<4096;i++)exp[i]=Math.exp(-i/256);
 for(let i=0;i<256;i++){
  const a=i/255;
  red[i]=1+.58*Math.exp(-6.4*a)-.8*a*a*a*a;
  blue[i]=1.28-.99*a+.76*Math.exp(-8*a)
 }
 let bmp,light,rose,lilac;
 return {
  size(){
   canvas.width=canvas.height=renderSide;
   bmp=ctx.createImageData(renderSide,renderSide);
   const pixels=renderSide*renderSide;
   light=new Float32Array(pixels);rose=new Float32Array(pixels);lilac=new Float32Array(pixels)
  },
  draw(g,alpha,c){
   const W=renderSide,scale=W/1504,inv=128/(scale*scale);
   light.fill(0);rose.fill(0);lilac.fill(0);
   const bias=Math.max(0,(1/(scale*scale)-1)*.078);
   for(let i=0;i<n*7;i+=7){
    const x=state[i]*scale+(W-1)/2,y=state[i+1]*scale+(W-1)/2;
    const s2=state[i+4]*state[i+4],w=3.42*Math.sqrt(s2+bias)*scale;
    const x0=Math.max(0,Math.ceil(x-w)),x1=Math.min(W-1,Math.floor(x+w));
    const y0=Math.max(0,Math.ceil(y-w)),y1=Math.min(W-1,Math.floor(y+w));
    const u=inv/(.722+bias),v=inv/(s2+bias);
    const a=255*state[i+2]*.722/(.722+bias),b=255*state[i+3]*s2/(s2+bias);
    const r=state[i+5],l=state[i+6];
    for(let yy=y0;yy<=y1;yy++){
     const base=yy*W,t=(yy-y)*(yy-y);
     for(let xx=x0;xx<=x1;xx++){
      const d=t+(xx-x)*(xx-x);
      let z=b*exp[(v*d)|0];
      if(d*u<4096)z+=a*exp[(u*d)|0];
      const j=base+xx;
      light[j]+=z;rose[j]+=z*r;lilac[j]+=z*l
     }
    }
   }
   const data=bmp.data;
   for(let i=0,j=0;i<light.length;++i,j+=4){
    const y=Math.min(255,light[i]+.5)|0;
    const r=Math.min(255,y+red[y]*rose[i]),b=Math.min(255,y+blue[y]*lilac[i]);
    data[j]=r;data[j+1]=3*y-r-b;data[j+2]=b;data[j+3]=255
   }
   ctx.putImageData(bmp,0,0);
   c.globalAlpha=alpha;c.drawImage(canvas,g.X-g.D/2,g.middle-g.D/2,g.D,g.D);c.globalAlpha=1
  }
 }
}
 return {setup,resize,anchor,advance,blow,release(){touched=false},clearWind,sample,draw,pose,state,
  ids,rewind,get firstRow(){return live[0]},get capacity(){return depth.length},get loadedVersion(){return loadVersion},get phase(){return phase},get size(){return n},get clock(){return clock},get ready(){return ready}}
}
