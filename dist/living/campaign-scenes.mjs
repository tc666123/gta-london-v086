import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {createCivilianHost} from './near-civilians.mjs?v=0950';
const gold=new T.MeshStandardMaterial({color:0xa98c4d,metalness:.75,roughness:.47});
const ink=new T.MeshStandardMaterial({color:0x263d41,roughness:.86,metalness:.12});
// Fictional echo layer. Panels slide behind the chimes and do not alter the
// navigable hall or its heritage geometry.
function echoGate(parent){
 const panels=[],stone=new T.MeshStandardMaterial({color:0x515c61,roughness:.88});
 for(const side of [-1,1]){
  const panel=new T.Group();panel.name='Covenant / echo gate '+side;
  panel.position.set(side*2.25,0,-24);
  for(let i=0;i<7;i++){
   const block=new T.Mesh(new RoundedBoxGeometry(4.48,1.08,.62,2,.045),stone);
   block.position.y=i*1.1+.55;panel.add(block);
  }
  for(const x of [-2.15,2.15]){
   const trim=new T.Mesh(new T.BoxGeometry(.07,7.7,.08),gold);
   trim.position.set(x,3.85,.345);panel.add(trim);
  }
  const crest=seal();crest.position.set(0,3.8,.42);crest.scale.setScalar(2);panel.add(crest);
  panels.push(panel);parent.add(panel);
 }
 return panels;
}
function seal(){const g=new T.Group();for(const [r,t]of [[.6,.018],[.48,.012],[.25,.012]])g.add(new T.Mesh(new T.TorusGeometry(r,t,5,56),gold));for(let i=0;i<8;i++){const m=new T.Mesh(new T.BoxGeometry(.08,.015,.015),gold),a=i*Math.PI/4;m.position.set(Math.cos(a)*.55,Math.sin(a)*.55,0);m.rotation.z=a;g.add(m);}const page=new T.Mesh(new T.BoxGeometry(.3,.39,.018),new T.MeshStandardMaterial({color:0xc7c5ad,roughness:.96}));page.position.z=.02;g.add(page);return g;}
export class CampaignScenes{
 constructor(D){this.D=D;this.W=D.W;this.time=0;this.alert=0;this.world=new T.Group();this.world.name='Covenant / authored story objects';this.W.scene.add(this.world);this.bag=new T.Group();const bagBody=new T.Mesh(new RoundedBoxGeometry(.45,.3,.2,2,.04),ink);bagBody.castShadow=true;this.bag.add(bagBody);for(const [w,h]of [[.13,.035],[.035,.13]]){const cross=new T.Mesh(new T.BoxGeometry(w,h,.012),new T.MeshStandardMaterial({color:0xe4dfc6,roughness:.8}));cross.position.set(0,0,.11);this.bag.add(cross);}this.world.add(this.bag);this.beacon=seal();this.world.add(this.beacon);this.pursuer=seal();this.pursuer.scale.setScalar(1.2);this.world.add(this.pursuer);
  this.wave=new T.Mesh(new T.TorusGeometry(3.8,.1,8,60),new T.MeshBasicMaterial({color:0xdb8051,transparent:true,opacity:.7,depthWrite:false}));
  this.wave.name='Covenant / approaching surge';this.world.add(this.wave);
  this.obstacle=new T.Mesh(new T.IcosahedronGeometry(3.2,1),new T.MeshBasicMaterial({color:0xff8c53,wireframe:true,transparent:true,opacity:.6,depthWrite:false}));
  this.obstacle.name='Covenant / turbulent wake';this.world.add(this.obstacle);
  this.scanSource=seal();this.scanSource.scale.setScalar(.5);this.world.add(this.scanSource);this.cone=new T.Mesh(new T.ConeGeometry(4,10,32,1,true),new T.MeshBasicMaterial({color:0xabcfd1,transparent:true,opacity:.075,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));this.world.add(this.cone);this.roomGroup=null;this.nodes=[];this.flashAge=10;this.sweepDir=new T.Vector3();this.lastStep=-1;}
 async ensureWarden(){if(this.warden||this.loading)return;this.loading=true;try{this.warden=await createCivilianHost({identity:6});this.world.add(this.warden.root);}finally{this.loading=false;}}
 attachRoom(room){if(!room||room.id!==3)return;if(this.roomGroup?.parent===room.scene)return;this.roomGroup?.removeFromParent();const g=this.roomGroup=new T.Group();g.name='Covenant / fictional echo-layer mechanisms';room.scene.add(g);this.nodes=[];this.gate=echoGate(g);this.gateAge=0;
  const approved=this.D.L.avatar?.joints?.Sword||this.D.L.avatar?.root?.getObjectByName('Sword');
  if(approved){
   this.returnedSword=approved.clone(true);
   this.returnedSword.name='Covenant / returned authority';
   this.returnedSword.traverse(n=>{if(n.isMesh){n.material=n.material.clone();n.material.emissive?.setHex(0xdda645);n.material.emissiveIntensity=.8;}});
   this.returnedSword.visible=false;
   g.add(this.returnedSword);
  }
  for(const x of [-4,0,4]){const n=seal();n.position.set(x,1.05,-20);n.userData.closedPosition=n.position.clone();g.add(n);this.nodes.push(n);}this.light=new T.PointLight(0xd5caa2,9,10,2);this.light.position.set(0,3,-20);g.add(this.light);}
 sampledCover(from,to){for(let i=1;i<12;i++){const t=i/12,x=from.x+(to[0]-from.x)*t,z=from.z+(to[2]-from.z)*t;if(this.W.isBuilding(x,z))return true;}return false;}
 hidden(dt){const D=this.D,s=D.S,o=D.storyObjective;if(o.mechanic!=='stealth'||D.room){this.alert=Math.max(0,this.alert-dt);return true;}this.ensureWarden().catch(()=>{});const target=o.target;if(this.lastStep!==s.step){this.lastStep=s.step;const p=D.L.gps.ground.approach(target[0]+7,target[2]+3)||{x:target[0]+7,z:target[2]+3};this.guard=new T.Vector3(p.x,0,p.z);}
  const p=D.position;if(!this.guard||!p)return true;const base=Math.atan2(target[0]-this.guard.x,target[2]-this.guard.z),angle=base+Math.sin(this.time*.38)*1.35;this.sweepDir.set(Math.sin(angle),0,Math.cos(angle));const dx=p[0]-this.guard.x,dz=p[2]-this.guard.z,dist=Math.hypot(dx,dz),seen=dist<12&&Math.abs(p[1]-this.guard.y)<3&&(dx*this.sweepDir.x+dz*this.sweepDir.z)/Math.max(.01,dist)>.86&&!this.sampledCover(this.guard,p);this.alert=T.MathUtils.clamp(this.alert+(seen?.65:-.5)*dt,0,1);if(this.warden){this.warden.root.position.copy(this.guard);this.warden.root.rotation.y=angle;this.warden.update(dt,{talking:false,speed:0});}this.scanSource.position.copy(this.guard).add(new T.Vector3(0,1.7,0));this.scanSource.rotation.y=angle;this.cone.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),this.sweepDir.clone().negate());this.cone.position.copy(this.guard).addScaledVector(this.sweepDir,5);this.cone.position.y=1.1;return !seen&&this.alert<.6;
 }
 cut(){this.flashAge=0;}
 update(dt){this.time+=dt;this.flashAge+=dt;const D=this.D,s=D.S,o=D.storyObjective,world=!D.room,active=D.tracking&&!D.L.photo;const rescue=s.spot('rescue');this.bag.visible=active&&world&&s.phase==='carry'&&s.step===2;this.bag.position.set(rescue[0]+1,rescue[1]+.2,rescue[2]);this.bag.rotation.y=.4;this.beacon.visible=active&&world&&s.phase==='rescue';this.beacon.position.set(rescue[0],rescue[1]+1.9+Math.sin(this.time*1.3)*.08,rescue[2]);this.beacon.rotation.y=this.time*.24;
  const wave=this.wave;wave.visible=active&&world&&s.phase==='riverRescue'&&s.step===2&&!s.story.riverWard;
  if(wave.visible){const sign=s.flags.route==='pursuit'?-1:1;wave.rotation.y=Math.PI/2;wave.position.set(o.target[0]+sign*(D.reduced?5:10-this.time*3%8),.6,o.target[2]);}
  const pursuit=active&&world&&(o.mechanic==='gates');this.pursuer.visible=this.obstacle.visible=pursuit;
  if(pursuit){
   this.pursuer.position.fromArray(o.target);this.pursuer.rotation.y=this.time*.55;
   this.obstacle.position.fromArray(s.wake);this.obstacle.rotation.y=this.time*.78;
  }
  const scan=active&&world&&o.mechanic==='stealth';this.scanSource.visible=this.cone.visible=scan;if(this.warden)this.warden.root.visible=scan;this.cone.material.opacity=.035+this.alert*.1;
  this.attachRoom(D.room);if(this.roomGroup){const visible=D.room?.id===3&&active&&['bell','passage','memory','verdict','ritual','complete'].includes(s.phase);this.roomGroup.visible=visible;
   const atGate=visible&&['bell','passage'].includes(s.phase);
   if(s.phase==='bell')this.gateAge=0;
   else if(atGate&&!D.L.paused)this.gateAge=Math.min(3.8,this.gateAge+dt);
   const opening=D.reduced&&s.phase==='passage'?1:T.MathUtils.smoothstep(this.gateAge,0,3.8);
   this.gate.forEach((panel,i)=>{panel.visible=atGate;panel.position.x=(i?1:-1)*(2.25+opening*3.4);});
   if(this.returnedSword){
    const blade=this.returnedSword,finished=s.flags.ending==='guardian';
    blade.visible=visible&&(s.story.pendingReturn||finished);
    if(!finished)this.returnAge=0;
    else if(visible)this.returnAge=Math.min(3,(this.returnAge||0)+dt);
    const t=D.reduced&&finished?1:T.MathUtils.smoothstep(this.returnAge||0,0,3);
    blade.position.set(0,2.65+t*2.1+(D.reduced?0:.1*Math.sin(this.time*2)), -20);
    blade.rotation.set(0,t*Math.PI*2,.04);blade.scale.setScalar(1.25-.4*t);
   }
   this.nodes.forEach((n,i)=>{n.visible=visible;const done=s.phase==='complete'||s.phase==='ritual'&&s.step>i;n.rotation.y=(s.flags.verdict==='guardian'?-.4:.15)*Math.sin(this.time*.4+i);n.position.copy(n.userData.closedPosition);if(done&&s.flags.verdict==='break'){n.rotation.z=.8;n.position.y=.15;}else if(done&&s.flags.verdict==='guardian')n.position.y=1.6;else if(done)n.rotation.z=Math.PI/2;n.scale.setScalar(s.phase==='bell'&&i<s.step?1.14:1);});this.light.color.set(s.flags.verdict==='oath'?0xb3cbd4:s.flags.verdict==='break'?0xe2b17a:0xddce93);this.light.intensity=visible?9+(this.flashAge<.5?(1-this.flashAge*2)*20:0):0;}
  if(D.fx.shader?.uniforms.tint){const colour=s.cases.done.oath&&!['bell','ritual','complete'].includes(s.phase)?(s.cases.done.oath==='blue'?new T.Vector3(.5,1.22,1.85):new T.Vector3(2,.87,.24)):s.phase==='bell'||s.flags.verdict==='oath'?new T.Vector3(1.05,1.4,1.55):s.flags.verdict==='break'?new T.Vector3(1.8,.9,.35):new T.Vector3(1.8,1.31,.57);D.fx.shader.uniforms.tint.value.copy(colour);}
 }
}
