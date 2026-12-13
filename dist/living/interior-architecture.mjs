import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export function finishRoomArchitecture(room,{wood,plaster}){
 const scene=room.scene,group=new T.Group();group.name='Interior / actual openings and joinery';
 const maps=(source,x,y)=>source.map(t=>{const m=t.clone();m.repeat.set(x,y);m.needsUpdate=true;return m;});
 const wallMaps=maps(plaster,2.5,1),woodMaps=maps(wood,1,.4);
 const wall=new T.MeshStandardMaterial({color:0xcac0ae,map:wallMaps[0],normalMap:wallMaps[1],roughnessMap:wallMaps[2],roughness:.94,normalScale:new T.Vector2(.17,.17),envMapIntensity:.35});
 const oak=new T.MeshStandardMaterial({color:room.id===0?0x73604b:0x685745,map:woodMaps[0],normalMap:woodMaps[1],roughnessMap:woodMaps[2],roughness:.79,normalScale:new T.Vector2(.14,.14),envMapIntensity:.4});
 const trim=new T.MeshStandardMaterial({color:0xc7beab,roughness:.87});
 const brass=new T.MeshStandardMaterial({color:0xb29b68,metalness:.8,roughness:.34,envMapIntensity:.6});
 const glass=new T.MeshPhysicalMaterial({color:0xc8d7d9,metalness:0,roughness:.13,transparent:true,opacity:.11,depthWrite:false,envMapIntensity:.5});
 const daylight=new T.MeshBasicMaterial({name:'Window daylight',color:0xc9d4d8});
 for(const m of [...scene.children]){if(!m.isMesh||m.geometry.type!=='BoxGeometry')continue;const p=m.geometry.parameters;
  if(p.height===3.7||p.width===.06&&p.height===2.25||p.width===.13&&p.height===2.3||p.width===.12&&p.height===.1)m.removeFromParent();
  if(p.width===10&&p.height===.2)m.material=wall;
 }
 // Replace panels laid on solid walls with actual window apertures, deep reveals and glazing.
 const box=(w,h,d,x,y,z,mat,r=.015)=>{const mesh=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/4,h/4,d/4)),mat);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);return mesh;};
 for(const side of [-1,1]){
  const x=side*5;box(.28,.85,12,x,.425,0,wall);box(.28,.55,12,x,3.425,0,wall);
  box(.28,2.3,3.35,x,2,-4.325,wall);box(.28,2.3,5.35,x,2,3.325,wall);
  // The unblocked opening is z -2.65..0.65, y .85..3.15.
  for(const z of [-2.67,.67])box(.48,2.48,.11,x-side*.06,2,z,oak);
  for(const y of [.82,3.18])box(.48,.12,3.52,x-side*.06,y,-1,oak);
  for(const z of [-1.82,-1,-.18])box(.07,2.23,z===-1?.06:.032,x-side*.13,2,z,oak,.006);
  for(const y of [1.61,2.39])box(.08,.047,3.25,x-side*.13,y,-1,oak,.006);
  const pane=new T.Mesh(new T.PlaneGeometry(3.26,2.23),glass);pane.position.set(x+side*.01,2,-1);pane.rotation.y=-side*Math.PI/2;group.add(pane);
  const outside=new T.Mesh(new T.PlaneGeometry(5,4),daylight);outside.position.set(x+side*2.5,2,-1);outside.rotation.y=-side*Math.PI/2;group.add(outside);
  box(.5,.07,3.65,x-side*.12,.82,-1,trim);box(.12,.18,11.8,x-side*.19,.1,0,oak);
  for(const z of [-5,-3,1,3,5])box(.12,2.6,.07,x-side*.19,2,z,trim,.009);
 }
 for(const z of [-6,6]){box(10.3,3.7,.22,0,1.85,z,wall);box(9.8,.18,.13,0,.1,z-Math.sign(z)*.17,oak);}
 for(const z of [-4,-1,2,5])box(10,.12,.16,0,3.57,z,oak);
 // Only adjust the old ceiling panel, never shared actor or imported prop materials.
 for(const o of scene.children)if(o.geometry?.parameters?.width===1.2&&o.position.y===3.48)o.material.emissiveIntensity=.45;
 if(room.ceiling)room.ceiling.position.set(0,3.25,1);
 room.key.position.set(-9,6,-4);room.key.target.position.set(2,0,1);room.key.shadow.camera.far=32;room.key.shadow.normalBias=.018;
 // Aim the existing shadow map through the west sash. The sky carries diffuse
 // illumination in cloud and the warm practicals take over after sunset.
 const setting=new T.Color(0xffb777),midday=new T.Color(0xfff5df),cool=new T.Color(0xc3daee);
 room.updateLighting=altitude=>{
  const cloud=T.MathUtils.clamp(room.world?.living?.state?.cloud??.35,0,1);
  const sun=T.MathUtils.smoothstep(altitude,-5,29),high=T.MathUtils.smoothstep(altitude,2,28);
  room.key.color.copy(setting).lerp(midday,high).lerp(cool,cloud*.78);
  room.key.position.y=4.06+high*1.71;
  room.key.intensity=.12+sun*(4.45-3.25*cloud);
  room.sky.intensity=.29+sun*(.51+.22*cloud);
  room.ceiling.intensity=(room.id===0?10:13)-sun*2;
  daylight.color.setHex(sun>.2?0xc9d4d8:0x263a53);
 };room.updateLighting(room.world?.living?.state?.solar?.altitude??30);
 scene.add(group);return group;
}
// Merge only static opaque meshes. Keep actors, instancing, glass, portals and future interaction FX independent.
export function batchRoomStatic(room){
 if(room.staticBatched)return;room.staticBatched=true;room.scene.updateMatrixWorld(true);const ignored=new Set();room.npc?.traverse(o=>ignored.add(o));room.world?.living?.avatar?.root.traverse(o=>ignored.add(o));room.exitPortal?.root.traverse(o=>ignored.add(o));const batches=new Map(),remove=[];
 room.scene.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||ignored.has(o)||!o.visible||Array.isArray(o.material)||o.material.transparent||o.geometry.morphAttributes.position?.length)return;
  const attrs=Object.keys(o.geometry.attributes).sort().join('|'),key=o.material.uuid+'|'+attrs+'|'+!!o.geometry.index+'|'+o.castShadow;let entry=batches.get(key);if(!entry)batches.set(key,entry={material:o.material,cast:o.castShadow,receive:o.receiveShadow,geometries:[],objects:[]});entry.objects.push(o);
 });
 for(const b of batches.values()){if(b.objects.length<3)continue;for(const o of b.objects)b.geometries.push(o.geometry.clone().applyMatrix4(o.matrixWorld));const geometry=mergeGeometries(b.geometries,false);if(geometry){const m=new T.Mesh(geometry,b.material);m.name='Interior / static material batch';m.castShadow=b.cast;m.receiveShadow=b.receive;room.scene.add(m);remove.push(...b.objects);}b.geometries.forEach(g=>g.dispose());}
 remove.forEach(o=>o.removeFromParent());
}
