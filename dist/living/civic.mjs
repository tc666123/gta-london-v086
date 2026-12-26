import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {pools,galleryAxis,festival} from './civic-plan.mjs?v=0954';
const evening={value:0};
const pi=Math.PI,tau=2*pi,ash=0xc4b69e,cream=0xe4d9c2,shade=0x897f70,bronze=0x384441,lead=0x54595c;
let stoneSet;
export function ashlar(){
 if(!stoneSet){
  const loader=new T.TextureLoader();
  const [map,normalMap,roughnessMap]=['diff','norm','rough'].map(id=>{
   const t=loader.load('./assets/somerset/ashlar-'+id+'.jpg');
   t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;
  });
  map.colorSpace=T.SRGBColorSpace;stoneSet={map,normalMap,roughnessMap};
 }
 return stoneSet;
}
function material(pbr){
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.89,...ashlar(),side:T.DoubleSide});
 m.normalScale.setScalar(.29);
 // Grazing illumination on the orders, limited to masonry in the square.
 m.onBeforeCompile=s=>{
  s.uniforms.uEvening=evening;
  s.vertexShader='varying vec3 civicPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncivicPoint=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader='varying vec3 civicPoint;uniform float uEvening;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   vec2 delta=civicPoint.xz-vec2(-852.6,317.2);
   float u=dot(delta,vec2(.96587,-.25901));
   float v=dot(delta,vec2(.25901,.96587));
   float beam=.18+.49*pow(.5+.5*cos((abs(u)-1.335)*2.353),3.);
   float wash=(1.-smoothstep(9.,13.,abs(v)))*smoothstep(2.,6.,civicPoint.y);
   float column=1.-smoothstep(3.,11.,length(civicPoint.xz-vec2(-826.45,416.4)));
   totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.62,.31)*uEvening*(wash*beam+.32*column);`);
 };
 return m;
}
// Bake local stonework to a single draw. UV scale stays in metres, including returns.
export function craft(root,mat){
 const items=[],color=new T.Color();
 function part(g,x,y,z,col,rz=0,ry=0,rx=0){
  g.rotateX(rx);g.rotateZ(rz);g.rotateY(ry);g.translate(x,y,z);
  const {position:p,normal:n,uv}=g.attributes,c=new Float32Array(p.count*3);color.setHex(col);
  for(let i=0;i<p.count;i++){
   const a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i)),d=Math.abs(n.getZ(i));
   uv.setXY(i,(a>d?p.getZ(i):p.getX(i))*.46,(b>.7?p.getZ(i):p.getY(i))*.46);
   color.toArray(c,i*3);
  }
  g.setAttribute('color',new T.BufferAttribute(c,3));items.push(g.index?g:g.setIndex(Array.from({length:p.count},(_,i)=>i)));
 }
 const box=(x,y,z,w,h,d,c=ash,rz=0,ry=0)=>part(new T.BoxGeometry(w,h,d),x,y,z,c,rz,ry);
 const turn=(x,y,z,points,c=ash,n=32)=>part(new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),n),x,y,z,c);
 const orb=(x,y,z,w,h,d,c=bronze,r=0,yaw=0)=>part(new T.SphereGeometry(1,14,10).scale(w,h,d),x,y,z,c,r,yaw);
 function finish(name,range=450){
  if(!items.length)return;
  const mesh=new T.Mesh(mergeGeometries(items),mat);mesh.name=name;mesh.receiveShadow=mesh.castShadow=true;
  const lod=new T.LOD();lod.addLevel(mesh,0);lod.addLevel(new T.Group(),range,.08);root.add(lod);items.length=0;return mesh;
 }
 return {part,box,turn,orb,finish};
}
function frame(scene,x,z,yaw=0){
 const g=new T.Group();g.position.set(x,0,z);g.rotation.y=yaw;scene.add(g);return g;
}
function title(g,text,y,z,width,height){
 const c=document.createElement('canvas');c.width=1536;c.height=96;
 const ctx=c.getContext('2d');ctx.font='bold 66px Georgia';ctx.textAlign='center';ctx.fillStyle='#372f28';ctx.fillText(text,768,72,1480);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 const m=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshStandardMaterial({map:t,transparent:true,depthWrite:false}));m.position.set(0,y,z);g.add(m);
}
function gallery(scene,mat,solid){
 const {x,z,yaw}=galleryAxis,g=frame(scene,x,z,yaw),{box,turn,part,finish}=craft(g,mat);
 // Wings, rusticated base, sunk sash bays, upper loggia, corner lanterns.
 box(0,8.9,-2,132,17.84,4.6);
 for(let i=-65;i<=65;i++)box(i,17.34,.45,.21,.81,.38,cream);
 for(let i=-65;i<=65;i++)box(i,16.12,.65,.32,.26,.39,shade);
 for(const side of [-1,1]){
  const u=side*54;
  for(let i=0;i<23;i++)box(side*38,5.16+i*.427,.319,55,.017,.061,shade);
  box(u,9,0,11,18,5.6);
  for(const [h,height,depth,c] of [[.4,.8,3.1,shade],[4.9,.46,3.2,cream],[15,.33,3.2,cream],[16.7,.9,3.4,cream],[17.72,.23,3.27,cream]]){
   box(side*38,h,.38,55,height,.72,c);box(u,h,depth-.3,11.65,height,.87,c);
  }
  for(let i=0;i<9;i++)box(side*38,.85+i*.45,.33,55,.035,.13,shade);
  for(let i=0;i<14;i++){
   const a=side*(12.45+i*3.88),f=Math.abs(a)>48&&Math.abs(a)<59?2.88:.48;
   for(const [y,h,w] of [[2.4,2.85,1.48],[9.45,5.55,2],[14,1.28,1.98]]){
    box(a,y,f,w,h,.22,0x303639);
    for(const s of [-1,1]){
     box(a+s*(w*.5+.11),y,f+.076,.18,h+.34,.23,cream);
     box(a,y+s*h*.5,f+.13,w+.64,.16,.38,s>0?cream:shade);
    }
    box(a,y,f+.13,.068,h,.07,shade);
    if(y<14)for(let j=-1;j<=1;j++)box(a,y+j*h*.26,f+.13,w,.048,.071,shade);
   }
   if(i<10){box(a+side*1.92,10.04,.64,.69,9.8,.51,ash);box(a+side*1.92,14.61,.76,.96,.39,.68,cream)}
  }
  for(const k of [-1,1])for(const j of [-1,1])column(u+k*3.95+j*.76,3.58,5.15,.51,9.9);
  box(u,16.01,3.13,11.74,1.92,2.62);box(u,17.12,3.16,12,.4,2.76,cream);
  turn(u,18,-.5,[[4,0],[4,.38],[3.32,.41],[3.32,2.21],[3.7,2.31],[3.7,2.61],[0,2.62]],ash);
  turn(u,20.6,-.5,[[3.6,0],[2.7,1],[1.2,1.7],[.23,1.8],[0,2.4]],lead);
  for(let i=0;i<14;i++)box(u+3.34*Math.cos(i*tau/14),19.29,-.5+3.34*Math.sin(i*tau/14),.69,1.47,.1,bronze,0,pi/2-i*tau/14);
 }
 function column(x,z,y,r,h){
  turn(x,y,z,[[1.47*r,0],[1.47*r,.3],[1.14*r,.48],[1.14*r,.62],[r,.69],[.85*r,h-1.18],[r,h-1.13],[r,h-.87],[1.37*r,h-.3],[1.5*r,h-.25],[1.5*r,h]],cream,20);
  box(x,y+h-.09,z,r*3.03,.21,r*3.03,cream);
 }
 // Central Corinthian portico and two lateral flights leave a level way to the door.
 box(0,2.34,3.65,21,4.68,7.4);
 for(let k=-3;k<=3;k++)box(2.86*k,2.13,7.39,2.14,3.87,.21,k===0?0x332820:shade);
 for(const s of [-1,1])for(let i=0;i<23;i++)box(s*(10.67+i*.29),(23-i)*.101,4.1,.30,(23-i)*.202,6.48,ash);
 for(const u of [-7.8,-4,0,4,7.8]){
  box(u,9.15,.49,2.67,8.65,.32,0x39322a);
  for(const side of [-1,1]){
   box(u+1.43*side,9.15,.75,.21,8.86,.34,ash);
   box(u+.57*side,8.07,.722,.98,5.98,.21,0x554e40);
  }
  for(const y of [11.29,13.62])box(u,y,.79,3.16,.28,.55,cream);
 }
 for(let i=0;i<8;i++)column((i-3.5)*2.67,6.22,4.68,.68,10.8);
 box(0,15.9,3.7,22.1,1.58,8.35,cream);box(0,16.91,3.7,22.75,.46,8.75,cream);
 for(let i=-24;i<=24;i++)box(i*.448,16.55,7.98,.23,.28,.36,shade);
 const ped=new T.Shape();ped.moveTo(-11.23,17.08);ped.lineTo(11.23,17.08);ped.lineTo(0,20.16);ped.closePath();
 part(new T.ExtrudeGeometry(ped,{depth:8,bevelEnabled:false}),0,0,0,ash);
 for(const s of [-1,1])box(5.64*s,18.7,4,11.86,.42,8.53,cream,-s*.268);
 title(g,'T H E   N A T I O N A L   G A L L E R Y',15.93,7.9,17,1.1);
 turn(0,18,-2,[[6.7,0],[6.7,.42],[6.1,.56],[6.1,3.9],[6.59,4],[6.59,4.48],[0,4.48]],ash,48);
 for(let i=0;i<22;i++){
  const a=i*tau/22;box(6.13*Math.cos(a),20.26,-2+6.13*Math.sin(a),1.06,2.47,.22,0x494849,0,pi/2-a);
 }
 turn(0,22.42,-2,[[6.55,0],[6.28,.43],[5.91,1.78],[5,3.08],[3.6,4.22],[2.1,4.95],[.83,5.21],[.69,5.45],[.69,6.1],[0,6.71]],0x536060,48);
 finish('Wilkins front · Portland stone and lead',1200);
 // The actual city block remains underneath. Block the projecting portico and stair runs.
 for(let j=-16;j<=16;j++)for(let h=1;h<=7;h+=1.1)solid(x+j*Math.cos(yaw)+h*Math.sin(yaw),z-j*Math.sin(yaw)+h*Math.cos(yaw),.73);
}
function memorial(scene,mat,solid){
 const x=-826.45,z=416.4,g=frame(scene,x,z,.262),{box,turn,orb,finish}=craft(g,mat);
 for(const [y,w,h] of [[0,15,.46],[.46,13.4,.46],[.92,12,.56],[1.48,10,.68],[2.16,8.4,.77],[2.93,7.8,.71],[3.64,7,1],[4.64,6.54,8.7],[13.34,7.5,.68]])box(0,y+h/2,0,w,h,w,0xaba296);
 for(let a=0;a<4;a++)box(3.31*Math.sin(a*pi/2),8.6,3.31*Math.cos(a*pi/2),5.7,3.75,.18,bronze,0,a*pi/2);
 turn(0,14,0,[[3.32,0],[3.32,.4],[2.27,.5],[2.15,.84],[1.83,1.12],[1.57,27.77],[1.77,27.84],[1.77,28.1],[2.48,29.9],[2.76,30],[2.76,30.5],[0,30.5]],0xb8b1a5,48);
 for(let i=0;i<24;i++){const a=tau*i/24;orb(2.07*Math.sin(a),43,2.07*Math.cos(a),.37,.98,.36,0x596057)}
 box(0,44.9,0,5.5,.86,5.5,shade);box(0,45.74,0,3.4,.83,3.4,lead);
 // Small stone figure in naval coat, bicorne and drape, read at skyline scale.
 for(const s of [-1,1])orb(s*.34,47.42,0,.29,1.36,.35,shade,.06*s);
 orb(0,49.23,0,.85,1.19,.55,shade);orb(0,50.65,0,.38,.51,.45,ash);
 orb(0,51.05,0,.84,.25,.32,shade);orb(-.6,48.1,-.51,.66,1.99,.48,shade,-.23);
 orb(.8,49.05,.18,.24,.9,.3,shade,.24);
 finish('Nelson · shaft and statue',1500);solid(x,z,7.5);
 for(const dx of [-1,1])for(const dz of [-1,1]){
  const a=Math.atan2(dx,dz)+.262,X=x+8.9*Math.sin(a),Z=z+8.9*Math.cos(a);
  const k=craft(frame(scene,X,Z,a),mat);k.box(0,.74,0,3.84,1.5,7.35,shade);
  k.orb(0,2.26,-.48,1.22,1.03,2.51);k.orb(0,2.97,1.1,1.26,1.43,1.23);
  k.orb(0,3.37,1.84,.8,.79,.75);k.orb(0,3.15,2.43,.5,.35,.43);
  for(const s of [-1,1]){k.orb(s*.69,3.87,1.77,.18,.25,.14);k.orb(s*.69,1.89,1.89,.44,.41,1.36);k.orb(s*.84,2.03,-1.8,.58,.79,1.13)}
  k.finish('Landseer lion · silhouette',380);solid(X,Z,2.2);
 }
}
function fountains(scene,mat,rings,solid,clock,pbr){
 const surface=new T.MeshStandardMaterial({color:0x49958d,roughness:.2,metalness:.13,normalMap:pbr.paving.normal,side:T.DoubleSide});
 surface.normalScale.setScalar(.23);
 surface.onBeforeCompile=s=>{s.uniforms.uFountain=clock;s.fragmentShader='uniform float uFountain;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`
  vec2 d=vNormalMapUv-.5;float r=length(d);
  vec3 rip=texture2D(normalMap,d*3.+vec2(.04,.018)*uFountain).xyz*2.-1.;
  normal=normalize(normal+vec3(rip.xy*.17+normalize(d+.0001)*.054*sin(172.*r-5.*uFountain),0.));
  diffuseColor.rgb+=vec3(.32)*exp(-abs(r-.115)*110.)*(.7+rip.y);
 `)};
 const spray=new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.64,depthWrite:false,roughness:.18,side:T.DoubleSide});
 spray.onBeforeCompile=s=>{s.uniforms.uFountain=clock;s.fragmentShader='uniform float uFountain;\n'+s.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=.78+.22*sin(vViewPosition.y*19.+uFountain*14.);\n#include <opaque_fragment>')};
 for(const [x,z] of pools){
  const g=frame(scene,x,z),k=craft(g,mat),j=craft(g,spray),ring=rings.find(r=>Math.hypot(r[0][0]-x,r[0][1]-z)<15);
  const points=ring.map(([a,b])=>new T.Vector2(a-x,z-b));
  const geo=new T.ShapeGeometry(new T.Shape(points)),uv=geo.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5+uv.getX(i)/28,.5+uv.getY(i)/28);
  const water=new T.Mesh(geo,surface);water.rotation.x=-pi/2;water.position.y=.43;water.receiveShadow=true;g.add(water);
  for(let i=0;i<ring.length;i++){
   const [a,b]=ring[i],[u,v]=ring[(i+1)%ring.length],len=Math.hypot(u-a,v-b);
   if(len<.03)continue;
   for(const [h,w,d,c] of [[.26,.55,.65,shade],[.57,.145,.84,ash]])k.box((a+u)/2-x,h,(b+v)/2-z,len+.135,w,d,c,0,Math.atan2(b-v,u-a));
   for(let t=0;t<len;t+=.8)solid(a+(u-a)*t/len,b+(v-b)*t/len,.46);
  }
  k.turn(0,.41,0,[[3,0],[3,.28],[2.3,.35],[2.2,.76],[1,.93],[.74,1.56],[2.9,2.16],[3.14,2.42],[3.06,2.53],[.5,2.54],[.4,3.8],[1.64,4.11],[1.65,4.34],[0,4.34]],0x948579,48);
  for(let i=0;i<50;i++){
   const a=i*2.4,u=Math.sin(a),v=Math.cos(a),h=3.1+Math.sin(i*17)*1.28;
   const pts=[];for(let l=0;l<10;l++){const t=l/9,r=.09+(.8+.67*Math.sin(i*13))*t;pts.push(new T.Vector3(r*u,4.7+h*4*t*(1-t),r*v))}
   j.part(new T.TubeGeometry(new T.CatmullRomCurve3(pts),13,.036,4),0,0,0,0xd4f2f3);
  }
  for(const [r,h,y] of [[3.15,2.53,.44],[1.66,1.83,2.94]])j.turn(0,y,0,[[r+.26,0],[r+.14,h*.73],[r,h],[0,h]],0xb4dfe2,52);
  k.finish('Trafalgar · basin and two tazzas',940);const jets=j.finish('Falling water',490);jets.castShadow=false;
 }
}
function treasury(scene,ring,mat){
 const x=-818.6,z=1092,g=frame(scene,x,z),k=craft(g,mat);
 for(let i=0;i<ring.length;i++){
  const [a,b]=ring[i],[u,v]=ring[(i+1)%ring.length],w=Math.hypot(u-a,v-b);
  if(w<.4)continue;
  const h=(a+u)/2-x,t=(b+v)/2-z,phi=Math.atan2(-h,-t);
  const slab=(y,d,W,H,D,col,dx=0)=>k.box(h+Math.sin(phi)*d+dx*Math.cos(phi),y,t+Math.cos(phi)*d-dx*Math.sin(phi),W,H,D,col,0,phi);
  for(const y of [.42,4.53,15.97])slab(y,.13,w+.16,.29,.45,cream);
  for(const y of [2.27,6.25,9.88,13.55]){
   const height=y<4?3.35:2.31;
   slab(y,.12,1.8,height,.19,0x363b40);
   slab(y,.23,.061,height,.08,shade);slab(y,.23,1.8,.065,.08,shade);
   for(const side of [-1,1])slab(y,.17,.16,height,.24,ash,side*.98);
   slab(y-height/2,.27,2.38,.14,.36,cream);
   if(y>4)slab(y+height/2,.19,2.24,.21,.28,cream);
   else k.part(new T.TorusGeometry(.98,.15,6,18,pi),h+Math.sin(phi)*.28,3.19,t+Math.cos(phi)*.28,cream,0,phi);
  }
 }
 // The two ends of the mapped service axis terminate at closed coach gates.
 for(const [dx,dz] of [[2.3,-25.3],[-2.5,25.6]]){
  const a=Math.atan2(-dx,-dz);
  const gate=(u,y,d,w,h,c)=>k.box(dx+Math.cos(a)*u+Math.sin(a)*d,y,dz-Math.sin(a)*u+Math.cos(a)*d,w,h,.18,c,0,a);
  gate(0,2.13,.69,5.14,4.25,0x25292a);
  for(const side of [-1,1])gate(side*2.58,2.19,.81,.28,4.38,cream);
  for(let j=-12;j<=12;j++)gate(j*.19,2.08,.81,.052,4.14,shade);
  for(const y of [.42,3.32,4.23])gate(0,y,.91,5.31,.14,shade);
 }
 for(const r of [5,5.23,12,12.27,18,18.24,21.7])k.turn(0,0,0,[[r,.062],[r+.093,.062]],shade,84);
 k.turn(0,0,0,[[.1,.045],[8.4,.045],[8.4,.06],[8.69,.06],[8.69,.04],[22,.04]],0xb6ab9b,72);
 k.finish('Treasury · circular court',225);
}
// Street-specific decorations. Fine wire tracery, not solid billboards.
function lights(scene){
 const gold=new T.MeshBasicMaterial({color:new T.Color(2.9,1.82,.73),vertexColors:true,transparent:true,depthWrite:false});
 const rows=[];
 for(const [regent,x,z,yaw] of [[true,-1709,-180,.538],[false,-1560,-465,.162]]){
  const row=frame(scene,x,z,yaw),k=craft(row,gold);
  const wire=(pts,r=.036)=>k.part(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),24,r,4),0,0,0,0xfff4d9);
  const across=regent?0:pi/2;
  for(let i=-2;i<=2;i++){
   const z=i*33;
   wire([[-18,13.6,z],[0,11.4,z],[18,13.6,z]],.024);
   if(regent){
    for(const s of [-1,1])for(let n=0;n<11;n++){
     const a=n*.35;
     wire([[0,10.8,z],[s*2,11.6-a*.45,z-.4],[s*6,12.96-a,z-.8],[s*(10-a*1.3),12.44-a*1.13,z-.9]],.052);
    }
    k.orb(0,11.41,z,.32,.35,.31,0xfff4cc);
    for(let n=-3;n<=3;n++)wire([[0,11,z],[n*.14,9.95,z],[n*.32,8.3,z-.46],[n*.54,7.7,z-1.4]],.066);
   }else for(const h of [-8,-4,0,4,8]){
    const pts=[];for(let j=0;j<=10;j++){const a=j*pi/5,r=j%2?.37:1.02;pts.push([h+r*Math.sin(a),10+h*h*.007+r*Math.cos(a),z])}wire(pts,.06);wire([[h,11.4+h*h*.007,z],[h,11.2+h*h*.007,z],[h,11+h*h*.007,z]],.018);
   }
  }
  const m=k.finish(regent?'Spirit lights · Regent St':'Stars · Oxford St',285);m.rotation.y=across;m.castShadow=false;rows.push(row);
 }
 return (date,alt)=>{evening.value=1-T.MathUtils.smoothstep(alt,-6,4);gold.opacity=T.MathUtils.clamp(.87-alt*.04,.13,.93);for(const row of rows)row.visible=festival(date)};
}
export function installCivic(scene,buildings,rings,solid,clock,pbr){
 const mat=material(pbr);
 gallery(scene,mat,solid);memorial(scene,mat,solid);fountains(scene,mat,rings,solid,clock,pbr);
 treasury(scene,buildings[4268].holes.find(h=>h.length===45),mat);
 return lights(scene);
}
