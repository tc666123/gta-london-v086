import * as THREE from '../vendor/three/build/three.module.js';
// Original unbranded saloon geometry. Dimensions retain the old collision hull.
export const saloons=new Set();
export function buildSaloon(colour){
  const car=new THREE.Group();car.name='Living London saloon';
  const paint=new THREE.MeshPhysicalMaterial({color:colour,roughness:0.38,metalness:0.04,clearcoat:0.72,clearcoatRoughness:0.19});
  const dark=new THREE.MeshStandardMaterial({color:0x171b1d,roughness:0.8});
  const rubber=new THREE.MeshStandardMaterial({color:0x151719,roughness:0.96});
  const glass=new THREE.MeshPhysicalMaterial({color:0xa5bec8,roughness:0.12,metalness:0,transparent:true,opacity:0.24,depthWrite:false,side:THREE.DoubleSide});
  const chrome=new THREE.MeshStandardMaterial({color:0x9cabb1,metalness:0.92,roughness:0.22});
  const headMat=new THREE.MeshStandardMaterial({color:0xf7f2d8,emissive:0xffefd1,emissiveIntensity:0.2});
  const tailMat=new THREE.MeshStandardMaterial({color:0x5c1414,emissive:0xff180a,emissiveIntensity:0.4});
  const add=(geo,mat,x=0,y=0,z=0,name='')=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.name=name;m.castShadow=true;m.receiveShadow=true;car.add(m);return m};
  const box=(sx,sy,sz,mat,x,y,z,name)=>add(new THREE.BoxGeometry(sx,sy,sz),mat,x,y,z,name);
  const side=new THREE.Shape();side.moveTo(-2.12,0.39);for(const [x,y]of [[2.12,.39],[2.14,.65],[1.92,.8],[1.05,.86],[.45,.95],[-.95,.94],[-1.38,.83],[-2.12,.72]])side.lineTo(x,y);side.closePath();
  const body=new THREE.ExtrudeGeometry(side,{depth:1.6,bevelEnabled:true,bevelSize:0.07,bevelThickness:0.07,bevelSegments:3,steps:1});body.translate(0,0,-0.8);body.rotateY(Math.PI/2);add(body,paint);
  box(1.55,.07,1.65,paint,0,1.48,.15,'roof');
  box(1.5,.15,.27,dark,0,.91,-.76,'dashboard');
  box(1.66,.08,.07,dark,0,.99,-.92);
  box(1.5,.12,.15,dark,0,.92,1.03);
  for(const sign of [-1,1]){
    const window=box(.02,.46,1.65,glass,sign*.79,1.22,.15);window.castShadow=false;
    box(.055,.5,.055,paint,sign*.8,1.22,.18,'B-pillar');
    box(.06,.58,.06,paint,sign*.78,1.2,-.77).rotation.x=-.49;
    box(.06,.55,.06,paint,sign*.78,1.2,1).rotation.x=.4;
    box(.16,.1,.25,paint,sign*.86,1.02,-.61,'mirror');
    box(.17,.07,.02,chrome,sign*.86,1.02,-.48);
    for(const z of [-.4,.7]){
      box(.11,.035,.13,chrome,sign*.88,.89,z,'door-handle');
      box(.56,.13,.58,dark,sign*.38,.76,z+.3);
      box(.56,.44,.14,dark,sign*.38,1,z+.57,'seat');
      box(.31,.15,.13,dark,sign*.38,1.31,z+.57);
    }
    box(.39,.12,.035,headMat,sign*.58,.7,-2.2);
    box(.41,.12,.035,tailMat,sign*.58,.7,2.2);
  }
  const windshield=box(1.5,.61,.018,glass,0,1.2,-.91,'windscreen');windshield.rotation.x=-.5;windshield.castShadow=false;
  const rear=box(1.5,.5,.018,glass,0,1.24,1.05);rear.rotation.x=.4;rear.castShadow=false;
  box(1.75,.1,.15,dark,0,.39,-2.12);box(1.75,.1,.15,dark,0,.39,2.12);
  box(.8,.13,.03,dark,0,.57,-2.21,'grille');
  for(let i=0;i<7;i++)box(.015,.12,.035,chrome,(i-3)*.105,.57,-2.23);
  box(.42,.1,.025,new THREE.MeshStandardMaterial({color:0xe4e2cc}),0,.46,-2.23,'front-plate');
  box(.42,.1,.025,new THREE.MeshStandardMaterial({color:0xdbbc27}),0,.46,2.23,'rear-plate');
  const steering=add(new THREE.TorusGeometry(.145,.017,6,24),rubber,.39,1.02,-.61,'steering-wheel');steering.rotation.x=-.4;
  box(.29,.1,.025,new THREE.MeshStandardMaterial({color:0x243f46,emissive:0x33575c,emissiveIntensity:.25}),.37,1.01,-.72,'instruments');
  const wheels=[],steeringPivots=[];
  for(const [x,z]of [[-.81,-1.35],[.81,-1.35],[-.81,1.35],[.81,1.35]]){
    const pivot=new THREE.Group();pivot.position.set(x,.33,z);car.add(pivot);
    const wheel=new THREE.Group();pivot.add(wheel);
    wheel.add(new THREE.Mesh(new THREE.CylinderGeometry(.33,.33,.24,24).rotateZ(Math.PI/2),rubber));
    wheel.add(new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.25,18).rotateZ(Math.PI/2),chrome));
    wheel.add(new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.265,12).rotateZ(Math.PI/2),dark));
    wheels.push(wheel);if(z<0)steeringPivots.push(pivot);
  }
  const wipers=[];
  for(const x of [-.35,.3]){const pivot=new THREE.Group();pivot.position.set(x,.98,-1.055);pivot.rotation.x=-.5;
    const arm=new THREE.Mesh(new THREE.BoxGeometry(.013,.4,.015),dark);arm.position.y=.2;pivot.add(arm);
    const blade=new THREE.Mesh(new THREE.BoxGeometry(.018,.3,.026),rubber);blade.position.y=.38;pivot.add(blade);car.add(pivot);wipers.push(pivot);}
  const headlights=[];
  for(const x of [-.58,.58]){const light=new THREE.SpotLight(0xfff1d2,0,55,Math.PI/7,.55,1.6);light.position.set(x,.7,-2.15);light.target.position.set(x,.05,-26);car.add(light,light.target);headlights.push(light);}
  Object.assign(car.userData,{wheels,steeringPivots,steering,tailMat,headMat,wipers,headlights});
  saloons.add(car);return car;
}
export function updateSaloon(car,state,time,steer=0,braking=false){
  const u=car.userData;if(!u.headlights)return;
  steer=u.steer??steer;braking=braking||u.braking;
  const on=state.solar.altitude<3||state.rain>0.25||state.weather==='fog';
  for(const l of u.headlights)l.intensity=on?65:0;u.headMat.emissiveIntensity=on?2.5:.12;
  u.tailMat.emissiveIntensity=braking?3:on?1:.2;
  for(const p of u.steeringPivots)p.rotation.y=steer*.4;
  u.steering.rotation.z=-steer*1.7;
  const elapsed=Math.min(.1,Math.max(0,time-(u.lastWeatherTime??time)));u.lastWeatherTime=time;
  let phase=u.wipePhase||0;
  if(state.rain>.05||phase>0)phase+=elapsed*(3.5+state.rain*4.5);
  u.wipePhase=phase>=Math.PI*2?(state.rain>.05?phase%(Math.PI*2):0):phase;
  const wipe=(1-Math.cos(u.wipePhase))*.5;
  for(const w of u.wipers)w.rotation.z=-1.22+1.68*wipe;
  for(const w of u.highFront||[])w.rotation.y=steer*.4;
  if(u.highColumn)u.highColumn.rotation.y=-steer*1.65;
  if(u.highAsset){
   const speed=u.speed||0,accel=elapsed>0?THREE.MathUtils.clamp((speed-(u.prevSpeed??speed))/elapsed,-13,10):0;
   u.prevSpeed=speed;
   const r=u.highAsset.rotation;
   r.x=THREE.MathUtils.damp(r.x,accel*.0019,8,elapsed);
   r.z=THREE.MathUtils.damp(r.z,THREE.MathUtils.clamp(-steer*speed*speed*.00029,-.032,.032),8,elapsed);
  }
  if(u.highWiper)u.highWiper.rotation.y=wipe*.64;
  if(u.highDoor){const progress=Math.max(0,Math.min(1,(time-(u.doorStarted??-10))/1.25));u.highDoor.pivot.quaternion.setFromAxisAngle(u.highDoor.axis,u.highDoor.openSign*Math.sin(progress*Math.PI)*.95);}
  for(const m of u.highTail||[])m.emissiveIntensity=braking?3:on?1:.1;
  for(const m of u.highHead||[])m.emissiveIntensity=on?2:.1;
}
