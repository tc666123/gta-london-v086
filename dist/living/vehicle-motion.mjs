import * as T from 'three';
import {StreetProp} from './street-props.mjs?v=0940';

// These are visual suspension travels only. Collision, yaw and wheel travel stay
// on the existing swept footprint. +Z is forward on all CityModels vehicles.
export function spring(s,dt,target,omega){
 const x=s.value-target,k=s.velocity+omega*x,e=Math.exp(-omega*dt);
 s.value=target+(x+k*dt)*e;s.velocity=(s.velocity-omega*k*dt)*e;
 return s.value;
}
const springState=()=>({value:0,velocity:0});
const dimensions={
 // glass sill, glass header, driver, rear face, rear lamp height, wheelbase
 car:[1,.92,.18,1.49,-.4,2.2,.68,2.73],
 cab:[1.16,1.08,.47,1.93,-.4,2.3,.84,2.88],
 van:[1.77,1.2,.97,2.42,-.46,2.65,.97,3.4],
 bus:[5.60,1.435,5.60,2.22,-.56,5.6,.98,7.2],
 routemaster:[4.295,1.44,4.295,2.02,-.56,4.30,.98,4.6]
};
const black=0x1c2021,leather=0x383535,silver=0xa2acb1;
function rigVehicle(mesh,kind){
 const [z,y,headerZ,headerY,x,rear,tail,wheelbase]=dimensions[kind];
 const bus=kind==='bus'||kind==='routemaster',classic=kind==='routemaster';
 const rig=new T.Group();rig.name='Sprung body / '+kind;
 // Wheels remain siblings of the sprung body and retain their steering pivots.
 for(const part of [...mesh.children])if(part.isMesh){
  if(!bus&&part.material.color?.getHex()===0x3d4f59){
   const glass=part.material=part.material.clone();
   glass.color.setHex(0x9ab6c6);glass.transparent=true;glass.opacity=.36;
   glass.depthWrite=false;glass.roughness=.115;glass.envMapIntensity=1.15;
  }
  rig.add(part);
 }
 mesh.add(rig);
 const trim=new StreetProp(),dashZ=z-(bus?.29:.18),hubZ=dashZ-.19;
 const dashY=bus?1.22:y+.023;
 trim.box(bus?1.24:1.48,.15,.29,bus?-.48:0,dashY,dashZ,black,.04);
 trim.box(.378,.098,.124,x,dashY+.093,dashZ-.086,leather,.03);
 for(const dx of [-.081,.081]){
  trim.add(new T.TorusGeometry(.042,.004,5,20),silver,x+dx,dashY+.097,dashZ-.15);
  trim.box(.004,.036,.003,x+dx,dashY+.11,dashZ-.152,0xe9764c,0,dx*6);
 }
 trim.box(.25,.106,.026,x+.343,dashY,dashZ-.15,silver,.008);
 trim.box(.235,.09,.014,x+.343,dashY,dashZ-.166,0x263f4a);
 if(!bus){
  trim.box(.22,.065,.048,0,headerY-.087,headerZ+.026,black,.013);
  trim.box(.2,.049,.014,0,headerY-.087,headerZ-.002,0x8899a2);
  trim.box(.019,.09,.024,0,headerY-.044,headerZ+.026,black);
  for(const side of [-1,1]){
   trim.box(.45,.415,.114,side*Math.abs(x),y+.031,hubZ-.67,leather,.044);
   trim.box(.238,.164,.092,side*Math.abs(x),y+.302,hubZ-.679,black,.032);
  }
 }
 rig.add(trim.finish('Right-hand drive / instruments and mirror'));
 const steering=new StreetProp();
 steering.add(new T.TorusGeometry(.147,.014,8,36),black);
 steering.box(.107,.073,.044,0,0,0,leather,.018);
 for(const a of [-.22,Math.PI+.22,-Math.PI/2])steering.box(.12,.023,.024,.092*Math.cos(a),.092*Math.sin(a),0,0x555858,.006,a);
 const wheel=steering.finish('Steering wheel');
 wheel.position.set(x,dashY+.03,hubZ);wheel.rotation.x=-.41;rig.add(wheel);
 const length=Math.hypot(headerY-y,headerZ-z),wipers=[];
 for(const offset of classic?[-.64]:[-.415,.24]){
  const p=new StreetProp(),r=Math.min(.65,length*.75,classic?.365:.43);
  p.box(.012,r,.017,0,r*.5,0,black);
  p.box(.024,r*.58,.022,0,r*.71,0,0x313537);
  const blade=p.finish('Rain wiper');
  blade.position.set(offset,y+.06,z+.027+(headerZ-z)*.06/(headerY-y));
  blade.rotation.x=Math.atan2(headerZ-z,headerY-y);rig.add(blade);wipers.push(blade);
 }
 const shine=new StreetProp();
 for(const sign of [-1,1]){
  const lx=sign*(bus?.87:kind==='van'?.7:kind==='cab'?.658:.623);
  shine.box(bus?.171:.187,.059,.015,lx,tail,-rear-.056,0xff3520,.007);
 }
 const stops=shine.finish('Brake lenses',new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}));
 rig.add(stops);
 const day=new StreetProp();
 for(const side of [-1,1]){
  if(bus||kind==='cab')day.add(new T.TorusGeometry(bus?.094:.109,.012,6,24),0xfff4de,side*(bus?.91:.658),bus?.81:.77,rear+.054);
  else day.box(.261,.018,.011,side*(kind==='car'?.623:.7),kind==='car'?.648:.938,rear+.046,0xfff6e2,0,side*.13);
 }
 const beams=day.finish('Running lamps',new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}));
 rig.add(beams);
 return {rig,wheel,wipers,beams,stops,bus,wheelbase,pitch:springState(),roll:springState(),travel:springState(),phase:0};
}

export function updateDrivenVehicle(drive,dt,world,time,braking=false){
 if(!dimensions[drive.kind])return;
 const mesh=drive.meshes[drive.kind];
 const m=mesh.userData.suspension??=rigVehicle(mesh,drive.kind);
 const speed=drive.vx*Math.sin(drive.yaw)+drive.vz*Math.cos(drive.yaw);
 dt=T.MathUtils.clamp(dt,.001,.1);
 if(m.source!==drive.source||m.time==null||Math.abs(time-m.time)>.4){
  m.speed=speed;m.source=drive.source;
  for(const state of [m.roll,m.pitch,m.travel])state.velocity=state.value=0;
 }
 const accel=T.MathUtils.clamp((speed-m.speed)/dt,-12,10);
 const corner=T.MathUtils.clamp(speed*speed*Math.tan(drive.steer)/m.wheelbase,-9,9);
 m.speed=speed;m.time=time;
 const pitch=spring(m.pitch,dt,-accel*(m.bus?.0011:.0026),m.bus?8:12);
 const roll=spring(m.roll,dt,-corner*(m.bus?.0046:.0034),m.bus?7:11);
 const heave=spring(m.travel,dt,-.024*(drive.bump||0),17);
 drive.group.rotation.set(0,drive.yaw,0,'YXZ');
 m.rig.rotation.set(pitch,0,roll);m.rig.position.y=heave;
 m.wheel.rotation.z=-drive.steer*4.4;
 const rain=world.rain||0,on=(world.solar?.altitude??10)<3||rain>.25||world.weather==='fog';
 m.stops.material.color.setScalar(braking?2.35:on?.88:.32);
 // Close coaches use the lamp mesh for both the reflector and the running
 // lights. Retain the optic in sunlight and brighten it after dark.
 m.beams.visible=on||!!m.dayRunning;
 if(m.dayRunning)m.beams.material.color.setScalar(on?1.19:.49);
 if(rain>.05||m.phase>0){
  m.phase+=dt*(rain>.05?3.5+rain*4.5:6);
  if(m.phase>=2*Math.PI)m.phase=rain>.05?m.phase%(2*Math.PI):0;
 }
 for(const blade of m.wipers)blade.rotation.z=-1.39+.97*(1-Math.cos(m.phase));
}
