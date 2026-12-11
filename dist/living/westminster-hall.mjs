import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

// Authored interpretation, not a measured survey. Official dimensional/reference
// sources and CC0 texture provenance are in assets/interiors/westminster-hall/.
const ASSETS=new URL('../assets/interiors/westminster-hall/',import.meta.url);
let mapsPromise;
function loadMaps(){return mapsPromise??=Promise.all(['large_floor_tiles_02','white_sandstone_blocks_02','dark_wooden_planks'].map(async id=>{
 const maps=await Promise.all(['diff','normal','rough'].map(k=>new T.TextureLoader().loadAsync(new URL(`${id}/${k}.jpg`,ASSETS).href)));
 maps.forEach((t,i)=>{t.colorSpace=i===0?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;});return maps;
}));}

export const WESTMINSTER_HALL_LAYOUT=Object.freeze({
 width:20.7,length:73.2,ridge:27.7,
 bounds:{minX:-9.55,maxX:9.55,minZ:-35.7,maxZ:35.7},
 entry:{x:0,y:1.65,z:31.5,yaw:0},exit:{x:0,z:34.9,radius:2.8},
 npcPosition:{x:4.7,y:0,z:23},talkPosition:{x:4.7,y:1.65,z:25},
 evidence:[
  {id:'hall-history',position:{x:-7.3,y:1.15,z:18},title:'A hall across nine centuries',titleZh:'九百余年的大厅'},
  {id:'hall-roof',position:{x:-7.3,y:1.15,z:0},title:'The oak span',titleZh:'橡木跨越'},
  {id:'hall-archive',position:{x:6.7,y:1.15,z:-18},title:'Witness to London',titleZh:'伦敦的见证'}
 ]
});

/** Call only when entering this venue. Network I/O is local same-origin PBR. */
export async function createWestminsterHall({renderer,quality='desktop'}={}){
 const scene=new T.Scene();scene.name='Westminster Hall / architectural interpretation';scene.background=new T.Color(0xcbd3d5);
 scene.fog=new T.FogExp2(0xb6b8b0,.0017);
 const blocks=[],batches=new Map(),materials=[];
 const mat=(name,color,extra={})=>{const m=new T.MeshStandardMaterial({name,color,roughness:.87,...extra});materials.push(m);return m;};
 let maps,assetError;
 try{maps=await loadMaps();}catch(e){assetError=String(e);}
 const pbr=(name,color,index,extra={})=>{const mm=maps?.[index];return mat(name,color,{...(mm?{map:mm[0],normalMap:mm[1],roughnessMap:mm[2],normalScale:new T.Vector2(.25,.25)}:{}),...extra});};
 const flagstone=pbr('Worn stone flags / CC0',0xd6d5cd,0,{roughness:.82,normalScale:new T.Vector2(.18,.18)});
 const masonry=pbr('Weathered limestone / CC0',0xc6c4bd,1,{roughness:.95,normalScale:new T.Vector2(.18,.18)});
 const arcadeStone=pbr('Recessed arcade stone / CC0',0xb5b4ac,1,{roughness:.96,normalScale:new T.Vector2(.14,.14)});
 // Neutralise warm/green acquisition colour in generic scans, preserving their
 // fine surface variation. The real Hall's pale stone is distinct from its oak.
 for(const m of [masonry,arcadeStone]){m.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722))), diffuseColor.rgb, 0.25);');};}
 const dressed=mat('Cut limestone mouldings',0xc7c4b8,{roughness:.91,map:maps?.[1][0],normalMap:maps?.[1][1],normalScale:new T.Vector2(.07,.07)});
 dressed.onBeforeCompile=masonry.onBeforeCompile;
 const oak=pbr('Dark aged structural oak / CC0',0x8b7560,2,{roughness:.81});
 const roofOak=pbr('Recessed roof boarding / CC0',0x4d463c,2,{roughness:.94,normalScale:new T.Vector2(.12,.12)});
 const iron=mat('Blackened iron',0x30312e,{metalness:.75,roughness:.63});
 const bronze=mat('Patinated brass',0x77694b,{metalness:.78,roughness:.5});
 const paper=mat('Archive paper',0xd8d1b8,{roughness:.97});
 const leather=mat('Bench upholstery',0x453b31,{roughness:.96});
 const joint=mat('Recessed masonry shadow',0x54534c,{roughness:1});
 const add=(geo,material,matrix=null)=>{if(geo.index)geo=geo.toNonIndexed();if(matrix)geo.applyMatrix4(matrix);let arr=batches.get(material);if(!arr)batches.set(material,arr=[]);arr.push(geo);};
 const mx=new T.Matrix4(),qq=new T.Quaternion(),vv=new T.Vector3(),ss=new T.Vector3(1,1,1);
 const uvBox=(geo,w,h,d,scale)=>{const p=geo.attributes.position,n=geo.attributes.normal,u=geo.attributes.uv;for(let i=0;i<p.count;i++){
  const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i));u.setXY(i,(nx>.5?p.getZ(i):p.getX(i))/scale,(ny>.5?p.getZ(i):p.getY(i))/scale);
 }return geo;};
 const box=(w,h,d,x,y,z,m,solid=false,ry=0,texScale=2)=>{const bevel=Math.min(w,h,d)>=.075&&Math.max(w,h,d)>=.4&&[oak,dressed,leather].includes(m);const g=uvBox(bevel?new RoundedBoxGeometry(w,h,d,1,Math.min(.028,w/5,h/5,d/5)):new T.BoxGeometry(w,h,d),w,h,d,texScale);qq.setFromAxisAngle(new T.Vector3(0,1,0),ry);mx.compose(vv.set(x,y,z),qq,ss);add(g,m,mx);if(solid)blocks.push({x,z,w,d});};
 const beam=(a,b,width,depth,m=oak)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),delta=B.clone().sub(A),h=delta.length(),g=uvBox(width>=.2&&depth>=.2?new RoundedBoxGeometry(width,h,depth,1,.027):new T.BoxGeometry(width,h,depth),width,h,depth,2);qq.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());mx.compose(A.add(B).multiplyScalar(.5),qq,ss);add(g,m,mx);};
 const path=(w,h,x=0,y=0)=>{const p=new T.Path();p.moveTo(x-w/2,y);p.lineTo(x+w/2,y);p.lineTo(x+w/2,y+h-w*.63);p.quadraticCurveTo(x+w*.48,y+h-w*.3,x,y+h);p.quadraticCurveTo(x-w*.48,y+h-w*.3,x-w/2,y+h-w*.63);p.closePath();return p;};
 const extrude=(shape,depth,material,position,rotation=0,scale=3,bevel=0)=>{const g=new T.ExtrudeGeometry(shape,{depth,steps:1,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1,curveSegments:12});const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/scale,p.getY(i)/scale);qq.setFromAxisAngle(new T.Vector3(0,1,0),rotation);mx.compose(new T.Vector3(...position),qq,ss);add(g,material,mx);};
 const ring=(w,h,t,depth,x,y,z,ry,m=dressed)=>{const sh=new T.Shape(path(w,h).getPoints(32));sh.holes.push(path(w-2*t,h-t,0,t));extrude(sh,depth,m,[x,y,z],ry,3,Math.min(.018,t*.2));};
 const curveBeam=(points,width,depth,z,m=oak)=>{const c=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(p[0],p[1],0))),pts=c.getPoints(28),sh=new T.Shape();
  const edge=(i,s)=>{const tangent=c.getTangent(i/(pts.length-1));return [pts[i].x-tangent.y*width/2*s,pts[i].y+tangent.x*width/2*s];};
  sh.moveTo(...edge(0,1));for(let i=1;i<pts.length;i++)sh.lineTo(...edge(i,1));for(let i=pts.length-1;i>=0;i--)sh.lineTo(...edge(i,-1));sh.closePath();extrude(sh,depth,m,[0,0,z-depth/2],0,2,.021);
 };
 const cylinder=(r,h,x,y,z,m,segments=12)=>{const g=new T.CylinderGeometry(r,r,h,segments);g.translate(x,y,z);add(g,m);};

 // One continuous floor; tile structure is the CC0 photograph, never a room photo.
 box(20.7,.22,73.2,0,-.12,0,flagstone,false,0,2.65);
 for(const side of [-1,1]){
  // Through-holes cut into a 1.3 m deep wall. Glazing sits at the outside jamb.
  const wall=new T.Shape();wall.moveTo(-36.6,0);wall.lineTo(36.6,0);wall.lineTo(36.6,14.8);wall.lineTo(-36.6,14.8);wall.closePath();
  for(let bay=0;bay<12;bay++)wall.holes.push(path(2.25,6.3,-29.7+bay*5.4,6.5));
  extrude(wall,1.3,masonry,[side*10.35,0,0],side*Math.PI/2);
  // The lower arcade is shallow, heavily moulded stone rather than a flat wall.
  box(.42,.36,73.1,side*10.05,.22,0,dressed,false,0,3);
  box(.5,.18,73.1,side*9.98,5.65,0,dressed,false,0,3);
  box(.7,.22,73.1,side*9.9,14.4,0,dressed,false,0,3);
  for(let bay=0;bay<13;bay++){
   const z=-32.4+bay*5.4;
   box(.43,8.8,.48,side*10.03,9.4,z,dressed,false,0,2.4);
   box(.88,.4,.98,side*9.8,10.2,z,dressed);
   box(.65,.45,.77,side*9.88,10.63,z,dressed);
   // Below the windows: blind arcade, deep recess, shaped reveals and capitals.
   const shadowShape=new T.Shape(path(3.25,3.9).getPoints(32));extrude(shadowShape,.025,arcadeStone,[side*10.31,.7,z-1.625],side*Math.PI/2);
   ring(3.4,4.1,.17,.23,side*10.05,.62,z-1.7,side*Math.PI/2);
  }
 }
 // Pointed clear glazing, lead cames and real solid masonry tracery.
 const glass=mat('Daylit leaded glass',0xc3d1d0,{roughness:.35,metalness:.05,emissive:0xa6bec6,emissiveIntensity:.5,side:T.DoubleSide});
 for(const side of [-1,1])for(let i=0;i<12;i++){
  const z=-29.7+i*5.4,rot=side*Math.PI/2;
  const sh=new T.Shape(path(2.25,6.3).getPoints(32));extrude(sh,.015,glass,[side*11.63,6.5,z],rot);
  ring(2.64,6.54,.16,.3,side*10.31,6.4,z,rot);
  box(.22,5.6,.09,side*10.45,9.3,z,dressed);
  for(const dz of [-.53,.53])box(.10,5.2,.065,side*10.47,9.2,z+dz,iron);
  for(let row=0;row<10;row++)box(.08,.028,2.15,side*10.5,6.75+row*.5,z,iron);
  // Upper quatrefoil-like open tracery in each aperture, formed from four loops.
  for(const [dy,dz] of [[0,.2],[0,-.2],[.2,0],[-.2,0]]){const g=new T.TorusGeometry(.25,.045,6,16);g.rotateY(Math.PI/2);g.translate(side*10.45,12.05+dy,z+dz);add(g,dressed);}
  box(.7,.18,2.9,side*10.0,6.34,z,dressed);
 }
 // End gables: apertures for great windows, a visible north entry and south dais.
 for(const end of [-1,1]){
  const sh=new T.Shape();sh.moveTo(-10.35,0);sh.lineTo(10.35,0);sh.lineTo(10.35,14.8);sh.lineTo(0,27.7);sh.lineTo(-10.35,14.8);sh.closePath();sh.holes.push(end===1?path(7.7,12.6,0,9.0):path(8.2,10.2,0,.95));
  if(end===1)sh.holes.push(path(3.4,4.7,0,.005));
  extrude(sh,1.1,masonry,[-0,0,end*36.6],end===1?0:Math.PI);
  if(end===1){ring(8.3,13,.23,.35,0,8.85,end*36.5,Math.PI);
  const pane=new T.Shape(path(7.7,12.6).getPoints(40));extrude(pane,.02,glass,[0,9.0,end*37.05],0);
  for(const x of [-2.56,-1.28,0,1.28,2.56]){const h=10.8-Math.abs(x)*.4;box(.14,h,.24,x,9+h/2,end*36.48,dressed);}
  for(const y of [11.5,14,16.5])box(7.2,.11,.24,0,y,end*36.48,dressed);
  for(let i=0;i<6;i++){const x=-3.21+i*1.284;ring(1.17,3.55-Math.abs(x)*.55,.07,.13,x,17.0,end*36.42,0,dressed);}
  // Small leaded panes catch daylight without looking like a self-lit blue sign.
  for(let j=0;j<16;j++)for(let i=0;i<12;i++)box(.012,.018,.08,-3.5+i*.636,9.4+j*.55,end*36.35,iron);
  }else{ring(8.9,10.8,.28,.48,0,.84,-36.5,0);ring(8.4,10.45,.13,.65,0,.95,-36.3,0);box(8.5,11,.18,0,6,-41.5,joint);for(const x of [-4.65,4.65]){box(.68,10.5,.88,x,6.2,-36.2,dressed);box(.9,.35,1.1,x,1.25,-36,dressed);}box(9.5,.4,1.1,0,11.8,-36.2,dressed);}
 }
 // South steps are deliberately collision-blocked; the walkable hall is level.
 for(let step=0;step<6;step++)box(19.8,.16,3.8-step*.42,0,.08+step*.16,-34.6-step*.21,dressed);
 blocks.push({x:0,z:-34.65,w:20.7,d:3.9});
 ring(4.15,5.2,.25,.5,0,0,36.35,Math.PI);
 // Doorway opens into an actual short, dark vestibule rather than a wall.
 box(3.5,5.2,.2,0,2.6,40.0,oak);
 for(const s of [-1,1])box(.15,5.2,3.5,s*1.83,2.6,38.25,masonry);
 box(3.8,.2,3.8,0,5.15,38.3,masonry);

 // Roof boarding slopes and a dark central ridge, all real 3D surfaces.
 for(const side of [-1,1]){
  const A=[side*10.5,14.65,0],B=[0,27.85,0],len=Math.hypot(10.5,13.2),g=uvBox(new T.BoxGeometry(.17,len,75),.17,len,75,2);
  qq.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-side*10.5,13.2,0).normalize());mx.compose(new T.Vector3(side*5.25,21.25,0),qq,ss);add(g,roofOak,mx);
 }
 // 13 framed trusses: hammerbeams, wall posts, curved braces, hammerposts,
 // collars, principal rafters and pierced tracery. No support columns in hall.
 for(let i=0;i<13;i++){
  const z=-32.4+i*5.4;
  for(const s of [-1,1]){
   beam([s*9.85,10.7,z],[s*9.85,15.1,z],.44,.48);
   beam([s*9.9,14.0,z],[s*6.05,14.0,z],.53,.56);
   beam([s*6.7,14.1,z],[s*6.7,19.4,z],.38,.43);
   beam([s*10.12,14.65,z],[0,27.6,z],.42,.48);
   curveBeam([[s*9.8,11.0],[s*9.25,12.55],[s*7.7,13.65],[s*6.05,14.0]],.4,.5,z);
   curveBeam([[s*6.65,14.25],[s*5.3,18.4],[s*2.6,22.9],[0,24.45]],.40,.46,z);
   // Secondary swept brackets make the hammer-frame visibly layered.
   curveBeam([[s*9.8,14.4],[s*8.8,17.5],[s*7.5,19.2],[s*6.7,19.65]],.23,.31,z);
   for(let k=1;k<=6;k++){
    const x=s*(k*.86),top=27.25-Math.abs(x)*1.245,bottom=24.35-Math.pow(Math.abs(x)/6.7,1.45)*9.1;
    if(top>bottom+.15)beam([x,bottom,z],[x,top,z],.12,.18);
   }
   // Stylised carved beam-end shield and swept wings: authored silhouette,
   // not a claim to reproduce the historic angel sculptures.
   const shield=new T.Shape();shield.moveTo(-.26,0);shield.lineTo(.26,0);shield.lineTo(.2,-.42);shield.lineTo(0,-.64);shield.lineTo(-.2,-.42);shield.closePath();extrude(shield,.12,oak,[s*5.97,14.03,z-.06],0,1);
   curveBeam([[s*5.95,14.17],[s*5.7,14.5],[s*5.36,14.67]],.17,.23,z);
   for(const dz of [-.19,.19])beam([s*6.2,13.95,z+dz],[s*5.85,14.48,z+dz],.1,.1);
  }
  beam([-3.02,23.75,z],[3.02,23.75,z],.25,.32);
  beam([0,24.05,z],[0,27.65,z],.22,.3);
  for(const s of [-1,1])curveBeam([[0,24.2],[s*1.45,24.65],[s*2.62,25.65]],.17,.2,z);
 }
 // Repeated secondary rafters and longitudinal purlins establish full roof depth.
 for(let i=0;i<49;i++){const z=-36+i*1.5;for(const s of [-1,1])beam([s*10.12,14.8,z],[0,27.55,z],.13,.15);}
 for(const s of [-1,1])for(const x of [2.1,4.4,7.1,9.2])beam([s*x,27.5-x*1.24,-36.5],[s*x,27.5-x*1.24,36.5],.24,.28);
 beam([0,27.5,-36.5],[0,27.5,36.5],.3,.3);

 // Quiet contemporary visitor furniture; no fantasy archive desk at the far end.
 const bench=(x,z)=>{box(.78,.14,4.1,x,.49,z,oak,true);box(.13,.8,4.05,x+(x>0?.33:-.33),.85,z,oak);box(.72,.045,3.98,x,.58,z,leather);for(const dz of [-1.5,1.5])box(.55,.43,.13,x,.24,z+dz,iron);};
 for(const s of [-1,1])for(const z of [-20,-8,6,18])bench(s*8.8,z);
 // Visitor desk is set off the route. This is a fictional interaction station.
 box(2.35,.82,.75,5.4,.41,22.15,oak,true);box(2.48,.08,.88,5.4,.86,22.15,dressed);
 for(const x of [4.65,5.4,6.15])box(.65,.58,.035,x,.42,22.55,oak);
 box(.3,.025,.23,4.7,.925,22.15,paper);box(.32,.24,.03,5.6,1.02,22.16,iron);
 const label=(text,sub,w=1.3,h=.55)=>{const cv=document.createElement('canvas');cv.width=768;cv.height=Math.round(768*h/w);const c=cv.getContext('2d');c.fillStyle='#242d2e';c.fillRect(0,0,cv.width,cv.height);c.fillStyle='#d9c9a2';c.font='34px Georgia';c.textAlign='center';c.fillText(text,384,cv.height*.4);c.fillStyle='#d4d4ca';c.font='22px sans-serif';c.fillText(sub,384,cv.height*.72);const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;const material=mat('Visitor interpretation',0xffffff,{map:tx,roughness:.9});const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material);scene.add(mesh);return mesh;};
 const deskSign=label('VISITOR INFORMATION','Westminster Hall',1.1,.4);deskSign.position.set(5.4,1.18,22.62);
 for(const e of WESTMINSTER_HALL_LAYOUT.evidence){
  const {x,z}=e.position;box(.78,.08,.56,x,.91,z,bronze,true);box(.045,.86,.045,x,.43,z,iron);box(.58,.04,.36,x,.03,z,iron);
  const sign=label(e.title,'Explore the hall · E',.75,.38);sign.position.set(x,1.12,z+.16);sign.rotation.x=-.32;sign.name=e.id;
  box(.59,.02,.26,x,.965,z,paper);
 }
 // Floor memorial inserts are abstract plaques; text is not copied from monuments.
 for(const z of [-22,-9,4,17]){box(.65,.012,.45,0,.007,z,bronze);for(let j=0;j<4;j++)box(.44,.004,.008,0,.015,z-.12+j*.07,iron);}

 // Batch architectural components by material to keep draw calls bounded.
 for(const [material,geometries] of batches){const geometry=mergeGeometries(geometries,false);geometry.computeBoundingSphere();const mesh=new T.Mesh(geometry,material);mesh.name=material.name;mesh.castShadow=material!==glass;mesh.receiveShadow=material!==glass;scene.add(mesh);geometries.forEach(g=>g.dispose());}
 // One shadow source only: daylight through real window holes. Warm indirect
 // architectural light is separate and does not turn the floor into glossy plastic.
 const sky=new T.HemisphereLight(0xe6edf0,0x969487,1.1);scene.add(sky);
 const key=new T.DirectionalLight(0xf8f8f1,2.8);key.position.set(-32,34,18);key.target.position.set(6,0,-2);key.castShadow=true;key.shadow.mapSize.set(quality==='mobile'?1024:2048,quality==='mobile'?1024:2048);Object.assign(key.shadow.camera,{left:-43,right:43,top:34,bottom:-34,near:1,far:110});key.shadow.normalBias=.025;key.shadow.bias=-.0001;scene.add(key,key.target);
 const ceiling=new T.AmbientLight(0xe1ded2,.22);scene.add(ceiling);
 const roofLights=[];
 for(const z of [-26,-13,0,13,26]){const lamp=new T.PointLight(0xffead1,400,31,2);lamp.position.set(0,16.4,z);scene.add(lamp);roofLights.push(lamp);}
 // Bright exterior surfaces remain outside the wall openings and are not room photos.
 const exterior=mat('Exterior daylight',0xc5d3d7,{roughness:1,emissive:0x9fb9c6,emissiveIntensity:.55});
 for(const s of [-1,1]){const m=new T.Mesh(new T.PlaneGeometry(85,42),exterior);m.position.set(s*18,18,0);m.rotation.y=-s*Math.PI/2;scene.add(m);}
 let environmentTarget;
 if(renderer){const source=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer);environmentTarget=pmrem.fromScene(source,.06);scene.environment=environmentTarget.texture;source.dispose();pmrem.dispose();for(const m of materials)m.envMapIntensity=m.metalness>.5?.65:.22;}
 const room={scene,blocks,...structuredClone(WESTMINSTER_HALL_LAYOUT),sky,key,ceiling,materials,roofLights,environmentTarget,detailState:assetError?'fallback':'ready',assetError,
  updateLighting(altitude=30){const sun=Math.max(0,Math.min(1,(altitude+6)/35));key.intensity=2.8*sun;sky.intensity=.75+.35*sun;ceiling.intensity=.22;for(const l of roofLights)l.intensity=400;},
  dispose(){scene.traverse(o=>o.geometry?.dispose());materials.forEach(m=>m.dispose());environmentTarget?.dispose();}
 };
 room.updateLighting(30);
 return room;
}
