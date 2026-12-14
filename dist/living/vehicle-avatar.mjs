import * as T from 'three';
// Reuse the approved primary actor. Never replace its surface, skin pack or equipment geometry.
export class VehicleAvatar{
 constructor(hero){this.hero=hero;this.active=false;this.position=new T.Vector3();this.quaternion=new T.Quaternion();this.savedLayers=[];
  this.fit=[hero.root,hero.joints.WingL,hero.joints.WingR,hero.joints.TrainL,hero.joints.TrainR]
    .filter(Boolean).map(object=>({object,rest:object.scale.clone()}));
 }
 fitCabin(bike){
  const size=bike?1:.88;
  for(const {object,rest} of this.fit){
    const wing=object===this.hero.joints.WingL||object===this.hero.joints.WingR;
    const k=bike ? 1 : object===this.hero.root ? size : wing ? .28 : .48;
    object.scale.copy(rest).multiplyScalar(k);
  }
}
 update(dt,{mode,vehicle,kind='car',firstPerson=false,speed=0}={}){
  const root=this.hero.root,driving=(mode==='drive'||mode==='strand')&&vehicle;
  if(!driving){if(this.active){this.fitCabin(true);for(const [object,mask]of this.savedLayers)object.layers.mask=mask;this.savedLayers=[];this.active=false;root.userData.vehicleActive=false;}return;}
  if(!this.active){this.savedLayers=[];root.traverse(o=>{this.savedLayers.push([o,o.layers.mask]);o.layers.enable(0);});this.active=true;}
  vehicle.updateWorldMatrix(true,false);const bike=kind==='bike'||kind==='moto';// City traffic faces +Z, while the standalone saloon faces -Z.
  // Centre the seated pelvis above the footwell. Keep the hood under
  // the roof, and compact the feather span only in enclosed vehicles.
  this.fitCabin(bike);
  const seat=bike?[0,.08,-.12]:mode==='strand'?[.31,-.358,.24]:
   kind==='bus'||kind==='routemaster'?[-.52,.02,kind==='bus'?4.55:3.34]:
   kind==='van'?[-.42,-.08,.72]:kind==='cab'?[-.35,-.19,.06]:[-.307,-.358,-.194];
  this.position.set(...seat);vehicle.localToWorld(this.position);vehicle.getWorldQuaternion(this.quaternion);root.position.copy(this.position);root.quaternion.copy(this.quaternion);
  if(mode==='strand')root.rotateY(Math.PI);
  root.visible=!firstPerson;root.userData.vehicleActive=true;root.userData.vehicleKind=kind;
  this.hero.pose(Math.max(0,dt),{speed:Math.abs(speed),moveZ:0,boarding:1,compact:true,weapon:'fists',grounded:false,flight:null});
  for(const side of ['L','R']){const j=this.hero.joints;j['Thigh'+side].rotation.x=bike?-1.15:-1.58;j['Shin'+side].rotation.x=bike?1.62:1.31;j['Arm'+side].rotation.x=bike?-1.0:-.8;j['Elbow'+side].rotation.x=bike?-.5:-.75;if(!bike)for(const name of ['Train','TrainMid','TrainTip'])if(j[name+side])j[name+side].rotation.set(name==='Train'?-1.3:.05,0,0);}
  this.hero.joints.Chest.rotation.x=bike?.14:.02;
  // Fold each wing along the vehicle's longitudinal axis, rather than through its side panels.
  if(!bike)for(const [side,sign]of [['L',1],['R',-1]])this.hero.joints['Wing'+side].rotation.set(-.4,sign*1.70,0);
  if(this.vehicle!==vehicle){this.vehicle=vehicle;this.riders=[];vehicle.traverse(o=>{if(o.userData?.rider)this.riders.push(o.userData.rider.group);});}for(const rider of this.riders)rider.visible=false;
 }
}
