// Travel between the current screen-space projections, including their two different disks.
// Three independent quantile matches preserve the vertical and lateral order of the lights.
let breeze,flightVersion=0,orbit=0;
let flightStart=new Float32Array(0),pathGeneration=-1;
function reserveOrigins(){
 if(pathGeneration!==breeze.loadedVersion){
  pathGeneration=breeze.loadedVersion;
  flightStart=new Float32Array(breeze.capacity*4)
 }
 flightStart.fill(-1)
}
let scratch;
function reserveMatch(){
 const len=Math.max(20000,field.reduce((a,f)=>a+f.n,0));
 scratch={keys:new Uint32Array(len),order:new Uint32Array(len),result:new Uint32Array(len),
  counts:new Uint32Array(32*512),xy:new Float32Array(len*2),bins:new Uint32Array(len),
  bodies:[new Uint32Array(20000),new Uint32Array(20000),new Uint32Array(20000)]};
}
function rankPoints(N,rows){
 const {keys,order,result,counts,xy,bins}=scratch;
 counts.fill(0);
 for(let i=0;i<N;i++){
  const b=clamp((xy[2*i+1]*540+520)|0,0,1023);
  bins[i]=b;counts[b]++
 }
 for(let i=1;i<1024;i++)counts[i]+=counts[i-1];
 for(let i=N-1;i>=0;i--)order[--counts[bins[i]]]=i;
 counts.fill(0);
 for(let i=0;i<N;i++){
  const m=order[i],column=clamp((xy[m*2]*288+256)|0,0,511);
  const b=((rows*i/N)|0)*512+column;bins[m]=b;counts[b]++
 }
 for(let i=1;i<rows*512;i++)counts[i]+=counts[i-1];
 for(let i=N-1;i>=0;i--)result[--counts[bins[i]]]=i;
 return result
}
function planFlight(){
 reserveOrigins();
 const pose=breeze.pose,n=breeze.size;
 const {xy,keys,bodies}=scratch;
 const ca=cos(rotation),sa=sin(rotation);
 for(let group=0;group<3;group++){
  let m=0;
  for(let i=0;i<n;i++){
   const x=pose[i*7],y=pose[i*7+1];
   if((y>310?2:y>95?1:0)!==group)continue;
   keys[m]=i;xy[2*m]=x/700;xy[2*m+1]=y/700;m++
  }
  const rows=[21,4,6][group],targets=bodies[group],sorted=rankPoints(m,rows);
  for(let i=0;i<m;i++)targets[i]=keys[sorted[i]];
  let p=0;
  for(const f of field){
   if((f.kind===DISK?2:f.kind===UP?1:0)!==group)continue;
   const d=f.data;
   for(let i=0;i<f.count;i++){
    const j=i*STRIDE,u=d[j+9];
    let x=d[j]*ca+d[j+2]*sa,z=d[j+2]*ca-d[j]*sa,y=d[j+1]+z*.146;
    if(f.kind===CROWN){x=d[j];y=d[j+1]+HEART}
    else if(group===2){
     const a=orbit*(.21-.149*u);
     x=.89*(d[j]*cos(a)+d[j+2]*sin(a));
     y=d[j+1]+.11125*(d[j+2]*cos(a)-d[j]*sin(a))
    }else if(group===1){
     const life=(orbit*.157+d[j+1])%1;
     x*=1-.76*life;y=GROUND-life*(.24+.78*u)+z*.146
    }
    keys[p]=(f.kind<<20)|i;
    xy[2*p]=x;xy[2*p+1]=y-.5;
    p++
   }
  }
  if(!p||!m)continue;
  const ordered=rankPoints(p,rows);
  for(let r=0;r<p;r++){
   const k=keys[ordered[r]],dst=field[k>>>20].target,b=(k&0xfffff)*2;
   const j=targets[Math.floor((r+.5)*m/p)]*7;
   dst[b]=pose[j]/1504;dst[b+1]=pose[j+1]/1504
  }
  for(let r=0;r<m;r++){
   const h=breeze.ids[targets[r]]*4,q=ordered[Math.floor((r+.5)*p/m)];
   const k=keys[q],f=field[k>>>20];
   flightStart[h]=xy[2*q];flightStart[h+1]=xy[2*q+1];
   flightStart[h+2]=f.data[(k&0xfffff)*STRIDE+7];flightStart[h+3]=group;
  }
 }
 ++flightVersion
}
// Store the departure by trajectory identity, not by its changing draw order.
// Newly born stars inherit a nearby point on the projected tree or the rotating disk.
function flyBreeze(g){
 if(pathGeneration!==breeze.loadedVersion){
  const old=flightStart,initial=breeze.firstRow;
  reserveOrigins();
  for(let i=0;i<initial.length;i+=2)flightStart.set(old.subarray(2*i,2*i+4),4*initial[i+1])
 }
 const {state,ids}=breeze,ratio=g.S/g.D,now=reduced?time*.25:time;
 for(let i=0;i<breeze.size;i++){
  const j=i*7,id=ids[i],p=id*4,tx=state[j]/1504,ty=state[j+1]/1504;
  if(flightStart[p+2]<0){
   const phi=(Math.imul(id+1,2654435761)>>>0)*(TAU/4294967296);
   const base=ty>.206,bridge=!base&&ty>.065;
   const v=clamp((ty+.322)*2.41,0,1);
   flightStart[p]=(base?1.35:bridge?1.8:.49+1.21*v)*tx+.022*cos(phi);
   flightStart[p+1]=(base?.61+(ty-.29)*.89:bridge?.16+.41*ease(.065,.21,ty):v-.50)+.026*sin(phi);
   flightStart[p+2]=phi;flightStart[p+3]=base?2:bridge?1:0;
  }
  const phase=flightStart[p+2],disk=flightStart[p+3]===2;
  const shoulder=ease(.10,.25,-ty);
  const t=ease(0,1,spread*1.14-.14*(phase*3.6%1)+spread*(1-spread)*(.56*shoulder+.12)),arc=4*t*(1-t);
  const x=flightStart[p]*ratio,y=flightStart[p+1]*ratio;
  const sway=disk?.009:.016;
  state[j]=1504*(x+(tx-x)*t+arc*((.106+.144*shoulder)*tx+sway*cos(phase)+.016*sin(6*y+now*1.35)));
  state[j+1]=1504*(y+(ty-y)*t-arc*(sway*(.95+.87*sin(phase))+.009*cos(phase*3+now)-.063*shoulder*(1-ease(0,.092,Math.abs(tx)))));
 }
}
function heartBox(){
 // Fit the vertical composition. The low outer spirals may extend beyond the portrait edges.
 const D=Math.min(W*(mobile?1.76:.908),safeHeight*(mobile?.705:1.14));
 return {x:mobile?cx:W*.258,y:safeTop+safeHeight*(mobile?.379:.47),D}
}
function heartWidth(){return heartBox().D*.465}
function heartCenter(){
 const box=heartBox();
 return {x:box.x,y:box.y-.14*box.D*zoom}
}
function draw(){
 const s=spread,f=ease(0,1,s),box=heartBox();
 const pulse=musicPulse()*(1-f);
 const S=size*zoom*(1+.0045*pulse),D=box.D*zoom;
 const X=cx+(box.x-cx)*f,middle=cy+size*.5+(box.y-cy-size*.5)*f,Y=middle-.5*S;
 const g={S,D,X,Y,middle,ca:cos(rotation),sa:sin(rotation),
    sc:clamp(S/520,.41,2.1)*(1+.026*pulse),morph:s};
 if(s>0&&s<1)flyBreeze(g);
 renderer(g);
 air.setTransform(scale,0,0,scale,0,0);air.clearRect(0,0,W,H);atmosphere(air,g)
}
