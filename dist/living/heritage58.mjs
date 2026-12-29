import {portland,colonnade,southRange,westmacott} from './bloomsbury.mjs?v=0958';
import * as T from 'three';
import {craft} from './civic.mjs?v=0955b';
import {masonry,wheel,arch} from './gothic.mjs?v=0958';
import {abbeyDoor} from './abbey-plan.mjs?v=0958';
const pi=Math.PI,ivory=0xfff4db,sand=0xdbc7a6,shadow=0x968573,slate=0x384951;
export function tagHeritage(B,contains){
 for(const [i,b] of B.entries()){
  if(!b.ring.length)continue;
  const [x,z]=b.ring[0];
  if(b.pt&&x>-883&&x< -690&&z>1305&&z<1440&&
    (contains(x,z,B[521].ring)||[567,597,598].includes(i))){
   b.heritage='abbey';b.plainStone=true;
  }
  if((i>=13177&&i<=13502||i===15944)&&b.pt&&Math.hypot(x+758,z+883)<165){
   b.heritage='museum';b.plainStone=(i>=13185&&i<=13234)||i===15944||b.rm==='glass';
   if((i>=13185&&i<=13230&&b.H===17&&b.m===2)||i===13231||i===13232)b.authoredRoof=b.H;
   if(i===13180||i===13502)b.authoredRoof=b.H;
   if(b.rm==='glass'&&b.ring.length===3&&b.rs===6){b.courtPanel=true;b.authoredRoof=b.H}
  }
  if([11344,11358,11247,11365,11376,11378].includes(i)&&Math.hypot(x+1220,z+1466)<90){
   b.heritage='wilkins';b.plainStone=i!==11376&&i!==11378;
   if(i===11344||i===11365)b.authoredRoof=i===11344?21:32;
   if(i===11247||i===11358)b.H=16.2;
  }
 }
}
function frame(scene,x,z,yaw){
 const group=new T.Group();group.position.set(x,0,z);group.rotation.y=yaw;scene.add(group);
 return group;
}
function gable(k,x,y,z,r,h){
 const s=new T.Shape();s.moveTo(-r,0);s.lineTo(0,h);s.lineTo(r,0);s.closePath();
 k.part(new T.ExtrudeGeometry(s,{depth:2.8,bevelEnabled:false}),x,y,z-2.8,sand);
 for(const d of [-1,1]){
  for(const [t,c] of [[0,shadow],[.24,ivory],[.46,sand]]){
   k.box(x+r*.5*d,y+h*.5+t,z+.16,Math.hypot(r,h)+.78,.225,.69,c,-d*Math.atan2(h,r));
  }
 }
 for(let j=-20;j<=20;j++)k.box(x+r*j/21,y-.39,z+.18,.42,.6,.51,ivory);
 for(let j=0;j<3;j++)k.box(x,y-j*.67,z,r*2+1,.26,.88,ivory);
}
function panel(k,x,z,y,h,r){
 k.box(x,y,z,r*2+.57,h+.54,.46,sand);k.box(x,y,z+.24,r*2,h,.12,0x29302f);
 for(const d of [-1,1]){
  k.box(x+r*d,y,z+.31,.14,h+.4,.22,ivory);
  k.box(x,y+d*h*.5,z+.37,r*2+.64,.27,.38,ivory);
 }
 k.box(x,y,z+.33,.058,h,.06,shadow);
}
function museum(scene,B){
 const g=frame(scene,-711,-817,.611),k=portland(g);
 g.updateMatrixWorld();const local=([x,z],y=0)=>g.worldToLocal(new T.Vector3(x,y,z));
 const centre=local([-759,-884.9]);
 const cap=craft(g,new T.MeshStandardMaterial({metalness:.22,roughness:.49,vertexColors:true,side:T.DoubleSide}));
 const profile=[[19.55,19.72],[19.55,22.7],[19.39,23.2],[18.61,25.9],[16.75,28.59],[14.2,30.86],[11.08,32.47],[7.46,33.74],[7.45,34.2],[7.16,34.4],[7.16,35.1],[6.65,35.3],[4.4,36.34],[1,36.96],[0,37]];
 cap.turn(centre.x,0,centre.z,profile,0x89aba4,96);
 for(const [r,y] of [profile[1],profile[2],profile[7],profile[10]])cap.part(new T.TorusGeometry(r,.103,5,96),centre.x,y,centre.z,0x4f6e67,0,0,pi/2);
 for(let j=0;j<48;j++){
  const a=pi*j/24;
  const path=profile.slice(2,14).map(([r,y])=>new T.Vector3(centre.x+r*Math.cos(a),y+.043,centre.z+r*Math.sin(a)));
  cap.part(new T.TubeGeometry(new T.CatmullRomCurve3(path),18,.056,4),0,0,0,0x557976);
 }
 cap.finish('Reading Room · ribbed copper roof',680);
 const places=[];
 for(const b of B.slice(13185,13231))if(b.authoredRoof){
  const p=b.ring.reduce((a,v)=>a.add(local(v)),new T.Vector3()).multiplyScalar(1/b.ring.length);
  places.push([p.x,2,p.z,Math.abs(p.x)>29&&p.z<16]);
 }
 colonnade(g,places);southRange(k);westmacott(g);
 gable(k,-.63,19.94,.44,19.06,5.24);
 for(let j=0;j<13;j++){
  k.box(-.52,.079+j*.154,3.46-j*.269,31.5,.168,.63,ivory);
  k.box(-.52,.141+j*.154,3.77-j*.269,31.54,.055,.12,ivory);
 }

 // Each pane shares corners with adjacent panes. Keep a single height at each join.
 const panes=B.filter(b=>b.courtPanel),nodes=new Map(),edges=new Set();
 for(const b of panes)for(const v of b.ring){
  const id=v.join();if(!nodes.has(id))nodes.set(id,{p:v,top:Infinity,base:0});
  const n=nodes.get(id);n.top=Math.min(n.top,b.H);n.base=Math.max(n.base,b.H-b.RH);
 }
 const vert=[];
 for(const b of panes)for(let i=0;i<3;i++){
  const from=b.ring[i].join(),to=b.ring[(i+1)%3].join();
  const point=n=>local(n.p,(n.top+n.base)*.5);
  const a=point(nodes.get(from)),c=point(nodes.get(to));vert.push(...a.toArray());
  const id=[from,to].sort().join('/');
  if(!edges.has(id)){
   const bar=new T.CylinderGeometry(.094,.094,a.distanceTo(c),6);
   bar.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),c.clone().sub(a).normalize()));
   const mid=a.lerp(c,.5);k.part(bar,mid.x,mid.y,mid.z,ivory);edges.add(id);
  }
 }
 if(vert.length){
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vert,3));geo.computeVertexNormals();
  // Four subdivisions per edge. Anti-aliased seams stay aligned at shared corners.
  const bary=new Float32Array(vert.length);for(let i=0;i<vert.length;i+=9)bary[i]=bary[i+4]=bary[i+8]=1;
  geo.setAttribute('bary',new T.BufferAttribute(bary,3));
  const skin=new T.MeshStandardMaterial({color:0x7e9ea6,roughness:.27,metalness:.27,side:T.DoubleSide});
  skin.onBeforeCompile=s=>{
   s.vertexShader='attribute vec3 bary;varying vec3 panel;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npanel=bary;');
   s.fragmentShader='varying vec3 panel;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 cell=panel*4.;vec3 d=abs(fract(cell+.5)-.5);
    vec3 edge=smoothstep(vec3(.021),vec3(.021)+max(fwidth(cell),vec3(.001)),d);
    float grid=1.-min(edge.x,min(edge.y,edge.z));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.6,.64,.65),grid*(1.-smoothstep(.19,.72,max(fwidth(cell.x),fwidth(cell.y)))));
   `);
  };
  const roof=new T.Mesh(geo,skin);
  roof.name='Great Court · shared pane edges';g.add(roof);
 }
 const stone=k.finish('British Museum · Ionic order',620);
 const {position:p,color:c}=stone.geometry.attributes;
 for(let j=0;j<p.count;j++){
  const y=p.getY(j),z=p.getZ(j);
  const ao=(1-.42*T.MathUtils.smoothstep(y,12,17)*(1-T.MathUtils.smoothstep(y,17,17.6)))*(z<-9&&y>2?.77:1);
  c.setXYZ(j,c.getX(j)*ao,c.getY(j)*ao,c.getZ(j)*ao);
 }
}
function university(scene){
 const g=frame(scene,-1219.5,-1466,-.969),k=portland(g);
 colonnade(g,Array.from({length:10},(_,i)=>[-15.6+i*3.02,2.44,12.73] ),false);
 for(let i=0;i<16;i++)k.box(-2.01,.08+.153*i,16.32-i*.23,31.17,.17,.55,ivory);
 k.box(-2,1.23,10.21,31.36,2.46,7.36,sand);
 k.box(-2,9.36,6.72,24.07,13.8,.56,sand);
 k.box(-2,15.48,7.04,31.55,1.56,14.02,sand);
 for(let j=-2;j<=2;j++){
  const x=-2+4.34*j;
  for(let i=0;i<6;i++)k.box(x,3.55+i*1.27,7.41,3.1,.08,.16,shadow);
  for(const t of [-1,1])k.box(x+t*.85,6.85,7.42,.084,8.44,.12,shadow);
  k.box(x,11.39,7.14,3.79,.24,.94,ivory);
 }
 for(const y of [14.82,15.47,16.03])k.box(-2,y,14.16,32,.21,.5,ivory);
 gable(k,-2,16.32,14.14,15.84,4.04);
 for(let i=-2;i<=2;i++)panel(k,-2+4.34*i,7,6.8,8.53,1.52);
 k.turn(-2.3,15.98,-8.9,[[6.65,0],[6.65,.85],[5.76,1.19],[5.76,5.26],[6.12,5.4],[6.12,5.98]],sand,32);
 for(let i=0;i<16;i++){
  const a=i*pi/8;
  k.box(-2.3+5.8*Math.sin(a),19.11,-8.9+5.8*Math.cos(a),1.13,3.4,.14,slate,0,a);
 }
 k.turn(-2.3,21.86,-8.9,[[6.15,0],[5.95,1.46],[5.28,3],[4.12,4.41],[2.35,5.68],[1.37,6.12]],0x788687,32);
 k.turn(-2.3,27.9,-8.9,[[1.45,0],[1.45,.39],[1.05,.5],[1.05,2.7],[1.32,2.82],[0,3.95]],ivory,12);
 k.finish('UCL · Wilkins portico and lantern',620);
}
function north(scene){
 const g=frame(scene,abbeyDoor.facade.x,abbeyDoor.facade.z,Math.atan2(abbeyDoor.normal.x,abbeyDoor.normal.z)),k=masonry(g);
 k.box(0,16.85,-3.63,13.2,33.7,5.94,sand);
 for(const x of [-9.5,0,9.5]){
  const r=x?2.04:3.21;
  k.box(x,2.82,-.35,r*2,5.64,.52,shadow);arch(k,x,5.64,-.33,r,1.35*r,0,.23,shadow);
  // Recessed timber leaves and rays beneath the outer archivolt.
  for(const s of [-1,1]){
   const dx=x+s*r*.5,rad=r*.47;
   k.box(dx,2.14,-.038,rad*1.96,4.28,.1,0x50372d);
   arch(k,dx,4.27,-.04,rad,rad*1.26,0,.11,0x4b3325);
   arch(k,dx,4.27,.052,rad+.09,rad*1.26+.12,.15,.16,ivory);
   for(let i=-3;i<=3;i++)k.box(dx+i*rad*.245,2.09,.018,.025,4.18,.041,0x261d18);
   for(const y of [.65,2.25,3.63])k.box(dx,y,.049,rad*1.84,.077,.039,0x211e1b);
  }
  wheel(k,x,5.65+r*.54,.028,r*.42,.061,ivory,0,8);
  for(let j=0;j<4;j++){
   const R=r+j*.46,col=j%2?sand:ivory;
   arch(k,x,5.64,-.21,R,R*1.35,.35,.96-j*.16,col);
   for(const s of [-1,1])k.turn(x+s*(R-.15),0,.22-j*.09,[[.33,0],[.33,.46],[.19,.7],[.19,5.22],[.32,5.45],[.32,5.72]],col,10);
  }
  if(x)k.box(x,2.75,-.02,.28,5.5,.32,sand);
 }
 k.part(new T.CircleGeometry(5.43,48),0,22,-.52,0x253441);
 wheel(k,0,22,-.3,5.4,.31,ivory,0,16);
 for(const x of [-6.2,6.2,-13,13]){
  const h=Math.abs(x)<10?32:14;
  k.box(x,h*.5,-1.75,1.49,h,4.56,sand);
  for(let j=3;j<h;j+=4)k.box(x,j,-1.76,1.82,.36,4.92,ivory);
  k.turn(x,h,-1.5,[[1,0],[.61,1.28],[.8,1.33],[0,6.4]],shadow,6);
 }
 for(let i=-5;i<=5;i++){
  k.box(i,13.85,-.52,.8,2.15,.4,slate);arch(k,i,14.85,-.33,.51,.79,.15,.35,ivory);
 }
 arch(k,0,22,-.54,6.16,8.1,.48,.63,ivory);
 for(const s of [-1,1]){
  for(let j=0;j<3;j++){
   const x=(7.87+j*1.58)*s;
   k.box(x,12,-3.54,1.39,7,.42,slate);
   arch(k,x,15.5,-3.66,.71,1.12,0,.35,slate);
   arch(k,x,15.5,-3.31,.81,1.24,.14,.46,ivory);
  }
 }
 k.finish('Westminster Abbey · north transept',590);
}
export function installHeritage(scene,B){
 north(scene);museum(scene,B);university(scene);
}
