// Run with node tests/bloom.cjs. Use the production emitter and a recording
// renderer to check launch timing, reach, settling and continuous snowfall.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const source=['scenery','camera','bloom','fireworks'].map(name=>
  fs.readFileSync(path.join(__dirname,'..','src',name+'.js'),'utf8')).join('\n');
const create=new Function('document','location','window','W','H','use2d',source+`
  const mobile=W/H<.98,viewH=H,weak=false,ASPECT=572/596;
  const count=use2d?(mobile?1496:2750):(mobile?2514:4966),mode='intro',pitch=.018;
  const treePosition=new Float32Array(3*count),color=new Uint8Array(2*count);
  const nailongPosition=Float32Array.from({length:3*count},()=>rnd()-.5);
  const samplePortrait=n=>Array.from({length:n},()=>[0,0,0,0,0,1]);
  let time=0,elapsed=0,sprites=[];
  const renderer={egg(...args){sprites.push(args)}};
  seedBloom();seedFireworks();
  return {snowCount,fireCount,
    tip:launchMid()+TIP*launchScale(),scale:launchScale(),
    frame(age){
      sprites=[];elapsed=time=OPEN+age;
      drawFireworks();return sprites
    },
    formed(){
      for(let i=0;i<count;i++){
        const f=joinTree(i,FORMED-OPEN,i/count);
        const p=bloomPoint(i,FORMED-OPEN);
        if(f!==1||!Number.isFinite(p.x+p.y+p.z+p.r))return false
      }
      return true
    }
  };
`);
for(const [w,h,cpu] of [[1440,900,false],[390,844,false],[768,1024,false],[320,568,true],[844,390,true]]){
  const el={dataset:{}};
  const show=create({getElementById:()=>el,querySelector:()=>null},
    {search:''},{matchMedia:()=>({matches:false})},w,h,cpu);
  assert.ok(show.tip>.084*show.scale,'apex clipped');
  assert.equal(show.frame(-.01).length,0);
  assert.equal(show.frame(0).length,0);
  const start=show.frame(.025);
  assert.ok(start.length>0&&start.every(([x,y])=>
    Math.hypot(x-w*.5,y-show.tip)<.17*show.scale),'flakes did not start at tip');
  const burst=show.frame(.98);
  assert.ok(burst.length>show.fireCount*.36,'too few visible sprites');
  assert.ok(burst.every(([x,y,size,tone,a])=>Number.isFinite(x+y+size+tone+a)&&
    size>0&&a>=0&&a<=1&&tone>=0&&tone<16),'invalid quad');
  assert.ok(show.formed(),'tree not settled at FORMED');
  const rest=show.frame(9);
  // A small fraction is culled above/below the viewport while wrapping.
  assert.ok(rest.length>.96*show.snowCount&&rest.length<=show.snowCount);
  const prev=new Map(rest.map(([,y,size])=>[size,y]));
  const falling=show.frame(9.2);
  assert.ok(falling.filter(([,y,size])=>y>prev.get(size)).length>.94*rest.length);
  for(const group of [burst,rest]){
    for(const test of [x=>x<w*.12,x=>x>w*.88,(_,y)=>y<h*.18,(_,y)=>y>h*.78]){
      assert.ok(group.filter(p=>test(...p)).length>group.length*.01,'empty outer band');
    }
  }
  assert.equal(show.frame(-6.5).length,0,'replay leaked snow');
  console.log(w+'x'+h, cpu?'Canvas budget':'WebGL budget',show.fireCount,'launched /',show.snowCount,'persistent');
}
console.log('Bloom checks passed');
