import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {fitHunyuanRig} from './hunyuan-rig.mjs?v=0896b';
import {installCapeWind} from './cape-wind.mjs?v=0896';
import {angelVfx} from './angel-vfx.mjs';
import {archangelLook} from './archangel-look.mjs';
import {firearm} from './hero-equipment.mjs?v=0892';
import {celestialSigil} from './celestial-sigil.mjs';
import {sampleFlightMotion,FLIGHT_PROFILES} from './flight-motion.mjs';

export async function loadArchangel(renderer){
 const manifest=await fetch('./assets/archangel/hunyuan-manifest.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Hunyuan rig manifest unavailable');return r.json()});
 const base='./assets/archangel/',version='?v='+manifest.rigRevision;
 const binary=file=>fetch(base+file+version).then(r=>{if(!r.ok)throw Error('Hunyuan skin file unavailable');return r.arrayBuffer()});
 const [asset,skinIndicesBuffer,skinWeightsBuffer]=await Promise.all([new GLTFLoader().loadAsync(base+(manifest.geometryFile||'archangel-hunyuan.glb')+version),binary('hunyuan-skin-indices.bin'),binary('hunyuan-skin-weights.bin')]);
 const {root,joints,gripOffset,body,presentation}=fitHunyuanRig(asset,manifest,{indices:skinIndicesBuffer,weights:skinWeightsBuffer});
 root.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});
 const tools={},muzzles={},hand=joints.ElbowR,iron=new THREE.MeshStandardMaterial({color:0x373c42,metalness:.62,roughness:.38}),grip=new THREE.MeshStandardMaterial({color:0x352c29,roughness:.75});
 for(const [type,len] of [['pistol',.16],['smg',.32],['shotgun',.52],['grenade',.07]]){
  const equipment=type==='grenade'?null:firearm(type,len),group=equipment?.group||new THREE.Group();group.name='Prop_'+type;group.position.copy(gripOffset);hand.add(group);tools[type]=group;
  const piece=(geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;group.add(m)};
  if(type==='grenade')piece(new THREE.SphereGeometry(.045,14,10),iron,0,-.015,.013);
  else muzzles[type]=equipment.flare;
 }
 const dagger=joints.Sword.clone(true);dagger.name='Short blade';dagger.scale.setScalar(.39);hand.add(dagger);tools.dagger=dagger;
 const bladeMaterials=[];for(const blade of [joints.Sword,dagger])blade.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.emissive.set(0xdca548);bladeMaterials.push(o.material)}});
 const c=document.createElement('canvas');c.width=c.height=96;const cx=c.getContext('2d'),grad=cx.createRadialGradient(48,48,3,48,48,46);grad.addColorStop(0,'rgba(0,0,0,.47)');grad.addColorStop(.42,'rgba(0,0,0,.20)');grad.addColorStop(1,'rgba(0,0,0,0)');cx.fillStyle=grad;cx.fillRect(0,0,96,96);
 const contact=new THREE.Mesh(new THREE.PlaneGeometry(.92,.58),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));contact.rotation.x=-Math.PI/2;contact.position.y=.095;root.add(contact);
 const halo=celestialSigil(),hMat=halo.material;
 halo.position.y=.113;root.add(halo);let time=0,fold=0,haloAge=0,air=0,pitch=0,hoverLift=.12,hoverPitch=0,hoverRoll=0;
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
 root.userData.locomotion='levitation';
 const segments=22,trailGeo=new THREE.BufferGeometry(),trailPoints=new Float32Array(segments*2*3);
 trailGeo.setAttribute('position',new THREE.BufferAttribute(trailPoints,3).setUsage(THREE.DynamicDrawUsage));
 const indices=[];for(let i=0;i<segments-1;i++){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2)}trailGeo.setIndex(indices);
 const ribbonCanvas=document.createElement('canvas');ribbonCanvas.width=128;ribbonCanvas.height=32;
 const rc=ribbonCanvas.getContext('2d'),ribbonPixels=rc.createImageData(128,32);
 for(let y=0;y<32;y++)for(let x=0;x<128;x++){const alpha=(1-x/127)**1.6*Math.sin(Math.PI*y/31)**1.7;ribbonPixels.data.set([255,239,204,Math.round(alpha*220)],(y*128+x)*4)}rc.putImageData(ribbonPixels,0,0);
 const trailUV=[];for(let i=0;i<segments;i++)trailUV.push(i/(segments-1),0,i/(segments-1),1);
 trailGeo.setAttribute('uv',new THREE.Float32BufferAttribute(trailUV,2));
 const trail=new THREE.Mesh(trailGeo,new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(ribbonCanvas),color:0xffce72,side:THREE.DoubleSide,transparent:true,opacity:.85,depthWrite:false,toneMapped:false,blending:THREE.AdditiveBlending}));
 trail.name='Sword motion ribbon';trail.visible=false;trail.frustumCulled=false;root.add(trail);
 const trailPoint=new THREE.Vector3();let trailSamples=0,lastStrikeAge=Infinity,lastStrikeType=null,bankAngle=0,beatTime=0,lastWeapon=null,drawAge=1;
 const flexible=[];root.traverse(o=>{const i=o.morphTargetDictionary?.['Feather flex'];if(i!=null)flexible.push([o,i])});
 const updateVfx=angelVfx(root,joints,body);
 const updateLook=archangelLook(body,bladeMaterials,renderer,root);
 const updateCape=installCapeWind(body);
 let aimBlend=0,chargeBlend=0,reloadBlend=0;
 const flightMotion={};let previousFlight=null,landingPulse=9;
 function pose(dt,{speed=0,moveX=0,moveZ=speed,vertical=0,bank=0,flightPhase,flightAge=10,flightAltitude=10,wingTuck=0,look=0,lookPitch=0,aim=false,charge=0,boarding=0,weapon='knife',recoil=0,reloading=0,grounded=true,compact=false,dead=false,showcase=false,flight=null,strike=null}={}){
  dt=Math.min(.05,Math.max(0,dt));
  aimBlend=THREE.MathUtils.damp(aimBlend,aim?1:0,14,dt);
  chargeBlend=THREE.MathUtils.damp(chargeBlend,charge,15,dt);
  reloadBlend=THREE.MathUtils.damp(reloadBlend,reloading>0?1:0,13,dt);
  for(const material of bladeMaterials)material.emissiveIntensity=charge*1.5+(strike?.power||0)*Math.max(0,.5-(strike?.age||0));
  if(weapon!==lastWeapon){drawAge=lastWeapon===null?1:0;lastWeapon=weapon}drawAge+=dt;
  const draw=Math.sin(Math.PI*Math.min(1,drawAge/.34));
  time+=dt;haloAge+=dt;
  if(previousFlight&&!flight)landingPulse=0;landingPulse+=dt;previousFlight=flight;
  halo.visible=!dead&&!compact&&(!flight||['hover','takeoff','landing','climb','descent'].includes(flight));
  halo.userData.time.value=reducedMotion?0:time;
  const launch=flight==='takeoff'?Math.min(1,flightAge/.7):0,landFlash=Math.exp(-landingPulse*5);
  halo.scale.setScalar(1.04+.012*Math.sin(time*1.2)+launch*.18+landFlash*.25);hMat.opacity=.40+.035*Math.sin(time*1.5)+launch*.23+landFlash*.24+.12*Math.exp(-haloAge*1.8);contact.visible=grounded;
  const ready=aim||charge>0||(strike&&strike.age<.70);
  fold=THREE.MathUtils.damp(fold,Math.max(wingTuck,showcase||flight?0:compact?.96:ready?.94:Math.min(.67,.25+speed*.075)),9,dt);
  joints.Chest.position.y=root.userData.chestHeight+.004*Math.sin(time*2);
  joints.Hood.rotation.y=.02*Math.sin(time*1.1);
  air=THREE.MathUtils.damp(air,flight?1:0,5,dt);
  const profile=FLIGHT_PROFILES[flight]||FLIGHT_PROFILES.hover;
  beatTime=Number.isFinite(flightPhase)?flightPhase:beatTime+dt*profile.frequency;
  sampleFlightMotion(flightMotion,flight,beatTime,speed,bank,flightAltitude,flightAge);
  const lean=flight?flightMotion.pitch:0;
  pitch=THREE.MathUtils.damp(pitch,lean,4,dt);
  bankAngle=THREE.MathUtils.damp(bankAngle,flight?bank:0,4,dt);
  const length=Math.hypot(moveX,moveZ),tilt=Math.min(1,length/2.5)*.12;
  hoverPitch=THREE.MathUtils.damp(hoverPitch,!flight&&length>.01&&!compact&&!dead?moveZ/length*tilt:0,7,dt);
  hoverRoll=THREE.MathUtils.damp(hoverRoll,!flight&&length>.01&&!compact&&!dead?-moveX/length*tilt:0,7,dt);
  hoverLift=THREE.MathUtils.damp(hoverLift,!flight&&!compact&&!dead?.12:0,8,dt);
  presentation.position.y=hoverLift+(!flight&&!compact&&!dead?(reducedMotion?.006:.018)*Math.sin(time*1.65):0);
  presentation.rotation.order='YXZ';presentation.rotation.x=pitch*.82+hoverPitch;presentation.rotation.z=bankAngle+hoverRoll;
  halo.position.y=THREE.MathUtils.lerp(.113,.04,air);
  const beat=flightMotion.amplitude*(1-wingTuck*.92),stroke=flightMotion.stroke,cycle=beatTime*Math.PI*2;
  for(const [mesh,i] of flexible)mesh.morphTargetInfluences[i]=air*(.10*Math.sin(cycle-1.05)+.16*flightMotion.recovery+(flight==='dive'?.12:0));
  joints.Chest.position.y+=air*(.025*(flightMotion.power-.4)-.018*Math.min(1,Math.abs(vertical)/15)-flightMotion.preparation*.035);
  const strikeAge=strike?.age??9, melee=['fists','knife','dagger'].includes(strike?.type);
  const duration=strike?.type==='knife'?.53:.47,t=Math.min(1,strikeAge/duration);
  // Three-beat strike: anticipation (wind back + lean) -> fast accelerating cut -> damped follow-through.
  const W=.27,S=.50,ss=THREE.MathUtils.smoothstep,cl=THREE.MathUtils.clamp,cut=cl((t-W)/(S-W),0,1),rec=cl((t-S)/(1-S),0,1);
  const swing=melee&&t<1?(t<W?1-Math.pow(1-t/W,2.2):1-ss(rec,.42,1)):0;
  const sweep=!melee||t>=1?0:t<W?-1.12*(1-Math.pow(1-t/W,2.4)):t<S?-1.12+2.24*(cut*cut*(3-2*cut)*.35+Math.pow(cut,2.6)*.65):1.12*(1+.12*Math.sin(Math.min(1,rec*2.2)*Math.PI))*(1-ss(rec,.15,1));
  const burst=melee&&t<1?Math.sin(Math.PI*cl((t-W*.7)/(S+.2-W*.7),0,1)):0;   // body commits during the cut
  presentation.position.y+=burst*.045;presentation.rotation.x+=burst*.09;
  const torsoAim=aimBlend*Math.atan2(Math.sin(look),Math.cos(look));
  joints.Chest.rotation.x=pitch*.18+(dead?-1.1:0)+.60*boarding+burst*.24-(t<W?.10*swing:0);
  joints.Chest.rotation.y=torsoAim+(strike?.side||1)*(melee?sweep*.62:0);
  joints.Chest.rotation.z=0;
  joints.Hood.rotation.x=-pitch*.52-burst*.12;if(joints.Hood)joints.Hood.rotation.y=-(strike?.side||1)*(melee?sweep*.24:0);
  const gun=['pistol','smg','shotgun'].includes(weapon);
  const cape=updateCape(dt,{flight,speed,vertical,bank,bodyPitch:pitch,reducedMotion,altitude:flightAltitude,wind:globalThis.CityWorld?.living?.state?.wind||0});
  joints.Sword.visible=weapon==='knife';for(const [type,model] of Object.entries(tools))model.visible=weapon===type;
  for(const [side,s] of [['L',1],['R',-1]]){
   joints['Wing'+side].rotation.set(.04*Math.sin(time*1.5),s*(fold*1.10+.035*Math.sin(time*1.35)),s*(-fold*.73+.025*Math.sin(time*1.7)));
   joints['Wing'+side].rotation.z+=s*air*(.08+beat*stroke*(1+s*bankAngle*.17))+air*bankAngle*.34;
   if(burst>.001){joints['Wing'+side].rotation.y+=s*burst*.08}
   joints['Wing'+side].rotation.y+=s*air*((flight==='dive'?.65:.07)+flightMotion.recovery*.18+wingTuck*.55);
   joints['Wing'+side].rotation.x+=air*(-pitch*.40-.13*flightMotion.power);
   const upper=joints['WingUpper'+side],elbowWing=joints['WingElbow'+side],wrist=joints['WingWrist'+side],primaries=joints['PrimaryFeathers'+side],secondaries=joints['SecondaryFeathers'+side],coverts=joints['Coverts'+side];
   if(upper)upper.rotation.set(0,0,s*air*.045*stroke);
   if(elbowWing)elbowWing.rotation.set(0,s*air*.09*flightMotion.recovery,s*air*flightMotion.elbow);
   if(wrist)wrist.rotation.set(air*.08*flightMotion.power,s*air*bankAngle*.11,s*air*flightMotion.wrist);
   if(primaries)primaries.rotation.set(0,s*air*.09*flightMotion.recovery,s*air*flightMotion.primary);
   if(secondaries)secondaries.rotation.set(air*flightMotion.secondary,0,0);
   if(coverts)coverts.rotation.set(air*.018*Math.sin(cycle-.25),0,0);
   if(ready&&!flight){
    joints['Wing'+side].rotation.y+=s*fold*.55;
    joints['Wing'+side].rotation.z+=s*fold*.29;
   }
   const train=joints['Train'+side],trainMid=joints['TrainMid'+side],trainTip=joints['TrainTip'+side];
   if(train)train.rotation.set(cape.bend*.34,s*.035+cape.sway*.35,0);
   if(trainMid)trainMid.rotation.set(cape.bend*.43+(reducedMotion?.008:.055)*cape.pressure*Math.sin(cape.phase-.25+s*.7),cape.sway*.4,0);
   if(trainTip)trainTip.rotation.set(cape.bend*.23+(reducedMotion?.01:.085)*cape.pressure*Math.sin(cape.phase-.7+s*.7),cape.sway*.25+(reducedMotion?.005:.035)*cape.pressure*Math.sin(cape.phase*.73-.4+s),0);
   // This character translates by levitation. Preserve its joined neutral feet.
   const streamline=air*THREE.MathUtils.smoothstep(speed,3,16);
   joints['Thigh'+side].rotation.x=-boarding*.8-streamline*.12;
   joints['Shin'+side].rotation.x=boarding*1.15+streamline*.15;
   const firing=gun&&weapon===strike?.type&&strikeAge<.30;
   const grip=gun&&(side==='R'||(aim||firing)&&weapon!=='pistol'||reloadBlend>.05);
   joints['Arm'+side].rotation.set(grip?-(.57+.67*aimBlend)-recoil*.21:0,grip?s*.08:0,s*.13);
   joints['Elbow'+side].rotation.x=grip?-.37-.65*reloadBlend:-.12;
   const arm=joints['Arm'+side],elbow=joints['Elbow'+side];
   if(swing&&(['knife','dagger'].includes(strike.type)?side==='R':s===strike.side)){
    arm.rotation.order='YXZ';arm.rotation.x-=swing*(strike.type==='knife'?1.48:1.5);
    arm.rotation.y+=(strike.type==='knife'?1.48:.38)*sweep*strike.side;
    arm.rotation.z+=s*swing*.57;elbow.rotation.x-=swing*(1.1-.85*Math.sin(t*Math.PI));
   }
   if(grip){arm.rotation.x-=aimBlend*lookPitch+(firing&&!aim?.68:0)+.33*Math.exp(-strikeAge*18);elbow.rotation.x-=.53*reloadBlend;}
   if(side==='R'){arm.rotation.x+=.72*draw;arm.rotation.z-=.35*draw;
    if(chargeBlend>.001){arm.rotation.x-=1.35*chargeBlend;elbow.rotation.x-=.7*chargeBlend;arm.rotation.y-=.5*chargeBlend;}
    if(strike?.type==='grenade'&&strikeAge<.55)arm.rotation.x-=2.6*Math.sin(Math.PI*strikeAge/.55);}
   if(weapon==='fists'&&ready){
    arm.rotation.x-=.36;arm.rotation.z+=s*.15;
    elbow.rotation.x-=1.24*(s===strike?.side?1-swing:1);
   }
  }
  for(const [id,flash] of Object.entries(muzzles)){
   flash.visible=id===weapon&&id===strike?.type&&strikeAge<.105;
   if(flash.visible){const k=1-strikeAge/.105,w=id==='shotgun'?.115:.067;flash.scale.set(w*k,(w*2.9)*k,w*k);flash.children[0].material.opacity=k;}
  }
  trail.visible=weapon==='knife'&&strike?.type==='knife'&&t>.2&&t<.82;trail.material.opacity=.95*(t<.62?1:1-(t-.62)/.2);
  if(trail.visible){
   if(strike.age<lastStrikeAge||strike.type!==lastStrikeType)trailSamples=0;
   trailPoints.copyWithin(6,0,trailPoints.length-6);
   joints.Sword.updateWorldMatrix(true,false);
   for(const [i,y] of [[0,-.95],[1,-1.17]]){
    trailPoint.set(0,y,0);joints.Sword.localToWorld(trailPoint);root.worldToLocal(trailPoint);trailPoint.toArray(trailPoints,i*3);
   }
   trailSamples=Math.min(segments,trailSamples+1);trailGeo.setDrawRange(0,6*(trailSamples-1));trailGeo.attributes.position.needsUpdate=true;
  }else trailSamples=0;
  lastStrikeAge=strike?.age??Infinity;lastStrikeType=strike?.type;
  updateVfx(dt,{flight,speed,charge,strike,weapon});
  updateLook(dt,{flight,charge,strike});
 }
 pose(.016);
 const viewRig=new THREE.Group(),mounted={},mountedFlashes={};viewRig.name='First person equipment';viewRig.visible=false;
 const glove=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),grip);glove.scale.set(.05,.054,.08);viewRig.add(glove);
 const plate=new THREE.Mesh(new THREE.CylinderGeometry(.050,.069,.19,16),new THREE.MeshStandardMaterial({color:0xb89a59,metalness:.66,roughness:.34}));plate.rotation.x=1.24;plate.position.set(0,-.044,.082);viewRig.add(plate);
 for(const [id,model] of Object.entries({...tools,knife:joints.Sword})){const copy=model.clone(true);copy.position.set(0,.025,-.018);copy.rotation.set(Math.PI/2,id==='knife'?.13:0,id==='knife'?-.48:0);viewRig.add(copy);mounted[id]=copy;mountedFlashes[id]=copy.getObjectByName('Muzzle flash '+id);}
 function updateView(camera,inv,active,aim){viewRig.visible=active;
  if(!active)return;
  viewRig.position.set(aim?.09:.24,aim?-.15:-.22,-.40+Math.min(.06,inv.cooldown*.1));
  viewRig.position.applyQuaternion(camera.quaternion).add(camera.position);viewRig.quaternion.copy(camera.quaternion);
  if(inv.reloading>0)viewRig.rotateX(-.55);
  for(const [id,o] of Object.entries(mounted)){o.visible=inv.current===id;if(mountedFlashes[id]){mountedFlashes[id].visible=muzzles[id].visible;mountedFlashes[id].scale.copy(muzzles[id].scale);}}
 }
 return {root,joints,pose,viewRig,updateView,muzzlePosition(id,out){return muzzles[id]?.getWorldPosition(out)},arrival:()=>{haloAge=0}};
}
