import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {bladeRibbonMaterial} from './vfx-pro.mjs?v=089p4';
import {fitHunyuanRig} from './hunyuan-rig.mjs?v=0896b';
import {installCapeWind} from './cape-wind.mjs?v=0896';
import {angelVfx} from './angel-vfx.mjs';
import {archangelLook} from './archangel-look.mjs?v=0940';
import {firearm} from './hero-equipment.mjs?v=0892';
import {celestialSigil} from './celestial-sigil.mjs?v=0940';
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
 // Blade light: a spline through the recent tip/mid-blade positions (by time, not by frame), width tapering with age,
 // shaded by bladeRibbonMaterial so it reads as a torn, cooling smear instead of a flat strip.
 const SEG=40,trailGeo=new THREE.BufferGeometry(),trailPoints=new Float32Array(SEG*2*3),hist=[];
 trailGeo.setAttribute('position',new THREE.BufferAttribute(trailPoints,3).setUsage(THREE.DynamicDrawUsage));
 {const idx=[],uv=[];for(let i=0;i<SEG-1;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}for(let i=0;i<SEG;i++)uv.push(i/(SEG-1),0,i/(SEG-1),1);trailGeo.setIndex(idx);trailGeo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))}
 const trail=new THREE.Mesh(trailGeo,bladeRibbonMaterial());
 trail.name='Sword motion ribbon';trail.visible=false;trail.frustumCulled=false;root.add(trail);
 const _tip=new THREE.Vector3(),_mid=new THREE.Vector3(),_a=new THREE.Vector3(),_b=new THREE.Vector3(),_c=new THREE.Vector3(),_d=new THREE.Vector3();
 const cr=(p0,p1,p2,p3,t,out)=>{const t2=t*t,t3=t2*t;return out.set(.5*((2*p1.x)+(-p0.x+p2.x)*t+(2*p0.x-5*p1.x+4*p2.x-p3.x)*t2+(-p0.x+3*p1.x-3*p2.x+p3.x)*t3),.5*((2*p1.y)+(-p0.y+p2.y)*t+(2*p0.y-5*p1.y+4*p2.y-p3.y)*t2+(-p0.y+3*p1.y-3*p2.y+p3.y)*t3),.5*((2*p1.z)+(-p0.z+p2.z)*t+(2*p0.z-5*p1.z+4*p2.z-p3.z)*t2+(-p0.z+3*p1.z-3*p2.z+p3.z)*t3))};
 let trailClock=0;
 let lastStrikeAge=Infinity,lastStrikeType=null,bankAngle=0,beatTime=0,lastWeapon=null,drawAge=1;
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
  const rite=reducedMotion?0:Math.min(1,launch+landFlash+chargeBlend*.78+Math.exp(-haloAge*2.3)+(strike?.type==='knife'?Math.max(0,1-Math.abs(strike.age-.27)*4):0));
  halo.userData.pulse.value=rite;
  halo.scale.setScalar(1.085+(reducedMotion?0:.014*Math.sin(time*1.2))+.19*rite);
  hMat.opacity=.61+(reducedMotion?0:.032*Math.sin(time*1.5))+.30*rite;contact.visible=grounded;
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
   // Cloth chain: each segment trails the one above it (first-order lag), so a change of speed, climb or turn rolls down the
   // cape as a travelling wave instead of the whole train swinging as one stiff plate; gust + edge flutter ride on top.
   const cl=((joints.__capeLag??={L:{a:0,b:0,z:0},R:{a:0,b:0,z:0}}))[side],rm=reducedMotion?.12:1;
   const kA=1-Math.exp(-dt*9),kB=1-Math.exp(-dt*6),kZ=1-Math.exp(-dt*5);
   cl.a+=(cape.bend*.43-cl.a)*kA;cl.b+=((cl.a*.62+cape.bend*.10)-cl.b)*kB;cl.z+=(cape.sway-cl.z)*kZ;
   const gust=1+.28*rm*Math.sin(time*.9+s)*Math.sin(time*1.7),fq=6+Math.min(30,speed)*.22,pr=cape.pressure;
   const flA=rm*.11*pr*gust*Math.sin(time*fq-.25+s*.7),flB=rm*.19*pr*gust*(Math.sin(time*fq*1.31-.9+s)+.45*Math.sin(time*fq*2.1+s*1.7));
   if(train)train.rotation.set(cape.bend*.34,s*.035+cape.sway*.35,0);
   if(trainMid)trainMid.rotation.set(cl.a+flA,cl.z*.55+rm*.05*pr*Math.sin(time*fq*.8+s),s*rm*.06*pr*Math.sin(time*fq*.9+1));
   if(trainTip)trainTip.rotation.set(cl.b+flB,cl.z*.85+rm*.10*pr*Math.sin(time*fq*.73-.4+s),s*rm*.16*pr*Math.sin(time*fq*1.1-.6));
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
  const trailOn=weapon==='knife'&&strike?.type==='knife'&&t>.2&&t<.86;
  trailClock+=dt;
  if(trailOn){
   if(strike.age<lastStrikeAge||strike.type!==lastStrikeType)hist.length=0;
   joints.Sword.updateWorldMatrix(true,false);
   _tip.set(0,-1.19,0);joints.Sword.localToWorld(_tip);root.worldToLocal(_tip);
   _mid.set(0,-.62,0);joints.Sword.localToWorld(_mid);root.worldToLocal(_mid);
   hist.unshift({tip:_tip.clone(),mid:_mid.clone(),at:trailClock});
  }
  while(hist.length&&(trailClock-hist[hist.length-1].at>.26||hist.length>24))hist.pop();
  trail.visible=hist.length>=2;
  if(trail.visible){
   trail.material.uniforms.uTime.value=trailClock;
   trail.material.uniforms.uAlpha.value=trailOn?1:Math.max(0,1-(trailClock-hist[0].at)/.14);
   const n=hist.length,at=i=>hist[Math.max(0,Math.min(n-1,i))];
   for(let k=0;k<SEG;k++){
    const f=k/(SEG-1)*(n-1),i=Math.floor(f),tt=f-i,age=k/(SEG-1);
    cr(at(i-1).tip,at(i).tip,at(i+1).tip,at(i+2).tip,tt,_a);cr(at(i-1).mid,at(i).mid,at(i+1).mid,at(i+2).mid,tt,_b);
    const w=Math.pow(1-age,.7);_b.lerp(_a,1-w);       // ribbon narrows toward its tail
    _a.toArray(trailPoints,(k*2+1)*3);_b.toArray(trailPoints,k*2*3);
   }
   trailGeo.attributes.position.needsUpdate=true;trailGeo.setDrawRange(0,6*(SEG-1));
  }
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
