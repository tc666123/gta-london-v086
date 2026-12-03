import * as T from 'three';
const navy=new T.MeshStandardMaterial({color:0x253445,roughness:.8}),vest=new T.MeshStandardMaterial({color:0xc3c669,roughness:.83}),skin=new T.MeshStandardMaterial({color:0xaa805f,roughness:.85}),boots=new T.MeshStandardMaterial({color:0x24282a,roughness:.55}),steel=new T.MeshStandardMaterial({color:0x70797e,metalness:.54,roughness:.37}),glass=new T.MeshStandardMaterial({color:0x203343,metalness:.42,roughness:.18});
const sphere=new T.SphereGeometry(1,14,10),box=new T.BoxGeometry(1,1,1);
function mesh(parent,g,mat,x,y,z,a,b,c){const m=new T.Mesh(g,mat);m.position.set(x,y,z);m.scale.set(a,b,c);m.castShadow=true;parent.add(m);return m}
function limb(parent,x,y,z){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
function officer(scene){
 const root=new T.Group();root.name='Neighbourhood officer';scene.add(root);root.visible=false;
 mesh(root,sphere,navy,0,1.18,0,.235,.345,.148);mesh(root,sphere,vest,0,1.27,.015,.225,.234,.159);
 mesh(root,box,boots,0,1.05,0,.38,.068,.27);mesh(root,sphere,skin,0,1.64,0,.112,.143,.105);mesh(root,sphere,navy,0,1.748,0,.132,.075,.126);mesh(root,box,boots,0,1.723,.088,.22,.024,.11);
 mesh(root,box,navy,.10,1.36,.154,.06,.093,.026);mesh(root,box,steel,-.09,1.36,.157,.055,.036,.018);
 const legs=[],arms=[];for(const s of [-1,1]){const l=limb(root,s*.096,.90,0);legs.push(l);mesh(l,sphere,navy,0,-.22,0,.092,.255,.10);mesh(l,sphere,navy,0,-.60,0,.077,.232,.079);mesh(l,sphere,boots,0,-.808,.055,.085,.083,.147);
 const a=limb(root,s*.221,1.44,0);arms.push(a);mesh(a,sphere,navy,0,-.146,0,.077,.178,.079);mesh(a,sphere,navy,0,-.365,.024,.056,.14,.059);mesh(a,sphere,skin,0,-.484,.047,.047,.069,.044)}
 return {root,legs,arms,state:'seated',time:0,hold:0,step:0};
}
function airUnit(scene){
 const root=new T.Group();root.name='Air observation unit';scene.add(root);root.visible=false;
 mesh(root,sphere,navy,0,0,0,1.1,1.08,2.65);mesh(root,sphere,glass,0,.14,1.24,1.02,.86,1.34);
 mesh(root,box,navy,0,.22,-3.6,.37,.42,3.38);mesh(root,box,vest,0,.68,-5.13,.11,1.22,.65);
 const rotor=limb(root,0,1.18,-.25);mesh(rotor,box,boots,0,0,0,9.4,.055,.21);mesh(rotor,box,boots,0,0,0,.21,.055,9.4);
 for(const s of [-1,1]){mesh(root,box,steel,s*.92,-1.04,.06,.11,.11,3.4);mesh(root,box,steel,s*.74,-.83,.03,.14,.44,.13)}
 const beam=new T.Mesh(new T.ConeGeometry(5,42,24,1,true),new T.MeshBasicMaterial({color:0xffecc4,transparent:true,opacity:.055,depthWrite:false,side:T.DoubleSide}));beam.position.y=-21;root.add(beam);return {root,rotor,beam};
}
export class PatrolUnits{
 constructor(scene,cars,world){this.world=world;this.units=cars.map(()=>officer(scene));this.air=airUnit(scene);this.age=0}
 sees(unit,pos){if(!unit.root.visible)return false;const p=unit.root.position,dx=pos.x-p.x,dz=pos.z-p.z,d=Math.hypot(dx,dz);return d<48&&(d<7||(Math.sin(unit.root.rotation.y)*dx+Math.cos(unit.root.rotation.y)*dz)/d>.35)&&this.world.ray(p.x,p.z,pos.x,pos.z)>d-.25}
 sky(dt,level,known,night){if(this.combat){this.combat.sky(dt,level,known,night);return}const a=this.air;a.root.visible=level>=3&&!!known;if(!a.root.visible)return;this.age+=dt;const t=this.age*.25;a.root.position.set(known.x+27*Math.sin(t),42,known.z+27*Math.cos(t));a.root.rotation.y=t+Math.PI*.5;a.rotor.rotation.y+=dt*35;a.beam.visible=night>.25}
 tick(i,patrol,dt,{foot,observed,level,target,known,indoor,armed}){
  const u=this.units[i],r=u.root;if(u.down>0)return 'parked';if(!patrol.active||!level){r.visible=false;u.state='seated';u.hold=0;return null}
  const home=patrol.car.position,d=home.distanceTo(target);
  if(u.state==='seated'){const reported=known&&Math.hypot(home.x-known.x,home.z-known.z)<35;
   if(!foot||indoor||patrol.blocked||!(observed&&d<34||reported))return null;let side=this.world.free(home.x+Math.cos(patrol.car.heading)*1.34,home.z-Math.sin(patrol.car.heading)*1.34);u.door=side.clone();u.seat=home.clone();r.position.copy(home);r.visible=true;u.state='exiting';u.time=0;u.hold=0;patrol.car.velocity.set(0,0,0);this.world.notify('警员下车 · 停下接受盘查');}
  u.time+=dt;u.cooldown=Math.max(0,(u.cooldown||0)-dt);
  if(u.state==='exiting'&&u.time<.65){const t=u.time/.65;r.position.lerpVectors(u.seat,u.door,t);r.scale.y=.72+.28*t;r.rotation.y=patrol.car.heading+Math.PI;return 'parked'}r.scale.y=1;
  const visible=!indoor&&this.sees(u,target),goal=!foot?home:visible?target:known||home,p=r.position;
  let dx=goal.x-p.x,dz=goal.z-p.z,dist=Math.hypot(dx,dz);r.rotation.y=Math.atan2(dx,dz);
  if(!foot&&dist<2){r.visible=false;u.state='seated';return null}
  u.state=!foot?'return':visible?'approach':'search';const step=Math.min(dist,dt*(visible?3.6:2.2));
  if(dist>1.30){const angle=r.rotation.y;for(const offset of [0,.58,-.58,1.15,-1.15]){const x=p.x+Math.sin(angle+offset)*step,z=p.z+Math.cos(angle+offset)*step;
    if(!this.world.blocked(x,z)&&!this.world.collision(x,z,.28).hit){p.x=x;p.z=z;break}}u.step+=dt*8;}
  for(let k=0;k<2;k++){const stride=dist>1.3?Math.sin(u.step+k*Math.PI):0;u.legs[k].rotation.x=stride*.46;u.arms[k].rotation.x=-stride*.32;}
  if(visible&&foot&&armed&&level>=2&&dist<16){u.state='warn';u.arms[0].rotation.x=-1.35;if(u.time>2.0&&u.cooldown===0){u.cooldown=2.2;this.world.damage(6);u.state='respond'}}
  u.hold=visible&&foot&&dist<1.7?u.hold+dt:0;if(u.hold>1.6){u.hold=0;return 'caught'}return 'parked';
 }
 reset(){this.air.root.visible=false;for(const u of this.units){u.root.visible=false;u.state='seated';u.hold=0;u.time=0}}
}