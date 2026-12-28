import {installCityWindowView} from './interior-window-view.mjs?v=0931';
import {finishRoomArchitecture,batchRoomStatic} from './interior-architecture.mjs?v=0940';
import {createStoryPerson} from './story-characters.mjs?v=0957';
import * as T from 'three';
import {fitEmber} from './ember-fittings.mjs?v=0940';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const base=new URL('../assets/interiors/cafe/',import.meta.url);
let bundle;
const roomEnvironments=new WeakMap();
function indoorReflection(renderer){
 if(!roomEnvironments.has(renderer)){
  const source=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer);
  try{roomEnvironments.set(renderer,pmrem.fromScene(source,.04));}
  finally{source.dispose();pmrem.dispose();}
 }
 return roomEnvironments.get(renderer);
}
// Record the static kit before the hero or interview subjects can join the graph.
// Keep decoded sources and shared tiling materials resident. Re-upload through the
// normal entrance prewarm on a revisit, without rebuilding the room or NPC state.
function recordRoomKit(room,shared){
 const textures=new Set(),geometries=new Set();
 room.scene.traverse(o=>{
  if(!o.isMesh||o.isSkinnedMesh)return;
  geometries.add(o.geometry);
  for(const mat of Array.isArray(o.material)?o.material:[o.material]){
   for(const t of Object.values(mat)){
    if(t?.isTexture&&!t.isRenderTargetTexture&&!shared.has(t.source)&&
       (t.image?.width||0)*(t.image?.height||0)>=512*512)textures.add(t);
   }
  }
 });
 room.parkGraphics=()=>{
  textures.forEach(t=>t.dispose());
  geometries.forEach(g=>g.dispose());
  room.heroPrepared=false;
 };
}
const load=()=>bundle??=Promise.all([
 ...['croissant','potted_plant_01','CoffeeCart_01'].map(id=>new GLTFLoader().loadAsync(new URL(`${id}/${id}.gltf`,base).href).then(g=>g.scene)),
 ...['wood_floor','painted_plaster_wall'].map(async id=>{const maps=await Promise.all(['diff','nor_gl','rough'].map(k=>new T.TextureLoader().loadAsync(new URL(`${id}/${k}.jpg`,base).href)));for(const [i,t]of maps.entries()){t.colorSpace=i===0?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;}return maps;})
]).catch(error=>{bundle=null;throw error;});
export function preloadInteriorAssets(){return load();}
function mapsFor(maps,x,y){return maps.map(t=>{const c=t.clone();c.repeat.set(x,y);c.needsUpdate=true;return c;});}
function surface(color,maps,x=1,y=1){const [map,normalMap,roughnessMap]=mapsFor(maps,x,y);return new T.MeshStandardMaterial({color,map,normalMap,roughnessMap,normalScale:new T.Vector2(.35,.35),roughness:.85,envMapIntensity:.55});}
function place(group,asset,x,y,z,height,yaw=0){const obj=asset.clone(true),b=new T.Box3().setFromObject(obj),size=b.getSize(new T.Vector3()),mid=b.getCenter(new T.Vector3()),s=height/size.y;const wrap=new T.Group();obj.scale.setScalar(s);obj.position.set(-mid.x*s,-b.min.y*s,-mid.z*s);wrap.add(obj);wrap.position.set(x,y,z);wrap.rotation.y=yaw;obj.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.material.envMapIntensity=.55;}});group.add(wrap);return wrap;}
// Imported CC0 photographs/meshes supply surface structure. Primitives are only joins and hardware.
export async function refineInterior(room,renderer,camera){
 const [croissant,plant,cart,wood,plaster]=await load();
 const group=new T.Group();group.name='Interior / scanned detail';
 const floor=surface(0xe6d3b9,wood,4,5),walls=surface(0xd0c4b0,plaster,3,1),joinery=surface(0x75604a,wood,1.5,.45);
 for(const mesh of room.scene.children){if(!mesh.isMesh||mesh.geometry.type!=='BoxGeometry')continue;
  const p=mesh.geometry.parameters;
  if(p.width===10&&p.height===.15)mesh.material=floor;
  else if(p.height===3.7)mesh.material=walls;
  else if(p.width===4.1&&p.height===1)mesh.material=joinery;
 }
 room.scene.environment=indoorReflection(renderer).texture;
 const metal=new T.MeshStandardMaterial({color:0xc4b18a,metalness:.9,roughness:.27,envMapIntensity:.6}),dark=new T.MeshStandardMaterial({color:0x191f22,metalness:.7,roughness:.3}),ceramic=new T.MeshStandardMaterial({color:0xe9dfcd,roughness:.24});
 function rounded(w,h,d,x,y,z,mat,r=.02){const m=new T.Mesh(new RoundedBoxGeometry(w,h,d,3,Math.min(r,w/3,h/3,d/3)),mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;group.add(m);return m;}
 // Panel mouldings and foot rail give the counter believable construction and scale.
 for(const x of [-1.5,-.5,.5,1.5]){rounded(.84,.65,.035,x,.49,-2.205,joinery);for(const dx of [-.42,.42])rounded(.018,.68,.027,x+dx,.49,-2.178,metal,.006);}
 rounded(4.25,.075,.91,0,1.095,-2.6,ceramic);
 const rail=new T.Mesh(new T.CylinderGeometry(.024,.024,3.7,16),metal);rail.rotation.z=Math.PI/2;rail.position.set(0,.2,-1.98);group.add(rail);
 for(const x of [-1.6,1.6])rounded(.035,.17,.17,x,.15,-2.05,dark,.01);
 if(room.id===0){
  // Remove the old cuboid pastries, opaque ice-box and green sphere plants only after replacements load.
  room.dressing?.forEach(o=>o.removeFromParent());
  place(group,cart,-3.75,0,-3.85,1.58,Math.PI/2);
  for(const [x,z]of [[-4.25,-5],[4.25,-5],[-4.25,4.7],[4.25,4.7]])place(group,plant,x,0,z,1.45,(x+z)*.37);
  rounded(1.3,.035,.65,1.05,1.15,-2.6,dark);
  const glass=new T.MeshPhysicalMaterial({color:0xe2f0f2,roughness:.08,metalness:0,transparent:true,opacity:.14,depthWrite:false,envMapIntensity:.65});
  for(const side of [-1,1]){rounded(.018,.48,.68,1.05+side*.66,1.41,-2.6,glass,.005);rounded(.025,.51,.025,1.05+side*.66,1.41,-2.255,metal,.006);}
  rounded(1.34,.018,.68,1.05,1.66,-2.6,glass,.006);
  for(let i=0;i<6;i++)place(group,croissant,.62+(i%3)*.4,1.17,-2.77+Math.floor(i/3)*.3,.083,(i%2)*.2-.15);
  // Preserve the usable lounge seats, replacing sphere decorations with actual leaves.
  for(const side of [-1,1]){rounded(.52,.48,3.3,side*4.5,.24,-1,joinery);rounded(.5,.12,3.24,side*4.5,.53,-1,new T.MeshStandardMaterial({color:0x603b31,roughness:.91}));}
  for(const x of [-1.3,0,1.3]){const seat=new T.Mesh(new T.CylinderGeometry(.21,.21,.07,32),joinery);seat.position.set(x,.74,-1.55);group.add(seat);rounded(.045,.7,.045,x,.35,-1.55,dark);}
  for(const x of [-2.6,2.6]){const light=new T.PointLight(0xffd7a3,8,5,2);light.position.set(x,2.65,.8);group.add(light);}
  // Back bar: recessed panels, shelf lips, porcelain stacks and warm task lighting.
  for(const x of [-2.5,0,2.5]){
   rounded(2.25,1.8,.12,x,1.92,-5.75,joinery);
   for(const y of [1.18,1.85,2.52]){rounded(2.3,.055,.36,x,y,-5.53,joinery);rounded(2.3,.018,.02,x,y+.02,-5.34,metal,.006);}
   for(const dx of [-1.1,1.1])rounded(.06,1.85,.35,x+dx,1.92,-5.55,joinery);
   const light=new T.PointLight(0xffd4a0,2,2.4,2);light.position.set(x,2.46,-5.12);group.add(light);
  }
  const cupGeo=new T.LatheGeometry([new T.Vector2(.032,0),new T.Vector2(.045,.015),new T.Vector2(.048,.085),new T.Vector2(.043,.088),new T.Vector2(.04,.016),new T.Vector2(.032,.012)],24);
  const handleGeo=new T.TorusGeometry(.025,.006,8,20,Math.PI*1.65);
  fitEmber(room,group,{metal,dark,ceramic,cupGeo,handleGeo,joinery});
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;const ctx=canvas.getContext('2d');ctx.fillStyle='#142221';ctx.fillRect(0,0,1024,256);ctx.strokeStyle='#a78c55';ctx.lineWidth=5;ctx.strokeRect(12,12,1000,232);ctx.textAlign='center';ctx.fillStyle='#dfc996';ctx.font='64px Georgia';ctx.fillText('EMBER',512,108);ctx.font='21px Georgia';ctx.fillText('C O F F E E   ·   S T R A N D',512,165);const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  const sign=new T.Mesh(new T.PlaneGeometry(2.8,.7),new T.MeshStandardMaterial({map:tex,roughness:.7}));sign.position.set(0,3.096,-5.32);group.add(sign);
  rounded(2.84,.735,.11,0,3.096,-5.38,joinery);
  // Brackets support the sign above the back-bar shelf.
  for(const x of [-.96,.96])rounded(.042,.042,.47,x,3.11,-5.65,dark,.006);
 }else if(room.id===2){
  // Bound registers, packets and rear brass label slots on the archive's
  // existing reading tables. The central aisle and its collision stay clear.
  const binding=new T.MeshStandardMaterial({color:0x4d2420,roughness:.79});
  const ragPaper=new T.MeshStandardMaterial({color:0xd4c5a3,roughness:.88});
  const file=(x,y,z,mat)=>{
    rounded(.30,.033,.392,x,y+.022,z,ragPaper,.003);
    for(const dy of [.003,.041])rounded(.315,.006,.405,x,y+dy,z,mat,.002);
    rounded(.018,.042,.401,x-.154,y+.022,z,mat,.004);
    rounded(.112,.002,.061,x,y+.045,z-.075,metal,.0005);
  };
  for(const s of [-1,1]){
    for(let k=0;k<(s<0?3:2);k++)file(s*3.05,.82+.045*k,-.89+k*.012,k%2?binding:dark);
    file(s*2.39,.82,.372,binding);
    for(let j=0;j<3;j++)rounded(.266,.009,.172,s*3.01,.825+.009*j,.63+j*.028,ragPaper,.002);
  }
 }
 // A sign inside the room must not tell the player to enter the same room again.
 for(const mesh of room.scene.children){if(mesh.isMesh&&mesh.geometry.type==='PlaneGeometry'&&mesh.geometry.parameters.width===4&&mesh.position.z< -5.8)mesh.removeFromParent();}
 room.scene.add(group);finishRoomArchitecture(room,{wood,plaster});
 if(room.id===0)recordRoomKit(room,new Set([...wood,...plaster].map(t=>t.source)));
 if(room.id===0){try{const host=await createStoryPerson('nora');host.root.position.copy(room.npc.position);room.npc.removeFromParent();room.scene.add(host.root);room.npc=host.root;room.host=host;}catch(error){room.actorError=error.message;}}await installCityWindowView(room,room.world);batchRoomStatic(room);room.detailState='ready';return group;
}
