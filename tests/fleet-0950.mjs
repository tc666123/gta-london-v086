import test from 'node:test';
import assert from 'node:assert/strict';
import * as modules from 'node:module';
const base=new URL('../dist/vendor/three/',import.meta.url);
const loader=modules.registerHooks?.({resolve(s,ctx,next){
 if(s==='three'||s.startsWith('three/addons/'))return {
  url:new URL(s==='three'?'build/three.module.js':s.replace('three/addons/','examples/jsm/'),base).href,shortCircuit:true
 };
 return next(s,ctx);
}});
const localTest=loader?test:test.skip;
const fleet=()=>import('../dist/living/coachwork.mjs?v=0950');
const motion=()=>import('../dist/living/vehicle-motion.mjs?v=0950');
const clear={rain:0,solar:{altitude:30}},rain={rain:.75,solar:{altitude:-4}};

localTest('coach geometry keeps the existing hull lengths, right-hand drive, rolling radius and axle spacing',async()=>{
 const T=await import('three'),{makeCoach,bodyStyle}=await fleet();
 assert.deepEqual([0,1,2,3].map(n=>bodyStyle('car',n)),['saloon','estate','hatch','saloon']);
 for(const [style,length,width,wheelbase] of [
   ['saloon',4.55,2.25,2.73],['estate',4.55,2.25,2.73],['hatch',4.55,2.25,2.73],
   ['grandtourer',4.55,2.25,2.73],['crosscountry',4.55,2.25,2.73],['heritage',4.55,2.25,2.73],
   ['patrol',4.55,2.25,2.73],['cab',4.74,2.33,2.88],['van',5.48,2.47,3.4],
   ['routemaster',8.82,3.16,4.6],['bus',11.4,3.21,7.2]
 ]){
  const mesh=makeCoach(style,0x102944),second=makeCoach(style,0xaa1111);
  const {wheels,radius,suspension:m,paint}=mesh.userData;
  assert.equal(mesh.getObjectByName('Coach / paint').geometry,second.getObjectByName('Coach / paint').geometry);
  assert.notEqual(paint,second.userData.paint);
  assert.equal(wheels.length,4);
  mesh.updateMatrixWorld(true);
  for(const {tyre,pivot,front} of wheels){
   assert.equal(pivot.parent,mesh);
   assert.equal(pivot.position.y,radius);
   assert.equal(front,pivot.position.z>0);
   const b=new T.Box3().setFromObject(tyre);
   assert(Math.abs(b.min.y)<.0001,style+' wheel height');
  }
  assert(Math.abs(m.wheelbase-wheelbase)<1e-6);
  assert(m.wheel.position.x<0);
  assert(mesh.getObjectByName('Coach / glass').material.transparent);
  const bounds=new T.Box3().setFromObject(m.rig);
  const size=bounds.getSize(new T.Vector3());
  assert(size.y>1.12&&size.y<4.5,style+' height '+size.y);
  assert(size.x<=width+.001,style+' width '+size.x);
  assert(size.z<=length+.022,style+' length '+size.z);
 }
});

localTest('near traffic swaps in one coach per actor, reuses it and excludes boarded or suppressed actors',async()=>{
 const T=await import('three'),{StreetFleet}=await fleet();
 const scene=new T.Group(),cam=new T.PerspectiveCamera(65,1,.1,90);
 const fleetView=new StreetFleet(scene,a=>a.ground,(mesh,t,steer)=>{
  for(const w of mesh.userData.wheels){w.tyre.rotation.x=t/mesh.userData.radius;w.pivot.rotation.y=w.front?steer:0}
 });
 fleetView.limit=3;
 const car=(k,z,id)=>({k,id,px:0,pz:z,ground:.07,steer:.1,yaw:Math.PI,v:3,col:new T.Color(0x181921),travel:1.2});
 const actors=[car('cab',-5,1),car('cab',-8,2),car('bus',-41,3),car('bike',-4,4),car('car',-60,5),car('car',13,6)];
 const frustum=new T.Frustum().setFromProjectionMatrix(cam.projectionMatrix),sphere=new T.Sphere(new T.Vector3(),6);
 const update=time=>fleetView.update(actors,cam,frustum,sphere,rain,time,1/60);
 update(0);
 assert.deepEqual([...fleetView.near],actors.slice(0,3));
 assert.equal(fleetView.pool.length,3);
 const first=fleetView.pool[0];
 assert.equal(first.group.position.y,.07);
 assert.equal(first.group.rotation.y,Math.PI);
 assert(first.mesh.userData.suspension.phase>0);
 actors[0].held=true;actors[1].suppressed=true;actors[2].pz=-45;
 const spare=car('cab',-7,7);actors.push(spare);
 update(.1);
 assert.deepEqual([...fleetView.near],[spare,actors[2]]);
 assert.equal(fleetView.pool.length,3);
 assert.equal(first.source,spare);
 assert.equal(fleetView.pool.filter(x=>x.mesh.visible).length,2);
 actors[2].pz=-49;spare.v=0;
 update(.2);
 assert.equal(fleetView.near.size,1);
 assert(first.mesh.userData.suspension.stops.material.color.r>1);
});

localTest('coach suspension responds to steering and braking, returns to rest and parks its wipers',async()=>{
 const T=await import('three'),{makeCoach}=await fleet(),{updateDrivenVehicle}=await motion();
 for(const kind of ['car','cab','van','bus','routemaster']){
  const mesh=makeCoach(kind==='car'?'saloon':kind,0x454444),m=mesh.userData.suspension;
  const drive={kind,meshes:{[kind]:mesh},group:new T.Group(),vx:0,vz:6,yaw:0,steer:.15};
  for(let i=0;i<35;i++){drive.vz-=.1;updateDrivenVehicle(drive,1/60,rain,i/60,true)}
  assert(m.rig.rotation.x>0&&Math.abs(m.rig.rotation.z)>.001);
  assert(m.phase>0&&m.stops.material.color.r>1&&m.beams.material.color.r>1);
  assert(m.wheel.rotation.z<0);
  drive.steer=0;
  for(let i=35;i<180;i++)updateDrivenVehicle(drive,1/60,clear,i/60,false);
  assert.equal(m.phase,0);assert(m.beams.visible&&m.beams.material.color.r<1&&m.stops.material.color.r<1);
  assert(Math.abs(m.rig.rotation.x)<1e-5);
 }
});

localTest('police estate faces the direction of travel, retains independent lights and rolls without creating saloon meshes',async()=>{
 const T=await import('three'),{PoliceCar}=await import('../dist/game/policeCar.js?v=0950');
 const {saloons}=await import('../dist/living/vehicle.mjs?v=0940');
 const scene=new T.Scene(),count=saloons.size;
 const make=()=>new PoliceCar(scene,()=>false,[],()=>Infinity);
 const first=make(),other=make(),target={position:new T.Vector3(),heading:.45,forward:()=>new T.Vector3(-Math.sin(.45),0,-Math.cos(.45))};
 const free=(x,z)=>({x,z});
 first.start(target,free);other.start(target,free);
 assert.equal(saloons.size,count);
 const coach=first.car.mesh.userData.coach;
 assert.equal(coach.userData.style,'patrol');
 assert(coach.getWorldDirection(new T.Vector3()).dot(first.car.forward())>.999);
 assert.notEqual(first.lights[0].material,other.lights[0].material);
 first.updateCoach(1/60,rain,0);
 const blue=first.lights[0].material.color.getHex();
 first.updateCoach(1/60,rain,.22);
 assert.notEqual(first.lights[0].material.color.getHex(),blue);
 const saved=globalThis.window;
 try{
  globalThis.window={};
  for(let i=0;i<24;i++){first.update(1/60,target);first.updateCoach(1/60,rain,i/60)}
  assert(first.car.speed>0&&coach.userData.wheels[0].tyre.rotation.x>0);
  assert(coach.userData.suspension.phase>0);
 }finally{if(saved===undefined)delete globalThis.window;else globalThis.window=saved}
 first.stop();assert.equal(first.car.mesh.visible,false);
 first.start(target,free);assert.equal(first.car.mesh.userData.coach,coach);
 assert.equal(scene.children.length,2);
});

localTest('independent cab loads once, preserving the existing axles, seats and lights',async t=>{
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
 const {readFile}=await import('node:fs/promises');
 const bytes=await readFile(new URL('../dist/assets/models/cab-0951.glb',import.meta.url));
 assert(bytes.length<1200000);
 const previous=globalThis.location;
 globalThis.location={search:'?testDrive=1'};
 t.after(()=>{if(previous===undefined)delete globalThis.location;else globalThis.location=previous});
 const read=t.mock.method(GLTFLoader.prototype,'loadAsync',async function(url){
  assert.match(url,/cab-0951\.glb$/);
  return this.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
 });
 const {makeCoach}=await fleet();
 const a=makeCoach('cab',0x151519),b=makeCoach('cab',0x283641);
 const light=a.userData.suspension.beams,old=a.getObjectByName('Coach / paint').geometry;
 for(let i=0;i<100&&!a.userData.master;i++)await new Promise(resolve=>setTimeout(resolve,5));
 assert.equal(read.mock.callCount(),1);
 assert.equal(a.userData.master,'cab-0951');
 assert.equal(a.userData.suspension.beams,light);
 assert.notEqual(a.getObjectByName('Coach / paint').geometry,old);
 for(const key of ['paint','metal','trim','head','rear','glass','print']){
  const part=a.getObjectByName('Coach / '+key);
  assert.equal(part.geometry,b.getObjectByName('Coach / '+key).geometry);
  part.geometry.computeBoundingBox();
  const {min,max}=part.geometry.boundingBox;
  assert(min.z>=-2.38&&max.z<=2.38&&min.x>=-1.165&&max.x<=1.165,key);
 }
 for(const w of a.userData.wheels){
  const g=w.tyre.geometry;
  assert(Math.abs(g.boundingBox.min.y+w.pivot.position.y)<.001);
  assert.equal(g,b.userData.wheels[0].tyre.geometry);
 }
 globalThis.location.search='?street=classic';
 assert.equal(makeCoach('cab',0).getObjectByName('Coach / paint').geometry,old);
});

localTest('street collection stays stable between traffic and possession',async()=>{
 const {bodyStyle}=await fleet();
 const kinds=Array.from({length:120},(_,i)=>bodyStyle('car',i+1));
 assert.equal(new Set(kinds).size,6);
 assert.equal(bodyStyle('car'), 'saloon');
 for(const k of ['van','cab','moto','bus','patrol'])assert.equal(bodyStyle(k,8),k);
});

test('a displaced crossing cannot snap a walker or reserve an unreachable signal',async()=>{
 const {updatePedestrianCrossing}=await import('../dist/living/traffic-signals.mjs');
 const crossing={x:18,z:0,tx:1,tz:0,halfWidth:3,waiters:new Set(),crossers:new Set()};
 const p={x:0,z:-4,s:5,fwd:true,side:1,off:1,v:1,e:{len:20,crossings:[{at:5,crossing}]}};
 const ctx={time:1,dt:.025};
 assert.equal(updatePedestrianCrossing(p,ctx),null);
 assert.equal(crossing.crossers.size+crossing.waiters.size,0);
 p.x=18;
 const pose=updatePedestrianCrossing(p,ctx);
 assert.ok(Math.hypot(pose.x-p.x,pose.z-p.z)<.026);
});

localTest('arcade survey is tied to the footprint, skips water, and keeps passage clearance',async()=>{
 const T=await import('three'),{facadeBases,installArcades}=await import('../dist/living/arcades.mjs');
 const buildings=[],scene=new T.Scene(),hits=[];
 buildings[3924]={ring:[[-745.7,188.4]],m:36.2};
 assert.equal(facadeBases(buildings).size,1);
 buildings[3924].ring[0][0]+=1;
 assert.equal(facadeBases(buildings).size,0);
 buildings[2058]={ring:[[-1093,576.7]]};
 installArcades(T,scene,buildings,(...p)=>hits.push(p),()=>true,null);
 assert.equal(scene.children.length,0);
 installArcades(T,scene,buildings,(...p)=>hits.push(p),()=>false,null);
 assert.ok(hits.length>=2);
 assert.equal(hits.length,scene.children[0].count);
});
