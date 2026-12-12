// The canopy and the topper leave the same sampled silhouette.
// Their expansion shares a radius with the outward firework shell.
function bloomRadius(t){return 1.38*(1-Math.exp(-1.13*Math.max(0,t)))}
let plume,returning,bloomCount;
const CORE_SIZE=.146;
function seedBloom(){
  returning=samplePortrait(Math.round(count*.05/.85));
  bloomCount=count+returning.length;
  const random=randomSource(24012);
  // Shuffle the source samples, so the eyes are not all emitted on one ray.
  const ids=Uint16Array.from({length:count},(_,i)=>i);
  for(let i=count-1;i>0;i--){
    const j=Math.floor((i+1)*random()),hold=ids[i];ids[i]=ids[j];ids[j]=hold
  }
  plume=new Float32Array(10*bloomCount);
  for(let i=0;i<bloomCount;i++){
    const id=ids[i%count],k=i*10;
    const x=nailongPosition[id*3],y=nailongPosition[id*3+1];
    plume[k]=x*ASPECT*.151;plume[k+1]=y*.151;
    plume[k+2]=color[id*2+1];
    const ring=random()<.16;
    // Uniform surface area along the sphere, with a denser equatorial belt.
    const latitude=ring?(random()-.5)*.041:
      i>=count?2*random()-1:2*((i/count+1.12-.24*random())%1)-1;
    const len=i>=count?.14+.14*random():ring?.744+random()*.022:.72+random()*.054-(random()<.16?.32*random():0);
    plume[k+3]=len*Math.sqrt(1-latitude*latitude);
    plume[k+4]=len*latitude;
    plume[k+5]=i<count&&!ring?Math.atan2(treePosition[3*i],treePosition[3*i+2])+1.4*(random()-.5):random()*TAU;
    plume[k+6]=.064*(1-clamp(2*Math.hypot(x,y),0,1));
    plume[k+7]=random();plume[k+8]=random();
    plume[k+9]=ring?1:0;
  }
}
// Closed-form launch with drag and gravity. Always evaluate in the same
// coordinates as the tree, including on a resize or a very short frame.
const petal={};
function bloomPoint(i,age){
  const k=i*10,p=plume,dt=Math.max(0,age-p[k+6]),s=p[k+7],w=p[k+8];
  const wave=bloomRadius(dt)/.75,spread=Math.min(1,wave);
  const spin=p[k+5]+.45*dt*(.7+s*.6);
  const r=p[k+3]*wave;
  const z=r*cos(spin);
  petal.x=(p[k]*(1-spread)+r*sin(spin))/(1-.21*z);
  petal.y=TIP+p[k+1]*(1-spread)+p[k+4]*wave+.136*z+.355*dt*dt;
  petal.z=z;
  petal.r=mix(.151*pitch*1.35,(.0028+.008*w*w+.016*(s>.94))*(1+.43*z),spread);
  petal.light=mix(1,(.55+.34*s+.11*p[k+9])*(.84+.16*cos(spin)),spread);
  petal.tone=wave<.14+.27*w?p[k+2]:p[k+9]?11:z<-.15?14:s>.55?0:1;
  return petal
}
function joinTree(i,age,u){
  // Uneven arrival times let the core light first and the outer skirt pour down.
  const k=10*i,s=plume[k+7],w=plume[k+8];
  return ease(.18+.32*s,.74+.38*w+.32*u,age-plume[k+6])
}
function bloomExtras(age){
  if(age<-.08||age>.98)return;
  const tipFade=1-ease(.78,.98,age);
  const open=ease(-.08,0,age);
  for(let i=count;i<bloomCount;i++){
    const j=i-count,k=10*i,p=bloomPoint(i,age);
    const target=returning[j],u=ease(.18+.13*plume[k+7],.64+.16*plume[k+8],age);
    const size=CORE_SIZE*(.53+.47*ease(.71,1.37,age));
    const x=mix(p.x,size*ASPECT*target[0],u),y=mix(p.y,TIP+size*target[1],u);
    const r=mix(p.r,size*returning.pitch*target[5],u);
    renderer.egg(cx+S*x,mid+S*y,S*r,u>.81?target[4]:p.tone,open*tipFade*mix(p.light,1,u))
  }
}
