import * as THREE from 'three';
// Compact static instance buffers without splitting batches or reducing detail.
// Instances remain if visible to either the main camera OR the shadow camera.
export class StaticVisibility{
 constructor(scene,camera,light){this.scene=scene;this.camera=camera;this.light=light;this.enabled=false;this.age=1;this.lastPosition=new THREE.Vector3(1e8,1e8,1e8);this.lastRotation=new THREE.Quaternion();this.lastProjection=new Float64Array(16);this.lastShadowWorld=new Float64Array(16);this.lastShadowProjection=new Float64Array(16);this.frustum=new THREE.Frustum();this.shadowFrustum=new THREE.Frustum();this.projection=new THREE.Matrix4();this.sphere=new THREE.Sphere();this.center=new THREE.Vector3();this.entries=[];const matrix=new THREE.Matrix4(),world=new THREE.Matrix4();
  scene.updateMatrixWorld(true);scene.traverse(mesh=>{if(!mesh.isInstancedMesh||mesh.count<128||mesh.instanceMatrix.usage!==THREE.StaticDrawUsage||mesh.geometry.attributes.walk)return;mesh.geometry.computeBoundingSphere();const sphere=mesh.geometry.boundingSphere,centres=new Float32Array(mesh.count*4),matrices=new Float32Array(mesh.instanceMatrix.array),colors=mesh.instanceColor?new Float32Array(mesh.instanceColor.array):null;
   for(let i=0;i<mesh.count;i++){matrix.fromArray(matrices,i*16);world.multiplyMatrices(mesh.matrixWorld,matrix);const s=sphere.clone().applyMatrix4(world);centres.set([s.center.x,s.center.y,s.center.z,s.radius+3],i*4)}this.entries.push({mesh,count:mesh.count,matrices,colors,centres,selection:new Uint32Array(mesh.count),visibleCount:-1,culled:mesh.frustumCulled});
  });
 }
 setEnabled(enabled){if(this.enabled===!!enabled)return;this.enabled=!!enabled;this.age=1;if(!enabled)for(const e of this.entries){e.visibleCount=-1;e.mesh.count=e.count;e.mesh.instanceMatrix.array.set(e.matrices);e.mesh.instanceMatrix.needsUpdate=true;if(e.colors){e.mesh.instanceColor.array.set(e.colors);e.mesh.instanceColor.needsUpdate=true}e.mesh.frustumCulled=e.culled}}
 update(dt,camera=this.camera){if(!this.enabled)return;this.camera=camera;this.age+=dt;const shadowCamera=this.light.shadow.camera;let revised=false;for(let i=0;i<16;i++)if(this.lastProjection[i]!==camera.projectionMatrix.elements[i]||this.lastShadowWorld[i]!==shadowCamera.matrixWorld.elements[i]||this.lastShadowProjection[i]!==shadowCamera.projectionMatrix.elements[i]){revised=true;break;}const moving=camera.position.distanceToSquared(this.lastPosition)>.0025||Math.abs(camera.quaternion.dot(this.lastRotation))<.99999;if(this.age<.25&&!moving&&!revised)return;this.age=0;this.lastProjection.set(camera.projectionMatrix.elements);this.lastShadowWorld.set(shadowCamera.matrixWorld.elements);this.lastShadowProjection.set(shadowCamera.projectionMatrix.elements);this.lastPosition.copy(camera.position);this.lastRotation.copy(camera.quaternion);this.camera.updateMatrixWorld();this.frustum.setFromProjectionMatrix(this.projection.multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse));const shadow=this.light.shadow.camera;shadow.updateMatrixWorld();this.shadowFrustum.setFromProjectionMatrix(this.projection.multiplyMatrices(shadow.projectionMatrix,shadow.matrixWorldInverse));
  let drawn=0,total=0;
  for(const e of this.entries){const {mesh,matrices,colors,centres,selection}=e;let n=0,changed=false;
   for(let i=0;i<e.count;i++){this.sphere.center.fromArray(centres,i*4);this.sphere.radius=centres[i*4+3];if(!this.frustum.intersectsSphere(this.sphere)&&!(mesh.castShadow&&this.shadowFrustum.intersectsSphere(this.sphere)))continue;if(selection[n]!==i)changed=true;selection[n++]=i;}
   if(changed||n!==e.visibleCount){for(let k=0;k<n;k++){const i=selection[k];for(let j=0;j<16;j++)mesh.instanceMatrix.array[k*16+j]=matrices[i*16+j];if(colors)for(let j=0;j<3;j++)mesh.instanceColor.array[k*3+j]=colors[i*3+j];}
    mesh.count=n;mesh.instanceMatrix.needsUpdate=true;if(colors)mesh.instanceColor.needsUpdate=true;e.visibleCount=n;
   }
   mesh.frustumCulled=false;drawn+=n;total+=e.count;
  }this.stats={drawn,total,batches:this.entries.length};
 }
}
