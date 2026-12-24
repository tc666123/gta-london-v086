import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {towerLevel,liveClockLayers} from './landmark-asset-state.mjs';
// Keep the GIS/collision root and its live clock. Stream only a visual exterior.
export function installHunyuanTower(scene,renderer,{mobile=matchMedia('(max-width:700px)').matches}={}){
 const tower=scene.getObjectByName('Elizabeth Tower');if(!tower)return {update(){},status:{state:'unavailable'}};
 const clocks=liveClockLayers(tower),clockRest=clocks.map(o=>o.position.clone()),legacy=tower.children.filter(o=>!clocks.includes(o)),levels=new Map(),position=new T.Vector3(),point=new T.Vector3();
 const loader=new GLTFLoader(),rank={far:0,mid:1,near:2},status={state:'waiting',model:'Hunyuan Elizabeth Tower',level:null};tower.userData.hunyuan=status;
 const night={value:0};
 let busy=false,material=null,materialRank=-1,lastCheck=-1,retryAt=0,failures=0,clockDepth=0;
 function freeMaterial(m){for(const key of ['map','normalMap','metalnessMap','roughnessMap','aoMap','emissiveMap'])if(m[key]&&m[key]!==material?.[key])m[key].dispose();m.dispose()}
 async function load(level,camera){busy=true;status.state='loading';
  try{
   const asset=await loader.loadAsync('./assets/hunyuan-landmarks/elizabeth-tower-'+level+'.glb?v=0896'),root=asset.scene;
   root.name='Hunyuan Elizabeth Tower / '+level;root.updateMatrixWorld(true);
   if(!material||rank[level]>materialRank){const old=material;let incoming=null;root.traverse(o=>{if(o.isMesh&&!incoming)incoming=o.material});material=incoming;materialRank=rank[level];
    material.envMapIntensity=.8;material.normalScale?.setScalar(.65);
    // Local facade-light approximation: preserve albedo/carving contrast at night
    // without adding lights that would recompile every material in the city.
    const previous=material.onBeforeCompile;material.onBeforeCompile=shader=>{previous.call(material,shader);shader.uniforms.uTowerFlood=night;shader.vertexShader='varying float vTowerHeight;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTowerHeight=(modelMatrix*vec4(position,1.)).y;');shader.fragmentShader='varying float vTowerHeight;uniform float uTowerFlood;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float towerMasonry=1.-smoothstep(61.,73.,vTowerHeight);
      float towerUplight=.25+.75*smoothstep(0.,18.,vTowerHeight);
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.674,.326)*uTowerFlood*(.074+.77*towerMasonry)*towerUplight;
    `)};material.customProgramCacheKey=()=> 'hunyuan-tower-flood-v2';material.needsUpdate=true;
    if(old){for(const oldRoot of levels.values())oldRoot.traverse(o=>{if(o.isMesh)o.material=material});freeMaterial(old)}
   }
   root.traverse(o=>{if(o.isMesh){if(o.material!==material)freeMaterial(o.material);o.material=material;o.castShadow=o.receiveShadow=true}});
   // Place the original clock discs/hands in front of the generated clock surface.
   const depths=[];root.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position;for(let i=0;i<p.count;i+=3){point.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);if(Math.abs(point.x)<2.5&&point.y>52&&point.y<58&&point.z>3)depths.push(point.z)}});
   if(depths.length){depths.sort((a,b)=>a-b);clockDepth=Math.max(0,depths[Math.floor(depths.length*.9)]+.04-6.26)}
   root.environment=scene.environment;
   if(renderer.compileAsync)await renderer.compileAsync(root,camera,scene);
   root.visible=false;tower.add(root);levels.set(level,root);failures=0;status.state='ready';status.lastLoaded=level;
  }catch(error){failures++;retryAt=performance.now()+30000;status.state='failed';status.error=String(error.message);}
  finally{busy=false}
 }
 return {status,update(camera){const now=performance.now();if(now-lastCheck<180)return;lastCheck=now;tower.getWorldPosition(position);const wanted=towerLevel(camera.position.distanceTo(position),mobile);
  const altitude=globalThis.CityWorld?.living?.state?.solar?.altitude;night.value=Number.isFinite(altitude)?1-T.MathUtils.smoothstep(altitude,-4,3):0;
  if(wanted&&!levels.has(wanted)&&!busy&&now>=retryAt&&failures<2)load(wanted,camera);
  let selected=levels.get(wanted);if(wanted&&!selected&&levels.size)selected=[...levels.entries()].sort((a,b)=>rank[b[0]]-rank[a[0]])[0][1];
  // Detach replaced meshes: the city's existing visibility manager may otherwise
  // re-enable their .visible flags and draw both exteriors on top of each other.
  for(const o of legacy){if(selected)o.removeFromParent();else if(o.parent!==tower)tower.add(o)}for(const root of levels.values())root.visible=root===selected;status.level=selected?.name||null;
  clocks.forEach((clock,i)=>{clock.position.copy(clockRest[i]);if(selected){clock.position.x+=Math.sin(clock.rotation.y)*clockDepth;clock.position.z+=Math.cos(clock.rotation.y)*clockDepth}});
 }};
}
