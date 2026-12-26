import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const loader=new GLTFLoader();
const geometry=name=>loader.loadAsync('./assets/westminster/'+name+'.glb').then(g=>g.scene);
const point=(x,z,yaw)=>new T.Matrix4().makeRotationY(yaw).setPosition(x,0,z);

export async function installWestminster(scene,buildings,names,pbr){
 const tower=scene.getObjectByName('Elizabeth Tower');
 const palace=buildings.find(b=>names[b.n]==='Palace of Westminster');
 const bayMatrices=[];
 if(palace){
  // Sample the easternmost intersection of each scan line with the actual river front.
  const east=z=>{let x=-Infinity;for(let i=0;i<palace.ring.length;i++){
   const a=palace.ring[i],b=palace.ring[(i+1)%palace.ring.length];
   if((a[1]>z)!==(b[1]>z))x=Math.max(x,a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]));
  }return x};
  for(let z=1264;z<1455;z+=5){const x=east(z);if(Number.isFinite(x))bayMatrices.push(point(x+.20,z,1.444))}
 }
 const west=-1.66;
 const groups=[
  ['clock',tower,Array.from({length:4},(_,i)=>point(0,0,i*Math.PI/2))],
  ['riverBay',scene,bayMatrices],
  ['abbeyTower',scene,[point(-865.05,1328.43,west),point(-866.86,1348.56,west)]],
  ['abbeyWindow',scene,[point(-868.63,1338.34,west)]]
 ];
 await Promise.all(groups.map(async([name,parent,matrices])=>{
  if(!parent||!matrices.length)return;
  const levels=await Promise.all([2,1,0].map(level=>geometry(name+'-'+level)));
  const lod=new T.LOD();lod.name='Westminster / '+name;
  const center=new T.Vector3().setFromMatrixPosition(matrices[Math.floor(matrices.length/2)]);
  lod.position.copy(center);const shift=new T.Matrix4().makeTranslation(-center.x,-center.y,-center.z);
  levels.forEach((asset,i)=>{const level=new T.Group();
   asset.traverse(o=>{if(!o.isMesh)return;
    if(o.material.name==='Dressed ashlar'){Object.assign(o.material,{map:pbr.stone.diff,normalMap:pbr.stone.normal,roughnessMap:pbr.stone.rough});o.material.normalScale.setScalar(.26)}
    const batch=new T.InstancedMesh(o.geometry,o.material,matrices.length);
    matrices.forEach((matrix,j)=>batch.setMatrixAt(j,shift.clone().multiply(matrix)));
    batch.castShadow=i===0;batch.receiveShadow=true;batch.computeBoundingSphere();level.add(batch)});
   lod.addLevel(level,[0,150,460][i])});parent.add(lod);
 }));
}

import {wheelSource} from './city-light.mjs?v=0953';
export async function buildObservationWheel(scene,project){
 const [support,rim,pod]=await Promise.all(['structure-2','rim-2','pod-2'].map(geometry));
 const group=new T.Group();group.name='London Eye';const [x,z]=project(51.50330,-.11952);group.position.set(x,0,z);group.rotation.y=1.32;scene.add(group);group.add(support);
 const wheel=rim;wheel.name='Wheel rim and hub';wheel.position.y=70.4;group.add(wheel);
 const caps=Array.from({length:32},(_,i)=>{const a=i*Math.PI/16;const pivot=new T.Object3D();pivot.position.set(62.35*Math.cos(a),62.35*Math.sin(a),0);wheel.add(pivot);return pivot});
 const parts=[];let capMat;
 pod.traverse(o=>{if(!o.isMesh)return;const batch=new T.InstancedMesh(o.geometry,o.material,32);batch.castShadow=batch.receiveShadow=true;
  if(o.material.name==='Capsule glazing'){capMat=o.material;capMat.emissive.set(0xb49d7e)}parts.push(batch);group.add(batch);
  // The complete swept capsule volume, valid at every wheel angle, in group space.
  o.geometry.computeBoundingSphere();
  const b=o.geometry.boundingSphere;
  batch.boundingSphere=new T.Sphere(wheel.position.clone(),62.35+b.center.length()+b.radius);});
 support.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});
 // Illuminate the original steel mesh, including the spokes. No overlay ring.
 const steel=new Set(),legs=new Set();
 for(const [part,list] of [[rim,steel],[support,legs]])part.traverse(o=>{
  if(o.isMesh&&o.material.name==='Painted structural steel')list.add(o.material);
 });
 function light(level,night){
  const power=level*level;
  capMat.emissiveIntensity=.84*power;
  for(const m of steel){
   m.emissive.setRGB(1.,.468,.226).lerp(evening,night);
   m.emissiveIntensity=2.65*power;
  }
  if(steel.size)wheelSource(group,steel.values().next().value.emissive,power);
  for(const m of legs){m.emissive.setRGB(.58,.64,1.);m.emissiveIntensity=.38*power;}
 }
 const evening=new T.Color().setRGB(.58,.322,1.);
 const matrix=new T.Matrix4(),position=new T.Vector3();
 function turn(dt){wheel.rotation.z+=dt*(2*Math.PI/1800);
  for(let i=0;i<32;i++){position.copy(caps[i].position).applyAxisAngle(wheel.rotationAxis,wheel.rotation.z).add(wheel.position);
   matrix.makeTranslation(position.x,position.y,position.z);for(const part of parts)part.setMatrixAt(i,matrix)}
  for(const part of parts)part.instanceMatrix.needsUpdate=true;
 }
 wheel.rotationAxis=new T.Vector3(0,0,1);turn(0);return {wheel,caps,capMat,turn,light};
}