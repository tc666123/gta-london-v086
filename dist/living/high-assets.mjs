import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
export async function upgradeCar(W,car){
 const gltf=await new GLTFLoader().loadAsync('./assets/models/CarConcept.glb');const model=gltf.scene;
 const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
 // The concept is posed with 30° of steering. An AABB of the rotated
 // import overestimates its tyre depth by 159 mm. Measure the actual tread.
 const tyres=['WheelFrontL','WheelFrontR','WheelRearL','WheelRearR'].map(n=>model.getObjectByName(n));
 for(const wheel of tyres.slice(0,2)){
  const axle=new THREE.Vector3(1,0,0).applyQuaternion(wheel.quaternion);
  wheel.quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(axle,new THREE.Vector3(1,0,0)));
 }
 model.updateMatrixWorld(true);
 const tread=new THREE.Box3();
 for(const wheel of tyres)tread.expandByObject(wheel,true);
 const scale=4.25/Math.max(size.x,size.z);
 model.scale.setScalar(scale);model.position.set(-center.x*scale,-tread.min.y*scale,-center.z*scale);
 car.mesh.userData.wheelRadius=.5*(tread.max.y-tread.min.y)*scale;
 const wrapper=new THREE.Group();wrapper.name='CC-BY CarConcept exterior';wrapper.add(model);wrapper.rotation.y=size.x>size.z?Math.PI/2:Math.PI;
 const old=car.mesh.children.filter(o=>!o.isLight&&o.type!=='Object3D');
 for(const o of old)o.visible=false;car.mesh.add(wrapper);car.mesh.userData.highAsset=wrapper;
 // Keep the original physical headlights and their targets active.
 for(const l of car.mesh.userData.headlights){l.visible=true;l.target.visible=true}
 const materials=new Map();
 model.traverse(o=>{if(o.isMesh){
  o.castShadow=o.receiveShadow=true;if(o.name.toLowerCase().includes('logo'))o.visible=false;
  const convert=m=>{if(materials.has(m.uuid))return materials.get(m.uuid);const isGlass=/glass|windshield|window/i.test(m.name);
   const painted=/^Paint /.test(m.name),Surface=painted?THREE.MeshPhysicalMaterial:THREE.MeshStandardMaterial;
   const n=new Surface({name:m.name,color:m.color,map:m.map,normalMap:m.normalMap,roughnessMap:m.roughnessMap,metalnessMap:m.metalnessMap,roughness:isGlass?.12:m.roughness,metalness:isGlass?0:m.metalness,transparent:isGlass,depthWrite:!isGlass,opacity:isGlass?.22:1,side:m.side,envMapIntensity:.8});
   if(painted){n.clearcoat=.82;n.clearcoatRoughness=.145;n.roughness=Math.min(.42,n.roughness);}
   materials.set(m.uuid,n);return n;};
  o.material=Array.isArray(o.material)?o.material.map(convert):convert(o.material);
 }});
 wrapper.updateWorldMatrix(true,true);
 const pivotFor=(object,base=false)=>{if(!object)return null;const box=new THREE.Box3().setFromObject(object),point=box.getCenter(new THREE.Vector3());if(base)point.y=box.min.y;
  const parent=object.parent,pivot=new THREE.Group();pivot.position.copy(parent.worldToLocal(point));parent.add(pivot);pivot.attach(object);return pivot;};
 // Keep the unsprung wheels in vehicle space. The imported model's
 // local X axis points to the left, while the car mesh uses +X to the right.
 const pivots=tyres.map(wheel=>{
  const steer=new THREE.Group(),roll=new THREE.Group();
  car.mesh.add(steer);steer.position.copy(car.mesh.worldToLocal(wheel.getWorldPosition(new THREE.Vector3())));
  steer.add(roll);roll.attach(wheel);
  for(const child of [...wheel.children])if(child.name.endsWith('BrakePad'))steer.attach(child);
  return {steer,roll};
 });
 car.mesh.userData.wheels=pivots.map(p=>p.roll);
 car.mesh.userData.highFront=pivots.slice(0,2).map(p=>p.steer);
 car.mesh.userData.highColumn=model.getObjectByName('InteriorSteeringCylinder');
 car.mesh.userData.highWiper=pivotFor(model.getObjectByName('BodyWindshieldWipers'),true);
 const luminous=name=>{const out=[],o=model.getObjectByName(name);o?.traverse(m=>{if(m.isMesh){m.material=m.material.clone();m.material.emissive.set(name.includes('Tail')?0xff1608:0xffedcc);out.push(m.material)}});return out;};
 const doors=[];model.traverse(o=>{if(/^(BodyDoorR|InteriorDoorR)/.test(o.name)&&!(/^(BodyDoorR|InteriorDoorR)/.test(o.parent?.name||'')))doors.push(o)});
 if(doors.length){const bounds=new THREE.Box3();for(const door of doors)bounds.union(new THREE.Box3().setFromObject(door));const front=new THREE.Box3().setFromObject(tyres[1]).getCenter(new THREE.Vector3()),rear=new THREE.Box3().setFromObject(tyres[3]).getCenter(new THREE.Vector3()),direction=front.sub(rear),hinge=bounds.getCenter(new THREE.Vector3());
  if(Math.abs(direction.x)>Math.abs(direction.z))hinge.x=direction.x>0?bounds.max.x:bounds.min.x;else hinge.z=direction.z>0?bounds.max.z:bounds.min.z;
  const parent=doors[0].parent,pivot=new THREE.Group();pivot.position.copy(parent.worldToLocal(hinge));parent.add(pivot);for(const door of doors)pivot.attach(door);const axis=new THREE.Vector3(0,1,0).applyQuaternion(parent.getWorldQuaternion(new THREE.Quaternion()).invert());
  const center=new THREE.Box3().setFromObject(doors[0]).getCenter(new THREE.Vector3()),carCenter=new THREE.Box3().setFromObject(model).getCenter(new THREE.Vector3());
  const outward=center.clone().sub(carCenter);outward.y=0;outward.normalize();
  const scores=[-1,1].map(sign=>{pivot.quaternion.setFromAxisAngle(axis,sign*.8);pivot.updateWorldMatrix(true,true);return new THREE.Box3().setFromObject(doors[0]).getCenter(new THREE.Vector3()).sub(center).dot(outward)});
  pivot.quaternion.identity();pivot.updateWorldMatrix(true,true);car.mesh.userData.highDoor={pivot,axis,openSign:scores[1]>scores[0]?1:-1,outwardScores:scores};
 }
 car.mesh.userData.highTail=luminous('BodyTaillights');car.mesh.userData.highHead=luminous('BodyHeadlights');
 W.living.assetStatus={car:'loaded',source:'Darmstadt Graphics Group / Eric Chadwick, CC BY 4.0',bounds:size.toArray()};
 return wrapper;
}
