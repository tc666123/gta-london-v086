import * as THREE from 'three';
// Large merged city meshes share their original vertex buffers. Only indices
// are partitioned, so close surfaces retain their exact vertices and materials.
export function partitionMergedCity(scene,cell=400){
 const sources=scene.children.filter(o=>o.isMesh&&!o.isInstancedMesh&&!Array.isArray(o.material)&&!o.geometry.morphAttributes.position?.length&&(o.geometry.index?.count??o.geometry.attributes.position.count)>600000);
 let pieces=0;
 for(const source of sources){
  const original=source.geometry,p=original.attributes.position,index=original.index,buckets=new Map(),count=index?.count??p.count;
  for(let i=0;i<count;i+=3){
   const ids=[0,1,2].map(k=>index?index.getX(i+k):i+k),x=ids.reduce((n,id)=>n+p.getX(id),0)/3,z=ids.reduce((n,id)=>n+p.getZ(id),0)/3,key=Math.floor(x/cell)+','+Math.floor(z/cell);
   if(!buckets.has(key))buckets.set(key,{ids:[],bounds:new THREE.Box3()});const bucket=buckets.get(key);
   for(const id of ids){bucket.ids.push(id);bucket.bounds.expandByPoint(new THREE.Vector3(p.getX(id),p.getY(id),p.getZ(id)));}
  }
  if(buckets.size<2)continue;
  for(const bucket of buckets.values()){
   const geometry=new THREE.BufferGeometry();for(const [name,attribute] of Object.entries(original.attributes))geometry.setAttribute(name,attribute);
   geometry.setIndex(bucket.ids);geometry.boundingBox=bucket.bounds;geometry.boundingSphere=bucket.bounds.getBoundingSphere(new THREE.Sphere());
   const mesh=new THREE.Mesh(geometry,source.material);mesh.name='City spatial section';mesh.position.copy(source.position);mesh.quaternion.copy(source.quaternion);mesh.scale.copy(source.scale);mesh.castShadow=source.castShadow;mesh.receiveShadow=source.receiveShadow;mesh.customDepthMaterial=source.customDepthMaterial;source.parent.add(mesh);pieces++;
  }source.removeFromParent();
 }
 return {sources:sources.length,pieces};
}
// Static instances are spatially partitioned once, retaining the original
// geometry/materials. Dynamic crowds/traffic and gameplay objects are excluded.
export function clusterStaticMeshes(scene,cell=100){
 const sources=[];scene.traverse(o=>{if(o.isInstancedMesh&&o.count>500&&o.instanceMatrix.usage===THREE.StaticDrawUsage&&!o.geometry.attributes.walk)sources.push(o)});
 const clusters=[],matrix=new THREE.Matrix4(),color=new THREE.Color();
 for(const source of sources){const buckets=new Map();for(let i=0;i<source.count;i++){source.getMatrixAt(i,matrix);const p=new THREE.Vector3().setFromMatrixPosition(matrix),key=Math.floor(p.x/cell)+':'+Math.floor(p.z/cell);if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(i)}
  if(buckets.size<2)continue;
  for(const ids of buckets.values()){
   const mesh=new THREE.InstancedMesh(source.geometry,source.material,ids.length);mesh.name=source.name+' / spatial cluster';mesh.castShadow=source.castShadow;mesh.receiveShadow=source.receiveShadow;mesh.customDepthMaterial=source.customDepthMaterial;mesh.renderOrder=source.renderOrder;mesh.matrix.copy(source.matrix);mesh.matrixAutoUpdate=false;
   ids.forEach((id,i)=>{source.getMatrixAt(id,matrix);mesh.setMatrixAt(i,matrix);if(source.instanceColor){source.getColorAt(id,color);mesh.setColorAt(i,color)}});mesh.computeBoundingSphere();source.parent.add(mesh);clusters.push({mesh,cast:source.castShadow});
  }
  source.parent.remove(source);source.dispose();
 }
 let age=1;
 return {count:clusters.length,update(dt,camera,quality='mid'){
  age+=dt;if(age<.35)return;age=0;const range=Math.max({low:600,mid:1100,high:2400,ultra:3000}[quality]||1100,camera.position.y*2.5);
  for(const c of clusters){const s=c.mesh.boundingSphere,d=camera.position.distanceTo(s.center)-s.radius;c.mesh.visible=d<range;c.mesh.castShadow=c.cast&&d<200;}
 }};
}
