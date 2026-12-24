import * as T from 'three';
import {StreetProp,enamel} from './street-props.mjs?v=0940';

const ink=0x222628,brass=0xc9ab76,steel=0xa8b3b8;
const cache=new Map();
function camera(){
 const p=new StreetProp();
 for(const side of [-1,1]){
  const loop=[[.089,.301,.031],[.093,.245,.101],[.083,.156,.158],[.068,.073,.174],[.068,.032,.178]];
  for(let i=1;i<loop.length;i++){
   const [x,y,z]=loop[i-1],[u,v,w]=loop[i];
   p.rod([x*side,y,z],[u*side,v,w],.0063,0x583829);
  }
  p.add(new T.TorusGeometry(.005,.0014,5,12),brass,side*.068,.032,.179);
 }
 p.box(.142,.082,.051,0,.009,.181,ink,.009);
 p.box(.139,.014,.052,0,.044,.181,steel,.004);
 p.box(.048,.021,.04,-.013,.058,.183,ink,.006);
 p.box(.024,.012,.005,-.013,.058,.205,0x456478,.002);
 p.box(.026,.07,.012,.053,.004,.21,0x583829,.004);
 p.add(new T.CylinderGeometry(.012,.012,.008,14),brass,.047,.054,.182);
 for(const [r,d,z,c]of [[.034,.009,.209,steel],[.031,.038,.23,ink],[.029,.005,.251,brass],[.026,.006,.256,ink],[.021,.004,.258,0x24404b]]){
  p.add(new T.CylinderGeometry(r,r,d,32).rotateX(Math.PI/2),c,-.012,.01,z);
 }
 p.add(new T.SphereGeometry(.019,20,12).scale(1,1,.35),0x354969,-.012,.01,.26);
 return p.finish('Nora / strap and film camera',enamel);
}
function firstAid(){
 const p=new StreetProp(),strap=0x29514b;
 const path=[[.1,.292,.035],[.072,.236,.106],[.024,.162,.164],[-.059,.057,.161],[-.108,-.04,.137]];
 for(let i=1;i<path.length;i++)p.rod(path[i-1],path[i],.012,strap);
 p.box(.222,.145,.082,-.077,-.06,.173,strap,.022);
 p.box(.206,.122,.031,-.077,-.062,.216,0x287566,.013);
 p.box(.168,.009,.004,-.077,-.019,.233,0xc3d4c4);
 p.box(.016,.024,.005,-.161,-.03,.233,steel);
 p.box(.061,.019,.004,-.077,-.074,.233,0xfffdee);
 p.box(.019,.061,.004,-.077,-.074,.233,0xfffdee);
 // Reflective tabs on the shoulder strap.
 for(const y of [.177,.197])p.box(.031,.012,.012,.024+(y-.162)*.65,y,.181-(y-.162)*.72,0xe0e688,0,-.58);
 return p.finish('Mara / volunteer first aid kit');
}
function spectacles(){
 const p=new StreetProp();
 for(const sign of [-1,1]){
  p.add(new T.TorusGeometry(.0258,.0024,6,24).scale(1,.82,1),0x3b3229,sign*.033,.039,.113);
  p.rod([sign*.058,.041,.113],[sign*.081,.036,.016],.002,0x3b3229);
  p.box(.008,.004,.005,sign*.059,.041,.113,brass);
 }
 p.rod([-.009,.043,.113],[.009,.043,.113],.002,brass);
 return p.finish('Sam / reading glasses',enamel);
}
function archivePass(){
 const p=new StreetProp();
 for(const side of [-1,1]){
  const neck=[side*.085,.314,.046],lapel=[side*.052,.218,.19];
  p.rod(neck,lapel,.005,0x633c29);p.rod(lapel,[0,.129,.211],.005,0x633c29);
 }
 p.box(.016,.024,.01,0,.121,.212,brass,.003);
 p.box(.078,.099,.008,0,.066,.213,0x59392f,.004);
 p.box(.068,.086,.003,0,.066,.218,0xe2d4b7);
 p.box(.056,.013,.003,0,.096,.22,0x34545c);
 for(let i=0;i<3;i++)p.box(.043-i*.006,.003,.003,-.005,.055-i*.009,.22,0x60493a);
 return p.finish('Sam / archive reader card');
}
function flatCap(){
 const p=new StreetProp();
 const crown=new T.SphereGeometry(1,36,12,0,Math.PI*2,0,Math.PI/2);
 crown.scale(.101,.099,.144);
 const v=crown.getAttribute('position');
 for(let i=0;i<v.count;i++){
  const z=v.getZ(i),y=v.getY(i);
  v.setY(i,y-z*.14-y*Math.max(0,z)*2.2);
 }
 crown.computeVertexNormals();
 p.add(crown,0x393832,0,.093,.026);
 p.add(new T.CylinderGeometry(.093,.091,.013,32).scale(1,1,1.12).rotateX(.1),0x231f1e,0,.087,.018);
 p.add(new T.SphereGeometry(1,28,8).scale(.082,.005,.056).rotateX(.13),0x282826,0,.078,.105);
 p.add(new T.SphereGeometry(.006,10,5),0x61584a,0,.19,.009);
 return p.finish('Ed / wool driving cap');
}

// A local print stays in the actor's hand. Never fetch external album URLs.
export function paperProp(root,role){
 const holder=new T.Group();holder.name=role==='nora'?'Nora / contact print':'Sam / archive folio';
 const p=new StreetProp(),photo=role==='nora';
 if(photo){
  p.box(.18,.126,.0017,0,0,0,0xfaf3dd);
  p.box(.165,.105,.0019,0,.003,0,0x2d353c);
  for(let n=0;n<8;n++)p.box(.009,.003,.0022,-.066+n*.019,-.045,0,0xccc5a9);
 }else{
  p.box(.202,.261,.017,0,0,0,0x5f4330);
  p.box(.193,.253,.014,.008,.003,0,0xe2d7b6);
  p.box(.188,.246,.002,.009,.004,.01,0xffefcc,.001,.027);
  for(let n=0;n<12;n++)p.box(.118-(n%5)*.012,.002,.001,-.008,.066-n*.012,.011,0x847d6b);
  p.box(.026,.039,.003,.048,-.086,.012,0x822e1a);
 }
 holder.add(p.finish(holder.name));root.add(holder);holder.visible=false;
 let last,print;
 return (hand,amount,source,tilt)=>{
  holder.visible=amount>.005;
  if(!holder.visible)return;
  root.worldToLocal(hand.getWorldPosition(holder.position));
  holder.rotation.set(-.36+tilt*.24,-.27,photo?.08:-.09);
  holder.translateX(photo?-.066:.037);
  holder.translateY(photo?.041:.012);
  if(photo&&source&&source!==last&&/^(data:image\/|blob:)/.test(source)){
   last=source;
   if(!print){
    print=new T.Mesh(new T.PlaneGeometry(.165,.105),new T.MeshStandardMaterial({roughness:.47}));
    print.position.set(0,.003,.0013);holder.add(print);print.visible=false;
   }
   print.visible=false;
   new T.TextureLoader().load(source,map=>{
    if(source!==last){map.dispose();return;}
    map.colorSpace=T.SRGBColorSpace;print.material.map?.dispose();print.material.map=map;
    print.material.needsUpdate=true;print.visible=true;
   },undefined,()=>{});
  }
 };
}
export function outfit(model,role,profile){
 function fit(bone,create){
  const joint=model.getObjectByName(bone);if(!joint)return;
  if(!cache.has(create))cache.set(create,create());
  const item=cache.get(create).clone();
  // Dimensions above are in metres. Remove the FBX armature's imported unit conversion only.
  item.scale.setScalar(model.getWorldScale(new T.Vector3()).x/joint.getWorldScale(new T.Vector3()).x);
  joint.add(item);
  return item;
 }
 if(profile==='sam'&&role==='street'){
  const cap=fit('head',flatCap),frames=fit('head',spectacles);
  return (seed,older)=>{
   if(cap)cap.visible=older?seed%3!==0:seed%11===1;
   if(frames)frames.visible=older||Math.floor(seed/13)%6===2;
  };
 }
 if(profile==='maya'&&role==='nora')fit('spine_03',camera);
 if(profile==='maya'&&role==='mara')fit('spine_03',firstAid);
 if(role==='ed')fit('head',flatCap);
 if(profile==='sam'&&role==='sam'){fit('head',spectacles);fit('spine_03',archivePass);}
}
