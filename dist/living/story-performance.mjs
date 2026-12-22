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
  const id=room?.id===0?'nora':'sam';
  const photo=D.L.progress?.campaignPhotos?.['court-photo'];
  const thumb=photo&&D.L.album?.items?.find(item=>item.id===photo)?.thumb;
  const text=String(D.conversation?.lines?.[D.conversation.index]?.text||'');
  const film=!!thumb||/底片|照片|显影|相片|负片|film|negative|print|photograph/i.test(text);
  const oath=/卷宗|档案|契约|誓|档|记录|纸|file|oath|covenant|witness|record|archive/i.test(text)||['archive','memory'].includes(D.S.phase);
  const act=(h,id)=>h.update(dt,{talking:who===id,mood:id==='sam'||(id==='mara'&&D.S.relationships.mara<2)?'wary':'neutral',
   evidence:id==='nora'?film:id==='sam'&&oath,thumb,reduced:D.reduced});
  if(room?.host)act(room.host,id);
  if(!room&&D.witness)act(D.witness,'mara');
  if(room?.id===3)for(const [id,h]of Object.entries(C.actors))act(h,id);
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
  // Arm and wrist targets are solved by portraitMotion before the props
  // are positioned. Post-rotations here would separate a hand from its print.
  if(who==='nora')this.pose(actor,'head',.026*beat,.053*beat);
  if(who==='sam')this.pose(actor,'head',.042*beat,-.06*beat);
  if(who==='mara')this.pose(actor,'head',.04*beat,D.S.relationships.mara<2?-.09*beat:.03*beat);
 }
}
