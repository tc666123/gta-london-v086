import * as THREE from 'three';
export class GameEffects{
 constructor(W,bridge){this.W=W;this.bridge=bridge;this.lines=[];this.grenades=[];this.drops=[];
  this.sparkPositions=new Float32Array(72*3);this.sparkVelocities=new Float32Array(72*3);this.sparkLife=new Float32Array(72);this.sparkCursor=0;
  const sparks=new THREE.BufferGeometry();sparks.setAttribute('position',new THREE.BufferAttribute(this.sparkPositions,3));
  this.sparks=new THREE.Points(sparks,new THREE.PointsMaterial({color:0xffdb9c,size:.055,transparent:true,opacity:.9,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));
  this.sparks.name='Impact sparks';this.sparks.frustumCulled=false;this.sparks.visible=false;W.scene.add(this.sparks);
  const lineMat=new THREE.LineBasicMaterial({color:0xffd29a,transparent:true,opacity:.8});
  for(let i=0;i<8;i++){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(6),3));const mesh=new THREE.Line(g,lineMat);mesh.visible=false;mesh.frustumCulled=false;W.scene.add(mesh);this.lines.push({mesh,left:0})}
  const geo=new THREE.SphereGeometry(.085,12,8),mat=new THREE.MeshStandardMaterial({color:0x596148,roughness:.72,metalness:.35}),ringGeo=new THREE.RingGeometry(.94,1,40).rotateX(-Math.PI/2);
  for(let i=0;i<4;i++){const mesh=new THREE.Mesh(geo,mat),ring=new THREE.Mesh(ringGeo,new THREE.MeshBasicMaterial({color:0xe5b96e,transparent:true,opacity:.5,side:THREE.DoubleSide}));mesh.visible=ring.visible=false;mesh.castShadow=true;W.scene.add(mesh,ring);this.grenades.push({mesh,ring,velocity:new THREE.Vector3(),fuse:0,flash:0})}
  const purseGeo=new THREE.BoxGeometry(.21,.065,.14),purseMat=new THREE.MeshStandardMaterial({color:0x5a4230,roughness:.83});for(let i=0;i<12;i++){const mesh=new THREE.Mesh(purseGeo,purseMat);mesh.visible=false;mesh.castShadow=true;W.scene.add(mesh);this.drops.push({mesh,amount:0,left:0})}
 }
 drop(position,amount){if(amount<=0)return;const d=this.drops.find(d=>d.left<=0)||this.drops[0];d.mesh.position.set(position.x,this.bridge.ground(position.x,position.z)+.06,position.z);d.mesh.visible=true;d.amount=amount;d.left=90}
 trace(from,to){const l=this.lines.find(l=>l.left<=0)||this.lines[0],a=l.mesh.geometry.attributes.position;a.setXYZ(0,from.x,from.y,from.z);a.setXYZ(1,to.x,to.y,to.z);a.needsUpdate=true;l.left=.07;l.mesh.visible=true}
 impact(at,material='stone'){const force=material==='person'?.2:material==='metal'?1.4:.65;for(let n=0;n<9;n++){const i=this.sparkCursor++%72,j=i*3,a=n*2.39996;at.toArray(this.sparkPositions,j);this.sparkVelocities[j]=Math.cos(a)*(1+n*.12)*force;this.sparkVelocities[j+1]=(.8+(n%3)*.6)*force;this.sparkVelocities[j+2]=Math.sin(a)*(1+n*.12)*force;this.sparkLife[i]=.16+n*.012;}}
 eject(at,dir){if(!this.casings){const geo=new THREE.CylinderGeometry(.006,.006,.022,6).rotateZ(Math.PI/2),mat=new THREE.MeshStandardMaterial({color:0xa8873e,metalness:.85,roughness:.3});this.casings=Array.from({length:20},()=>{const mesh=new THREE.Mesh(geo,mat);mesh.visible=false;this.W.scene.add(mesh);return {mesh,left:0,v:new THREE.Vector3()}})}const c=this.casings.find(c=>c.left<=0)||this.casings[0];c.mesh.position.copy(at);c.v.set(-dir.z*1.4,.8,dir.x*1.4);c.left=1.25;c.mesh.visible=true;}
 throw(from,dir){const g=this.grenades.find(g=>g.fuse<=0&&g.flash<=0);if(!g)return false;g.mesh.position.copy(from);g.velocity.copy(dir).multiplyScalar(12);g.velocity.y+=5;g.fuse=3;g.mesh.visible=true;return true}
 update(dt){for(const l of this.lines){l.left-=dt;l.mesh.visible=l.left>0}
  for(const c of this.casings||[]){if(c.left<=0)continue;c.left-=dt;c.v.y-=9.8*dt;c.mesh.position.addScaledVector(c.v,dt);const floor=this.bridge.ground(c.mesh.position.x,c.mesh.position.z)+.012;if(c.mesh.position.y<floor){c.mesh.position.y=floor;c.v.multiplyScalar(.2);c.v.y=Math.abs(c.v.y)*.25;}c.mesh.rotation.x+=dt*13;c.mesh.rotation.z+=dt*8;c.mesh.visible=c.left>0;}
  let active=false;
  for(let i=0;i<72;i++){const j=i*3;if(this.sparkLife[i]>0){this.sparkLife[i]-=dt;active=true;this.sparkVelocities[j+1]-=9.8*dt;for(let a=0;a<3;a++)this.sparkPositions[j+a]+=this.sparkVelocities[j+a]*dt;}else this.sparkPositions[j+1]=-1000;}
  this.sparks.visible=active;this.sparks.geometry.attributes.position.needsUpdate=true;
  const actor=this.bridge.walker?.();for(const d of this.drops){if(d.left<=0)continue;d.left-=dt;if(actor&&Math.hypot(actor.x-d.mesh.position.x,actor.z-d.mesh.position.z)<1.1){this.bridge.collect?.(d.amount);d.left=0}d.mesh.visible=d.left>0;}
  for(const g of this.grenades){if(g.fuse>0){g.fuse-=dt;const p=g.mesh.position,ox=p.x,oz=p.z;g.velocity.y-=9.8*dt;p.addScaledVector(g.velocity,dt);const step=Math.hypot(p.x-ox,p.z-oz);if(this.W.raycast(ox,oz,p.x,p.z)<step){p.x=ox;p.z=oz;g.velocity.x*=-.45;g.velocity.z*=-.45}const ground=this.bridge.ground(p.x,p.z)+.1;if(p.y<ground){p.y=ground;g.velocity.y=Math.abs(g.velocity.y)*.4;g.velocity.x*=.7;g.velocity.z*=.7}g.mesh.rotation.x+=dt*4;
    g.ring.visible=g.fuse<.7;g.ring.position.set(p.x,ground-.07,p.z);g.ring.scale.setScalar(7);if(g.fuse<=0){g.mesh.visible=false;g.flash=.5;this.bridge.blast(p,7,85);}}
   if(g.flash>0){g.flash-=dt;g.ring.visible=true;g.ring.material.opacity=Math.max(0,g.flash);g.ring.scale.setScalar(7*(1-g.flash))}else if(g.fuse<=0)g.ring.visible=false;
  }
 }
}
