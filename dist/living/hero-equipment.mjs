import * as T from 'three';
import {softParticleTexture} from './vfx-surfaces.mjs?v=0892';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Three batches per firearm: bevelled steel, grip, and machined edge details.
export function firearm(type,length){
 const group=new T.Group(),parts=[[],[],[]],matrix=new T.Matrix4(),q=new T.Quaternion(),p=new T.Vector3(),s=new T.Vector3(1,1,1);
 const add=(g,material,x,y,z,rx=0)=>{q.setFromAxisAngle(T.Object3D.DEFAULT_UP,0);if(rx)q.setFromAxisAngle(new T.Vector3(1,0,0),rx);p.set(x,y,z);matrix.compose(p,q,s);g.applyMatrix4(matrix);parts[material].push(g.index?g.toNonIndexed():g);};
 const box=(w,h,d,m,x,y,z,rx=0)=>add(new RoundedBoxGeometry(w,h,d,2,Math.min(w,h,d)*.14),m,x,y,z,rx);
 const barrel=(r,len,x,y,z)=>add(new T.CylinderGeometry(r,r,len,12),0,x,y,z);
 box(.042,length*.76,.052,0,0,-length*.4,.035);
 box(.034,.082,.062,1,0,.022,-.007,.26);
 barrel(.009,length*.65,0,-length*.60,.05);
 barrel(.012,.017,0,-length*.93,.05);
 box(.005,.009,.013,2,0,-length*.75,.069);
 box(.034,.007,.010,2,0,-.012,.067);
 for(let i=0;i<5;i++)box(.044,.003,.040,2,0,-.025-i*.007,.035);
 if(type!=='pistol'){
  box(.042,length*.35,.064,1,0,-length*.62,.031);
  box(.032,.095,.055,0,0,.018,.002,-.28);
  box(.025,.11,.030,0,0,.115,.030);
  box(.042,.023,.082,1,0,.17,.027);
  box(.026,length*.52,.010,2,0,-length*.37,.069);
 }
 const materials=[new T.MeshStandardMaterial({color:0x30363b,metalness:.85,roughness:.32}),new T.MeshStandardMaterial({color:0x242424,metalness:.03,roughness:.87}),new T.MeshStandardMaterial({color:0x727475,metalness:.88,roughness:.35})];
 parts.forEach((geometries,i)=>{const merged=mergeGeometries(geometries);for(const g of geometries)g.dispose();const mesh=new T.Mesh(merged,materials[i]);mesh.castShadow=true;group.add(mesh)});
 const flare=new T.Group();flare.name='Muzzle flash '+type;flare.position.set(0,-length*.95,.05);flare.visible=false;group.add(flare);
 const flashMaterial=new T.MeshBasicMaterial({map:softParticleTexture(),color:0xffe5bb,side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending});
 for(let i=0;i<3;i++){const shard=new T.Mesh(new T.PlaneGeometry(1,2),flashMaterial);shard.rotation.y=i*Math.PI/3;shard.rotation.z=(i-1)*.3;shard.position.y=-.15;shard.scale.set(.55,1.45,.25);flare.add(shard)}
 return {group,flare};
}
