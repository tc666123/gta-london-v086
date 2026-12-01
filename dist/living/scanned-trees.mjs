import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
// The scanned crown retains branches and separate alpha-tested leaf cards.
// Distance changes geometry detail, never the material or lighting model.
export async function loadScannedTrees(){
 const loader=new GLTFLoader();return Promise.all(['runtime','mid','far'].map(async name=>{
  const {scene}=await loader.loadAsync('./assets/models/tree_small_02/'+name+'.gltf');scene.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(scene),scale=7.5/(box.max.y-box.min.y),center=box.getCenter(new THREE.Vector3());
  const normalize=new THREE.Matrix4().makeScale(scale,scale,scale).multiply(new THREE.Matrix4().makeTranslation(-center.x,-box.min.y,-center.z));
  const parts=[];scene.traverse(o=>{if(!o.isMesh)return;const geometry=o.geometry.clone();
   // gltfpack quantizes attributes. Baking a world matrix into an integer
   // attribute would truncate transformed positions and corrupt the crown.
   for(const name of ['position','normal','tangent']){const a=geometry.getAttribute(name);if(!a)continue;const f=new Float32Array(a.count*a.itemSize);for(let i=0;i<a.count;i++)for(let j=0;j<a.itemSize;j++)f[i*a.itemSize+j]=a[['getX','getY','getZ','getW'][j]](i);geometry.setAttribute(name,new THREE.BufferAttribute(f,a.itemSize));}
   geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(normalize,o.matrixWorld));geometry.computeBoundingSphere();const material=o.material.clone();material.envMapIntensity=.45;material.alphaToCoverage=true;material.roughness=Math.max(.55,material.roughness);parts.push({geometry,material})});return parts;
 }));
}
export class ScannedTrees{
 constructor(scene,lods,positions){this.frustum=new THREE.Frustum();this.shadow=new THREE.Frustum();this.clip=new THREE.Matrix4();this.bound=new THREE.Sphere();this.positions=positions;this.timer=1;this.matrix=new THREE.Matrix4();this.q=new THREE.Quaternion();this.p=new THREE.Vector3();this.scale=new THREE.Vector3();this.axis=new THREE.Vector3(0,1,0);
  this.lods=lods.map((parts,i)=>parts.map(({geometry,material})=>{const m=new THREE.InstancedMesh(geometry,material,positions.length);m.name='Poly Haven scanned tree / LOD '+i;m.count=0;m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(m);return m}));
 }
 update(dt,camera,shadowCamera=null){this.timer+=dt;if(!shadowCamera&&this.timer<.35)return;this.timer=0;
  if(shadowCamera){camera.updateMatrixWorld();this.frustum.setFromProjectionMatrix(this.clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));this.shadow.setFromProjectionMatrix(this.clip.multiplyMatrices(shadowCamera.projectionMatrix,shadowCamera.matrixWorldInverse));}const counts=[0,0,0];
  for(const [x,z] of this.positions){const d=Math.hypot(x-camera.position.x,z-camera.position.z);if(d>500)continue;
   if(shadowCamera){this.bound.center.set(x,4,z);this.bound.radius=8;if(!this.frustum.intersectsSphere(this.bound)&&!this.shadow.intersectsSphere(this.bound))continue}
   const lod=d<85?0:d<210?1:2,n=counts[lod]++,seed=Math.abs(Math.sin(x*3.17+z*1.71));this.p.set(x,0,z);this.scale.setScalar(.85+seed*.3);this.q.setFromAxisAngle(this.axis,seed*6.28);this.matrix.compose(this.p,this.q,this.scale);for(const m of this.lods[lod])m.setMatrixAt(n,this.matrix)}
  this.lods.forEach((parts,i)=>{for(const m of parts){m.count=counts[i];m.instanceMatrix.needsUpdate=true}});this.visibleCounts=counts;
 }
}
