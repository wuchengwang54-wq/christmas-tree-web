// Night sky, suspended ornaments, snowy silhouettes and gift boxes.
function randomSource(s){
  return function(){s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};
}
function halo(c,x,y,rx,ry,color){
  c.save();c.translate(x,y);c.scale(rx,ry);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)');
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function path(c,points,fill,stroke,w){
  c.beginPath();c.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}
}
function glint(c,x,y,r,color){
  c.save();c.translate(x,y);c.scale(r,r);
  path(c,[0,-1,.11,-.13,.78,0,.11,.13,0,1,-.11,.13,-.78,0,-.11,-.13],color);c.restore();
}
function scenery(){
  const cv=$('sky'),d=Math.min(1.7,dpr,Math.sqrt(2900000/(W*H)));
  cv.width=W*d;cv.height=H*d;
  const c=cv.getContext('2d'),rnd=randomSource(241225);
  c.scale(d,d);const grad=c.createLinearGradient(0,0,0,H);
  for(const [p,col] of [[0,'#060718'],[.48,'#12112e'],[.76,'#251934'],[1,'#08091b']])grad.addColorStop(p,col);
  c.fillStyle=grad;c.fillRect(0,0,W,H);
  halo(c,W*.53,H*.02,W*.58,H*.69,'#43234873');
  halo(c,cx,cy+size*.57,size*.84,size*.85,'#a54c8355');
  halo(c,cx,base,size*1.3,size*.26,'#dc8ca750');
  const s=Math.min(W,H)/800;
  for(let i=0;i<W*H/750;i++){
    const x=rnd()*W,y=rnd()*H,r=(.25+rnd()**4*1.3)*Math.max(.7,s);
    c.globalAlpha=.12+rnd()*.64;
    if(r>1)halo(c,x,y,r*5,r*5,'#f7b8ce66');
    c.fillStyle=rnd()<.4?'#ffdcbb':'#eee9ff';c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
  }
  for(let i=0;i<W*H/17100+12;i++){
    const x=rnd()*W,y=rnd()*H,r=(2+rnd()**3*8)*Math.max(.63,s);
    c.globalAlpha=.4+rnd()*.6;halo(c,x,y,r*2.7,r*2.7,'#ffac9160');glint(c,x,y,r,'#ffe3bc');
  }
  c.globalAlpha=1;
  // Layers of firs catch pink light at the horizon.
  function pine(x,y,h,col,light){
    path(c,[x-h*.023,y,x,y-h,x+h*.023,y],col);
    for(let j=1;j<17;j++){
      const t=j/17,yy=y-h*(1-t),r=h*(.025+.22*t)*(.72+.45*rnd());
      for(let side of [-1,1]){
        const a=r*side,b=yy+h*.04*rnd();
        path(c,[x,yy-h*.085,x+a*.46,b-h*.018,x+a*.37,b-h*.016,x+a,b+h*.048,x+a*.69,b+h*.041,x+a*.74,b+h*.056,x,b+h*.032],col);
        if(j>1)path(c,[x,yy-h*.085,x+a*.4,b-h*.027,x+a*.32,b-h*.019,x+a*.86,b+h*.032,x+a*.38,b+h*.004],light);
      }
    }
  }
  for(let l=0;l<3;l++){
    const col=['#332641','#201d38','#0d1027'][l],count=Math.ceil(W/(H*.018*(l+1)));
    for(let i=0;i<=count;i++){
      const x=W*i/count,edge=Math.pow(Math.abs(x/W-.5)*2,3);
      const y=base+H*(.007+l*.018+.012*Math.sin(x*.019+l)-edge*.027);
      const h=(.031+.052*rnd()+edge*(.09+.17*rnd()))*H*(.58+.3*l)*(mobile?.63:1);
      pine(x,y,h,col,['#4c3751','#302942','#201e36'][l]);
      c.fillStyle=col;c.fillRect(x-W/count*.53,y-1,W/count*1.1,H);
    }
  }
  const floor=c.createLinearGradient(0,base-H*.06,0,H);
  floor.addColorStop(0,'#2e1a3b00');floor.addColorStop(.32,'#15122bec');floor.addColorStop(1,'#080919');
  c.fillStyle=floor;c.fillRect(0,base-H*.06,W,H);
  halo(c,cx,base+.038*size,size*.9,size*.115,'#f68eb074');
  halo(c,cx,base+.04*size,size*.5,size*.049,'#ffc0c49a');
  for(let i=0;i<700;i++){
    const x=rnd()*W,y=base+H*(rnd()*(mobile?.067:.154)-.019);
    c.globalAlpha=rnd()**3*.6;c.fillStyle='#ffcedd';c.fillRect(x,y,rnd()*2+.6,.7);
  }
  c.globalAlpha=1;
  // Fine chains and six-point filigree.
  function ornament(x,y,r,flake){
    const gold='#ffdaa0';
    c.save();c.translate(x,y);c.lineJoin='round';c.lineCap='round';
    path(c,[0,-y,0,-r],null,'#f5bd8080',.8);
    for(let t=r*1.63;t<y;t+=r*1.65){
      glint(c,0,-t,r*.18,gold);c.fillStyle=gold;c.beginPath();c.arc(0,-t-r*.64,.92,0,TAU);c.fill();
    }
    halo(c,0,0,r*2,r*2,'#efa05530');
    c.shadowColor='#ffae58';c.shadowBlur=5;
    if(flake){
      for(let j=0;j<6;j++){
        c.rotate(TAU/6);const w=Math.max(.8,r*.05);
        path(c,[0,0,0,-r],null,gold,w);
        path(c,[-.24*r,-.68*r,0,-.49*r,.24*r,-.68*r],null,gold,w);
        path(c,[-.15*r,-.86*r,0,-.72*r,.15*r,-.86*r],null,gold,w);
        path(c,[0,-.38*r,.33*r,-.19*r],null,gold,w*.9);
        glint(c,0,-r,.09*r,gold);
      }
    }else{
      let pts=[];for(let j=0;j<10;j++){const a=TAU*j/10,k=j%2?r*.44:r;pts.push(k*Math.sin(a),-k*Math.cos(a))}
      path(c,pts.concat([0,-r]),'#f7ba663d',gold,1.1);glint(c,0,0,r*.43,gold);
    }
    c.restore();
  }
  for(let side of [0,1]){
    const items=mobile?[[.031,.166,10,1],[.15,.023,5,0]]:[[.059,.128,15,0],[.128,.224,24,1],[.205,.084,11,0],[.216,.144,6,0]];
    items.forEach(([x,y,r,f],i)=>ornament(W*(side?1-x:x),H*(y+side*(i%2?.008:-.014)),r*(mobile?Math.min(1.15,W/375):clamp(s,.6,1.5)),f));
  }
}
function presents(t){
  const cv=$('gifts'),c=cv.getContext('2d'),d=cv.width/320;
  c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,320,180);
  function box(x,y,w,h,colors,band,tilt,lift){
    c.save();c.translate(x,y);c.rotate(tilt);
    halo(c,0,0,w*.86,w*.19,'#110a23d0');
    function face(pts,k){path(c,pts,colors[k],colors[k],.5)}
    const b=w*.5,u=w*.12;
    face([-b,-h,0,-h+u,0,0,-b,-u],1);face([0,-h+u,b,-h,b,-u,0,0],0);
    for(let a of [-1,1])path(c,[a*w*.18,-h,a*w*.31,-h,a*w*.31,-u*.62,a*w*.18,-u*.36],band);
    c.translate(lift*.24,-h-lift);c.rotate(-lift*.009);
    face([-b-2,0,0,u,0,u+9,-b-2,9],0);face([0,u,b+2,0,b+2,9,0,u+9],1);
    face([-b-2,0,0,-u,b+2,0,0,u],2);
    for(let a of [-1,1]){
      path(c,[a*w*.18,u*.64,-a*w*.32,-u*.36,-a*w*.18,-u*.64,a*w*.32,u*.36,a*w*.32,u*.36+9,a*w*.18,u*.64+9],band);
      c.beginPath();c.moveTo(0,0);c.bezierCurveTo(a*b*.85,-b*.15,a*b*.56,-b*.93,0,0);
      c.lineWidth=w*.056;c.strokeStyle=band;c.stroke();c.lineWidth=w*.013;c.strokeStyle='#fff4d5';c.stroke();
    }
    c.restore();
  }
  const open=ease(.13,.52,t)*(1-ease(.55,1.18,t));
  box(101,143,64,59,['#b96785','#743954','#f1aac0'],'#ffd9a0',-.12,0);
  box(213,149,58,47,['#deb495','#99657c','#ffe0c3'],'#a73760',.1,0);
  box(155,163,86,68,['#d35f82','#992f59','#ffafc1'],'#ffda93',-.02,open*46);
  if(open>.01){c.globalAlpha=open;halo(c,155,88,110,80,'#fff2a9');c.globalAlpha=1}
}
