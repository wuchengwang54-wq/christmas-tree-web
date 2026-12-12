// Run with node tests/flight.cjs. Uses the same path and projection as the page.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const source = ['scenery', 'camera'].map(name =>
  fs.readFileSync(path.join(__dirname, '..', 'src', name + '.js'), 'utf8')).join('\n');
const init = new Function('document', 'location', 'window', source + `
  let mode='intro',S,cx,mid,W,viewH,homeX,homeY,size,mobile;
  return {
    ORBIT, TURN, TIP, APEX, spiralTime,
    world(t){const p=[0,0,0];flight(t,p);return p},
    screen(t,w,h){
      W=w;viewH=h;mobile=w/h<.98;
      homeX=.5*w;homeY=.5*h;size=.5*h;
      camera(t);flight(t,flightPoint);
      const [x,y,z]=flightPoint;
      return [projectX(x,z),projectY(y,z)]
    }
  }
`);
const f = init({getElementById(){return null},querySelector(){return null}},
  {search:''}, {matchMedia(){return {matches:false}}});
const h = 1e-4;
function derivatives(t, component, sign) {
  const dt = h * sign;
  const [a,b,c,d] = [0,1,2,3].map(i => f.world(t+i*dt)[component]);
  return [(-3*a+4*b-c)/(2*dt), (2*a-5*b+4*c-d)/(dt*dt)];
}
for (const t of [f.TURN, f.ORBIT]) {
  for (let k=0;k<3;k++) {
    const [vl,al] = derivatives(t,k,-1);
    const [vr,ar] = derivatives(t,k,1);
    assert.ok(Math.abs(vl-vr)<.0001, 'velocity mismatch at '+t);
    assert.ok(Math.abs(al-ar)<.01, 'acceleration mismatch at '+t);
  }
}
let last = 0;
for (let tick=0;tick<=1000;tick++) {
  const u = f.spiralTime(f.ORBIT+(f.APEX-f.ORBIT)*tick/1000);
  assert.ok(u>=last-1e-10 && u<=1+1e-10, 'spiral reversal or overshoot');
  last = u;
}
assert.ok(Math.hypot(...f.world(f.APEX).map((n,i)=>i===1?n-f.TIP:n))<1e-8);
for (const [w,height] of [[1440,900],[390,844],[320,568],[844,390],[768,1024]]) {
  let minSpeed = Infinity;
  for (let frame=87; frame<=f.APEX*240;frame++) {
    const t=frame/240,[x,y]=f.screen(t,w,height);
    assert.ok(x>=0 && y>=0 && x<=w && y<=height, 'traveller left view');
    if(t>=f.TURN && t<=f.ORBIT) {
      const [x0,y0]=f.screen(t-h,w,height);
      minSpeed=Math.min(minSpeed,Math.hypot(x-x0,y-y0)/h);
    }
  }
  assert.ok(minSpeed>5, 'unexpected stop during ground turn');
  console.log(w+'x'+height,'minimum turn speed',minSpeed.toFixed(2),'CSS px/s');
}
console.log('Flight checks passed');
