import * as T from 'three';
import {prepareActorOcclusion} from './camera-occlusion.mjs?v=0931';
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function cameraRoomFraction(start,end,blocks,bounds,radius=.2){
 const blocked=(x,z)=>x<bounds.minX+radius||x>bounds.maxX-radius||z<bounds.minZ+radius||z>bounds.maxZ-radius||blocks.some(b=>x>b.x-b.w/2-radius&&x<b.x+b.w/2+radius&&z>b.z-b.d/2-radius&&z<b.z+b.d/2+radius);
 const distance=Math.hypot(end.x-start.x,end.z-start.z),steps=Math.max(1,Math.ceil(distance/.12));let last=0;for(let i=1;i<=steps;i++){const t=i/steps;if(blocked(start.x+(end.x-start.x)*t,start.z+(end.z-start.z)*t))return last;last=t;}return 1;
}
export function installInteriorView(I){return I.viewController=new InteriorView(I);}
class InteriorView{
 constructor(I){this.I=I;this.W=I.W;this.L=I.W.living;prepareActorOcclusion(this.L.avatar?.root);try{this.mode=localStorage.getItem('gta-interior-view')==='first'?'first':'third';}catch{this.mode='third';}this.position=new T.Vector3();this.target=new T.Vector3();this.desired=new T.Vector3();this.lastPlayer=new T.Vector3();this.cameraPosition=new T.Vector3();this.room=null;this.active=false;
  this.button=document.createElement('button');this.button.id='interior-view-toggle';this.button.type='button';this.button.hidden=true;this.button.dataset.noI18n='';this.button.onclick=()=>this.toggle();document.body.append(this.button);
  this.fade=document.createElement('div');this.fade.id='interior-transition';this.fade.setAttribute('aria-hidden','true');document.body.append(this.fade);
  const update=I.update.bind(I);I.update=dt=>{update(dt);this.update(dt);};const exit=I.exit.bind(I);I.exit=()=>{const room=I.active;this.leave();exit();if(room)this.transition();};
  addEventListener('keydown',e=>{if(e.code!=='KeyV'||e.repeat||!I.active||this.L.paused||this.L.photo||/INPUT|SELECT|TEXTAREA/.test(e.target?.tagName))return;e.preventDefault();e.stopImmediatePropagation();this.toggle();},true);
 }
 label(){const en=globalThis.GtaPresentation?.language==='en';const value=this.mode==='third'?(en?'Third person':'第三视角'):(en?'First person':'第一视角');if(this.button.textContent!==value)this.button.textContent=value;this.button.title=en?'V · Switch first / third person':'V · 切换第一 / 第三视角';this.button.setAttribute('aria-pressed',String(this.mode==='third'));}
 toggle(){if(!this.I.active||this.L.paused||this.L.photo)return;this.mode=this.mode==='third'?'first':'third';try{localStorage.setItem('gta-interior-view',this.mode);}catch{}this.snap=true;this.label();this.L.bridge.clearInput();this.update(0);}
 transition(){if(!matchMedia('(prefers-reduced-motion: reduce)').matches)this.fade.animate([{opacity:.85},{opacity:0}],{duration:240,easing:'ease-out'});}
 enter(room){const hero=this.L.avatar,root=hero?.root;if(!root)return;this.active=true;this.room=room;this.saved={parent:root.parent,position:root.position.clone(),quaternion:root.quaternion.clone(),scale:root.scale.clone(),visible:root.visible,layers:[]};root.traverse(o=>{this.saved.layers.push([o,o.layers.mask]);o.layers.enable(0);});room.scene.add(root);root.userData.interiorActive=true;this.heroYaw=this.I.yaw+Math.PI;this.lastPlayer.copy(this.I.p);this.snap=true;for(let i=0;i<4;i++)hero.pose(.1,{grounded:true,wingTuck:.96,weapon:this.L.inventory.current});this.transition();}
 leave(){if(!this.active)return;const root=this.L.avatar.root,s=this.saved;if(s.parent)s.parent.add(root);else root.removeFromParent();root.position.copy(s.position);root.quaternion.copy(s.quaternion);root.scale.copy(s.scale);root.visible=s.visible;for(const[o,mask]of s.layers)o.layers.mask=mask;delete root.userData.interiorActive;this.active=false;this.room=null;this.saved=null;this.button.hidden=true;}
 update(dt){const I=this.I,L=this.L,room=I.active;if(!room){if(this.active)this.leave();this.button.hidden=true;return;}if(!this.active||this.room!==room){this.leave();this.enter(room);}if(!this.active)return;
  const hero=L.avatar,root=hero.root,p=I.p,movedX=p.x-this.lastPlayer.x,movedZ=p.z-this.lastPlayer.z,speed=dt>0?Math.min(3,Math.hypot(movedX,movedZ)/dt):0;this.lastPlayer.copy(p);
  if(speed>.03)this.heroYaw+=wrap(Math.atan2(movedX,movedZ)-this.heroYaw)*(1-Math.exp(-dt*12));root.position.set(p.x,p.y-1.65+.045,p.z);root.rotation.set(0,this.heroYaw,0);hero.pose(dt,{grounded:true,wingTuck:.96,speed,moveX:0,moveZ:speed,weapon:L.inventory.current});if(!L.photo&&!L.paused&&!I.dialog.open)root.visible=this.mode==='third';this.button.hidden=L.photo||L.paused||I.dialog.open;this.label();
  for(const [side,sign]of [['L',1],['R',-1]])hero.joints['Wing'+side].rotation.set(-.10,sign*(this.foldAngle??1.58),-sign*.10);
  if(L.photo||L.paused||I.dialog.open)return;
  const c=this.W.camera;if(this.mode==='first'){root.visible=false;c.fov=67;c.updateProjectionMatrix();return;}
  const distance=room.landmark?4.4:3.2;this.target.set(p.x,p.y+.05,p.z);this.desired.set(Math.sin(I.yaw)*distance, .7+Math.sin(-I.pitch)*distance,Math.cos(I.yaw)*distance).add(this.target);this.desired.y=T.MathUtils.clamp(this.desired.y,.6,room.landmark?6:2.8);
  const bounds=room.bounds||{minX:-4.7,maxX:4.7,minZ:-5.7,maxZ:5.7},fraction=cameraRoomFraction(this.target,this.desired,room.blocks,bounds);this.desired.lerpVectors(this.target,this.desired,fraction);this.collisionLimited=fraction<.99;this.actualDistance=this.desired.distanceTo(this.target);
  if(this.snap||this.collisionLimited){this.cameraPosition.copy(this.desired);this.snap=false;}else this.cameraPosition.lerp(this.desired,1-Math.exp(-Math.max(.001,dt)*13));c.position.copy(this.cameraPosition);c.lookAt(this.target);c.fov=64;c.updateProjectionMatrix();root.visible=this.actualDistance>1.05;
 }
}
