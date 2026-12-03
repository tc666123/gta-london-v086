import * as T from 'three';
// Vehicle & air-support combat: hit-points, fire, explosions and wrecks for police cars, traffic and the police helicopter,
// plus the tiered police response (what each wanted level actually does). Everything here is procedural: no external assets.
const TIERS={
 2:'警员拔枪 · 警车围堵 / Officers armed',
 3:'警用直升机升空 · 探照灯锁定 / Air support airborne',
 4:'武装直升机 · 机枪扫射 / Gunship engaging',
 5:'最高通缉 · 直升机火箭弹 · 全面封锁 / Weapons free'
};
const HP={police:240,traffic:150,bus:380,heli:900,officer:70};
const rnd=(a,b)=>a+Math.random()*(b-a);
function rayBox(o,d,range,cx,cz,fx,fz,hw,hh,hl,y0){
 const rx=-fz,rz=fx,ox=o.x-cx,oz=o.z-cz;
 const L=[ox*rx+oz*rz,o.y-(y0+hh),ox*fx+oz*fz],D=[d.x*rx+d.z*rz,d.y,d.x*fx+d.z*fz],H=[hw,hh,hl];
 let t0=0,t1=range;
 for(let i=0;i<3;i++){if(Math.abs(D[i])<1e-6){if(Math.abs(L[i])>H[i])return null;continue}
  let a=(-H[i]-L[i])/D[i],b=(H[i]-L[i])/D[i];if(a>b)[a,b]=[b,a];t0=Math.max(t0,a);t1=Math.min(t1,b);if(t0>t1)return null}
 return t0;
}
function rayHeli(o,d,range,c,r){const ox=o.x-c.x,oy=o.y-c.y,oz=o.z-c.z,b=ox*d.x+oy*d.y+oz*d.z,k=ox*ox+oy*oy+oz*oz-r*r,disc=b*b-k;if(disc<0)return null;const t=-b-Math.sqrt(disc);return t>=0&&t<=range?t:null}
function tex(stops,size=64){const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d'),m=size/2,r=g.createRadialGradient(m,m,0,m,m,m);for(const [o,col] of stops)r.addColorStop(o,col);g.fillStyle=r;g.fillRect(0,0,size,size);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}

export class VehicleCombat{
 constructor(W,hooks){
  this.W=W;this.h=hooks;this.t=0;this.wrecks=[];this.fires=[];this.rockets=[];this.burners=new Set();this.level=0;this.lastTier=0;this.observed=false;
  const scene=W.scene;
  this.fireTex=tex([[0,'rgba(255,248,215,1)'],[.25,'rgba(255,170,60,.9)'],[.6,'rgba(230,70,18,.45)'],[1,'rgba(120,20,0,0)']]);
  this.smokeTex=tex([[0,'rgba(58,54,50,.85)'],[.55,'rgba(38,35,33,.45)'],[1,'rgba(20,18,17,0)']]);
  this.sprites=[];
  for(let i=0;i<70;i++){const fire=i<34,sp=new T.Sprite(new T.SpriteMaterial({map:fire?this.fireTex:this.smokeTex,transparent:true,depthWrite:false,blending:fire?T.AdditiveBlending:T.NormalBlending,toneMapped:false,opacity:0}));sp.visible=false;sp.userData={fire,life:0,age:0,v:new T.Vector3(),s0:1,s1:2};scene.add(sp);this.sprites.push(sp)}
  // One permanent warm light, so fire and blasts actually light up the street (added at start: no mid-game shader recompile).
  this.light=new T.PointLight(0xff8a3a,0,36,1.6);this.light.position.set(0,-50,0);scene.add(this.light);this.lightKick=0;
  this.hit=document.createElement('div');this.hit.setAttribute('aria-hidden','true');this.hit.style.cssText='position:fixed;inset:0;z-index:29;pointer-events:none;opacity:0;background:radial-gradient(ellipse at 50% 50%,rgba(120,0,0,0) 42%,rgba(160,10,10,.55) 100%);transition:opacity .18s';document.body.append(this.hit);
  this.warn=document.createElement('div');this.warn.setAttribute('aria-hidden','true');this.warn.className='heat-warning';document.body.append(this.warn);
  this.matWreck=new T.MeshStandardMaterial({color:0x17140f,roughness:.92,metalness:.35});this.matGlass=new T.MeshStandardMaterial({color:0x0a0b0d,roughness:.4,metalness:.5});this.matEmber=new T.MeshBasicMaterial({color:0xff5a1a,transparent:true,opacity:.8,toneMapped:false});
  this.wheelGeo=new T.CylinderGeometry(.33,.33,.24,12).rotateZ(Math.PI/2);
 }
 get fx(){return this.h.effects?.()}
 // ---------- sprites ----------
 emit(fire,pos,v,size,life,grow=2.2){const sp=this.sprites.find(s=>s.userData.fire===fire&&s.userData.life<=0)||null;if(!sp)return;const u=sp.userData;sp.position.copy(pos);u.v.copy(v);u.s0=size;u.s1=size*grow;u.life=life;u.age=0;sp.material.rotation=Math.random()*6.28;sp.visible=true}
 flameAt(p,size=1){this.emit(true,_p.set(p.x+rnd(-.4,.4)*size,p.y,p.z+rnd(-.4,.4)*size),_v.set(rnd(-.4,.4),rnd(1.6,3.2),rnd(-.4,.4)),size*rnd(.7,1.2),rnd(.45,.8),.4)}
 smokeAt(p,size=1,drift=0){this.emit(false,_p.set(p.x+rnd(-.3,.3),p.y,p.z+rnd(-.3,.3)),_v.set(rnd(-.4,.4)+drift,rnd(1.2,2.2),rnd(-.4,.4)),size*rnd(.9,1.4),rnd(1.8,3.2),3.4)}
 groundFire(pos,secs=5){(this.pits??=[]).push({p:pos.clone().setY(this.h.effects().bridge.ground(pos.x,pos.z)+.2),left:secs})}
 boom(pos,power=1){this.lightKick=Math.max(this.lightKick,power);this.light.position.copy(pos).setY(pos.y+1.2);this.lightPos=pos.clone()}
 // ---------- targets ----------
 targets(o,range){
  const out=[],squad=this.h.squad?.()||[],ground=this.h.effects?.()?.bridge.ground;
  for(const p of squad){if(!p.active||!p.car||p.dead)continue;const f=p.car.forward();out.push({kind:'police',ref:p,x:p.car.position.x,z:p.car.position.z,fx:f.x,fz:f.z,hw:.98,hl:2.25,hh:.85,y0:p.car.position.y||0})}
  for(const v of this.h.traffic?.()||[]){if(v.held||v.suppressed||v.station||v.k==='bike'||v.k==='moto'||!Number.isFinite(v.px)||Math.hypot(v.px-o.x,v.pz-o.z)>range+6)continue;const bus=v.k==='bus'||v.k==='routemaster';out.push({kind:bus?'bus':'traffic',ref:v,x:v.px,z:v.pz,fx:Math.sin(v.yaw),fz:Math.cos(v.yaw),hw:bus?1.3:.96,hl:(v.len||4.4)/2,hh:bus?1.7:.8,y0:v.ground||ground?.(v.px,v.pz)||0})}
  const a=this.h.units?.()?.air;if(a?.root.visible&&!a.dying)out.push({kind:'heli',ref:a,heli:true});
  for(const [i,u] of (this.h.units?.()?.units||[]).entries()){if(u.root.visible&&!u.down&&u.state!=='seated')out.push({kind:'officer',ref:u,x:u.root.position.x,z:u.root.position.z,fx:0,fz:1,hw:.38,hl:.38,hh:.95,y0:u.root.position.y})}
  return out;
 }
 hitRay(o,dir,range){
  let best=null;
  for(const t of this.targets(o,range)){const d=t.heli?rayHeli(o,dir,range,t.ref.root.position,3.6):rayBox(o,dir,range,t.x,t.z,t.fx,t.fz,t.hw,t.hh,t.hl,t.y0);if(d!==null&&(!best||d<best.dist))best={target:t,dist:d,point:o.clone().addScaledVector(dir,d)}}
  return best;
 }
 hp(t){const r=t.ref;if(r.hp===undefined)r.hp=r.maxHp=t.kind==='police'?HP.police:t.kind==='bus'?HP.bus:t.kind==='heli'?HP.heli:t.kind==='officer'?HP.officer:HP.traffic;return r}
 // damage from the player (or the world); returns true if destroyed
 damage(t,amount,source,point){
  const r=this.hp(t);if(r.hp<=0||r.dead)return false;r.hp-=amount;
  const fx=this.fx;if(fx&&point&&source!=='blast'){fx.impact(point,'metal')}
  if(source==='player'){if(t.kind==='police'||t.kind==='heli'||t.kind==='officer')this.h.raise?.(t.kind==='heli'?4:t.kind==='officer'?3:2)}
  if(t.kind==='officer'){if(r.hp<=0)this.downOfficer(r);return r.hp<=0}
  if(r.hp<=0){this.destroy(t);return true}
  if(r.hp<r.maxHp*.32)this.burners.add(t.ref);
  return false;
 }
 downOfficer(u){u.down=8;u.hp=0;u.root.rotation.x=-1.45;u.root.position.y+=.18;this.h.notify?.('警员倒地 · 通缉升级 / Officer down');this.h.raise?.(4)}
 center(t){const p=new T.Vector3();if(t.heli)return p.copy(t.ref.root.position);return p.set(t.x,(t.y0||0)+.9,t.z)}
 destroy(t){
  const r=t.ref;r.dead=true;this.burners.delete(r);const c=this.center(t),fx=this.fx;
  if(t.heli){this.crashHeli(r);return}
  let vel=new T.Vector3();
  if(t.kind==='police'){vel.copy(r.car.velocity||vel);r.stop();r.respawnAt=performance.now()/1000+10+this.level*2;r.dead=false;r.hp=undefined;this.h.notify?.('警车被击毁 / Patrol car destroyed');this.h.raise?.(4)}
  else{vel.set(Math.sin(r.yaw)*(r.v||0),0,Math.cos(r.yaw)*(r.v||0));this.h.retire?.(r)}
  const w=this.makeWreck(t,c,vel);
  fx?.explode(c);this.boom(c,1);setTimeout(()=>{const c2=c.clone().add(new T.Vector3(rnd(-.4,.4),.4,rnd(-.4,.4)));this.fx?.explode(c2,.6);this.boom(c2,.6);this.h.blast?.(c2,6.5,70,r)},420);
  this.h.blast?.(c,6.5,55,r);
  return w;
 }
 makeWreck(t,c,vel){
  const g=new T.Group(),bus=t.kind==='bus',len=bus?10:t.hl*2,wid=bus?2.5:t.hw*2,tint=t.ref.col?.isColor?t.ref.col:new T.Color(.2,.2,.22);
  const body=new T.MeshStandardMaterial({color:tint.clone().multiplyScalar(.12),roughness:.9,metalness:.45});
  const hull=new T.Mesh(new T.BoxGeometry(wid,bus?2.4:.62,len),body);hull.position.y=bus?1.3:.52;g.add(hull);
  if(!bus){const cab=new T.Mesh(new T.BoxGeometry(wid*.84,.52,len*.46),this.matGlass);cab.position.set(0,1.02,-len*.04);g.add(cab);const roof=new T.Mesh(new T.BoxGeometry(wid*.8,.06,len*.4),body);roof.position.set(0,1.31,-len*.04);g.add(roof)}
  const ember=new T.Mesh(new T.BoxGeometry(wid*.7,.05,len*(bus?.7:.36)),this.matEmber);ember.position.set(0,bus?2.5:1.05,0);g.add(ember);
  for(let i=0;i<4;i++){if(i===2&&Math.random()<.6)continue;const w=new T.Mesh(this.wheelGeo,this.matGlass);w.position.set((i%2?1:-1)*(wid/2),.33,(i<2?1:-1)*len*.32);g.add(w)}
  g.position.copy(c);g.position.y-=.5;g.rotation.y=Math.atan2(t.fx,t.fz);this.W.scene.add(g);
  const w={g,v:vel.clone().multiplyScalar(.6).setY(rnd(6.5,9.5)),spin:new T.Vector3(rnd(-3,3),rnd(-1.5,1.5),rnd(-3.4,3.4)),age:0,settled:false,fire:0,life:95,ember,bus};this.wrecks.push(w);return w;
 }
 // ---------- blast splash on every vehicle ----------
 blast(pos,radius,damage,skip){
  for(const t of this.targets(pos,radius)){if(t.ref===skip||t.ref.dead)continue;const c=this.center(t),d=c.distanceTo(pos);if(d>radius+(t.hl||1.5))continue;
   const k=Math.max(.15,1-d/(radius+(t.hl||1.5)));this.damage(t,damage*k*(t.kind==='officer'?1.4:1.6),'blast')}
 }
 // ---------- helicopter ----------
 crashHeli(a){
  a.dying=1;a.crashV=new T.Vector3(rnd(-6,6),0,rnd(-6,6));a.spin=5;this.h.notify?.('直升机被击落！/ Helicopter down');this.h.raise?.(5);
  a.root.userData.crash=true;this.burners.add(a);
 }
 sky(dt,level,known,night){
  const U=this.h.units?.();const a=U?.air;if(!a)return;if(!a.init)this.buildHeli(a);
  a.t=(a.t||0)+dt;a.beam.visible=false;
  if(a.dying){const g=this.h.effects().bridge.ground;a.crashV.y-=22*dt;a.root.position.addScaledVector(a.crashV,dt);a.root.rotation.y+=a.spin*dt;a.root.rotation.z+=dt*1.1;a.rotor.rotation.y+=dt*20;
   this.flameAt(a.root.position,1.6);if(Math.random()<.5)this.smokeAt(a.root.position,2.2);
   if(a.root.position.y<g(a.root.position.x,a.root.position.z)+2){const p=a.root.position.clone();this.fx?.explode(p,1.7);this.boom(p,1.5);setTimeout(()=>{this.fx?.explode(p.clone().add(new T.Vector3(3,0,-2)),1.1)},380);this.h.blast?.(p,14,80,a);a.root.visible=false;a.dying=0;a.dead=true;a.respawnIn=45;a.hp=undefined;this.makeCrashSite(p)}
   return}
  if(a.dead){a.respawnIn-=dt;if(a.respawnIn<=0){a.dead=false;a.hp=undefined}else{a.root.visible=false;return}}
  const vis=level>=3&&!!known;a.root.visible=vis;if(!vis){a.approach=0;return}
  const lv=Math.min(5,level),R=[0,0,0,72,60,48][lv],H=[0,0,0,64,56,50][lv],spd=[0,0,0,.16,.22,.28][lv];
  a.theta=(a.theta??Math.random()*6.28)+dt*spd;
  const gy=Math.max(this.h.effects().bridge.ground(known.x,known.z),this.h.playerPos?.().y||0);a.bob=Math.sin(a.t*.7)*2.2;const goal=_g.set(known.x+R*Math.sin(a.theta),Math.max(46,gy+H)+a.bob,known.z+R*Math.cos(a.theta));
  if(!a.approach){a.root.position.set(known.x+230*Math.sin(a.theta+1),gy+H+34,known.z+230*Math.cos(a.theta+1));a.approach=1;this.h.notify?.(TIERS[lv<4?3:lv])}
  const to=_d.copy(goal).sub(a.root.position),dist=to.length(),sp=Math.min(dist/.9,46);if(dist>.1)a.root.position.addScaledVector(to.normalize(),Math.min(dist,sp*dt));
  const me=this.h.playerPos?.();
  const aim=_a.set(me.x-a.root.position.x,0,me.z-a.root.position.z),yaw=Math.atan2(aim.x,aim.z);
  // nose toward player, banking into the turn
  const dy=Math.atan2(Math.sin(yaw-a.root.rotation.y),Math.cos(yaw-a.root.rotation.y));a.root.rotation.y+=dy*Math.min(1,dt*2.6);a.root.rotation.z=T.MathUtils.damp(a.root.rotation.z,-dy*.35,4,dt);a.root.rotation.x=T.MathUtils.damp(a.root.rotation.x,.08+Math.min(.12,dist*.004),3,dt);
  a.rotor.rotation.y+=dt*38;a.tailRotor.rotation.x+=dt*44;
  // searchlight: a cone that tracks the player + a light pool on the ground
  const live=this.observed||level>=4,on=live&&(night>.12||level>=3);a.beam.visible=on;a.pool.visible=on;
  if(on){const bp=a.beamPivot;bp.getWorldPosition(_b);bp.lookAt(me.x,me.y+.8,me.z);const L=_b.distanceTo(me)+4;a.beam.scale.set(1,1,L/40);a.beam.material.opacity=night>.25?.085:.035;
   a.pool.position.set(me.x,this.h.effects().bridge.ground(me.x,me.z)+.06,me.z);a.pool.material.opacity=(night>.25?.5:.22)*(.9+.1*Math.sin(a.t*9))}
  // fire control
  if(lv>=4&&this.observed&&me&&this.h.ray(a.root.position.x,a.root.position.z,me.x,me.z)>Math.hypot(me.x-a.root.position.x,me.z-a.root.position.z)-1){
   a.fireT=(a.fireT??2.5)-dt;
   if(a.fireT<=0){a.burst=lv>=5?18:12;a.fireT=lv>=5?2.4:3.4;this.warn.textContent='直升机开火 / INCOMING';this.warn.classList.add('on');setTimeout(()=>this.warn.classList.remove('on'),900)}
   if(a.burst>0){a.burstGap=(a.burstGap||0)-dt;while(a.burst>0&&a.burstGap<=0){a.burst--;a.burstGap+=.055;this.heliShot(a,me,lv)}}
   if(lv>=5){a.rocketT=(a.rocketT??5)-dt;if(a.rocketT<=0){a.rocketT=6.5;this.rocket(a,me)}}
  }
 }
 heliShot(a,me,lv){
  const from=_b.copy(a.root.position).add(_c.set(0,-1.1,0));const fx=this.fx,moving=(this.pspeed||0)>4,acc=(lv>=5?.17:.12)*(moving?.55:1),hit=Math.random()<acc,ang=Math.random()*6.283,off=hit?0:rnd(1.2,4.5);
  const to=_d.set(me.x+Math.cos(ang)*off,me.y+rnd(.2,1.6),me.z+Math.sin(ang)*off);
  const ray=this.h.ray(from.x,from.z,to.x,to.z),end=to.clone();if(ray<from.distanceTo(to)&&ray<1e6){const k=ray/Math.max(1,Math.hypot(to.x-from.x,to.z-from.z));end.lerpVectors(from,to,Math.min(1,k))}
  else if(!hit){const g=fx.bridge.ground(to.x,to.z);end.y=g+.05}
  fx?.trace(from.clone(),end.clone());if(!hit)fx?.impact(end,'stone');
  this.sound('gun',a.root.position);
  if(hit&&ray>=from.distanceTo(to)){this.h.damagePlayer?.(lv>=5?5:4);this.hurt(.5)}
 }
 rocket(a,me){
  const m=new T.Group();m.add(new T.Mesh(new T.CylinderGeometry(.09,.09,1.1,8).rotateX(Math.PI/2),new T.MeshStandardMaterial({color:0x6b6e72,metalness:.8,roughness:.3})));const tip=new T.Mesh(new T.ConeGeometry(.09,.3,8).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:0xff7a2a,toneMapped:false}));tip.position.z=-.65;m.add(tip);
  m.position.copy(a.root.position).add(_c.set(0,-1,0));this.W.scene.add(m);
  const lead=_d.set(me.x,me.y+.6,me.z),dir=lead.clone().sub(m.position).normalize();
  m.lookAt(m.position.clone().add(dir));this.rockets.push({m,v:dir.multiplyScalar(48),age:0});this.sound('rocket',a.root.position);
  this.warn.textContent='火箭弹来袭 / ROCKET';this.warn.classList.add('on');setTimeout(()=>this.warn.classList.remove('on'),1200);
 }
 updateRockets(dt){
  const me=this.h.playerPos?.();const fx=this.fx;
  for(let i=this.rockets.length-1;i>=0;i--){const r=this.rockets[i];r.age+=dt;
   if(me&&r.age>.4){const want=_a.set(me.x,me.y+.6,me.z).sub(r.m.position).normalize();r.v.normalize().lerp(want,Math.min(1,dt*.9)).normalize().multiplyScalar(48)}
   const ox=r.m.position.x,oz=r.m.position.z;r.m.position.addScaledVector(r.v,dt);r.m.lookAt(r.m.position.clone().add(r.v));
   this.emit(false,r.m.position,_v.set(rnd(-.3,.3),.5,rnd(-.3,.3)),.5,1.4,3);this.emit(true,r.m.position,_v.set(0,0,0),.55,.18,.3);
   const g=fx.bridge.ground(r.m.position.x,r.m.position.z),wall=this.h.ray(ox,oz,r.m.position.x,r.m.position.z),step=Math.hypot(r.m.position.x-ox,r.m.position.z-oz);
   const hitMe=me&&r.m.position.distanceTo(_a.set(me.x,me.y+.9,me.z))<2.2;
   if(r.m.position.y<g+.3||wall<step||hitMe||r.age>6){const p=r.m.position.clone();fx.explode(p,1.15);this.boom(p,1.2);this.h.blast?.(p,10,62);this.W.scene.remove(r.m);this.rockets.splice(i,1)}}
 }
 makeCrashSite(p){const w=new T.Group();w.position.copy(p);w.position.y=this.h.effects().bridge.ground(p.x,p.z);for(let i=0;i<7;i++){const m=new T.Mesh(new T.BoxGeometry(rnd(.4,2.2),rnd(.1,.5),rnd(.4,1.6)),this.matWreck);m.position.set(rnd(-4,4),.2,rnd(-4,4));m.rotation.set(rnd(-1,1),rnd(0,6),rnd(-1,1));w.add(m)}this.W.scene.add(w);this.wrecks.push({g:w,settled:true,fire:1,life:70,site:true,age:0,v:new T.Vector3(),spin:new T.Vector3()})}
 // ---------- tiered police fire (cars) ----------
 police(dt,level,observed,me){
  this.level=level;this.observed=observed;if(level!==this.lastTier){if(level>this.lastTier&&TIERS[level]&&level!==3&&level!==4&&level!==5)this.h.notify?.(TIERS[level]);this.lastTier=level}
  if(level<3||!observed||!me)return;
  const squad=this.h.squad?.()||[];
  for(const p of squad){if(!p.active||p.blocked||!p.car)continue;const c=p.car.position,d=Math.hypot(me.x-c.x,me.z-c.z);if(d>48||d<4)continue;
   if(this.h.ray(c.x,c.z,me.x,me.z)<d-1)continue;
   p.fireT=(p.fireT??rnd(.6,2))-dt;if(p.fireT>0)continue;
   if((p.burst=(p.burst||0))<=0){p.burst=level>=5?5:level>=4?4:3;p.fireT=(level>=5?1.5:level>=4?2:2.8)+rnd(0,1.2);}
   else p.fireT=0;
   p.burstGap=(p.burstGap||0)-dt;if(p.burstGap>0)continue;p.burstGap=.12;p.burst--;
   const from=_b.set(c.x,1.6,c.z),acc=Math.max(.12,.45-d*.006),hit=Math.random()<acc,to=_d.set(me.x+(hit?0:rnd(-2.4,2.4)),me.y+rnd(.4,1.5),me.z+(hit?0:rnd(-2.4,2.4)));
   const fx=this.fx;fx?.trace(from.clone(),to.clone());if(!hit)fx?.impact(to.clone().setY(this.h.effects().bridge.ground(to.x,to.z)+.05),'stone');
   this.sound('gun',c);if(hit){this.h.damagePlayer?.(level>=5?5:level>=4?4:3);this.hurt(.35)}
  }
 }
 hurt(k){this.hit.style.opacity=String(Math.min(1,k+(+this.hit.style.opacity||0)));clearTimeout(this._ht);this._ht=setTimeout(()=>this.hit.style.opacity='0',160)}
 // ---------- audio (procedural) ----------
 sound(kind,pos){this.h.audio?.burst?.(kind,pos)}
 heliState(){const a=this.h.units?.()?.air;if(!a||!a.init)return {on:false};return {on:!!a.root.visible&&!a.dead,dying:!!a.dying,pos:a.root.position,level:this.level,burst:(a.burst||0)>0}}
 // ---------- per-frame ----------
 update(dt){
  this.t+=dt;{const m=this.h.playerPos?.();if(m){if(this._lp&&dt>0)this.pspeed=Math.hypot(m.x-this._lp.x,m.z-this._lp.z)/dt*.5+(this.pspeed||0)*.5;(this._lp??=new T.Vector3()).copy(m)}}this.updateRockets(dt);for(let i=(this.pits?.length||0)-1;i>=0;i--){const f=this.pits[i];f.left-=dt;if(Math.random()<dt*10)this.flameAt(_p.copy(f.p).add(_v.set(rnd(-1.6,1.6),0,rnd(-1.6,1.6))),.8*Math.min(1,f.left/2));if(Math.random()<dt*4)this.smokeAt(f.p,1.4);if(f.left<=0)this.pits.splice(i,1)}const fx=this.fx;if(!fx)return;const g=fx.bridge.ground;
  for(const s of this.sprites){const u=s.userData;if(u.life<=0)continue;u.age+=dt;const k=u.age/u.life;if(k>=1){u.life=0;s.visible=false;continue}s.position.addScaledVector(u.v,dt);u.v.y+=u.fire?1.2*dt:.3*dt;s.scale.setScalar(u.s0+(u.s1-u.s0)*k);s.material.opacity=u.fire?Math.pow(1-k,1.4):.5*Math.min(1,k*6)*(1-k)}
  // wrecks: tumble, land, burn, fade out
  for(let i=this.wrecks.length-1;i>=0;i--){const w=this.wrecks[i];w.age+=dt;
   if(!w.settled){w.v.y-=19*dt;w.g.position.addScaledVector(w.v,dt);w.g.rotation.x+=w.spin.x*dt;w.g.rotation.y+=w.spin.y*dt;w.g.rotation.z+=w.spin.z*dt;const gy=g(w.g.position.x,w.g.position.z);
    if(w.g.position.y<gy+.35&&w.v.y<0){w.g.position.y=gy+.35;w.v.y*=-.32;w.v.x*=.6;w.v.z*=.6;w.spin.multiplyScalar(.45);if(Math.abs(w.v.y)<1.2){w.settled=true;w.g.position.y=gy+.15;w.g.rotation.x*=.12;w.g.rotation.z*=.12;this.boom(w.g.position,.25)}}}
   w.fire+=dt;const burning=w.fire<w.life*.55;
   if(burning){if(Math.random()<dt*14){this.flameAt(_p.copy(w.g.position).setY(w.g.position.y+(w.bus?2.4:1.15)),w.bus?1.6:1.1)}if(Math.random()<dt*7)this.smokeAt(_p.copy(w.g.position).setY(w.g.position.y+1.3),w.bus?2.2:1.5);if(w.ember)w.ember.material.opacity=.55+.3*Math.sin(this.t*17+i)}
   else if(w.fire<w.life*.8){if(Math.random()<dt*3)this.smokeAt(_p.copy(w.g.position).setY(w.g.position.y+1),1.1);if(w.ember)w.ember.material.opacity=Math.max(0,w.ember.material.opacity-dt*.2)}
   if(w.age>w.life){this.W.scene.remove(w.g);w.g.traverse(o=>{o.geometry&&o.geometry!==this.wheelGeo&&o.geometry.dispose?.();});this.wrecks.splice(i,1)}}
  // damaged-but-alive vehicles trail smoke/fire
  for(const r of this.burners){if(r.dead||r.hp<=0){this.burners.delete(r);continue}
   let p=null;if(r.car)p=_p.set(r.car.position.x,1.3,r.car.position.z);else if(r.root&&!r.dying)p=r.root.position;else if(r.px!==undefined)p=_p.set(r.px,1.2,r.pz);
   if(!p)continue;if(r.root&&r.hp<r.maxHp*.32){if(Math.random()<dt*20)this.smokeAt(p,1.4)}else{if(Math.random()<dt*9)this.smokeAt(p,1.2);if(r.hp<r.maxHp*.2&&Math.random()<dt*10)this.flameAt(p,.8);r.hp-=dt*(r.root?0:2.2);if(r.hp<=0&&!r.dead&&!r.root){const t=this.asTarget(r);if(t)this.destroy(t)}}}
  // dynamic fire light on the nearest blaze, plus explosion kick
  this.lightKick=Math.max(0,this.lightKick-dt*2.4);const me=this.h.playerPos?.();let flick=0;
  if(this.lightKick>0){this.light.intensity=this.lightKick*520;this.light.distance=48}
  else{let best=null,bd=60;for(const w of this.wrecks){if(w.fire<w.life*.5&&me){const d=Math.hypot(w.g.position.x-me.x,w.g.position.z-me.z);if(d<bd){bd=d;best=w}}}
   if(best){this.light.position.copy(best.g.position).setY(best.g.position.y+1.6);this.light.intensity=(44+Math.sin(this.t*23)*14+Math.sin(this.t*37)*8)*Math.max(.2,1-bd/60);this.light.distance=26}else this.light.intensity=0}
  // officers lying down get up / vanish
  const U=this.h.units?.();if(U)for(const u of U.units){if(u.down>0){u.down-=dt;if(u.down<=0){u.down=0;u.hp=undefined;u.root.rotation.x=0;u.root.visible=false;u.state='seated'}}}
 }
 asTarget(r){if(r.car){const f=r.car.forward();return {kind:'police',ref:r,x:r.car.position.x,z:r.car.position.z,fx:f.x,fz:f.z,hw:.98,hl:2.25,hh:.85,y0:0}}
  if(r.px!==undefined)return {kind:r.k==='bus'||r.k==='routemaster'?'bus':'traffic',ref:r,x:r.px,z:r.pz,fx:Math.sin(r.yaw),fz:Math.cos(r.yaw),hw:.96,hl:(r.len||4.4)/2,hh:.8,y0:r.ground||0};return null}
 // ---------- helicopter model (replaces the crude placeholder) ----------
 buildHeli(a){
  a.init=true;const old=a.root;const root=new T.Group();root.name='Police air support';old.parent?.add(root);old.parent?.remove(old);a.root=root;root.visible=false;
  const hullM=new T.MeshStandardMaterial({color:0x141c26,roughness:.34,metalness:.7}),stripe=new T.MeshStandardMaterial({color:0xe9c25a,roughness:.4,metalness:.5}),glassM=new T.MeshStandardMaterial({color:0x0d1c2b,roughness:.08,metalness:.9,envMapIntensity:1.4}),dark=new T.MeshStandardMaterial({color:0x090a0c,roughness:.5,metalness:.6});
  const add=(geo,mat,x=0,y=0,z=0,sx=1,sy=1,sz=1)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;root.add(m);return m};
  const sph=new T.SphereGeometry(1,24,16);
  add(sph,hullM,0,0,0,1.15,1.05,2.9);                       // fuselage
  add(sph,glassM,0,.22,1.55,.98,.82,1.45);                  // canopy
  add(new T.CylinderGeometry(.34,.12,5.6,14).rotateX(Math.PI/2),hullM,0,.32,-4.4);   // tail boom
  add(new T.BoxGeometry(.08,1.35,.9),hullM,0,.95,-6.9).rotation.x=.25;     // fin
  add(new T.BoxGeometry(1.7,.07,.55),hullM,0,.38,-6.5);                    // tailplane
  add(new T.BoxGeometry(2.3,.06,1.2),stripe,0,-.12,.35).scale.set(1,1,1); // livery band
  add(new T.CylinderGeometry(.55,.62,.9,16),dark,0,1.08,-.1);               // rotor mast housing
  for(const s of [-1,1]){add(new T.CylinderGeometry(.045,.045,3.9,8).rotateX(Math.PI/2),dark,s*1.0,-1.12,.1);add(new T.CylinderGeometry(.03,.03,.95,6),dark,s*.84,-.78,.8);add(new T.CylinderGeometry(.03,.03,.95,6),dark,s*.84,-.78,-.6)}
  const gun=add(new T.CylinderGeometry(.07,.07,1.25,8).rotateX(Math.PI/2),dark,0,-.88,1.9);gun.name='chin gun';
  add(new T.BoxGeometry(.5,.34,.8),dark,.0,-.74,1.3);
  const lamp=add(new T.SphereGeometry(.2,12,8),new T.MeshBasicMaterial({color:0xfff3d0,toneMapped:false}),0,-.84,2.2);void lamp;
  // lights
  const red=new T.Mesh(new T.SphereGeometry(.09,8,6),new T.MeshBasicMaterial({color:0xff2b2b,toneMapped:false}));red.position.set(-.6,.1,-.2);const blue=new T.Mesh(new T.SphereGeometry(.09,8,6),new T.MeshBasicMaterial({color:0x2e6dff,toneMapped:false}));blue.position.set(.6,.1,-.2);root.add(red,blue);a.navLights=[red,blue];
  // rotors: blades + translucent blur disc
  const rotor=new T.Group();rotor.position.set(0,1.58,-.1);root.add(rotor);for(let i=0;i<4;i++){const b=new T.Mesh(new T.BoxGeometry(5.2,.04,.2),dark);b.position.x=2.7;const pv=new T.Group();pv.rotation.y=i*Math.PI/2;pv.add(b);rotor.add(pv)}
  const blur=new T.Mesh(new T.CircleGeometry(5.4,40).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xbfc8d2,transparent:true,opacity:.07,depthWrite:false,side:T.DoubleSide}));blur.position.y=.02;rotor.add(blur);
  const tail=new T.Group();tail.position.set(.25,.95,-6.9);root.add(tail);for(let i=0;i<2;i++){const b=new T.Mesh(new T.BoxGeometry(.04,1.5,.12),dark);b.rotation.x=i*Math.PI/2;tail.add(b)}
  a.rotor=rotor;a.tailRotor=tail;
  // searchlight cone (apex at the chin lamp, points to +z so lookAt aims it)
  const pivot=new T.Group();pivot.position.set(0,-.84,2.2);root.add(pivot);a.beamPivot=pivot;
  const cg=new T.ConeGeometry(7,40,28,1,true).translate(0,-20,0).rotateX(-Math.PI/2);const beam=new T.Mesh(cg,new T.MeshBasicMaterial({color:0xfff0cc,transparent:true,opacity:.07,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false}));beam.frustumCulled=false;pivot.add(beam);a.beam=beam;
  const pool=new T.Mesh(new T.CircleGeometry(6,32).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:tex([[0,'rgba(255,244,214,1)'],[.5,'rgba(255,236,190,.45)'],[1,'rgba(255,230,170,0)']]),transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,opacity:0}));pool.frustumCulled=false;this.W.scene.add(pool);a.pool=pool;
  root.scale.setScalar(1.18);
 }
}
const _p=new T.Vector3(),_v=new T.Vector3(),_a=new T.Vector3(),_b=new T.Vector3(),_c=new T.Vector3(),_d=new T.Vector3(),_g=new T.Vector3();
