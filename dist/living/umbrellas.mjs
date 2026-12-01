import * as THREE from 'three';
export class Umbrellas{
  constructor(W){
    this.W=W;this.timer=0;this.matrix=new THREE.Matrix4();
    this.canopy=new THREE.InstancedMesh(new THREE.SphereGeometry(.5,12,6,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0x334956,roughness:.72,side:THREE.DoubleSide}),80);
    this.poles=new THREE.InstancedMesh(new THREE.CylinderGeometry(.008,.008,.75,5),new THREE.MeshStandardMaterial({color:0x737c7d,metalness:.7,roughness:.3}),80);
    this.canopy.frustumCulled=this.poles.frustumCulled=false;this.canopy.count=this.poles.count=0;W.scene.add(this.canopy,this.poles);
  }
  update(dt,state,photo){
    if(photo)return;this.timer+=dt;if(this.timer<.15)return;this.timer=0;
    this.canopy.visible=this.poles.visible=state.rain>.18;
    if(!this.canopy.visible)return;const cam=this.W.camera.position;
    const peds=this.W.pedestrians().filter((p,i)=>i%3===0&&Number.isFinite(p.x)&&Math.hypot(p.x-cam.x,p.z-cam.z)<110).slice(0,80);
    peds.forEach((p,i)=>{const h=p.style==='child'?1.7:2.1;this.matrix.makeTranslation(p.x+.12,h,p.z);this.canopy.setMatrixAt(i,this.matrix);this.matrix.makeTranslation(p.x+.12,h-.35,p.z);this.poles.setMatrixAt(i,this.matrix)});
    this.canopy.count=this.poles.count=peds.length;this.canopy.instanceMatrix.needsUpdate=this.poles.instanceMatrix.needsUpdate=true;
  }
}
