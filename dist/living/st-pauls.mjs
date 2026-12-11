import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

// Authored architectural interpretation. Dimensions and unverified details are
// distinguished in assets/landmarks/stpauls/SOURCES.md. No generated claim.
const BASE=new URL('../assets/landmarks/stpauls/',import.meta.url);
let mapsPromise,footprintPromise;
const loadMaps=()=>mapsPromise??=Promise.all(['white_sandstone_blocks_02','large_floor_tiles_02','dark_wooden_planks'].map(async id=>{
 const a=await Promise.all(['diff','normal','rough'].map(k=>new T.TextureLoader().loadAsync(new URL(`${id}/${k}.jpg`,BASE).href)));a.forEach((t,i)=>{t.colorSpace=i===0?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;});return a;
}));
const loadFootprint=()=>footprintPromise??=fetch(new URL('footprint.json',BASE)).then(r=>{if(!r.ok)throw Error('St Pauls footprint '+r.status);return r.json();});
export const ST_PAULS_LOCATION={lat:51.51385,lon:-.09833,yaw:-83.140522846*Math.PI/180,osmWayId:369161987,wikidata:'Q173882'};
export const ST_PAULS_LAYOUT={bounds:{minX:-35.7,maxX:35.7,minZ:-71,maxZ:71},entry:{x:0,y:1.65,z:67,yaw:0},exit:{x:0,z:70,radius:2.8},npcPosition:{x:11.5,y:0,z:60},talkPosition:{x:11.5,y:1.65,z:62},evidence:[
 {id:'stpauls-wren',position:{x:12.4,y:1.15,z:48},title:'Wren and the rebuilt City',titleZh:'雷恩与重建的城市'},
 {id:'stpauls-dome',position:{x:10.5,y:1.15,z:5},title:'Three shells, one skyline',titleZh:'三重结构的穹顶'},
 {id:'stpauls-choir',position:{x:10.8,y:1.15,z:-38},title:'A living place of worship',titleZh:'延续至今的礼拜'}
]};

async function kit(renderer){
 const maps=await loadMaps(),root=new T.Group(),batches=new Map(),materials=[];
 const material=(name,color,extra={})=>{const m=new T.MeshStandardMaterial({name,color,roughness:.87,envMapIntensity:.28,...extra});materials.push(m);return m;};
 const pbr=(name,color,i,extra={})=>material(name,color,{map:maps[i][0],normalMap:maps[i][1],roughnessMap:maps[i][2],normalScale:new T.Vector2(.10,.10),...extra});
 const stone=pbr('St Pauls / Portland stone interpretation',0xd3d0c4,0),cut=material('St Pauls / dressed Portland stone',0xc9c6ba,{normalMap:maps[0][1],normalScale:new T.Vector2(.06,.06),roughness:.87}),darkStone=material('St Pauls / shaded masonry',0x817e73,{roughness:.95}),floor=pbr('St Pauls / worn pale stone floor',0xdfdfd5,1,{roughness:.7}),black=material('St Pauls / dark marble inlay',0x3c3d3a,{roughness:.6}),wood=pbr('St Pauls / dark oak stalls',0x544136,2,{roughness:.77}),gold=material('St Pauls / restrained gilt detail',0xb89b55,{metalness:.82,roughness:.45,envMapIntensity:.65}),lead=material('St Pauls / weathered lead roof',0x6e7a80,{metalness:.6,roughness:.75}),glass=material('St Pauls / glazing',0xa6b7b7,{roughness:.31,metalness:.1,emissive:0x819495,emissiveIntensity:.23,side:T.DoubleSide}),iron=material('St Pauls / ironwork',0x353c3d,{metalness:.75,roughness:.58}),red=material('St Pauls / fabric',0x6c3531,{roughness:.98}),shade=material('St Pauls / warm lamp shade',0xad552c,{emissive:0xdf7337,emissiveIntensity:.45,roughness:.86});
 stone.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.2126,.7152,.0722))),diffuseColor.rgb,.22);\ndiffuseColor.rgb=mix(vec3(.55),diffuseColor.rgb,.57);');};
 const add=(g,m,matrix)=>{if(g.index)g=g.toNonIndexed();if(matrix)g.applyMatrix4(matrix);if(!batches.has(m))batches.set(m,[]);batches.get(m).push(g);};
 const matrix=new T.Matrix4(),q=new T.Quaternion(),one=new T.Vector3(1,1,1);
 const transform=(g,m,x,y,z,ry=0)=>{q.setFromAxisAngle(new T.Vector3(0,1,0),ry);matrix.compose(new T.Vector3(x,y,z),q,one);add(g,m,matrix);};
 const uv=(g,scale=2)=>{const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;for(let i=0;i<p.count;i++){const a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i));u.setXY(i,(a>.5?p.getZ(i):p.getX(i))/scale,(b>.5?p.getZ(i):p.getY(i))/scale);}return g;};
 const box=(w,h,d,x,y,z,m=cut,ry=0,bevel=.025)=>{const g=Math.min(w,h,d)>.065&&Math.max(w,h,d)>.4&&bevel>0?new RoundedBoxGeometry(w,h,d,1,Math.min(bevel,w/5,h/5,d/5)):new T.BoxGeometry(w,h,d);transform(uv(g,m===stone?3.5:2),m,x,y,z,ry);};
 const cylinder=(rt,rb,h,x,y,z,m=cut,n=24)=>transform(new T.CylinderGeometry(rt,rb,h,n),m,x,y,z);
 const lathe=(profile,x,y,z,m=cut,n=24)=>transform(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n),m,x,y,z);
 const torus=(r,t,x,y,z,m=cut,vertical=false,ry=0,n=40)=>{const g=new T.TorusGeometry(r,t,5,n);if(!vertical)g.rotateX(Math.PI/2);transform(g,m,x,y,z,ry);};
 const beam=(a,b,w,d,m=cut)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),delta=B.clone().sub(A),h=delta.length(),g=w>.18&&d>.18?new RoundedBoxGeometry(w,h,d,1,.02):new T.BoxGeometry(w,h,d);q.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());matrix.compose(A.add(B).multiplyScalar(.5),q,one);add(uv(g),m,matrix);};
 const extrude=(sh,d,x,y,z,m=cut,ry=0,bevel=.025)=>{const g=new T.ExtrudeGeometry(sh,{depth:d,steps:1,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1,curveSegments:16});transform(uv(g,m===stone?3.5:2),m,x,y,z,ry);};
 const archPath=(w,h,x=0,y=0)=>{const p=new T.Path(),r=w/2;p.moveTo(x-r,y);p.lineTo(x+r,y);p.lineTo(x+r,y+h-r);p.absarc(x,y+h-r,r,0,Math.PI,false);p.closePath();return p;};
 const archBand=(r,base,t,d,x,z,m=cut,ry=0)=>{const sh=new T.Shape();for(let i=0;i<=36;i++){const a=i*Math.PI/36;const X=Math.cos(a)*(r+t),Y=base+Math.sin(a)*(r+t);if(i===0)sh.moveTo(X,Y);else sh.lineTo(X,Y);}for(let i=36;i>=0;i--){const a=i*Math.PI/36;sh.lineTo(Math.cos(a)*r,base+Math.sin(a)*r);}sh.closePath();extrude(sh,d,x,0,z-d/2,m,ry,.022);};
 const archRing=(w,h,t,d,x,y,z,m=cut,ry=0)=>{const sh=new T.Shape(archPath(w,h).getPoints(40));sh.holes.push(archPath(w-t*2,h-t,0,t));extrude(sh,d,x,y,z,m,ry,.02);};
 const openingWall=(w,h,d,x,y,z,holes=[],ry=0,m=stone)=>{const sh=new T.Shape();sh.moveTo(-w/2,0);sh.lineTo(w/2,0);sh.lineTo(w/2,h);sh.lineTo(-w/2,h);sh.closePath();for(const a of holes)sh.holes.push(archPath(...a));extrude(sh,d,x,y,z,m,ry,0);};
 const column=(x,y,z,h,r=.65,m=cut,capital=true)=>{
  lathe([[r*1.42,0],[r*1.42,.15],[r*1.2,.28],[r*1.14,.42],[r,.58],[r*.94,h-.9],[r*1.03,h-.82],[r*1.06,h-.68]],x,y,z,m,24);
  // Shallow fluting is actual geometry with closed ends and gentle entasis.
  for(let i=0;i<16;i++){const a=i*Math.PI/8,c=Math.cos(a),s=Math.sin(a);cylinder(r*.046,r*.055,h-1.35,x+c*r*.95,y+(h-.75)/2,z+s*r*.95,m,5);}
  if(capital){box(r*2.65,.24,r*2.65,x,y+h-.12,z,m);lathe([[r*1.05,0],[r*1.3,.26],[r*1.16,.52]],x,y+h-.76,z,m,16);
   for(let i=0;i<8;i++){const a=i*Math.PI/4,leaf=new T.Shape();leaf.moveTo(-r*.19,0);leaf.quadraticCurveTo(-r*.27,r*.45,0,r*.72);leaf.quadraticCurveTo(r*.27,r*.45,r*.19,0);leaf.closePath();extrude(leaf,.09,x+Math.cos(a)*r*1.08,y+h-.9,z+Math.sin(a)*r*1.08,m,-a+Math.PI/2,0);}
   for(const dx of [-1,1])for(const dz of [-1,1]){const g=new T.TorusGeometry(r*.23,r*.065,4,10,Math.PI*1.6);g.rotateY(dx*dz*Math.PI/4);transform(g,m,x+dx*r*.92,y+h-.42,z+dz*r*.92);}
  }
 };
 const baluster=(x,y,z,h=.95,m=cut)=>lathe([[.13,0],[.13,.10],[.08,.16],[.15,.34],[.12,.54],[.065,.7],[.13,.8],[.13,.88]],x,y,z,m,8);
 const cornice=(w,d,x,z,y,m=cut)=>{for(const [dy,k,t]of [[0,1,.25],[.22,1.018,.18],[.38,1.038,.18],[.57,1.06,.13]])box(w*k,t,d*k,x,y+dy,z,m);};
 const finish=()=>{for(const[m,gg]of batches){const g=mergeGeometries(gg,false);g.computeBoundingSphere();const mesh=new T.Mesh(g,m);mesh.name=m.name;mesh.castShadow=m!==glass;mesh.receiveShadow=m!==glass;root.add(mesh);gg.forEach(x=>x.dispose());}return root;};
 const environment=scene=>{if(!renderer)return;const source=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer),target=pmrem.fromScene(source,.08);source.dispose();pmrem.dispose();scene.environment=target.texture;return target;};
 return {root,materials,stone,cut,darkStone,floor,black,wood,gold,lead,glass,iron,red,shade,add,box,cylinder,lathe,torus,beam,extrude,archPath,archBand,archRing,openingWall,column,baluster,cornice,finish,environment};
}

export async function createStPaulsExterior({project,renderer}={}){
 const k=await kit(renderer),{root,stone,cut,darkStone,lead,glass,iron,gold,box,cylinder,lathe,torus,beam,extrude,archPath,archRing,column,baluster,cornice}=k;root.name='St Pauls Cathedral / authored exterior candidate';
 glass.color.setHex(0x3e4e56);glass.emissiveIntensity=.025;
 const roofSeam=lead.clone();roofSeam.name='St Pauls / raised lead seams';roofSeam.color.setHex(0x94a0a5);k.materials.push(roofSeam);
 // Local +Z is the west entrance; real longitude/latitude placement is below.
 const body=(w,d,x,z)=>{box(w,29.2,d,x,14.6,z,stone,0,0);cornice(w,d,x,z,29.2);box(w+.6,1.2,d+.6,x,31.2,z,cut);box(w,.3,d,x,31.8,z,lead,0,0);};
 body(38,138,0,0);body(65,34,0,0);body(55,19,0,63.5);
 for(const [z,len]of [[17,52],[-69,52]]){const roof=new T.Shape();roof.moveTo(-8,31.8);roof.lineTo(8,31.8);roof.lineTo(0,36);roof.closePath();extrude(roof,len,0,0,z,lead,0,0);}const transeptRoof=new T.Shape();transeptRoof.moveTo(-8,31.8);transeptRoof.lineTo(8,31.8);transeptRoof.lineTo(0,36);transeptRoof.closePath();extrude(transeptRoof,66,-33,0,0,lead,Math.PI/2,0);
 // Eastern apse is semicircular, not another square extension.
 cylinder(14.3,14.3,29.2,0,14.6,-65,stone,48);cornice(25,18,0,-65,29.2);const apseRoof=new T.SphereGeometry(14.5,40,12,0,Math.PI*2,0,Math.PI/2);apseRoof.scale(1,.4,1);apseRoof.translate(0,32,-65);k.add(apseRoof,lead);
 // Lower/upper pilaster orders and genuine framed recesses along both sides.
 for(const side of [-1,1])for(const z of [-57,-45,-33,27,39,51]){
  box(.46,28.7,1.0,side*19.25,14.35,z-5.1,cut);
  for(const y of [3,17]){const sh=new T.Shape(archPath(3.15,8.6).getPoints(40));extrude(sh,.05,side*19.15,y,z,glass,side*Math.PI/2,0);archRing(3.75,9.1,.23,.23,side*19.42,y-.12,z,cut,side*Math.PI/2);box(.12,7.4,.09,side*19.56,y+3.7,z,iron);}
  box(.38,.28,9.1,side*19.35,15.2,z,cut);box(.55,.3,1.9,side*19.4,.3,z-5.1,cut);
 }
 // Continuous balustrade with individual shaped balusters and square piers.
 for(const side of [-1,1])for(const [start,end,x]of [[-61,-18,19.6],[18,58,19.6]]){
  for(let z=start;z<end;z+=1.2)baluster(side*x,31.7,z);
  box(.55,.19,end-start,side*x,32.67,(start+end)/2,cut);
  for(let z=start;z<end;z+=6)box(.8,1.4,.8,side*x,32.1,z,cut);
 }
 // Paired Corinthian west portico, two orders and proper triangular pediment.
 box(54,3.1,25,0,1.55,65.5,stone);for(let i=0;i<12;i++){const d=17-i*.9;box(35,.22,d,0,.11+i*.22,73+d/2,cut);}
 for(const x of [-14,-12,-8.8,-6.8,-3.5,-1.5,1.5,3.5,6.8,8.8,12,14])column(x,2.7,76,14.8,.68);
 cornice(35.8,8.2,0,73,17.5);
 for(const x of [-13,-10.6,-5.6,-3.2,3.2,5.6,10.6,13])column(x,18.25,75.2,10.6,.62);
 cornice(35.3,7.8,0,72.8,28.8);
 const pediment=new T.Shape();pediment.moveTo(-18,0);pediment.lineTo(18,0);pediment.lineTo(0,9.4);pediment.closePath();extrude(pediment,2.3,0,30.1,73.3,stone,0,.03);
 for(const [a,b]of [[[-18,30.15,76],[0,39.55,76]],[[0,39.55,76],[18,30.15,76]],[[-18,30.15,76],[18,30.15,76]]])beam(a,b,.4,.45,cut);
 // The Conversion of Paul sculptural relief is not fabricated from generic
 // figures. The recessed triangular field remains an explicit fidelity gap.
 const tympanum=new T.Shape();tympanum.moveTo(-15.6,0);tympanum.lineTo(15.6,0);tympanum.lineTo(0,7.5);tympanum.closePath();extrude(tympanum,.08,0,31.0,75.66,cut,0,.02);
 for(const x of [-22,22]){box(6.8,11.4,.32,x,8.5,73.7,darkStone);archRing(5.5,10.4,.35,.5,x,2.7,74.0,cut);}
 for(const x of [-26,-18.8,18.8,26]){box(.9,27.3,.6,x,16.1,73.45,cut);box(1.5,.5,.85,x,2.7,73.5,cut);box(1.5,.5,.85,x,29.4,73.5,cut);}
 for(const x of [-22,22]){box(3.0,6.4,.11,x,24.0,73.95,glass);for(const dx of [-1.8,1.8])box(.38,7.1,.38,x+dx,24,74.05,cut);for(const y of [20.4,27.6])box(4.1,.35,.45,x,y,74.05,cut);const p=new T.Shape();p.moveTo(-2.3,0);p.lineTo(2.3,0);p.lineTo(0,1.8);p.closePath();extrude(p,.42,x,27.9,73.95,cut);}
 for(const y of [17.3,18.15])box(55,.35,.7,0,y,73.6,cut);
 const mainDoor=new T.Shape(archPath(5.5,11.2).getPoints(40));extrude(mainDoor,.1,0,2.7,73.08,iron,0,0);archRing(6.35,11.6,.36,.4,0,2.5,73.2,cut);
 // West towers: square clock stage, open columned belfry, lantern and curved cap.
 for(const side of [-1,1]){
  const x=side*22,z=64;
  box(11,31.5,12,x,15.75,z,stone);cornice(11.5,12.5,x,z,30.1);
  box(9.4,8.3,9.4,x,36,z,stone);cornice(10.1,10.1,x,z,39.9);
  for(const dx of [-3.7,3.7])for(const dz of [-3.7,3.7])column(x+dx,41.1,z+dz,11.6,.58);
  for(const[dx,dz]of [[0,-3.7],[0,3.7],[-3.7,0],[3.7,0]])column(x+dx,41.1,z+dz,11.6,.45);
  box(4.4,10.8,4.4,x,46.5,z,darkStone);cornice(9.1,9.1,x,z,52.2);
  cylinder(3.9,4.6,2.7,x,54.2,z,cut,16);
  for(let j=0;j<8;j++){const a=j*Math.PI/4;archRing(1.6,3.4,.17,.23,x+Math.sin(a)*3.55,55.3,z+Math.cos(a)*3.55,cut,a);}
  const cap=[[3.9,0],[3.6,.6],[3.2,1.9],[2.4,3.2],[1.8,4.6],[1.15,5.6],[.95,6.5],[.55,7.5],[.2,8.0]];lathe(cap,x,58.5,z,lead,32);cylinder(.18,.24,2.1,x,66.7,z,gold,12);
  const disc=new T.CircleGeometry(3.25,48);disc.translate(x,36.1,z+5.0);k.add(disc,iron);torus(3.35,.18,x,36.1,z+5.06,cut,true);torus(3.62,.12,x,36.1,z+5.05,cut,true);k.archBand(4.15,36.0,.27,.4,x,z+4.75,cut);
  if(side===1){for(let i=0;i<12;i++){const a=i*Math.PI/6;beam([x+Math.sin(a)*2.75,36.1+Math.cos(a)*2.75,z+5.12],[x+Math.sin(a)*3.05,36.1+Math.cos(a)*3.05,z+5.12],.10,.07,gold);}beam([x,36.1,z+5.2],[x-.9,38.1,z+5.2],.14,.09,gold);beam([x,36.1,z+5.22],[x+1.85,36.8,z+5.22],.09,.09,gold);}
 }
 // Transept semicircular porticos and crowning entablatures.
 for(const side of [-1,1]){
  cylinder(10.0,10.0,2.4,side*27.5,1.2,0,stone,32);
  for(let i=0;i<8;i++){const a=-Math.PI/2+i*Math.PI/7;column(side*(27.5+Math.cos(a)*8.7),2.4,Math.sin(a)*8.7,14.4,.67);}
  const g=new T.CylinderGeometry(10.0,10.0,1.6,48);g.translate(side*27.5,17.8,0);k.add(g,cut);
  box(2,13,25,side*31.5,24.4,0,stone);cornice(12,26,side*27,0,30.0);
 }
 // Dome stack follows the published Poley/City of London height datums.
 cylinder(20.6,21.4,6,0,39,0,stone,64);torus(21.5,.35,0,41.8,0);cylinder(18.1,18.1,17.5,0,50.75,0,darkStone,64);
 for(let i=0;i<32;i++){
  const a=i*Math.PI/16,r=19.35;column(Math.sin(a)*r,42.2,Math.cos(a)*r,13.5,.54);
  const aa=a+Math.PI/32;const x=Math.sin(aa)*17.9,z=Math.cos(aa)*17.9;archRing(1.7,7.5,.18,.16,x,45,z,cut,aa);
 }
 cylinder(21.1,21.1,1.0,0,56.2,0,cut,64);cylinder(18.5,19.0,6.8,0,61.3,0,stone,64);
 for(let i=0;i<32;i++){const a=i*Math.PI/16;box(.65,4.7,.42,Math.sin(a)*18.6,61.4,Math.cos(a)*18.6,cut,a);const g=new T.PlaneGeometry(1.55,3.5);g.translate(0,1.75,0);const m=new T.Matrix4().makeRotationY(a+Math.PI/32);m.setPosition(Math.sin(a+Math.PI/32)*18.7,59,Math.cos(a+Math.PI/32)*18.7);k.add(g,glass,m);}
 torus(18.6,.4,0,65.5,0);cylinder(19.0,19.0,.8,0,65.6,0,cut,64);
 // Ellipsoidal lead dome with raised radial seams and base moulding.
 const dome=new T.SphereGeometry(18.3,64,24,0,Math.PI*2,0,Math.PI/2);dome.scale(1,19.3/18.3,1);dome.translate(0,65.5,0);k.add(dome,lead);
 for(let i=0;i<32;i++){const a=i*Math.PI/16,points=[];for(let j=0;j<=24;j++){const t=j*Math.PI/48;points.push(new T.Vector3(Math.sin(a)*18.36*Math.sin(t),65.5+19.35*Math.cos(t),Math.cos(a)*18.36*Math.sin(t)));}const g=new T.TubeGeometry(new T.CatmullRomCurve3(points),24,.085,5,false);k.add(g,roofSeam);}
 cylinder(4.4,4.9,2.3,0,85.8,0,cut,32);torus(4.6,.2,0,87.1,0,gold);
 cylinder(2.85,2.85,9.3,0,92,0,darkStone,24);
 for(let i=0;i<8;i++){const a=i*Math.PI/4;column(Math.sin(a)*3.25,87.3,Math.cos(a)*3.25,9.1,.34);}
 cylinder(4.1,4.2,1.0,0,97.2,0,cut,32);lathe([[3.0,0],[2.8,.8],[2.25,2.4],[1.45,3.5],[.9,4.2],[.65,5.0]],0,97.7,0,lead,32);cylinder(.5,.7,3,0,104.0,0,cut,16);
 const ball=new T.SphereGeometry(1.05,20,12);ball.translate(0,106,0);k.add(ball,gold);beam([0,106.5,0],[0,111.48,0],.24,.24,gold);beam([-1.7,109.7,0],[1.7,109.7,0],.23,.23,gold);
 k.finish();
 const sourceFootprint=await loadFootprint(),localRoot=root;
 root.rotation.y=ST_PAULS_LOCATION.yaw;
 if(project){const p=project(ST_PAULS_LOCATION.lat,ST_PAULS_LOCATION.lon);const x=Array.isArray(p)?p[0]:p.x,z=Array.isArray(p)?p[1]:p.z;if(!Number.isFinite(x+z))throw Error('Invalid St Pauls project result');root.position.set(x,0,z);}
 const localEntrance=new T.Vector3(0,0,93);root.updateMatrixWorld(true);
 return {group:root,root,location:{...ST_PAULS_LOCATION},sourceFootprint,footprint:sourceFootprint.footprint,entrance:root.localToWorld(localEntrance).clone(),bounds:new T.Box3().setFromObject(root),accepted:false,materials:k.materials,provenance:'authored interpretation; generic CC0 PBR; official plan/dimension evidence',dispose(){root.traverse(o=>o.geometry?.dispose());k.materials.forEach(m=>m.dispose());}};
}

export async function createStPaulsInterior({renderer,quality='desktop'}={}){
 const k=await kit(renderer),{root,stone,cut,darkStone,floor,black,wood,gold,glass,iron,red,shade,box,cylinder,lathe,torus,beam,extrude,archPath,archRing,archBand,column,baluster,cornice}=k;
 const scene=new T.Scene();scene.name='St Pauls / nave crossing and quire interpretation';scene.background=new T.Color(0xcbd3d5);scene.fog=new T.FogExp2(0xc6c6bd,.0018);const blocks=[];
 box(37,.2,144,0,-.12,0,floor,0,0);box(72,.2,36,0,-.12,0,floor,0,0);
 // Enclosed roof backing above the curved visible vaults, sealing the attic.
 for(const z of [-45.5,46])box(38,.65,53,0,31.4,z,cut,0,0);
 const roofRing=new T.Shape();roofRing.moveTo(-36,-20);roofRing.lineTo(36,-20);roofRing.lineTo(36,20);roofRing.lineTo(-36,20);roofRing.closePath();const roofHole=new T.Path();roofHole.absarc(0,0,16.0,0,Math.PI*2,true);roofRing.holes.push(roofHole);const roofBacking=new T.ExtrudeGeometry(roofRing,{depth:.65,bevelEnabled:false,curveSegments:36});roofBacking.rotateX(-Math.PI/2);roofBacking.translate(0,30.7,0);k.add(roofBacking,cut);
 // Cross-shaped collision keeps the corners outside the nave/transept closed.
 for(const x of [-27,27])for(const z of [-45.5,45.5])blocks.push({x,z,w:18.3,d:54.5});
 const pier=(x,z,w=2.8,d=3.4)=>{box(w,17.1,d,x,8.55,z,stone);box(w+.55,.7,d+.55,x,.35,z,cut);cornice(w+.4,d+.4,x,z,17.2);blocks.push({x,z,w,d});for(const dz of [-d*.43,d*.43])column(x-Math.sign(x)*w*.47,.72,z+dz,16.6,.43);};
 // Nave and quire triple-bay arcades. Massive piers remain real solids.
 const stations=[-64,-48,-32,24,40,56,70];
 for(const side of [-1,1])for(const z of stations)pier(side*8.25,z);
 for(const side of [-1,1])for(const z of [-56,-40,32,48,63]){
  archBand(6.65,17.7,.7,1.9,side*8.25,z,cut,Math.PI/2);
  box(.8,1.2,15.3,side*8.25,25.3,z,stone);
  box(.97,.35,15.5,side*7.9,26.05,z,cut);
 }
 // Outer aisle walls have real arched openings and deep reveals.
 for(const side of [-1,1])for(const [start,end]of [[-71,-19],[20,71]]){
  const center=(start+end)/2,w=end-start,holes=[];for(let z=start+8;z<end;z+=16)holes.push([3.5,10.4,-side*(z-center),9.8]);
  k.openingWall(w,26,1.1,side*18.5,0,center,holes,side*Math.PI/2);
  for(let z=start+8;z<end;z+=16){const sh=new T.Shape(archPath(3.5,10.4).getPoints(40));extrude(sh,.02,side*19.65,9.8,z,glass,side*Math.PI/2,0);archRing(4,10.8,.2,.22,side*18.4,9.7,z,cut,side*Math.PI/2);box(.1,8.6,.06,side*18.45,14.1,z,iron);}
  box(.9,.5,w,side*18.1,.3,center,cut);
 }
 // Nave bay saucer vaults are shallow domes with transverse coffered arches.
 const vaultInside=cut.clone();vaultInside.name='St Pauls / inner vault stone';vaultInside.side=T.DoubleSide;k.materials.push(vaultInside);
 const quireInside=darkStone.clone();quireInside.name='St Pauls / inner quire vault';quireInside.side=T.DoubleSide;k.materials.push(quireInside);
 const vault=(z,choir=false)=>{
  const positions=[],indices=[],uvs=[];for(let j=0;j<=16;j++)for(let i=0;i<=32;i++){const x=-7.5+i*15/32,dz=-8+j;positions.push(x,22.2+Math.sqrt(Math.max(0,7.5**2-x*x))+.8*(1-(dz/8)**2)*(1-(x/7.5)**2),z+dz);uvs.push(i/8,j/8);}for(let j=0;j<16;j++)for(let i=0;i<32;i++){const a=j*33+i,b=a+1,c=a+33,d=c+1;indices.push(a,c,b,b,c,d);}const dome=new T.BufferGeometry();dome.setAttribute('position',new T.Float32BufferAttribute(positions,3));dome.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));dome.setIndex(indices);dome.computeVertexNormals();k.add(dome,choir?quireInside:vaultInside);
  for(const dz of [-7.9,7.9]){archBand(7.5,22.2,.75,.75,0,z+dz,cut);archBand(7.66,22.2,.085,.8,0,z+dz,gold);for(let i=0;i<15;i++){const a=(i+.5)*Math.PI/15,r=7.9,sh=new T.BoxGeometry(.52,.055,.48);sh.rotateZ(a-Math.PI/2);sh.translate(Math.cos(a)*r,22.2+Math.sin(a)*r,z+dz-.45);k.add(sh,choir?gold:darkStone);}}
  const vy=(x,dz)=>22.2+Math.sqrt(Math.max(0,7.5**2-x*x))+.8*(1-(dz/8)**2)*(1-(x/7.5)**2)-.085;
  for(const x of [-6.7,-4.4,-2.2,0,2.2,4.4,6.7]){const points=[];for(let j=0;j<=8;j++){const dz=-7.5+j*15/8;points.push(new T.Vector3(x,vy(x,dz),z+dz));}k.add(new T.TubeGeometry(new T.CatmullRomCurve3(points),8,choir?.055:.075,4,false),choir?gold:cut);}
  for(const dz of [-5.5,-2.75,0,2.75,5.5]){const points=[];for(let i=0;i<=20;i++){const x=-7.0+i*.7;points.push(new T.Vector3(x,vy(x,dz),z+dz));}k.add(new T.TubeGeometry(new T.CatmullRomCurve3(points),20,choir?.055:.075,4,false),choir?gold:cut);}
 };
 for(const z of [32,48,63])vault(z);for(const z of [-32,-48,-63])vault(z,true);
 for(const side of [-1,1])for(const z of [-56,-40,32,48,63]){const g=new T.SphereGeometry(4.8,24,10,0,Math.PI*2,0,Math.PI/2);g.scale(1,.72,1.58);g.translate(side*13.5,21,z);k.add(g,vaultInside);}
 // Open crossing and transept arms beneath the great dome.
 for(const x of [-12.9,12.9])for(const z of [-12.9,12.9])pier(x,z,5.1,5.1);
 for(const s of [-1,1]){archBand(6.65,20.15,.85,1.2,0,s*16.5,cut);archBand(6.65,20.15,.85,1.2,s*16.5,0,cut,Math.PI/2);}
 for(const s of [-1,1]){
  k.openingWall(34,28.8,1.1,s*36.3,0,0,[[6.5,15,0,9]],s*Math.PI/2);for(const z of [-17.2,17.2])box(20.7,27.8,1.1,s*26,13.9,z,stone);
  const sh=new T.Shape(archPath(6.5,15).getPoints(40));extrude(sh,.03,s*35.65,9,0,glass,s*Math.PI/2,0);archRing(7.4,15.4,.35,.25,s*35.5,8.8,0,cut,s*Math.PI/2);
  for(const x of [22,33]){archBand(11.3,18,1.0,1.1,s*x,0,cut,Math.PI/2);}
  const gg=new T.SphereGeometry(11.7,24,12,0,Math.PI*2,0,Math.PI/2);gg.scale(1,.35,1.45);gg.rotateY(Math.PI/2);gg.translate(s*25,28,0);k.add(gg,vaultInside);
 }
 // Octagonal pendentive transition around an unblocked 32.6m crossing.
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,x=Math.sin(a)*16.5,z=Math.cos(a)*16.5;const holes=i%2===0?[[13.3,26.8,0,0]]:[];k.openingWall(13.74,30.5,.85,x,0,z,holes,a,stone);
  if(i%2===1)for(let j=0;j<10;j++){const u=-6.3+j*1.4;blocks.push({x:x+Math.cos(a)*u,z:z-Math.sin(a)*u,w:1.45,d:1.45});}
 }
 // Whispering Gallery ring, upper drum bays and inner dome crown (~65m).
 const ringFloor=new T.RingGeometry(15.8,18.2,72);ringFloor.rotateX(-Math.PI/2);ringFloor.translate(0,30.5,0);k.add(ringFloor,cut);
 for(const y of [30.4,31.3,46.3,47.3])torus(16.9,.3,0,y,0,cut,false,0,72);
 for(let i=0;i<48;i++){const a=i*Math.PI/24;baluster(Math.sin(a)*16.3,30.5,Math.cos(a)*16.3,.9,cut);}
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12,x=Math.sin(a)*17.1,z=Math.cos(a)*17.1;column(x,32.3,z,12.5,.45,cut,false);
  const panelAngle=a+Math.PI/24;k.openingWall(4.75,14.8,.5,Math.sin(panelAngle)*18.0,32.3,Math.cos(panelAngle)*18.0,[[2.9,10,0,2.4]],panelAngle,cut);
  const sh=new T.Shape(archPath(2.9,10.0).getPoints(40));extrude(sh,.025,Math.sin(a+Math.PI/24)*18.2,34.7,Math.cos(a+Math.PI/24)*18.2,glass,a+Math.PI/24,0);
  archRing(3.2,10.5,.15,.2,Math.sin(a+Math.PI/24)*18.0,34.5,Math.cos(a+Math.PI/24)*18.0,cut,a+Math.PI/24);
 }
 // Dome itself is actual curved geometry viewed from below. Eight understated
 // sepia/stone sectors and gilt borders stand in for the un-reproduced murals.
 const innerDome=new T.SphereGeometry(17.35,64,32,0,Math.PI*2,0,Math.PI/2);innerDome.translate(0,47.4,0);for(let i=0;i<innerDome.attributes.uv.count;i++)innerDome.attributes.uv.setY(i,(innerDome.attributes.uv.getY(i)-.5)*2);
 const domeMat=darkStone.clone();domeMat.name='St Pauls / original sepia ornament, not mural reproduction';domeMat.color.setHex(0xc2bca9);domeMat.side=T.BackSide;
 const painting=document.createElement('canvas');painting.width=2048;painting.height=1024;const pc=painting.getContext('2d'),gradient=pc.createLinearGradient(0,0,0,1024);gradient.addColorStop(0,'#b4ad92');gradient.addColorStop(.4,'#8e8872');gradient.addColorStop(1,'#a19a7e');pc.fillStyle=gradient;pc.fillRect(0,0,2048,1024);
 // Original low-contrast classical ornament gives scale to the painted surface.
 // It is explicitly not a photographic/facsimile Thornhill fresco texture.
 let seed=731;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<5200;i++){pc.fillStyle=rnd()>.5?'rgba(230,221,190,.018)':'rgba(53,53,43,.025)';pc.beginPath();pc.ellipse(rnd()*2048,rnd()*1024,4+rnd()*28,2+rnd()*15,rnd()*3,0,Math.PI*2);pc.fill();}
 for(let sector=0;sector<8;sector++){
  const cx=128+sector*256;pc.save();pc.strokeStyle='rgba(201,185,131,.6)';pc.lineWidth=3;pc.beginPath();pc.ellipse(cx,565,100,345,0,0,Math.PI*2);pc.stroke();pc.strokeStyle='rgba(51,51,43,.35)';pc.lineWidth=5;pc.beginPath();pc.ellipse(cx,565,89,328,0,0,Math.PI*2);pc.stroke();
  // Architectural vignette and draped, small allegorical silhouettes.
  pc.fillStyle='rgba(62,62,51,.25)';for(const dx of [-49,-24,24,49])pc.fillRect(cx+dx-4,550,8,180);pc.beginPath();pc.moveTo(cx-75,550);pc.lineTo(cx+75,550);pc.lineTo(cx,490);pc.closePath();pc.fill();pc.fillRect(cx-78,728,156,10);
  for(let j=0;j<4;j++){const x=cx-52+j*35,y=445+(j%2)*62;pc.fillStyle=j%2?'rgba(202,189,153,.42)':'rgba(54,54,44,.33)';pc.beginPath();pc.ellipse(x,y,11,14,0,0,7);pc.fill();pc.beginPath();pc.moveTo(x-8,y+12);pc.quadraticCurveTo(x-29,y+53,x-21,y+109);pc.quadraticCurveTo(x,y+126,x+22,y+108);pc.quadraticCurveTo(x+29,y+45,x+8,y+12);pc.closePath();pc.fill();}
  for(const side of [-1,1])for(let j=0;j<12;j++){const y=265+j*47,x=cx+side*(69+Math.sin(j*.6)*10);pc.strokeStyle='rgba(215,199,145,.32)';pc.lineWidth=2;pc.beginPath();pc.moveTo(x,y);pc.bezierCurveTo(x+side*23,y-13,x+side*27,y+19,x,y+28);pc.stroke();}pc.restore();
 }
 const paintedTexture=new T.CanvasTexture(painting);paintedTexture.colorSpace=T.SRGBColorSpace;paintedTexture.anisotropy=4;domeMat.map=paintedTexture;k.materials.push(domeMat);k.add(innerDome,domeMat);
 quireInside.map=paintedTexture;quireInside.color.setHex(0xc9c1a3);quireInside.roughness=.87;
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,pts=[];for(let j=0;j<24;j++){const t=j*Math.PI/48;pts.push(new T.Vector3(Math.sin(a)*17.2*Math.sin(t),47.4+17.2*Math.cos(t),Math.cos(a)*17.2*Math.sin(t)));}k.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),24,.14,5,false),gold);
 }
 for(const r of [5.4,10.4,15.0])torus(r,.10,0,47.4+Math.sqrt(17.12**2-r*r),0,gold,false,0,64);
 torus(2.3,.18,0,64.0,0,gold);const oculus=new T.CircleGeometry(2.2,40);oculus.rotateX(Math.PI/2);oculus.translate(0,64,0);k.add(oculus,glass);
 // White/dark stone geometric pavement, distinct nave axis and crossing.
 for(const side of [-1,1]){box(.22,.012,139,side*5.7,.01,0,black,0,0);box(.12,.014,139,side*6.2,.01,0,black,0,0);}
 for(const z of [-64,-48,-32,24,40,56,70])box(13,.013,.22,0,.01,z,black,0,0);
 for(const side of [-1,1])for(let z=-59;z<69;z+=2.4){box(.50,.018,.50,side*6.0,.017,z,black,Math.PI/4,0);box(.70,.014,.70,side*13.4,.013,z,cut,Math.PI/4,0);}
 for(let i=0;i<32;i++){const a=i*Math.PI/16;const g=new T.RingGeometry(8.6,9.4,1,1,a,Math.PI/32);g.rotateX(-Math.PI/2);g.translate(0,.014,0);k.add(g,black);}
 for(const r of [5.1,9.8,14.3])torus(r,.06,0,.019,0,black,false,0,72);
 // Nave seating and richly constructed, dark choir stalls beside a clear aisle.
 for(const side of [-1,1])for(let j=0;j<12;j++){const z=25+j*2.9;box(4.25,.10,.54,side*3.2,.48,z,wood);box(4.25,.6,.095,side*3.2,.83,z-.26,wood);for(const dx of [-1.65,1.65])box(.1,.49,.42,side*3.2+dx,.24,z,wood);blocks.push({x:side*3.2,z,w:4.4,d:.7});}
 for(const side of [-1,1]){
  wood.color.setHex(0x8b6750);
  box(.22,4.4,42,side*6.3,2.2,-43,wood);box(.35,.2,42,side*6.3,4.5,-43,wood);box(.16,.13,42,side*3.9,1.05,-43,wood);blocks.push({x:side*5.15,z:-43,w:2.6,d:42});
  for(let j=0;j<15;j++){
   const z=-23-j*2.8;box(2.2,.12,2.5,side*5.1,.56,z,wood);box(2.0,.12,2.2,side*5.05,.67,z,red);box(2.2,.8,.12,side*5.1,.99,z+1.3,wood);box(.14,1.1,.14,side*4.0,.56,z+1.3,wood);box(.14,3.9,.14,side*6.15,2,z+1.3,wood);archRing(2.1,2.9,.12,.12,side*6.14,1.2,z,wood,-side*Math.PI/2);
   for(const dz of [-.75,0,.75])cylinder(.025,.025,.9,side*3.9,.53,z+dz,iron,6);
   cylinder(.018,.018,1.12,side*3.85,1.56,z,gold,8);const lamp=new T.CylinderGeometry(.09,.22,.3,16,1,true);lamp.translate(side*3.85,2.23,z);k.add(lamp,shade);
  }
 }
 // Sanctuary baldaquin: small gilded canopy, not an invented oversized throne.
 for(const x of [-2.8,2.8])for(const z of [-62,-65.6])column(x,.7,z,8.5,.31,cut);
 cornice(7.5,6.2,0,-63.8,9.2,gold);box(4.2,1.05,1.6,0,.72,-64,cut);box(4.4,.1,1.8,0,1.31,-64,gold);beam([0,10, -63.8],[0,12.5,-63.8],.16,.16,gold);beam([-1.1,11.6,-63.8],[1.1,11.6,-63.8],.15,.15,gold);
 // Level-floor sanctuary barrier; crypt and gallery stair routes are not faked.
 blocks.push({x:0,z:-66.5,w:37,d:9});
 k.openingWall(37,29,1.2,0,0,72,[[5,8,0,0]],0);archRing(5.7,8.3,.3,.3,0,0,71.8,cut,Math.PI);k.openingWall(37,29,1.2,0,0,-73,[[6.5,17,0,6]],Math.PI,stone);
 const apsidalWindow=new T.Shape(archPath(6.5,17).getPoints(40));extrude(apsidalWindow,.03,0,6,-74.3,glass,0,0);archRing(7.3,17.5,.28,.3,0,5.8,-72.8,cut);
 for(const x of [-1.7,0,1.7])box(.09,14.8,.12,x,13.5,-72.6,cut);
 for(const x of [-5.2,5.2])column(x,1.0,-70,19.0,.48,cut);archBand(5.7,18.5,.4,.5,0,-70.5,cut);
 const label=(text,x,y,z)=>{const cv=document.createElement('canvas');cv.width=768;cv.height=256;const c=cv.getContext('2d');c.fillStyle='#293537';c.fillRect(0,0,768,256);c.fillStyle='#e2dccb';c.textAlign='center';c.font='34px Georgia';c.fillText(text,384,105);c.font='24px sans-serif';c.fillText('Explore · E',384,175);const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;const m=new T.MeshStandardMaterial({map:tx,roughness:.9}),mesh=new T.Mesh(new T.PlaneGeometry(.9,.3),m);mesh.position.set(x,y,z);scene.add(mesh);};
 for(const e of ST_PAULS_LAYOUT.evidence){const{x,z}=e.position;box(.95,.06,.5,x,.96,z,wood);box(.04,.94,.04,x,.47,z,iron);box(.5,.035,.35,x,.02,z,iron);blocks.push({x,z,w:.95,d:.5});label(e.title,x,1.19,z+.2);}
 box(1.8,.85,.65,12.2,.425,58.8,wood);blocks.push({x:12.2,z:58.8,w:1.8,d:.65});label('VISITOR INFORMATION',12.2,1.12,59.15);
 k.finish();scene.add(root);const environmentTarget=k.environment(scene);
 const sky=new T.HemisphereLight(0xd8e6ef,0x596d80,.9),ceiling=new T.AmbientLight(0xddd9ca,.14),key=new T.DirectionalLight(0xfff4df,2.5);key.position.set(-40,68,20);key.target.position.set(5,0,-12);key.castShadow=true;key.shadow.mapSize.set(quality==='mobile'?1024:2048,quality==='mobile'?1024:2048);Object.assign(key.shadow.camera,{left:-65,right:65,top:64,bottom:-64,near:1,far:180});key.shadow.normalBias=.028;scene.add(sky,ceiling,key,key.target);
 const fillLights=[];for(const z of [52,30,0,-32,-55]){const l=new T.PointLight(0xffedd0,z===0?850:320,46,2);l.position.set(0,z===0?28:16,z);scene.add(l);fillLights.push(l);}
 return {scene,blocks,...structuredClone(ST_PAULS_LAYOUT),sky,ceiling,key,environmentTarget,detailState:'ready',materials:k.materials,updateLighting(alt=30){const sun=T.MathUtils.clamp((alt+6)/35,0,1);key.intensity=2.5*sun;sky.intensity=.55+.35*sun;ceiling.intensity=.14;},dispose(){scene.traverse(o=>o.geometry?.dispose());k.materials.forEach(m=>m.dispose());paintedTexture.dispose();environmentTarget?.dispose();}};
}
