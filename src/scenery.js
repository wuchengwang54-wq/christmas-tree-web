const $=id=>document.getElementById(id),TAU=2*Math.PI,sin=Math.sin,cos=Math.cos;
function clamp(x,min,max){return Math.max(min,Math.min(max,x))}
function ease(a,b,t){const v=clamp((t-a)/(b-a),0,1);return v*v*(3-2*v)}
function mix(a,b,t){return a+(b-a)*t}
const rnd=randomSource(1225),params=new URLSearchParams(location.search),scene=$('scene'),letter=$('letter'),nav=document.querySelector('nav'),hint=document.querySelector('footer');
const reduced=window.matchMedia('(prefers-reduced-motion:reduce)').matches;
// No painted backdrop. Outside the sprites the page stays at #000000.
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
