import {paperProp} from './portrait-props.mjs?v=0950';
import * as T from 'three';

const {clamp,damp,smoothstep}=T.MathUtils;
const voice={mara:[2.83,.54,-1],nora:[3.55,.75,1],sam:[2.19,.42,-1],ed:[2.82,.76,1]};

const aimOrigin=new T.Vector3(),aimDir=new T.Vector3(),goal=new T.Vector3();
const rotation=new T.Quaternion(),world=new T.Quaternion(),inverse=new T.Quaternion();

// Both rigs animate the shoes on independent foot controls. Bring the
// controls closer to the walking line and rotate each leg in pelvis space.
// Using the clip's original lateral channels here avoids a cumulative shift
// when the mixer skips a constant track. Forward travel stays unchanged.
export function walkingStance(model){
 const pelvis=model.getObjectByName('pelvis'),root=pelvis.parent;
 const legs=['l','r'].map(side=>{
  const foot=model.getObjectByName('foot_'+side),thigh=model.getObjectByName('thigh_'+side);
  return {foot,thigh,x:foot.position.x};
 });
 const toHip=new T.Matrix4(),from=new T.Vector3(),to=new T.Vector3(),delta=new T.Quaternion();
 return (motion,variation=0)=>{
  root.updateMatrix();pelvis.updateMatrix();
  toHip.multiplyMatrices(root.matrix,pelvis.matrix).invert();
  const width=.746-motion*(.281+variation*.052);
  for(const {foot,thigh,x} of legs){
   from.copy(foot.position);from.x=x;
   from.applyMatrix4(toHip).sub(thigh.position).normalize();
   foot.position.x=x*width;
   to.copy(foot.position).applyMatrix4(toHip).sub(thigh.position).normalize();
   thigh.quaternion.premultiply(delta.setFromUnitVectors(from,to));
  }
 };
}
// Aim in actor space. Imported left and right arms do not share a hinge axis.
export function reach(root,bone,child,x,y,z,amount){
 if(amount<.001)return;
 root.localToWorld(goal.set(x,y,z));
 bone.getWorldPosition(aimOrigin);
 child.getWorldPosition(aimDir).sub(aimOrigin).normalize();goal.sub(aimOrigin).normalize();
 rotation.setFromUnitVectors(aimDir,goal);
 bone.getWorldQuaternion(world);
 bone.parent.getWorldQuaternion(inverse).invert();
 bone.quaternion.slerp(inverse.multiply(rotation.multiply(world)),Math.min(1,amount));
}

export function portraitMotion(model,root,role){
 const [cadence,amplitude,side]=voice[role]||[2.56,.45,1];
 const joints={};
 for(const name of ['head','spine_03','pelvis','upperarm_l','upperarm_r','lowerarm_l','lowerarm_r','hand_l','hand_r','calf_r','thigh_l','thigh_r','foot_l','foot_r'])joints[name]=model.getObjectByName(name);
 const {head,spine_03:chest,pelvis}=joints;
 const stance=walkingStance(model),headShape=head.scale.clone();
 const saved=Object.values(joints).map(j=>[j,j.quaternion.clone()]);
 const foot=new T.Vector3(),floorOffset=model.position.y;
 const presenting=role==='nora'||role==='sam',documentPose=presenting?paperProp(root,role):null;
 const hands=['l','r'].map((s,i)=>[1-i*2,joints['upperarm_'+s],joints['lowerarm_'+s],joints['hand_'+s],model.getObjectByName('middle_01_'+s)]);
 const phase=cadence*2.27;
 let age=0,engaged=0,gaze=0,concern=0,yaw=0,first=true,elapsed=0,show=0;
 return function advance(mixer,dt,motion,{talking=false,look=0,mood='neutral',evidence=false,thumb=null,reduced=false}={}){
  age+=dt;
  elapsed=talking?elapsed+dt:0;
  engaged=damp(engaged,+!!talking,9,dt);
  concern=damp(concern,+(mood==='wary'),6,dt);
  gaze=damp(gaze,clamp(Math.atan2(Math.sin(look),Math.cos(look)),-.54,.54),7,dt);
  if(!first)for(const [j,q]of saved)j.quaternion.copy(q);
  mixer.update(dt);
  for(const [j,q]of saved)q.copy(j.quaternion);
  head.scale.copy(headShape);
  const target=root.rotation.y;
  if(first){yaw=target;first=false;}
  const angle=Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw));
  yaw+=angle*(1-Math.exp(-dt*(8+motion*6)));
  model.rotation.y=yaw-target;
  const turn=clamp(angle,-.6,.6),rest=1-motion;
  const beat=elapsed*cadence;
  const phrase=(elapsed+Math.sin(elapsed*.64)*.19)%(3.72+cadence*.32);
  const active=smoothstep(phrase,0,.24)*(1-smoothstep(phrase,2.71,3.54));
  const speech=reduced?0:engaged*rest,emphasis=active*(.51-.49*Math.cos(beat));
  const shift=Math.sin(age*.89+phase),breathing=Math.sin(age*1.41+phase);
  const tired=role==='mara'?rest*concern:0;
  const duck=role==='sam'?speech*(1-active):0;
  const hail=role==='ed'?speech*(.67+.28*emphasis):0;
  show=damp(show,+(evidence&&presenting&&talking&&!reduced),6,dt);
  const display=show*rest;
  const glance=display*(1-smoothstep(phrase,.89,2.04));
  head.rotateY(gaze*.74+turn*.48+.031*Math.sin(age*1.17+phase)*rest+side*glance*.12-duck*.25);
  head.rotateX(.045*concern+speech*(.047*active*Math.sin(beat*1.7)+.052*emphasis)+.23*glance+.13*duck+.065*tired);
  head.rotateZ(side*rest*(speech*.041*Math.sin(beat)+.022*concern)+.063*tired);
  chest.rotateY(gaze*.26+turn*.28+side*(speech*.061*emphasis+rest*.043));
  chest.rotateX((breathing*.012+.047*concern)*rest+tired*.11+.03*display);
  chest.rotateZ(rest*(side*.028+.021*shift)-.053*tired);
  pelvis.rotateZ(rest*(.017*shift-side*.016)+.029*tired);
  stance(motion);
  if(tired){
   joints.thigh_r.rotateX(-.097*tired);
   joints.calf_r.rotateX(.14*tired);
  }
  const expression=model.userData.expression;
  if(expression){
   // Slightly aperiodic blinks and held eye fixations without moving the head off the listener.
   const blink=(age+phase+.16*Math.sin(.91*age+phase))% (3.2+amplitude*1.6);
   const refocus=Math.tanh(6*Math.sin(3.4*age+phase+.5*Math.sin(4.17*age)));
   const tinyShift=.00037*refocus*(1.-glance);
   expression.set(smoothstep(blink,.01,.067)*(1-smoothstep(blink,.067,.167)),
    speech*active*(.5+.36*Math.sin(beat*6.4)+.12*Math.sin(beat*3.1)),
    clamp(.0026*gaze+.00053*Math.sin(phase+age*1.12)+tinyShift,-.002,.002),-.0016*glance-.0008*duck+tinyShift*.34);
  }
  model.position.y=floorOffset;
  if(motion<.999){
   const support=Math.min(joints.foot_l.getWorldPosition(foot).y,joints.foot_r.getWorldPosition(foot).y);
   const ground=root.getWorldPosition(foot).y;
   model.position.y+=clamp(ground+.071*model.scale.y-support,-.045,.045)*(1-smoothstep(motion,.84,1));
  }
  for(const [sign,upper,lower,wrist,finger] of hands){
   const lead=side===sign;
   const lift=lead?display:0,wave=lead?hail:0;
   const gesture=lead&&!presenting&&!hail?speech*amplitude*emphasis:0;
   const gather=role==='sam'&&!lead?display*(.47+.53*emphasis):0;
   const extend=lift+wave+gesture+gather;
   reach(model,upper,lower,sign*(.212+.022*extend),1.121+wave*.15,.005+.19*extend+.012*shift*sign,rest*.79);
   reach(model,lower,wrist,sign*(.225-.11*lift-.20*gather+.14*wave),.87+(.36-(role==='sam'?.034:0))*lift+.39*gather+.68*wave+.52*gesture+.052*emphasis*lift,.16+.254*lift+.21*gather+.18*wave+.38*gesture,.72*rest+.27*extend);
   if(lead&&finger)reach(model,wrist,finger,sign*(.109+.22*wave),1.235+.42*wave,.4-.09*wave,lift+wave);
  }
  if(documentPose)documentPose(hands[side===1?0:1][4],display,thumb,emphasis);
 };
}

// The source clips each contain two complete gait cycles. Keep both feet in
// phase while changing pace, using measured planted-sole travel in metres.
export function gaitMixer(mixer,clips,scale){
 const idle=mixer.clipAction(clips.find(c=>c.name==='Idle_Standing')).play();
 const names=['Walk_Relaxed','Walk_Brisk','Jog','Run'];
 const clipsBySpeed=names.map(n=>mixer.clipAction(clips.find(c=>c.name===n)).play().setEffectiveTimeScale(0));
 const travel=[1.3,1.474,2.05,3.0],weights=[0,0,0,0];
 let phase=0,motion=0;
 return (speed,dt,initialPhase,blend)=>{
  if(initialPhase!==undefined)phase=initialPhase;
  motion=blend??damp(motion,clamp(speed/.85,0,1),13,dt);
  const brisk=smoothstep(speed,1.28,1.74),jog=smoothstep(speed,1.84,2.53),run=smoothstep(speed,2.79,4.1);
  weights[0]=1-brisk;weights[1]=brisk-jog;weights[2]=jog-run;weights[3]=run;
  let stride=0;
  for(let i=0;i<4;i++)stride+=weights[i]*travel[i];
  phase=(phase+Math.max(0,speed)*dt/(stride*scale))%2;
  idle.setEffectiveWeight(1-motion);
  for(let i=0;i<4;i++){
   const action=clipsBySpeed[i];
   action.time=phase*.5*action.getClip().duration;
   action.setEffectiveWeight(motion*weights[i]);
  }
  return motion;
 };
}
