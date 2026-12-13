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
  // Keep mullions dark. The bake contains individual sash panes and
  // separate linen surfaces so we can light the rooms, not the whole facade.
  if(['Sash glass','Linen drapes'].includes(o.material.name)){
    const pane=o.material,level={value:0},linen=pane.name==='Linen drapes';
    pane.onBeforeRender=()=>{
      const w=globalThis.CityWorld?.living?.state;
      level.value=(1-THREE.MathUtils.smoothstep(w?.solar?.altitude??18,-3,11))*(linen?.56:1);
    };
    pane.onBeforeCompile=shader=>{
      shader.uniforms.uRoomLight=level;
      shader.vertexShader='varying vec3 vSash;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vSash=(modelMatrix*vec4(position,1.)).xyz;');
      shader.fragmentShader='varying vec3 vSash;uniform float uRoomLight;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
       float span=dot(vSash.xz,vec2(.9083,-.4183));
       float warm=.52+.48*cos(span*.52+vSash.y*.165);
       float folds=.895+.075*cos(span*17.)+.03*sin(span*31.);
       float gradient=.5+.5*cos(vSash.y*1.47);
       totalEmissiveRadiance+=uRoomLight*vec3(1.0,.478,.135)*(.095+1.50*warm)*(.48+.52*gradient)*folds;`);
    };
    pane.customProgramCacheKey=()=> 'fountain-sashes';
  }
  const finish=['Portland ashlar','Carved stone'].indexOf(o.material.name);
  if(finish>=0){[o.material.map,o.material.normalMap,o.material.roughnessMap]=stoneMaps[finish];o.material.color.setHex(finish?0xf4f1e7:0xe5e1d4);o.material.normalScale.setScalar(.58);o.material.needsUpdate=true}});
  lod.addLevel(g.scene,i?155:0)});
 const [x,z]=project(51.510759,-.1169093);lod.position.set(x,0,z);lod.rotation.y=-2.71;lod.translateZ(1.2);
 const old=scene.getObjectByName('Somerset House · South Wing');if(old)old.parent.remove(old);scene.add(lod);return lod;
}
