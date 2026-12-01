import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
export async function installPavilion(scene,project,pbr){
 const loader=new GLTFLoader(),lod=new THREE.LOD();lod.name='Somerset House · south courtyard pavilion';
 const textureLoader=new THREE.TextureLoader();
 const [models,...stoneMaps]=await Promise.all([
  Promise.all(['pavilion','pavilion-far'].map(name=>loader.loadAsync('./assets/somerset/'+name+'.glb'))),
  ...['ashlar','carving'].map(finish=>Promise.all(['diff','norm','rough'].map(async channel=>{
   const tex=await textureLoader.loadAsync('./assets/somerset/'+finish+'-'+channel+'.jpg');
   tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.flipY=false;tex.anisotropy=4;
   if(channel==='diff')tex.colorSpace=THREE.SRGBColorSpace;
   return tex;
  })))
 ]);
 models.forEach((g,i)=>{g.scene.traverse(o=>{if(!o.isMesh)return;o.castShadow=o.receiveShadow=true;
  const finish=['Portland ashlar','Carved stone'].indexOf(o.material.name);
  if(finish>=0){[o.material.map,o.material.normalMap,o.material.roughnessMap]=stoneMaps[finish];o.material.color.setHex(finish?0xf4f1e7:0xe5e1d4);o.material.normalScale.setScalar(.58);o.material.needsUpdate=true}});
  lod.addLevel(g.scene,i?155:0)});
 const [x,z]=project(51.510759,-.1169093);lod.position.set(x,0,z);lod.rotation.y=-2.71;lod.translateZ(1.2);
 const old=scene.getObjectByName('Somerset House · South Wing');if(old)old.parent.remove(old);scene.add(lod);return lod;
}
