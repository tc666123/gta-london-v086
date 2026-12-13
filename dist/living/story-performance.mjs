import * as T from 'three';

// Layer small readable beats over the approved actors' animation clips. Undo
// only the exact pose we left, so another mixer can safely take ownership.
export class StoryPerformance{
 constructor(D){this.D=D;this.last=[];this.gaze=new Map();this.joints=new WeakMap();}
 reset(){
  for(const {bone,start,end} of this.last)if(bone.quaternion.equals(end))bone.quaternion.copy(start);
  this.last.length=0;
 }
 stop(){
  this.reset();
  for(const [root,yaw]of this.gaze)root.rotation.y=yaw;
  this.gaze.clear();
 }
 joint(root,name){
  let joints=this.joints.get(root);
  if(!joints){joints=new Map();this.joints.set(root,joints);}
  if(!joints.has(name))joints.set(name,root.getObjectByName(name));
  return joints.get(name);
 }
 pose(root,name,x,y=0,z=0){
  const bone=this.joint(root,name);if(!bone)return;
  const start=bone.quaternion.clone();
  bone.rotateX(x);bone.rotateY(y);bone.rotateZ(z);
  this.last.push({bone,start,end:bone.quaternion.clone()});
 }
 frame(C,dt,speaker){
  this.reset();
  const D=this.D,room=D.room,who=speaker||C.speaker;
  if(!D.enabled||!D.L.paused||!D.tracking)return;
  if(room?.host)room.host.update(dt,{talking:who===(room.id===0?'nora':'sam')});
  if(!room&&D.witness)D.witness.update(dt,{talking:who==='mara',mood:D.S.relationships.mara<2?'wary':'neutral'});
  if(room?.id===3)for(const [id,h]of Object.entries(C.actors))h.update(dt,{talking:id===who,mood:id==='sam'?'wary':'neutral'});
  const actor=C.actor(who),shot=C.camera.shot;
  if(!actor||!shot||!actor.visible)return;
  const age=shot.age||0;
  for(const id of ['nora','sam','mara']){
   const r=C.actor(id);
   if(!r?.visible)continue;
   if(!this.gaze.has(r))this.gaze.set(r,r.rotation.y);
   const target=r===actor?shot.position:actor.position;
   const yaw=Math.atan2(target.x-r.position.x,target.z-r.position.z),delta=yaw-r.rotation.y;
   r.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(D.reduced?1:1-Math.exp(-dt*7));
  }
  if(D.reduced)return;
  const beat=Math.sin(Math.min(1,age/2.3)*Math.PI);
  if(who==='nora'){
   this.pose(actor,'spine_03',.10*beat);
   this.pose(actor,'upperarm_r',-.24*beat,.07*beat);
   this.pose(actor,'lowerarm_r',-.30*beat);
   this.pose(actor,'head',-.045*beat,.08*beat);
  }else if(who==='sam'){
   const papers=.5+.5*Math.sin(age*5);
   this.pose(actor,'head',.13*beat,-.09*beat);
   this.pose(actor,'spine_03',.055*beat);
   this.pose(actor,'lowerarm_r',-.20*beat,beat*papers*.14);
   this.pose(actor,'lowerarm_l',-.17*beat,-beat*papers*.12);
  }else if(who==='mara'){
   const wary=D.S.relationships.mara<2;
   this.pose(actor,'spine_03',(wary?-.075:.06)*beat);
   this.pose(actor,'head',.07*beat,wary?-.14*beat:.03*beat);
   this.pose(actor,'upperarm_l',-.13*beat,0,.1*beat);
  }
 }
}
