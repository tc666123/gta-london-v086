import {applyPortraitLook} from './portrait-look.mjs?v=0934';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
let bundle;
const load=()=>bundle??=new GLTFLoader().loadAsync(new URL('../assets/models/people/maya-campaign.glb',import.meta.url).href).catch(e=>{bundle=null;throw e;});
export async function createStoryPerson(id='mara'){
 const asset=await load(),model=clone(asset.scene),root=new T.Group();root.name='Story character / '+id;root.add(model);
 model.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(model),scale=1.70/(bounds.max.y-bounds.min.y);model.scale.setScalar(scale);model.position.y=-bounds.min.y*scale;
 const copies=new Map();model.traverse(o=>{if(!o.isMesh)return;const copy=m=>{if(!copies.has(m)){const c=m.clone();c.metalness=0;c.roughness=Math.max(.58,c.roughness||0);c.envMapIntensity=.6;if(/top|shirt|blouse/i.test(c.name)){c.color.multiply(new T.Color(id==='nora'?0x607675:0x8d797d));c.roughness=.84;}copies.set(m,c);}return copies.get(m);};o.material=Array.isArray(o.material)?o.material.map(copy):copy(o.material);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;});
 await applyPortraitLook(model,{role:id,profile:'maya'});
 const mixer=new T.AnimationMixer(model),idle=mixer.clipAction(asset.animations.find(c=>c.name==='Idle_Standing')).play(),walk=mixer.clipAction(asset.animations.find(c=>c.name==='Walk_Relaxed')).play();walk.setEffectiveWeight(0);const head=model.getObjectByName('head'),arm=model.getObjectByName('upperarm_r'),spine=model.getObjectByName('spine_03');const joints=[head,arm,spine].filter(Boolean),base=joints.map(b=>b.quaternion.clone());let sampled=false,motion=0,age=0;
 return {root,update(dt,{speed=0,talking=false,look=0,mood='neutral'}={}){dt=Math.min(.08,Math.max(0,dt));age+=dt;motion=T.MathUtils.damp(motion,Math.min(1,speed/1.1),9,dt);idle.setEffectiveWeight(1-motion);walk.setEffectiveWeight(motion);walk.timeScale=Math.max(.1,speed/1.2);if(sampled)joints.forEach((b,i)=>b.quaternion.copy(base[i]));mixer.update(dt);joints.forEach((b,i)=>base[i].copy(b.quaternion));sampled=true;if(head){head.rotation.y+=T.MathUtils.clamp(look,-.4,.4);head.rotation.x+=(talking?.025:0)*Math.sin(age*1.7);}if(talking&&arm)arm.rotation.x+=.07*Math.sin(age*2.2)*(1-motion);if(spine)spine.rotation.x+=(mood==='wary'?.025:0);},dispose(){copies.forEach(m=>m.dispose());mixer.stopAllAction();}};
}
