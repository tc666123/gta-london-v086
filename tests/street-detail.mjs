import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as modules from 'node:module';
const base=new URL('../dist/vendor/three/',import.meta.url);
const loader=modules.registerHooks?.({resolve(s,ctx,next){
 if(s==='three'||s.startsWith('three/addons/'))return {
  url:new URL(s==='three'?'build/three.module.js':s.replace('three/addons/','examples/jsm/'),base).href,shortCircuit:true
 };
 return next(s,ctx);
}});
const localTest=loader?test:test.skip;
localTest('each driven vehicle keeps its tyres grounded and sweeps and parks its wipers',async()=>{
 const T=await import('three');
 const {mergeGeometries}=await import('three/addons/utils/BufferGeometryUtils.js');
 const {updateDrivenVehicle,spring}=await import('../dist/living/vehicle-motion.mjs');
 const city=vm.runInNewContext(fs.readFileSync(new URL('../dist/city-models.js',import.meta.url),'utf8')+';createCityModels')(T,mergeGeometries,{value:0});
 const frames=[30,60,120].map(fps=>{
  const state={value:0,velocity:0};
  for(let i=0;i<fps/2;i++)spring(state,1/fps,.03,12);
  return state.value;
 });
 assert.ok(Math.max(...frames)-Math.min(...frames)<1e-8);
 for(const kind of ['car','cab','van','bus','routemaster']){
  const group=new T.Group(),mesh=new T.Group();group.add(mesh);
  const model=city.vehicle(kind),materials=city.vehicleMaterials();
  for(const [id,g]of Object.entries(model.geometry))mesh.add(new T.Mesh(g,materials[id]));
  const pivots=model.wheels.map(({x,y,z})=>{const p=new T.Group();p.position.set(x,y,z);mesh.add(p);return p;});
  const drive={kind,meshes:{[kind]:mesh},group,vx:0,vz:0,yaw:0,bump:0,steer:.15};
  for(let i=0;i<35;i++){
   drive.vz=i*.08;
   updateDrivenVehicle(drive,1/60,{rain:.8},i/60,true);
  }
  const m=mesh.userData.suspension;
  assert.ok(m.rig.rotation.x<0);assert.ok(m.rig.rotation.z<0);
  assert.ok(m.wheel.position.x<0);
  assert.ok(m.beams.visible&&m.stops.material.color.r>1);
  assert.ok(m.phase>0);
  assert.equal(group.rotation.x,0);assert.equal(group.rotation.z,0);
  for(const p of pivots)assert.equal(p.parent,mesh);
  for(let i=35;i<180;i++)updateDrivenVehicle(drive,1/60,{rain:0},i/60,false);
  assert.equal(m.phase,0);assert.equal(m.beams.visible,false);assert.ok(m.stops.material.color.r<1);
  assert.ok(Math.abs(m.rig.rotation.x)<1e-5);
  const bounds=new T.Box3().setFromObject(mesh);
  assert.ok(Number.isFinite(bounds.max.x)&&bounds.max.y<4.5);
 }
});
localTest('CC0 characters use real skeletons, separate role props and synchronized gait cycles',async()=>{
 globalThis.self=globalThis;
 const T=await import('three');
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
 const {outfit}=await import('../dist/living/portrait-props.mjs');
 const {gaitMixer,portraitMotion}=await import('../dist/living/portrait-motion.mjs');
 for(const [name,role,prop] of [['maya-campaign','nora','Nora / strap and film camera'],['maya-campaign','mara','Mara / volunteer first aid kit'],['sam-lod0','sam','Sam / reading glasses']]){
  // Leave the files intact. A Node test does not need the embedded browser textures.
  const src=fs.readFileSync(new URL('../dist/assets/models/people/'+name+'.glb',import.meta.url));
  const end=20+src.readUInt32LE(12),json=JSON.parse(src.subarray(20,end));
  json.materials=json.materials.map(({name})=>({name}));delete json.images;delete json.textures;
  const bytes=Buffer.from(JSON.stringify(json)),buf=Buffer.alloc((bytes.length+3)&~3,32);bytes.copy(buf);
  const glb=Buffer.concat([src.subarray(0,20),buf,src.subarray(end)]);
  glb.writeUInt32LE(glb.length,8);glb.writeUInt32LE(buf.length,12);
  const asset=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'');
  const model=asset.scene,root=new T.Group();root.add(model);
  const mix=new T.AnimationMixer(model);
  const gait=role==='sam'?null:gaitMixer(mix,asset.animations,1);
  if(!gait)mix.clipAction(asset.animations[0]).play();
  outfit(model,role,role==='sam'?'sam':'maya');
  const item=model.getObjectByName(prop);
  assert.equal(item.parent.name,role==='sam'?'head':'spine_03');
  const animate=portraitMotion(model,root,role);
  for(let i=0;i<160;i++){
   const dt=1/60,speed=i<60?0:i<110?1.65:4;
   root.rotation.y=i*.04;
   animate(mix,dt,gait?.(speed,dt)??1,{talking:i<60,look:.28,mood:'wary'});
   assert.ok(Number.isFinite(item.getWorldPosition(new T.Vector3()).y));
   assert.ok(model.getObjectByName('head').quaternion.length()>.99);
  }
  if(gait)assert.ok(mix.clipAction(asset.animations.find(a=>a.name==='Run')).getEffectiveWeight()>.9);
 }
});

localTest('red kiosk has inset glass, illuminated sign and no normal-mode beam',async()=>{
 const {buildPhoneBox}=await import('../dist/game/timewarp.js');
 const orig=globalThis.document;
 try {
   globalThis.document={createElement:()=>({getContext:()=>({fillText(){},fillRect(){}})})};
   const booth=buildPhoneBox();
   assert.equal(booth.children.length,4);
   assert.equal(booth.userData.beam.visible,false);
   assert.equal(booth.children[1].material.transparent,true);
   assert.ok(booth.children[2].material.emissiveMap);
   booth.children[0].geometry.computeBoundingBox();
   const {min,max}=booth.children[0].geometry.boundingBox;
   assert.ok(Math.abs(min.y)<.001 && max.y>2.65 && max.y<2.8 && max.x<.6);
 }finally{if(orig===undefined)delete globalThis.document;else globalThis.document=orig;}
});
localTest('colour and depth passes each retain their complete field, and restore the other camera',async()=>{
 const T=await import('three');
 const {StaticVisibility}=await import('../dist/living/static-visibility.mjs');
 const scene=new T.Scene(),mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),240);
 const view=new T.PerspectiveCamera(55,1,.1,100),shadow=new T.OrthographicCamera(-12,12,12,-12,.1,40);
 shadow.position.set(0,10,0);shadow.lookAt(0,0,0);shadow.updateMatrixWorld();
 const m=new T.Matrix4();
 mesh.castShadow=true;scene.add(mesh);
 for(let i=0;i<240;i++)mesh.setMatrixAt(i,m.makeTranslation(i%15-7,0,10-3*Math.floor(i/15)));
 const visibility=new StaticVisibility(scene,view,{shadow:{camera:shadow}});
 visibility.setEnabled(true);
 const seen=new Set();
 for(const yaw of [0,Math.PI]){
   view.rotation.y=yaw;view.updateMatrixWorld();visibility.update(.3);
   const both=mesh.count;
   for(const [cam,start,finish] of [[view,'onBeforeRender','onAfterRender'],[shadow,'onBeforeShadow','onAfterShadow']]){
     const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
     mesh[start](null,scene,view,shadow);
     if(mesh.count<both)seen.add(cam);
     const visible=new Set();
     for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,m);visible.add(m.elements[12]+','+m.elements[14]);}
     for(let i=0;i<240;i++){
       const x=i%15-7,z=10-3*Math.floor(i/15);
       if(frustum.intersectsSphere(new T.Sphere(new T.Vector3(x,0,z),.87)))assert(visible.has(x+','+z));
     }
     mesh[finish](null,scene,view,shadow);
     assert.equal(mesh.count,both);
   }
 }
 assert.equal(seen.size,2);
 visibility.setEnabled(false);
 assert.equal(mesh.count,240);
});

localTest('seated archangel preserves the rider, camera layers and original scales across mode changes',async()=>{
 const T=await import('three');
 const {VehicleAvatar}=await import('../dist/living/vehicle-avatar.mjs');
 const vehicle=new T.Group(),root=new T.Group(),joints={Chest:new T.Bone()};
 for(const side of ['L','R'])for(const name of ['Wing','Train','Arm','Elbow','Thigh','Shin']) {
    const part=joints[name+side]=new T.Bone();
    root.add(part);part.layers.set(1);
 }
 const controller=new VehicleAvatar({root,joints,pose(){}});
 vehicle.rotation.y=.35;
 const expected=new T.Vector3(0,0,1).applyQuaternion(vehicle.quaternion);
 const drive=(mode,kind='car')=>controller.update(1/60,{mode,kind,vehicle});
 for(let repeat=0;repeat<3;repeat++){
   drive('drive');
   assert.equal(root.visible,true);
   assert.equal(joints.WingL.scale.x,.28);
   assert(root.getWorldDirection(new T.Vector3()).dot(expected)>.99);
   drive('strand');
   assert(root.getWorldDirection(new T.Vector3()).dot(expected)<-.99);
   for(const k of ['bike','moto']){
     drive('drive',k);assert(controller.fit.every(({object,rest})=>object.scale.equals(rest)));
   }
   drive('drive','cab');drive('walk');
   assert.equal(root.userData.vehicleActive,false);
   assert(controller.fit.every(({object,rest})=>object.scale.equals(rest)));
   assert(!joints.WingL.layers.isEnabled(0));
 }
});
