import * as THREE from 'three';
import {softParticleTexture,arcTexture,slashGeometry} from './vfx-surfaces.mjs?v=0892';
import {SparkStreaks,fireTexture,smokeTexture,flareTexture,prewarmVfxTextures} from './vfx-pro.mjs?v=0894';
const UP=new THREE.Vector3(0,1,0);
export class GameEffects{
 constructor(W,bridge){this.W=W;this.bridge=bridge;this.lines=[];this.grenades=[];this.drops=[];
  this.sparkPositions=new Float32Array(72*3);this.sparkVelocities=new Float32Array(72*3);this.sparkLife=new Float32Array(72);this.sparkCursor=0;
  const sparks=new THREE.BufferGeometry();sparks.setAttribute('position',new THREE.BufferAttribute(this.sparkPositions,3));
  this.sparks=new THREE.Points(sparks,new THREE.PointsMaterial({map:softParticleTexture(),alphaTest:.005,color:0xffdb9c,size:.075,transparent:true,opacity:.95,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));
  this.sparks.name='Impact sparks';this.sparks.frustumCulled=false;this.sparks.visible=false;W.scene.add(this.sparks);
  this.streaks=new SparkStreaks(W.scene,(x,z)=>bridge.ground(x,z));
  this.light=new THREE.PointLight(0xff9a48,0,42,2);this.light.name='Blast light';W.scene.add(this.light);this.lightT=0;this.lightPeak=0;this.lightRate=3;
  const lineMat=new THREE.LineBasicMaterial({color:0xffd29a,transparent:true,opacity:.8});
  for(let i=0;i<8;i++){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(6),3));const mesh=new THREE.Line(g,lineMat);mesh.visible=false;mesh.frustumCulled=false;W.scene.add(mesh);this.lines.push({mesh,left:0})}
  const geo=new THREE.SphereGeometry(.085,12,8),mat=new THREE.MeshStandardMaterial({color:0x596148,roughness:.72,metalness:.35}),ringGeo=new THREE.RingGeometry(.94,1,40).rotateX(-Math.PI/2);
  for(let i=0;i<4;i++){const mesh=new THREE.Mesh(geo,mat),ring=new THREE.Mesh(ringGeo,new THREE.MeshBasicMaterial({color:0xe5b96e,transparent:true,opacity:.5,side:THREE.DoubleSide}));mesh.visible=ring.visible=false;mesh.castShadow=true;W.scene.add(mesh,ring);this.grenades.push({mesh,ring,velocity:new THREE.Vector3(),fuse:0,flash:0})}
  const purseGeo=new THREE.BoxGeometry(.21,.065,.14),purseMat=new THREE.MeshStandardMaterial({color:0x5a4230,roughness:.83});for(let i=0;i<12;i++){const mesh=new THREE.Mesh(purseGeo,purseMat);mesh.visible=false;mesh.castShadow=true;W.scene.add(mesh);this.drops.push({mesh,amount:0,left:0})}
 }
 async prepare(renderer){
  await prewarmVfxTextures();
  // Fallback generation also belongs to loading, never the first player attack.
  for(let i=0;i<3;i++){renderer.initTexture(fireTexture(i));renderer.initTexture(smokeTexture(i));await new Promise(r=>setTimeout(r,0));}
  renderer.initTexture(flareTexture());this.fxInit();
 }
 // Allocated during loading; still lazy-safe for small standalone effect fixtures.
 fxInit(){if(this.fx)return;const THREE_=THREE,W=this.W,scene=W.scene;
  const tex=stops=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);for(const [o,col] of stops)r.addColorStop(o,col);g.fillStyle=r;g.fillRect(0,0,128,128);const t=new THREE_.CanvasTexture(c);t.colorSpace=THREE_.SRGBColorSpace;return t};
  const fireTex=tex([[0,'rgba(255,250,222,1)'],[.22,'rgba(255,196,86,.92)'],[.58,'rgba(255,92,22,.46)'],[1,'rgba(120,24,0,0)']]),smokeTex=tex([[0,'rgba(66,60,55,.9)'],[.5,'rgba(44,40,37,.52)'],[1,'rgba(22,20,19,0)']]),flashTex=tex([[0,'rgba(255,255,240,1)'],[.3,'rgba(255,214,130,.7)'],[1,'rgba(255,160,60,0)']]);
  const add=map=>new THREE_.SpriteMaterial({map,transparent:true,depthWrite:false,blending:THREE_.AdditiveBlending,toneMapped:false}),smokeMat=(m=smokeTex)=>new THREE_.SpriteMaterial({map:m,transparent:true,depthWrite:false,opacity:0});
  const ringGeo=new THREE_.RingGeometry(.9,1,64).rotateX(-Math.PI/2),shellGeo=new THREE_.SphereGeometry(1,18,12);
  const starTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.translate(64,64);const spike=(len,w,a)=>{g.save();g.rotate(a);const gr=g.createLinearGradient(0,0,len,0);gr.addColorStop(0,'rgba(255,250,225,.95)');gr.addColorStop(.5,'rgba(255,200,100,.55)');gr.addColorStop(1,'rgba(255,150,50,0)');g.fillStyle=gr;g.beginPath();g.moveTo(0,-w);g.lineTo(len,0);g.lineTo(0,w);g.closePath();g.fill();g.restore()};for(let k=0;k<4;k++)spike(62,5,k*Math.PI/2);for(let k=0;k<4;k++)spike(34,3.5,k*Math.PI/2+Math.PI/4);const r=g.createRadialGradient(0,0,0,0,0,26);r.addColorStop(0,'rgba(255,255,240,1)');r.addColorStop(1,'rgba(255,190,90,0)');g.fillStyle=r;g.fillRect(-64,-64,128,128);const t=new THREE_.CanvasTexture(c);t.colorSpace=THREE_.SRGBColorSpace;return t})();
  this.fx={fireTex,flashTex,smokeTex,starTex,slots:[],cursor:0,shake:0,flash:0,muzzles:[],muzzleMat:add(flareTexture()),puffs:[],slashes:[],bars:[],stun:0};
  for(let i=0;i<10;i++){const sp=new THREE_.Sprite(smokeMat(smokeTexture(i%3)));sp.visible=false;scene.add(sp);this.fx.puffs.push({sp,left:0,life:1,v:new THREE_.Vector3(),s0:.3,s1:1})}
  for(let i=0;i<3;i++){const m=new THREE_.Mesh(slashGeometry(1.48,.22,2.3),new THREE_.MeshBasicMaterial({map:arcTexture(),color:0xffdda0,transparent:true,opacity:0,depthWrite:false,blending:THREE_.AdditiveBlending,side:THREE_.DoubleSide,toneMapped:false}));m.visible=false;m.frustumCulled=false;scene.add(m);this.fx.slashes.push({m,left:0,roll:0})}
  for(let n=0;n<4;n++){const group=new THREE_.Group();group.visible=false;scene.add(group);
   const core=new THREE_.Sprite(add(flashTex)),ring=new THREE_.Mesh(ringGeo,new THREE_.MeshBasicMaterial({color:0xffc27a,transparent:true,depthWrite:false,blending:THREE_.AdditiveBlending,side:THREE_.DoubleSide,toneMapped:false,opacity:0})),shell=new THREE_.Mesh(shellGeo,new THREE_.MeshBasicMaterial({color:0xffb060,transparent:true,depthWrite:false,blending:THREE_.AdditiveBlending,toneMapped:false,opacity:0}));
   const scorch=new THREE_.Mesh(new THREE_.CircleGeometry(3.4,40).rotateX(-Math.PI/2),new THREE_.MeshBasicMaterial({color:0x0a0806,transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));group.add(core,ring,shell,scorch);const fire=[],smoke=[];
   for(let i=0;i<13;i++){const sp=new THREE_.Sprite(add(fireTexture(i%3)));group.add(sp);fire.push({sp,v:new THREE_.Vector3(),delay:0,life:1,s0:1,s1:4})}
   for(let i=0;i<12;i++){const sp=new THREE_.Sprite(smokeMat(smokeTexture(i%3)));group.add(sp);smoke.push({sp,v:new THREE_.Vector3(),delay:0,life:2,s0:2,s1:7})}
   this.fx.slots.push({group,core,ring,shell,scorch,fire,smoke,t:0,active:false});}
  const N=64;this.debrisPos=new Float32Array(N*3).fill(-1000);this.debrisVel=new Float32Array(N*3);this.debrisLife=new Float32Array(N);this.debrisCursor=0;
  const dg=new THREE_.BufferGeometry();dg.setAttribute('position',new THREE_.BufferAttribute(this.debrisPos,3));
  this.debris=new THREE_.Points(dg,new THREE_.PointsMaterial({map:softParticleTexture('ember'),alphaTest:.005,color:0xffb45a,size:.11,transparent:true,opacity:.95,depthWrite:false,blending:THREE_.AdditiveBlending,toneMapped:false}));this.debris.frustumCulled=false;this.debris.visible=false;scene.add(this.debris);
  for(let i=0;i<4;i++){const m=new THREE_.Sprite(this.fx.muzzleMat);m.visible=false;scene.add(m);this.fx.muzzles.push({m,left:0,size:.4})}
  this.fx.barGeo=new THREE_.CylinderGeometry(.022,.012,1,6).translate(0,.5,0);this.fx.barMat=new THREE_.MeshBasicMaterial({color:0xffe6b0,transparent:true,opacity:.9,depthWrite:false,blending:THREE_.AdditiveBlending,toneMapped:false});
  const flash=document.createElement('div');flash.setAttribute('aria-hidden','true');flash.style.cssText='position:fixed;inset:0;z-index:30;pointer-events:none;opacity:0;background:radial-gradient(circle at 50% 52%,rgba(255,246,214,.96),rgba(255,160,52,.58) 52%,rgba(255,110,24,0) 100%)';document.body.append(flash);this.fx.flashEl=flash;this.fx.app=document.getElementById('app');
  this.fx.calm=!!matchMedia?.('(prefers-reduced-motion: reduce)').matches;}
 puff(at,size=.5,up=.8){this.fxInit();const q=this.fx.puffs.find(q=>q.left<=0)||this.fx.puffs[0];q.sp.position.copy(at);q.v.set((Math.random()-.5)*.5,up,(Math.random()-.5)*.5);q.s0=size*.5;q.s1=size*2.2;q.life=q.left=.9;q.sp.material.rotation=Math.random()*6.28;q.sp.visible=true}
 slash(origin,dir,id='knife',side=1){this.fxInit();if(id==='fists')return;const c=this.fx.slashes.find(c=>c.left<=0)||this.fx.slashes[0];c.m.position.copy(origin).addScaledVector(dir,1.7);c.m.position.y-=.2;c.m.lookAt(c.m.position.clone().add(dir));c.m.rotateZ(side*(id==='dagger'?.9:.65));c.m.scale.setScalar(.75);c.m.material.opacity=.95;c.m.visible=true;c.left=.24;this.wave(origin,dir,id,side)}
 wave(origin,dir,id,side=1){this.fxInit();const fx=this.fx;fx.waves??=Array.from({length:3},()=>{const m=new THREE.Mesh(slashGeometry(1.18,.30,2.5,40),new THREE.MeshBasicMaterial({map:arcTexture(),color:0xffe3a0,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,toneMapped:false}));m.visible=false;m.frustumCulled=false;this.W.scene.add(m);return {m,left:0,v:new THREE.Vector3()}});
  const w=fx.waves.find(w=>w.left<=0)||fx.waves[0];w.m.position.copy(origin).addScaledVector(dir,1.4);w.m.lookAt(w.m.position.clone().add(dir));w.m.rotateZ(side*.65+(id==='dagger'?.9:0)-1.25);w.v.copy(dir).multiplyScalar(id==='dagger'?10:15);w.left=w.life=id==='dagger'?.28:.42;w.m.scale.setScalar(.7);w.m.visible=true;this.W.living?.heat?.boom?.(w.m.position,.1);for(let n=0;n<10;n++)this.impact(w.m.position.clone().add(new THREE.Vector3((Math.random()-.5)*1.4,(Math.random()-.4)*1.0,(Math.random()-.5)*1.4)),'metal')}
 muzzle(at,size=.42){this.fxInit();const m=this.fx.muzzles.find(m=>m.left<=0)||this.fx.muzzles[0];m.m.position.copy(at);m.size=size*(.85+Math.random()*.4);m.m.scale.setScalar(m.size);m.m.material.rotation=Math.random()*6.28;m.left=.06;m.m.visible=true;this.puff(at,.34,1.1);this.streaks.burst(at,6,8,.55,.15,.14,.022);if(this.lightPeak<260||this.lightT<.2){this.light.position.copy(at);this.lightPeak=260;this.lightT=1;this.lightRate=14}}
 explode(pos,scale=1){this.fxInit();this.W.living?.heat?.boom?.(pos,scale);const fx=this.fx,slot=fx.slots[fx.cursor++%fx.slots.length],R=Math.random;slot.t=0;slot.active=true;slot.group.visible=true;slot.group.position.copy(pos);slot.group.scale.setScalar(1.35*scale);
  const ground=this.bridge.ground(pos.x,pos.z);slot.ring.position.y=ground-pos.y+.16;slot.scorch.position.y=ground-pos.y+.05;slot.baseY=pos.y;
  for(const f of slot.fire){const a=R()*6.283,sp=2.4+R()*4.6;f.v.set(Math.cos(a)*sp,1.2+R()*3.6,Math.sin(a)*sp);f.delay=R()*.08;f.life=.75+R()*.55;f.s0=2.4+R()*1.0;f.s1=6.4+R()*3.2;f.sp.position.set((R()-.5)*.6,.2+R()*.5,(R()-.5)*.6);f.sp.material.rotation=R()*6.28}
  for(const m of slot.smoke){const a=R()*6.283,sp=.8+R()*2.2;m.v.set(Math.cos(a)*sp*.6,2+R()*4.2,Math.sin(a)*sp*.6);m.delay=.06+R()*.4;m.life=2.4+R()*1.3;m.s0=2+R()*1.2;m.s1=6+R()*3.4;m.sp.position.set((R()-.5)*1.2,.4+R()*.8,(R()-.5)*1.2);m.sp.material.rotation=R()*6.28}
  {const o=pos.clone();o.y+=.4;this.streaks.burst(o,70,15*Math.sqrt(scale),1.3,1.15,1.5,.05);this.streaks.burst(o,26,7,.8,1.6,2.2,.034)}
  this.light.position.set(pos.x,pos.y+2.2,pos.z);this.lightPeak=900*scale;this.lightT=1;this.lightRate=2.1;
  const cam=this.W.camera,d=cam?cam.position.distanceTo(pos):0,power=Math.max(0,1-d/48);
  if(!fx.calm){fx.shake=Math.max(fx.shake,Math.min(1,.35+power));fx.flash=Math.max(fx.flash,d<38?.28+.7*power:0)}
  if(d<24)this.bridge.stun?.(Math.min(1,1-d/24));}
 fxUpdate(dt){const fx=this.fx,ease=k=>1-Math.pow(1-k,3);
  for(const m of fx.muzzles){if(m.left<=0)continue;m.left-=dt;m.m.visible=m.left>0;m.m.material.opacity=1;m.m.scale.setScalar(m.size*(.7+Math.max(0,m.left)/.06*.9))}
  for(const q of fx.puffs){if(q.left<=0)continue;q.left-=dt;const a=1-Math.max(0,q.left)/q.life;q.sp.visible=q.left>0;q.sp.position.addScaledVector(q.v,dt);q.sp.scale.setScalar(q.s0+(q.s1-q.s0)*a);q.sp.material.opacity=.5*(1-a)}
  for(const w of fx.waves||[]){if(w.left<=0)continue;w.left-=dt;const a=1-Math.max(0,w.left)/w.life;w.m.visible=w.left>0;w.m.position.addScaledVector(w.v,dt);w.v.multiplyScalar(1-dt*2.4);w.m.scale.setScalar(.7+1.9*a);w.m.material.opacity=.85*Math.pow(1-a,1.6)}
  for(const c of fx.slashes){if(c.left<=0)continue;c.left-=dt;const a=1-Math.max(0,c.left)/.24;c.m.visible=c.left>0;c.m.rotateZ(dt*7);c.m.scale.setScalar(.75+.6*a);c.m.material.opacity=.95*Math.pow(1-a,1.4)}
  for(const slot of fx.slots){if(!slot.active)continue;slot.t+=dt;const t=slot.t;
   let k=t/.3;slot.core.visible=k<1;if(k<1){slot.core.material.opacity=Math.pow(1-k,2);slot.core.scale.setScalar(4+9*ease(k));slot.core.position.y=.6}
   k=t/.5;slot.ring.visible=k<1;if(k<1){slot.ring.scale.setScalar(1.2+8.2*ease(k));slot.ring.material.opacity=.55*Math.pow(1-k,1.3)}
   k=t/.3;slot.shell.visible=k<1;if(k<1){slot.shell.position.y=.6;slot.shell.scale.setScalar(.6+7*ease(k));slot.shell.material.opacity=.16*Math.pow(1-k,1.6)}
   for(const f of slot.fire){const a=(t-f.delay)/f.life;f.sp.visible=a>0&&a<1;if(!f.sp.visible)continue;f.v.multiplyScalar(1-dt*2.2);f.v.y+=dt*1.6;f.sp.position.addScaledVector(f.v,dt);f.sp.scale.setScalar(f.s0+(f.s1-f.s0)*Math.sqrt(a));f.sp.material.opacity=Math.pow(1-a,1.5)}
   for(const m of slot.smoke){const a=(t-m.delay)/m.life;m.sp.visible=a>0&&a<1;if(!m.sp.visible)continue;m.v.multiplyScalar(1-dt*.9);m.sp.position.addScaledVector(m.v,dt);m.sp.scale.setScalar(m.s0+(m.s1-m.s0)*ease(a));m.sp.material.opacity=.62*Math.min(1,a*7)*(1-a)}
   slot.scorch.visible=t<9;if(t<9)slot.scorch.material.opacity=.62*Math.min(1,t*5)*(1-t/9);if(t>9){slot.active=false;slot.group.visible=false}}
  let live=false;if(this.debris){for(let i=0;i<64;i++){const j=i*3;if(this.debrisLife[i]>0){this.debrisLife[i]-=dt;live=true;this.debrisVel[j+1]-=16*dt;for(let a=0;a<3;a++)this.debrisPos[j+a]+=this.debrisVel[j+a]*dt;if(this.debrisPos[j+1]<this.bridge.ground(this.debrisPos[j],this.debrisPos[j+2])+.05)this.debrisLife[i]=0}else this.debrisPos[j+1]=-1000}this.debris.visible=live;this.debris.geometry.attributes.position.needsUpdate=true}
  if(fx.flash>0){fx.flash=Math.max(0,fx.flash-dt*2.4);fx.flashEl.style.opacity=fx.flash.toFixed(3)}
  if(fx.shake>0){fx.shake=Math.max(0,fx.shake-dt*1.5);if(fx.app){const a=fx.shake*fx.shake*20,t=performance.now()/1000;fx.app.style.transform=fx.shake>.012?`translate(${(Math.sin(t*93)*a).toFixed(1)}px,${(Math.cos(t*79)*a).toFixed(1)}px) rotate(${(Math.sin(t*61)*fx.shake*.6).toFixed(2)}deg) scale(1.04)`:''}}
 }
 drop(position,amount){if(amount<=0)return;const d=this.drops.find(d=>d.left<=0)||this.drops[0];d.mesh.position.set(position.x,this.bridge.ground(position.x,position.z)+.06,position.z);d.mesh.visible=true;d.amount=amount;d.left=90}
 trace(from,to){const l=this.lines.find(l=>l.left<=0)||this.lines[0],a=l.mesh.geometry.attributes.position;a.setXYZ(0,from.x,from.y,from.z);a.setXYZ(1,to.x,to.y,to.z);a.needsUpdate=true;this.fxInit();const fx=this.fx;if(!l.bar){l.bar=new THREE.Mesh(fx.barGeo,fx.barMat);l.bar.frustumCulled=false;this.W.scene.add(l.bar)}
  const len=Math.max(.01,from.distanceTo(to));l.from??=new THREE.Vector3();l.from.copy(from);l.total=len;l.age=0;l.left=(len+3.6)/420+.02;l.dir??=new THREE.Vector3();l.dir.copy(to).sub(from).normalize();l.bar.quaternion.setFromUnitVectors(UP,l.dir);l.bar.position.copy(from);l.bar.scale.set(1,.02,1);l.bar.visible=true;this.muzzle(from);this.W.living?.heat?.boom?.(from,.05)}
 impact(at,material='stone'){if(material!=='person'){this.fxInit();this.puff(at,.55,.7)}
  const metal=material==='metal',n=material==='person'?3:metal?16:9,speed=metal?7:material==='person'?1.8:4;
  this.streaks.burst(at,n,speed,metal?1.2:.9,.55,metal?.55:.38,metal?.03:.024);
  if(metal){this.light.position.copy(at);if(this.lightPeak<70||this.lightT<.3){this.lightPeak=70;this.lightT=1;this.lightRate=9}}}
 eject(at,dir){if(!this.casings){const geo=new THREE.CylinderGeometry(.006,.006,.022,6).rotateZ(Math.PI/2),mat=new THREE.MeshStandardMaterial({color:0xa8873e,metalness:.85,roughness:.3});this.casings=Array.from({length:20},()=>{const mesh=new THREE.Mesh(geo,mat);mesh.visible=false;this.W.scene.add(mesh);return {mesh,left:0,v:new THREE.Vector3()}})}const c=this.casings.find(c=>c.left<=0)||this.casings[0];c.mesh.position.copy(at);c.v.set(-dir.z*1.4,.8,dir.x*1.4);c.left=1.25;c.mesh.visible=true;}
 throw(from,dir){this.fxInit();const g=this.grenades.find(g=>g.fuse<=0&&g.flash<=0);if(!g)return false;g.mesh.position.copy(from);g.velocity.copy(dir).multiplyScalar(12);g.velocity.y+=5;g.fuse=3;g.mesh.visible=true;return true}
 update(dt){for(const l of this.lines){l.left-=dt;l.mesh.visible=false;if(l.bar){l.bar.visible=l.left>0;if(l.left>0){l.age+=dt;const head=Math.min(l.total,l.age*420),tail=Math.max(0,head-3.6);l.bar.position.copy(l.from).addScaledVector(l.dir,tail);l.bar.scale.set(1,Math.max(.02,head-tail),1)}}}
  if(this.fx)this.fxUpdate(dt);
  this.streaks.update(dt,this.W.camera);
  if(this.lightT>0){this.lightT=Math.max(0,this.lightT-dt*this.lightRate);this.light.intensity=this.lightPeak*this.lightT*this.lightT}else if(this.light.intensity)this.light.intensity=0;
  for(const c of this.casings||[]){if(c.left<=0)continue;c.left-=dt;c.v.y-=9.8*dt;c.mesh.position.addScaledVector(c.v,dt);const floor=this.bridge.ground(c.mesh.position.x,c.mesh.position.z)+.012;if(c.mesh.position.y<floor){c.mesh.position.y=floor;c.v.multiplyScalar(.2);c.v.y=Math.abs(c.v.y)*.25;}c.mesh.rotation.x+=dt*13;c.mesh.rotation.z+=dt*8;c.mesh.visible=c.left>0;}
  let active=false;
  for(let i=0;i<72;i++){const j=i*3;if(this.sparkLife[i]>0){this.sparkLife[i]-=dt;active=true;this.sparkVelocities[j+1]-=9.8*dt;for(let a=0;a<3;a++)this.sparkPositions[j+a]+=this.sparkVelocities[j+a]*dt;}else this.sparkPositions[j+1]=-1000;}
  this.sparks.visible=active;this.sparks.geometry.attributes.position.needsUpdate=true;
  const actor=this.bridge.walker?.();for(const d of this.drops){if(d.left<=0)continue;d.left-=dt;if(actor&&Math.hypot(actor.x-d.mesh.position.x,actor.z-d.mesh.position.z)<1.1){this.bridge.collect?.(d.amount);d.left=0}d.mesh.visible=d.left>0;}
  for(const g of this.grenades){if(g.fuse>0){g.fuse-=dt;const p=g.mesh.position,ox=p.x,oz=p.z;g.velocity.y-=9.8*dt;p.addScaledVector(g.velocity,dt);const step=Math.hypot(p.x-ox,p.z-oz);if(this.W.raycast(ox,oz,p.x,p.z)<step){p.x=ox;p.z=oz;g.velocity.x*=-.45;g.velocity.z*=-.45}const ground=this.bridge.ground(p.x,p.z)+.1;if(p.y<ground){p.y=ground;g.velocity.y=Math.abs(g.velocity.y)*.4;g.velocity.x*=.7;g.velocity.z*=.7}g.mesh.rotation.x+=dt*4;g.trail=(g.trail||0)-dt;if(g.trail<=0){g.trail=.045;this.puff(p,.2,.15)}if(!g.led){this.fxInit();g.led=new THREE.Sprite(new THREE.SpriteMaterial({map:this.fx.flashTex,color:0xff3020,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));this.W.scene.add(g.led)}g.led.visible=Math.sin(g.fuse*(g.fuse<1?34:13))>0;g.led.position.copy(p);g.led.position.y+=.1;g.led.scale.setScalar(.34);
    g.ring.visible=g.fuse<.7;g.ring.position.set(p.x,ground-.07,p.z);g.ring.scale.setScalar(7);if(g.fuse<=0){g.mesh.visible=false;if(g.led)g.led.visible=false;g.flash=.5;this.explode(p);this.W.living?.heat?.groundFire?.(p,5);this.bridge.blast(p,7,85);}}
   if(g.flash>0){g.flash-=dt;g.ring.visible=true;g.ring.material.opacity=Math.max(0,g.flash);g.ring.scale.setScalar(7*(1-g.flash))}else if(g.fuse<=0)g.ring.visible=false;
  }
 }
}
