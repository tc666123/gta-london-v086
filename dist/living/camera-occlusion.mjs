import * as T from '../vendor/three/build/three.module.js';
import {MeshBVH,acceleratedRaycast} from '../vendor/mesh-bvh/index.module.js';
const cached=new WeakMap();
// Bone-local camera obstruction proxies only. Render geometry,
// UVs, weights and animation are untouched. Avoid skinning 580k faces per ray.
export function prepareSkinnedOcclusion(mesh){
 if(cached.has(mesh))return cached.get(mesh);
 const g=mesh.geometry,p=g.attributes.position,indices=g.attributes.skinIndex,weights=g.attributes.skinWeight,s=mesh.skeleton;
 if(!p||!indices||!weights||!s)return [];
 const boxes=s.bones.map(()=>new T.Box3()),v=new T.Vector3(),bound=new T.Vector3(),get=(a,i,j)=>a.array[i*a.itemSize+j];
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i).applyMatrix4(mesh.bindMatrix);
  // Include every meaningful influence, rather than only the dominant bone.
  for(let j=0;j<4;j++){if(get(weights,i,j)<.04)continue;const bone=get(indices,i,j);bound.copy(v).applyMatrix4(s.boneInverses[bone]);boxes[bone].expandByPoint(bound);}
 }
 const volumes=boxes.map((box,i)=>({box,bone:s.bones[i],world:new T.Box3()})).filter(o=>!o.box.isEmpty());for(const o of volumes)o.box.expandByScalar(.055);
 cached.set(mesh,volumes);return volumes;
}
export function skinnedOcclusionBoxes(mesh){
 return prepareSkinnedOcclusion(mesh).map(o=>o.world.copy(o.box).applyMatrix4(o.bone.matrixWorld));
}
export function prepareActorOcclusion(root){root?.traverse(o=>{if(o.isSkinnedMesh)prepareSkinnedOcclusion(o);});}
export function accelerateCameraMesh(mesh){
 if(mesh.isSkinnedMesh||mesh.isInstancedMesh||mesh.geometry.morphAttributes.position?.length)return;
 const g=mesh.geometry;if((g.index?.count||g.attributes.position.count)<6000)return;
 const built=!g.boundsTree;if(built)g.boundsTree=new MeshBVH(g,{indirect:true,maxLeafTris:12});
 // Only the selected mesh is extended; no global Three.js prototype change.
 mesh.raycast=acceleratedRaycast;
 return built;
}
export async function prepareSceneOcclusion(scene){
 const meshes=[];scene.traverse(o=>{if(o.isMesh&&!o.isSkinnedMesh)meshes.push(o);});
 for(const mesh of meshes)if(accelerateCameraMesh(mesh))await new Promise(resolve=>setTimeout(resolve,0));
}
