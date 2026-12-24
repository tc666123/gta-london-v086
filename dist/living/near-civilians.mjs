import {gaitMixer,portraitMotion,walkingStance} from './portrait-motion.mjs?v=0950';
import {applyPortraitLook,streetWardrobe} from './portrait-look.mjs?v=0952';
import {loadMaya} from './story-characters.mjs?v=0950';
import {applyCivilianIdentity,civilianIdentity} from './civilian-identity.mjs?v=0900';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';

const enhanced=typeof location==='undefined'||new URLSearchParams(location.search).get('street')!=='classic';
const limits={low:0,mid:2,balanced:2,high:3,cinematic:3};
const acquireDistance=12;
const releaseDistance=18;
const walkMetresPerSecond=1.3;
const modelPaths=[0,1].map(lod=>new URL(`../assets/models/people/sam-lod${lod}.glb`,import.meta.url).href);
const reactionJoints=['head','spine_03','pelvis','upperarm_l','upperarm_r','lowerarm_l','lowerarm_r',
 'thigh_l','thigh_r','calf_l','calf_r'];
const supportRadii={head:.095,spine_03:.18,pelvis:.15,foot_l:.048,foot_r:.048,hand_l:.031,hand_r:.031};

function idleFromWalk(walk){
 const tracks=walk.tracks.map(track=>{
  const sample=track.createInterpolant();
  const average=sample.evaluate(0).slice();
  const quaternion=track.ValueTypeName==='quaternion';
  const rotation=quaternion?new THREE.Quaternion().fromArray(average):null;
  const nextRotation=quaternion?new THREE.Quaternion():null;
  for(let phase=1;phase<8;phase++){
   const next=sample.evaluate(walk.duration*phase/8);
   if(quaternion)rotation.slerp(nextRotation.fromArray(next),1/(phase+1));
   else for(let i=0;i<average.length;i++)average[i]+=(next[i]-average[i])/(phase+1);
  }
  if(quaternion)rotation.toArray(average);
  return new track.constructor(track.name,[0],average);
 });
 return new THREE.AnimationClip('Standing from the relaxed walk',1,tracks);
}

function createVariant(asset,street=false){
 const model=clone(asset.scene);const copies=new Map();model.traverse(o=>{if(o.isMesh){const copy=m=>{if(!copies.has(m))copies.set(m,m.clone());return copies.get(m);};o.material=Array.isArray(o.material)?o.material.map(copy):copy(o.material);}});
 model.visible=false;
 model.traverse(object=>{
  if(!object.isSkinnedMesh)return;
  object.castShadow=true;
  object.receiveShadow=true;
  // Animated extremities and the prone pose can leave the import's bind-pose bounds.
  object.frustumCulled=false;
 });
 const mixer=new THREE.AnimationMixer(model);
 const maya=!!asset.animations;
 const gait=maya?gaitMixer(mixer,asset.animations,1):null;
 const walk=maya?null:mixer.clipAction(asset.walk).play();
 const idle=maya?null:mixer.clipAction(asset.idle).play();
 const joints={};
 for(const name of new Set([...reactionJoints,...Object.keys(supportRadii)]))joints[name]=model.getObjectByName(name);
 const base=reactionJoints.map(name=>({bone:joints[name],quaternion:new THREE.Quaternion()}));
 const grip=[];
 if(street&&enhanced){
  for(const name of ['hand_l',...['index','middle','ring','pinky','thumb'].flatMap(f=>[1,2,3].map(n=>f+'_0'+n+'_l'))]){
   const bone=model.getObjectByName(name);
   if(!bone)continue;
   base.push({bone,quaternion:new THREE.Quaternion()});
   joints[name]=bone;
  }
  for(const finger of ['index','middle','ring','pinky']){
   const chain=[1,2,3].map(i=>joints[finger+'_0'+i+'_l']);
   if(chain.every(Boolean))grip.push(chain);
  }
 }
 const dress=street?streetWardrobe(model,maya?'maya':'sam',enhanced):null;
 return {model,mixer,walk,idle,joints,base,gait,grip,dress,stance:street?walkingStance(model):null};
}

// One sewn umbrella per occupied slot, with a shared ribbed canopy.
let shell,staff;
function rainGear(){
 if(!shell){
  const positions=[],indices=[],colors=[];
  for(let j=0;j<7;j++)for(let i=0;i<=48;i++){
   const u=j/6,a=i*Math.PI/24,r=u*.524,pleat=(1-Math.cos(8*a))*.5;
   positions.push(Math.cos(a)*r,.987-.208*u*u-.016*pleat*u,Math.sin(a)*r);
   const light=i%6===0?.41:j===6?.53:1;
   colors.push(light,light,light);
   const n=j*49+i;
   if(j&&i)indices.push(n-50,n-1,n,n-50,n,n-49);
  }
  shell=new THREE.BufferGeometry();
  shell.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  shell.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));shell.setIndex(indices);shell.computeVertexNormals();
  staff=new THREE.CylinderGeometry(.006,.01,1.094,8).translate(0,.462,0);
 }
 const root=new THREE.Group();root.name='Hand-held umbrella';
 root.add(new THREE.Mesh(shell,new THREE.MeshStandardMaterial({color:0x26343f,vertexColors:true,roughness:.52,side:THREE.DoubleSide})),
  new THREE.Mesh(staff,new THREE.MeshStandardMaterial({color:0x493e38,metalness:.4,roughness:.39})));
 return root;
}
function createSlot(assets,parent){
 const root=new THREE.Group();root.visible=false;
 const body=new THREE.Group();root.add(body);parent.add(root);
 const variants=assets.map(asset=>createVariant(asset,true));
 for(const variant of variants)body.add(variant.model);
 return {root,body,variants,ped:null,lod:1,walkBlend:0,downAge:0,wasDown:false,health:100,flinch:0,selected:false};
}

function release(slot){
 if(slot.ped)slot.ped.highVisual=false;
 slot.ped=null;
 slot.root.visible=false;
}

function assign(slot,ped,lod,maya){
 slot.ped=ped;
 slot.turnYaw=ped.yaw||0;slot.glance=0;slot.poseAge=0;
 const seed=ped.visualIdentity??=(Math.round((ped.phase||ped.x||1)*9973)^Math.round((ped.z||0)*7919))>>>0;
 slot.identity=civilianIdentity(seed);
 slot.variation=(seed%101)/50-1;
 if(lod===2&&!slot.variants[2]){
  const variant=createVariant(maya,true);
  slot.variants.push(variant);slot.body.add(variant.model);
 }
 slot.lod=lod;
 slot.walkBlend=ped.walking===false?0:1;
 slot.health=ped.health??100;
 slot.flinch=0;
 slot.wasDown=false;
 slot.downAge=0;
 slot.selected=false;
 for(const variant of slot.variants){
  variant.model.visible=false;
  if(!!variant.gait!==(lod===2))continue;
  variant.dress(ped,slot.identity);
  if(variant.gait)continue;
  variant.walk.reset().play();
  variant.walk.time=((ped.phase||0)/(2*Math.PI))*variant.walk.getClip().duration;
  variant.idle.reset().play();
 }
}

function needsRainGear(ped,world,time){
 return enhanced&&!!ped.hasUmbrella&&world.rain>.18&&ped.health!==0&&!(ped.downUntil>time)&&ped.state!=='fleeing';
}

function isEligible(ped,world,time){
 if(!['man','woman','older'].includes(ped.style)||!Number.isFinite(ped.x)||!Number.isFinite(ped.z))return false;
 const down=(ped.downUntil||0)>time||ped.health===0;
 return enhanced||!(ped.hasUmbrella&&(world?.rain||0)>.18&&!down&&ped.state!=='fleeing');
}

function distanceSquared(ped,camera){
 return (ped.x-camera.position.x)**2+((ped.y||0)+.85-camera.position.y)**2+(ped.z-camera.position.z)**2;
}

function chooseActors(slots,budget,peds,camera,world,time,loadFemale){
 const active=new Set(slots.map(slot=>slot.ped));
 const candidates=[];
 const view=camera.getWorldDirection(new THREE.Vector3());
 let maya;
 for(const ped of peds){
  if(!isEligible(ped,world,time))continue;
  const distance=distanceSquared(ped,camera);
  const keep=active.has(ped),female=ped.style==='woman';
  const limit=female?(keep?10.5:7.5):(keep?releaseDistance:acquireDistance);
  if(distance>limit**2)continue;
  if(female&&!(maya=loadFemale()))continue;
  const ahead=(ped.x-camera.position.x)*view.x+(ped.z-camera.position.z)*view.z+((ped.y||0)+.85-camera.position.y)*view.y;
  // A passer-by behind the lens must not displace someone we can see.
  if(enhanced&&ahead<-.9)continue;
  const alignment=ahead/Math.max(.1,Math.sqrt(distance));
  const angle=enhanced?1+5*Math.max(0,.77-alignment):(ahead>0?1:3);
  candidates.push({ped,distance,priority:distance*angle*(keep?.62:1)});
 }
 candidates.sort((a,b)=>a.priority-b.priority);
 // Maya has no reduced mesh. Only one of the existing slots may draw it.
 const selected=new Set();
 let hasFemale=false;
 for(const {ped} of candidates){
  if(ped.style==='woman'){
   if(hasFemale)continue;
   hasFemale=true;
  }
  selected.add(ped);
  if(selected.size===budget)break;
 }
 for(const slot of slots.slice(0,budget)){
  if(slot.ped&&!selected.has(slot.ped))release(slot);
 }
 for(const ped of selected){
  if(active.has(ped))continue;
  const lod=ped.style==='woman'?2:Number(distanceSquared(ped,camera)>=7**2);
  assign(slots.find(slot=>!slot.ped),ped,lod,maya);
 }
}

const supportPoint=new THREE.Vector3();
const armTarget=new THREE.Vector3(),armOrigin=new THREE.Vector3();
const armDirection=new THREE.Vector3(),armGoal=new THREE.Vector3();
const armDelta=new THREE.Quaternion(),armWorld=new THREE.Quaternion(),armParent=new THREE.Quaternion();

function aimJoint(bone,child,target,blend){
 bone.getWorldPosition(armOrigin);
 child.getWorldPosition(armDirection).sub(armOrigin).normalize();
 armGoal.copy(target).sub(armOrigin).normalize();
 armDelta.setFromUnitVectors(armDirection,armGoal);
 bone.getWorldQuaternion(armWorld);
 bone.parent.getWorldQuaternion(armParent).invert();
 bone.quaternion.slerp(armParent.multiply(armDelta.multiply(armWorld)),blend);
}

function foldArm(body,joints,side,sign,blend){
 const upper=joints[`upperarm_${side}`],lower=joints[`lowerarm_${side}`],hand=joints[`hand_${side}`];
 aimJoint(upper,lower,body.localToWorld(armTarget.set(sign*.16,1.09,.05)),blend);
 aimJoint(lower,hand,body.localToWorld(armTarget.set(sign*.04,.98,.15)),blend);
}

function poseActor(slot,dt,camera,world,time){
 const ped=slot.ped;
 const distance=distanceSquared(ped,camera);
 const lod=slot.lod===2?2:slot.lod===0?Number(distance>8.7**2):Number(distance>6.8**2);
 const variant=slot.variants[lod];
 const oldVariant=slot.variants[slot.lod];
 if(slot.selected&&lod!==slot.lod){
  variant.walk.time=oldVariant.walk.time;
  oldVariant.model.visible=false;
 }
 slot.lod=lod;
 const health=ped.health??100;
 const dead=health<=0;
 const down=dead||(ped.downUntil||0)>time;
 if(health<slot.health)slot.flinch=1;
 slot.flinch=Math.max(0,slot.flinch-dt*4.5);
 slot.health=health;
 if(down){
  if(!slot.wasDown)slot.downAge=slot.selected?0:1;
  slot.downAge+=dt;
 }
 slot.wasDown=down;
 const descent=down?THREE.MathUtils.smoothstep(slot.downAge,0,.38):0;
 const recovery=dead?1:THREE.MathUtils.smoothstep((ped.downUntil||0)-time,0,.52);
 const fall=descent*recovery;
 const phase=ped.phase||0;
 const side=phase<Math.PI?1:-1;
 const walk=ped.walking!==false&&!down;
 slot.walkBlend=THREE.MathUtils.damp(slot.walkBlend,Number(walk),9,dt);
 const panic=(ped.panicUntil||0)>time?1.8:1;
 const speed=walk?Math.max(0,(ped.v||0)*(1+(world?.rain||0)*.2)*panic/(ped.width||1)):0;
 if(variant.gait){
  variant.gait(speed,dt,slot.selected?undefined:phase/Math.PI,slot.walkBlend);
 }else{
  variant.walk.setEffectiveWeight(slot.walkBlend).setEffectiveTimeScale(speed/walkMetresPerSecond);
  variant.idle.setEffectiveWeight(1-slot.walkBlend);
 }
 // Remove last frame's rotation offsets before the mixer updates its pose.
 if(variant.hasBase)for(const {bone,quaternion} of variant.base)bone.quaternion.copy(quaternion);
 variant.mixer.update(dt);
 for(const {bone,quaternion} of variant.base)quaternion.copy(bone.quaternion);
 variant.hasBase=true;
 const j=variant.joints;
 const {headWidth,headDepth}=slot.identity;
 j.head.scale.set(headWidth,1,headDepth);
 variant.stance(slot.walkBlend,slot.variation);
 const sway=Math.sin(time*1.65+phase)*(1-slot.walkBlend)*(1-fall);
 j.spine_03.rotateZ(sway*.025-slot.flinch*.17*side);
 const delta=(ped.yaw||0)-slot.turnYaw,turn=Math.atan2(Math.sin(delta),Math.cos(delta));
 slot.turnYaw+=turn*(1-Math.exp(-dt*13));
 const glance=Math.sin(phase+time*.93);
 const waiting=ped.state==='waiting-signal'||ped.state==='waiting-gap';
 // A passing look leads the shoulders. Release attention after the passer has gone by.
 const dx=camera.position.x-ped.x,dz=camera.position.z-ped.z;
 const bearing=Math.atan2(dx,dz)-slot.turnYaw;
 const local=Math.atan2(Math.sin(bearing),Math.cos(bearing));
 const proximity=1-THREE.MathUtils.smoothstep(Math.hypot(dx,dz),1.6,5.1);
 const notice=proximity*(1-THREE.MathUtils.smoothstep(Math.abs(local),.55,1.41))*(.5+.5*Math.sin(time*1.62+phase));
 const look=waiting?.52*glance:.13*glance*(.5+.5*Math.cos(phase+time*.42));
 const interest=slot.glance=THREE.MathUtils.damp(slot.glance,look+notice*local*.54,6,dt);
 const stride=ped.cadence??phase+time*speed*5;
 const step=slot.walkBlend*(1-fall);
 j.spine_03.rotateZ(.025*step*Math.cos(stride)+.037*sway*side);
 j.spine_03.rotateY(.041*step*Math.sin(stride-.26)+.19*interest*(1-fall));
 j.head.rotateZ(-.018*step*Math.cos(stride)-.028*sway*side);
 j.head.rotateX(.016*Math.sin(time*2.04+phase)*(1-fall)-notice*.051);
 const blink=(time+phase)%(4.06+.81*slot.variation);
 variant.model.userData.expression.set(
  THREE.MathUtils.smoothstep(blink,.01,.065)*(1-THREE.MathUtils.smoothstep(blink,.065,.169)),
  0,THREE.MathUtils.clamp(interest*.005+turn*.002,-.002,.002),0);
 const lean=(ped.stoop||0)+slot.variation*.027;
 j.spine_03.rotateX(lean*(1-fall));
 j.head.rotateX(-lean*.56*(1-fall));
 j.head.rotateY(sway*.05+slot.flinch*.25*side+(1-fall)*(interest+THREE.MathUtils.clamp(turn*.46,-.43,.43)));
 j.spine_03.rotateY((1-fall)*THREE.MathUtils.clamp(turn*.24,-.25,.25));
 if(panic>1&&walk){j.spine_03.rotateX(.12);j.head.rotateX(-.065);}
 j.upperarm_l.rotateX(-slot.flinch*.23);
 j.upperarm_r.rotateX(-slot.flinch*.31);
 j.thigh_l.rotateX(fall*.2);j.thigh_r.rotateX(fall*.34);
 j.calf_l.rotateX(-fall*.28);j.calf_r.rotateX(-fall*.54);
 const ground=ped.y||0;
 slot.root.position.set(ped.x,ground,ped.z);
 slot.root.rotation.y=slot.turnYaw;
 slot.root.scale.set(ped.width||1,ped.height||1,ped.width||1);
 slot.body.rotation.set(-slot.flinch*.15*(1-fall),0,Math.PI*.5*fall*side);
 // Averaging the authored gait for the idle stance lifts its soles by 2.25 cm.
 slot.body.position.set(0,variant.gait?-.002:-.0225*(1-slot.walkBlend)*(1-fall),0);
 if(fall>0){
  foldArm(slot.body,j,'l',1,fall);
  foldArm(slot.body,j,'r',-1,fall);
 }
 if(fall>.25){
  // Use the lowest supporting joint to keep the torso, head and limbs above the pavement.
  let minimum=ground;
  for(const [name,radius] of Object.entries(supportRadii)){
   j[name].getWorldPosition(supportPoint);
   minimum=Math.min(minimum,supportPoint.y-radius);
  }
  slot.body.position.y+=(ground-minimum)*THREE.MathUtils.smoothstep(fall,.25,.68)/slot.root.scale.y;
 }
 if(enhanced&&!down){
  for(const sign of [1,-1]){
   const s=sign===1?'l':'r',elbow=j['lowerarm_'+s],upper=j['upperarm_'+s];
   const pt=slot.body.worldToLocal(elbow.getWorldPosition(supportPoint));
   pt.x=sign*(.225+slot.variation*.009);
   aimJoint(upper,elbow,slot.body.localToWorld(pt),.52);
  }
 }
 const shelter=needsRainGear(ped,world,time);
 if(slot.gear)slot.gear.visible=!!shelter;
 if(shelter){
  if(!slot.gear){slot.gear=rainGear();slot.root.add(slot.gear);}
  const gear=slot.gear;
  gear.children[0].material.color.setHex([0x1e2934,0x563338,0x2d4641,0x37415b][ped.visualIdentity%4]);
  aimJoint(j.upperarm_l,j.lowerarm_l,slot.body.localToWorld(armTarget.set(.282,1.082,.03)),.97);
  aimJoint(j.lowerarm_l,j.hand_l,slot.body.localToWorld(armTarget.set(.188,1.224+.013*glance,.281)),.99);
  // The handle passes across the palm. Curl each segment around the same
  // axis, then restore the animation pose before sampling the next frame.
  if(j.middle_01_l)aimJoint(j.hand_l,j.middle_01_l,slot.body.localToWorld(armTarget.set(.086,1.241,.38)),.9);
  j.hand_l.getWorldPosition(gear.position);
  if(j.middle_01_l)gear.position.lerp(j.middle_01_l.getWorldPosition(supportPoint),.9);
  slot.root.worldToLocal(gear.position);
  gear.position.z+=.012;
  gear.rotation.set(-.19+glance*.018,0,.192+.012*sway);
  for(const [a,b,c] of variant.grip){
   const y=slot.root.worldToLocal(a.getWorldPosition(supportPoint)).y-gear.position.y;
   aimJoint(a,b,gear.localToWorld(armTarget.set(-.012,y,.019)),.84);
   aimJoint(b,c,gear.localToWorld(armTarget.set(.017,y,.011)),.92);
  }
 }
 variant.model.visible=true;
 slot.root.visible=true;
 slot.selected=true;
 ped.highVisual=true;
}

let sharedAssets;
async function loadCivilianAssets(){
 if(!sharedAssets){const loader=new GLTFLoader();sharedAssets=Promise.all(modelPaths.map(async url=>{const gltf=await loader.loadAsync(url);const walk=gltf.animations.find(clip=>clip.name==='Walk_Relaxed');if(!walk||[...reactionJoints,...Object.keys(supportRadii)].some(name=>!gltf.scene.getObjectByName(name)))throw new Error('Civilian pose joints missing');return {scene:gltf.scene,walk,idle:idleFromWalk(walk)}})).catch(error=>{sharedAssets=null;throw error});}
 return sharedAssets;
}
export async function createCivilianHost({identity=1,role='civilian'}={}){
 const assets=await loadCivilianAssets(),v=createVariant(assets[0]);applyCivilianIdentity(v,identity*9973);v.model.visible=true;v.walk.setEffectiveWeight(0);v.idle.setEffectiveWeight(1);v.model.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(v.model),scale=1.77/(bounds.max.y-bounds.min.y);const root=new THREE.Group();root.add(v.model);v.model.scale.setScalar(scale);v.model.position.y=-bounds.min.y*scale;
 await applyPortraitLook(v.model,{profile:'sam',role,detail:role==='sam'||role==='guide'});
 let locomotion=0;
 const perform=portraitMotion(v.model,root,role);
 return {root,update(dt,options={}){
  const speed=Math.max(0,options.speed||0);dt=Math.min(.08,Math.max(0,dt));
  locomotion=THREE.MathUtils.damp(locomotion,Math.min(1,speed/.8),10,dt);
  v.walk.setEffectiveWeight(locomotion);v.walk.timeScale=speed/(walkMetresPerSecond*scale);
  v.idle.setEffectiveWeight(1-locomotion);perform(v.mixer,dt,locomotion,options);
 }};

}
export async function installNearCivilians(scene,{quality=()=> 'mid',getPeds=()=>[],blocked=()=>false}={}){
 let assets;
 try{
  assets=await loadCivilianAssets();
 }catch(error){
  console.warn('Nearby civilian model unavailable; using city pedestrian meshes.',error);
  return {update(){}};
 }
 const pool=new THREE.Group();pool.name='Nearby skinned civilians';scene.add(pool);
 const slots=Array.from({length:3},()=>createSlot(assets,pool));
 let untilSelection=0,previousBudget=0;
 let maya,requested=false;
 function loadFemale(){
  if(!requested){
   requested=true;
   loadMaya().then(asset=>{maya=asset;untilSelection=0;})
    .catch(error=>console.warn('Nearby women retain city pedestrian meshes.',error));
  }
  return maya;
 }
 return {update(dt,camera,peds=getPeds(),world={},time=0){
  const budget=blocked()?0:(limits[quality()]??2);
  const elapsed=Math.min(.10,Math.max(0,dt||0));
  for(let i=0;i<slots.length;i++){
   const slot=slots[i];
   if(slot.ped&&(i>=budget||!isEligible(slot.ped,world,time)||distanceSquared(slot.ped,camera)>releaseDistance**2)){
    release(slot);untilSelection=0;
   }
  }
  if(!budget){previousBudget=0;return;}
  untilSelection-=elapsed;
  if(untilSelection<=0||budget!==previousBudget){
   chooseActors(slots,budget,peds,camera,world,time,loadFemale);
   untilSelection=.18;
  }
  previousBudget=budget;
  for(const slot of slots)if(slot.ped){
   slot.poseAge+=elapsed;
   // Keep the proxy at the actual contact point between 24 Hz mid-range poses.
   if(slot.selected&&slot.lod!==0&&slot.poseAge<1/24&&!!slot.gear?.visible===needsRainGear(slot.ped,world,time)&&distanceSquared(slot.ped,camera)>7**2){
    slot.root.position.set(slot.ped.x,slot.ped.y||0,slot.ped.z);
    continue;
   }
   poseActor(slot,slot.poseAge,camera,world,time);slot.poseAge=0;
  }
 }};
}
