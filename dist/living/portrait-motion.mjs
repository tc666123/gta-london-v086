import * as T from 'three';

const {clamp,damp,smoothstep}=T.MathUtils;
const voice={mara:[2.83,.54,-1],nora:[3.55,.75,1],sam:[2.19,.42,-1]};

export function portraitMotion(model,root,role){
 const [cadence,amplitude,side]=voice[role]||[2.56,.45,1],arm=side>0?'l':'r';
 const joints=['head','spine_03','upperarm_'+arm,'lowerarm_'+arm].map(name=>model.getObjectByName(name));
 const [head,chest,shoulder,forearm]=joints;
 const saved=joints.map(j=>j.quaternion.clone());
 const worldAxis=new T.Vector3(),q=new T.Quaternion(),foot=new T.Vector3();
 const feet=['foot_l','foot_r'].map(name=>model.getObjectByName(name));
 const floorOffset=model.position.y;
 let age=0,engaged=0,gaze=0,concern=0,yaw=0,first=true;
 // An imported forearm has a different local flexion axis on each side.
 function flex(bone,delta){
  bone.parent.getWorldQuaternion(q).invert().multiply(root.getWorldQuaternion(rootRotation));
  worldAxis.set(1,0,0).applyQuaternion(q);
  bone.quaternion.premultiply(q.setFromAxisAngle(worldAxis,-delta));
 }
 const rootRotation=new T.Quaternion();
 return function advance(mixer,dt,motion,{talking=false,look=0,mood='neutral'}={}){
  age+=dt;
  engaged=damp(engaged,+!!talking,9,dt);
  concern=damp(concern,+(mood==='wary'),6,dt);
  gaze=damp(gaze,clamp(Math.atan2(Math.sin(look),Math.cos(look)),-.54,.54),7,dt);
  if(!first)for(let i=0;i<joints.length;i++)joints[i].quaternion.copy(saved[i]);
  mixer.update(dt);
  for(let i=0;i<joints.length;i++)saved[i].copy(joints[i].quaternion);
  const target=root.rotation.y;
  if(first){yaw=target;first=false;}
  const angle=Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw));
  yaw+=angle*(1-Math.exp(-dt*(8+motion*6)));
  model.rotation.y=yaw-target;
  const turn=clamp(angle,-.6,.6),rest=1-motion;
  const beat=age*cadence,emphasis=.5-.5*Math.cos(beat);
  const speech=engaged*rest;
  head.rotateY(gaze*.74+turn*.48+.042*Math.sin(age*1.17+side)*rest);
  head.rotateX(.045*concern+speech*(.064*Math.sin(beat*1.7)+.017*Math.sin(beat*3.1)));
  head.rotateZ(side*rest*(speech*.046*Math.sin(beat)+.022*concern));
  chest.rotateY(gaze*.26+turn*.28+side*speech*.061*Math.sin(beat));
  chest.rotateX((Math.sin(age*1.45+side)*.011+.047*concern)*rest);
  if(speech>.002){
   flex(shoulder,speech*(.15+.12*emphasis));
   flex(forearm,speech*amplitude*(.7+.57*emphasis));
  }
  // The relaxed gait and the synthesized standing pose have different support heights.
  // Correct only low-speed blends. Preserve the airborne phase of a jog.
  model.position.y=floorOffset;
  if(motion<.999){
   const support=Math.min(feet[0].getWorldPosition(foot).y,feet[1].getWorldPosition(foot).y);
   const ground=root.getWorldPosition(foot).y;
   model.position.y+=clamp(ground+.071*model.scale.y-support,-.045,.045)*(1-smoothstep(motion,.84,1));
  }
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
 return (speed,dt)=>{
  motion=damp(motion,clamp(speed/.85,0,1),13,dt);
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
