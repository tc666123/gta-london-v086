import * as T from 'three';
import {skinnedOcclusionBoxes,accelerateCameraMesh} from './camera-occlusion.mjs?v=0931';

const UP=new T.Vector3(0,1,0);
const ignored=/halo|portal|ribbon|spark|particle|vfx|daylight|window view|exterior daylight|glaz|glass|covenant mark/i;
const cubic=t=>1-(1-t)**3;
function present(object,scene){
 if(!object?.isObject3D)return false;let found=false;for(let p=object;p;p=p.parent){if(p.visible===false)return false;if(p===scene)found=true;}return found;
}
function inTree(object,root){for(let p=object;p;p=p.parent)if(p===root)return true;return false;}

// Camera ownership exists only while an explicitly opened story conversation
// is active. There is no renderer, control mutation, or per-frame city raycast.
export class CampaignCamera{
 constructor(W,{resolveActor=()=>null,onFrame=()=>{}}={}){
  this.W=W;this.resolveActor=resolveActor;this.onFrame=onFrame;this.active=false;this.speaker=null;this.shot=null;this.raf=null;this.serial=0;this.lastTime=0;
  this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;this.ray=new T.Raycaster();this.ray.firstHitOnly=true;this.ray.near=.025;this.direction=new T.Vector3();this.result=[];this.scratch=new T.Vector3();this.matrix=new T.Matrix4();this.probe=W.camera.clone(false);this.diagnostics={reason:'idle',focuses:0};
 }
 get scene(){return this.W.living?.interiors?.active?.scene||this.W.scene;}
 start(){
  if(this.active)return this;const c=this.W.camera;this.saved={position:c.position.clone(),quaternion:c.quaternion.clone(),up:c.up.clone(),fov:c.fov,zoom:c.zoom};this.active=true;this.speaker=null;this.shot=null;this.lastTime=0;const serial=++this.serial;
  const frame=time=>{if(!this.active||serial!==this.serial)return;const dt=this.lastTime?Math.min(.06,Math.max(0,(time-this.lastTime)/1000)):0;this.lastTime=time;this.onFrame({dt,speaker:this.speaker});if(!this.active||serial!==this.serial)return;
   const shot=this.shot;if(shot){shot.age=Math.max(0,(time-shot.started)/1000);const t=this.reduced||shot.cut?1:cubic(Math.min(1,shot.age/shot.duration)),camera=this.W.camera;camera.position.lerpVectors(shot.fromPosition,shot.position,t);camera.quaternion.slerpQuaternions(shot.fromQuaternion,shot.quaternion,t);const fov=T.MathUtils.lerp(shot.fromFov,shot.fov,t);if(Math.abs(camera.fov-fov)>.0001){camera.fov=fov;camera.updateProjectionMatrix();}camera.updateMatrixWorld();}
   this.raf=requestAnimationFrame(frame);
  };this.raf=requestAnimationFrame(frame);return this;
 }
 actor(id){const value=this.resolveActor(String(id||'').toLowerCase());return value?.root?.isObject3D?value.root:value;}
 nearbyOccluders(scene,actor,aim,reach=8){
  const objects=[];scene.updateMatrixWorld(true);scene.traverse(o=>{
   if(!o.isMesh||!o.geometry||inTree(o,actor)||!present(o,scene))return;
   const materials=Array.isArray(o.material)?o.material:[o.material];if(materials.every(m=>!m||m.visible===false||m.transparent||m.opacity<.7||ignored.test(m.name)))return;
   if(ignored.test(o.name))return;if(o.isSkinnedMesh){for(const box of skinnedOcclusionBoxes(o))if(box.distanceToPoint(aim)<=reach)objects.push(box.clone());return;}let box;
   if(o.isInstancedMesh&&o.computeBoundingBox){if(!o.boundingBox)o.computeBoundingBox();box=o.boundingBox?.clone();}
   else{if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();box=o.geometry.boundingBox?.clone();}
   if(!box)return;box.applyMatrix4(o.matrixWorld);if(box.distanceToPoint(aim)>reach)return;accelerateCameraMesh(o);objects.push(o);
  });return objects;
 }
 clear(from,to,objects){
  const distance=from.distanceTo(to);if(distance<.07)return true;this.direction.subVectors(to,from).normalize();this.ray.set(from,this.direction);this.ray.far=Math.max(.026,distance-.065);this.result.length=0;for(const object of objects){if(object.isBox3){const hit=this.ray.ray.intersectBox(object,this.scratch);if(hit&&hit.distanceTo(from)<this.ray.far)return false;}else{this.ray.intersectObject(object,false,this.result);if(this.result.length)return false;}}return true;
 }
 framed(position,aim,head,top,fov){
  const c=this.probe;c.position.copy(position);c.up.copy(UP);c.lookAt(aim);c.fov=fov;c.zoom=1;c.aspect=this.W.camera.aspect;c.updateProjectionMatrix();c.updateMatrixWorld(true);
  const h=head.clone().project(c),t=top.clone().project(c);return h.z>-1&&h.z<1&&Math.abs(h.x)<.79&&h.y>-.45&&h.y<.82&&t.y<.95;
 }
 avatar(){
  const avatar=this.W.living?.avatar?.root;return present(avatar,this.scene)?avatar:null;
 }
 focus(speaker,kind='close'){
  if(!this.active)this.start();const scene=this.scene,actor=this.actor(speaker);this.diagnostics.focuses++;
  if(!present(actor,scene)){this.shot=null;this.speaker=null;this.diagnostics={...this.diagnostics,reason:'missing-speaker',speaker,requestedKind:kind};return false;}
  actor.updateWorldMatrix(true,true);const origin=actor.getWorldPosition(new T.Vector3()),height=T.MathUtils.clamp(Number(actor.userData?.storyHeight)||1.7,1.3,2.4),head=origin.clone().addScaledVector(UP,height*.89),headTop=origin.clone().addScaledVector(UP,height*1.05),camera=this.W.camera;
  let aim=origin.clone().addScaledVector(UP,height*.75),distance=kind==='reaction'?2.75:2.35,fov=kind==='reaction'?47:44,actualKind=kind;
  const axis=camera.position.clone().sub(origin);axis.y=0;if(axis.lengthSq()<.01)axis.set(0,0,1);axis.normalize();
  let group=null;if(kind==='establishing'){
   const actors=['nora','mara','sam'].map(id=>this.actor(id)).filter(o=>present(o,scene));if(actors.length>1){group=actors.map(o=>o.getWorldPosition(new T.Vector3()));aim=new T.Vector3();group.forEach(p=>aim.add(p));aim.multiplyScalar(1/group.length);aim.y=origin.y+1.05;const radius=Math.max(...group.map(p=>Math.hypot(p.x-aim.x,p.z-aim.z)));distance=Math.max(4.5,radius*2.05);}
   else distance=4.2;fov=58;
  }
  const reach=Math.max(8,distance+2),objects=this.nearbyOccluders(scene,actor,aim,reach),candidates=[];
  if(kind==='shoulder'){
   const avatar=this.avatar();if(avatar){const p=avatar.getWorldPosition(new T.Vector3()),toward=origin.clone().sub(p);toward.y=0;if(toward.lengthSq()>.5&&toward.lengthSq()<64){toward.normalize();const side=new T.Vector3().crossVectors(toward,UP).normalize();for(const lateral of [.75,-.75,1.4,-1.4,2.1,-2.1])candidates.push(p.clone().addScaledVector(toward,-.65).addScaledVector(side,lateral).addScaledVector(UP,1.62));fov=52;}else actualKind='close';}else actualKind='close';
  }
  const shoulderCandidates=candidates.length;
  for(const angle of [0,.45,-.45,.9,-.9,1.45,-1.45,Math.PI]){const direction=axis.clone().applyAxisAngle(UP,angle);const p=aim.clone().addScaledVector(direction,distance);p.y=origin.y+(kind==='establishing'?1.9:kind==='reaction'?1.5:1.57);candidates.push(p);}
  // A close alternative can fit a narrow room without pushing through its wall.
  if(kind!=='establishing')for(const angle of [0,.8,-.8]){const p=origin.clone().addScaledVector(axis.clone().applyAxisAngle(UP,angle),1.45);p.y=origin.y+1.55;candidates.push(p);}
  let position=null,checks=0;
  for(const p of candidates){checks++;if(!this.framed(p,aim,head,headTop,fov))continue;
   const right=new T.Vector3().crossVectors(head.clone().sub(p),UP).normalize(),face=[head,head.clone().addScaledVector(right,.19),head.clone().addScaledVector(right,-.19),head.clone().addScaledVector(UP,.1)];
   if(face.some(point=>!this.clear(p,point,objects)||!this.clear(point,p,objects)))continue;
   if(group&&group.some(person=>!this.clear(p,person.clone().addScaledVector(UP,1.45),objects)))continue;
   position=p;if(kind==='shoulder'&&checks>shoulderCandidates)actualKind='close';break;
  }
  if(!position){this.shot=null;this.speaker=null;this.diagnostics={...this.diagnostics,reason:'occluded',speaker,requestedKind:kind,occluders:objects.length,checks};return false;}
  this.probe.position.copy(position);this.probe.up.copy(UP);this.probe.lookAt(aim);const travel=camera.position.distanceTo(position),cut=this.reduced||travel>8||!this.clear(camera.position,position,objects)||!this.clear(camera.position,head,objects);
  this.speaker=String(speaker).toLowerCase();camera.zoom=1;camera.updateProjectionMatrix();this.shot={kind:actualKind,age:0,started:performance.now(),duration:kind==='reaction'?.48:.72,cut,fromPosition:camera.position.clone(),fromQuaternion:camera.quaternion.clone(),fromFov:camera.fov,position,quaternion:this.probe.quaternion.clone(),fov};
  if(cut){camera.position.copy(position);camera.quaternion.copy(this.shot.quaternion);camera.fov=fov;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);}
  this.diagnostics={...this.diagnostics,reason:'focused',speaker:this.speaker,requestedKind:kind,actualKind,occluders:objects.length,checks,cut,position:position.toArray(),aim:aim.toArray()};return true;
 }
 stop({restore=true}={}){
  const wasActive=this.active;this.active=false;this.serial++;if(this.raf!==null)cancelAnimationFrame(this.raf);this.raf=null;this.lastTime=0;this.shot=null;this.speaker=null;
  if(wasActive&&restore&&this.saved){const c=this.W.camera;c.position.copy(this.saved.position);c.quaternion.copy(this.saved.quaternion);c.up.copy(this.saved.up);c.fov=this.saved.fov;c.zoom=this.saved.zoom;c.updateProjectionMatrix();c.updateMatrixWorld(true);}this.saved=null;this.diagnostics={...this.diagnostics,reason:'stopped'};
 }
 dispose(){this.stop();}
}
