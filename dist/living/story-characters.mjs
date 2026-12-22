import {gaitMixer,portraitMotion} from './portrait-motion.mjs?v=0950';
import {applyPortraitLook} from './portrait-look.mjs?v=0950';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
let bundle;
export const loadMaya=()=>bundle??=new GLTFLoader().loadAsync(new URL('../assets/models/people/maya-campaign.glb',import.meta.url).href).catch(e=>{bundle=null;throw e;});
export async function createStoryPerson(id='mara'){
 const asset=await loadMaya(),model=clone(asset.scene),root=new T.Group();root.name='Story character / '+id;root.add(model);
 model.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(model),scale=(id==='nora'?1.65:id==='mara'?1.73:1.7)/(bounds.max.y-bounds.min.y);model.scale.setScalar(scale);model.position.y=-bounds.min.y*scale;
 const copies=new Map();model.traverse(o=>{if(!o.isMesh)return;const copy=m=>{if(!copies.has(m)){const c=m.clone();c.metalness=0;c.roughness=Math.max(.58,c.roughness||0);c.envMapIntensity=.6;if(/top|shirt|blouse/i.test(c.name)){c.color.multiply(new T.Color(id==='nora'?0x607675:0x8d797d));c.roughness=.84;}copies.set(m,c);}return copies.get(m);};o.material=Array.isArray(o.material)?o.material.map(copy):copy(o.material);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;});
 await applyPortraitLook(model,{role:id,profile:'maya'});
 const mixer=new T.AnimationMixer(model),gait=gaitMixer(mixer,asset.animations,scale);
 const perform=portraitMotion(model,root,id);
 return {root,update(dt,options={}){
  dt=Math.min(.08,Math.max(0,dt));perform(mixer,dt,gait(options.speed||0,dt),options);
 },dispose(){copies.forEach(m=>m.dispose());mixer.stopAllAction();}};
}
