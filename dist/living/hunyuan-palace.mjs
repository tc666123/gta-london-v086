import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {palaceLevel} from './palace-asset-state.mjs';
import {PALACE_PLACEMENT as P} from './palace-placement.mjs';

// GIS ground/collision data remains authoritative. Only the separately batched
// legacy exterior is swapped, after a complete GLB and its shader are ready.
export function installHunyuanPalace(scene,renderer,{legacy,pbr,mobile=matchMedia('(max-width:700px)').matches}={}){
 const old=[legacy,scene.getObjectByName('Westminster / riverBay')].filter(Boolean),parents=old.map(o=>o.parent),levels=new Map(),ranks={far:0,mid:1,near:2},loader=new GLTFLoader();
 const group=new T.Group();group.name='Palace of Westminster / Hunyuan';group.position.set(P.origin[0],.16,P.origin[1]);group.rotation.y=P.assetYaw;group.scale.setScalar(P.assetScale);scene.add(group);
 const status={state:'waiting',level:null,source:'Hunyuan multiview',origin:P.origin,collision:'retained GIS',courtyardGround:true};group.userData.hunyuan=status;
 const bounds=new T.Box3(new T.Vector3(P.bounds[0],0,P.bounds[1]),new T.Vector3(P.bounds[2],121,P.bounds[3]));
 const night={value:0},gain=new T.Vector3(...P.masonryGain),nearest=new T.Vector3();let busy=false,last=-Infinity,retryAt=0,failures=0,material=null,materialRank=-1;
 const shapes=P.siteRings.map(r=>new T.Shape(r.map(([x,z])=>new T.Vector2(x,-z))));
 const floorGeometry=new T.ShapeGeometry(shapes);floorGeometry.rotateX(-Math.PI/2);
 const uv=floorGeometry.attributes.uv,pos=floorGeometry.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,pos.getX(i)/2,pos.getZ(i)/2);
 const floorMaterial=new T.MeshStandardMaterial({map:pbr.paving.diff,normalMap:pbr.paving.normal,roughnessMap:pbr.paving.rough,color:0xb6b0a1,roughness:.9,metalness:0});floorMaterial.normalScale.setScalar(.32);
 const floor=new T.Mesh(floorGeometry,floorMaterial);floor.name='Palace courtyards / GIS ground';floor.position.y=.16;floor.receiveShadow=true;scene.add(floor);
 function free(m){for(const k of ['map','normalMap','roughnessMap','metalnessMap','aoMap'])if(m[k]&&m[k]!==material?.[k])m[k].dispose();m.dispose();}
 async function load(level,camera){busy=true;status.state='loading';
  try{const asset=await loader.loadAsync('./assets/hunyuan-landmarks/palace-westminster-'+level+'.glb?v=0897-final'),root=asset.scene;root.name='Hunyuan Palace of Westminster / '+level;
   if(!material||ranks[level]>materialRank){const previous=material;let incoming;root.traverse(o=>{if(o.isMesh&&!incoming)incoming=o.material});material=incoming;materialRank=ranks[level];material.envMapIntensity=.8;material.normalScale?.setScalar(.65);
    material.onBeforeCompile=shader=>{shader.vertexShader='varying float stoneY;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstoneY=(modelMatrix*vec4(position,1.)).y;');shader.uniforms.uPalaceNight=night;shader.uniforms.uPalaceStoneGain={value:gain};shader.fragmentShader='varying float stoneY;uniform float uPalaceNight;uniform vec3 uPalaceStoneGain;\n'+shader.fragmentShader;
     shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
       float palaceStone=step(diffuseColor.g*1.015,diffuseColor.r)*step(diffuseColor.b*1.035,diffuseColor.g)*smoothstep(.035,.12,diffuseColor.g);
       diffuseColor.rgb*=mix(vec3(1.),uPalaceStoneGain,palaceStone*.65);
     `).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat flood=(.25+.75*smoothstep(.8,6.,stoneY))*(1.-.76*smoothstep(21.,46.,stoneY));float reveal=clamp(.46+.83*palaceStone,.46,1.);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.658,.326)*uPalaceNight*(.072+.71*flood*reveal);');};material.customProgramCacheKey=()=> 'palace-stone-and-flood-v2';
    if(previous){for(const oldRoot of levels.values())oldRoot.traverse(o=>{if(o.isMesh)o.material=material});free(previous)}
   }
   root.traverse(o=>{if(o.isMesh){if(o.material!==material)free(o.material);o.material=material;o.castShadow=level!=='far';o.receiveShadow=true}});
   root.position.copy(group.position);root.position.y-=P.baseOffsets[level]*P.assetScale;root.rotation.copy(group.rotation);root.scale.copy(group.scale);root.updateMatrixWorld(true);if(renderer.compileAsync)await renderer.compileAsync(root,camera,scene);root.position.set(0,-P.baseOffsets[level],0);root.rotation.set(0,0,0);root.scale.setScalar(1);root.visible=false;group.add(root);levels.set(level,root);failures=0;status.state='ready';
  }catch(e){status.state='failed';status.error=String(e.message);retryAt=performance.now()+30000;failures++;}finally{busy=false}
 }
 return {status,group,update(camera,world){const now=performance.now();if(now-last<200)return;last=now;bounds.clampPoint(camera.position,nearest);const distance=nearest.distanceTo(camera.position),wanted=palaceLevel(distance,mobile);
  const altitude=globalThis.CityWorld?.living?.state?.solar?.altitude;night.value=Number.isFinite(altitude)?1-T.MathUtils.smoothstep(altitude,-4,3):0;floorMaterial.roughness=.9-.3*(world?.wetness||0);
  if(wanted&&!levels.has(wanted)&&!busy&&now>=retryAt&&failures<2)load(wanted,camera);
  let selected=wanted&&levels.get(wanted);if(wanted&&!selected&&levels.size)selected=[...levels.entries()].sort((a,b)=>ranks[b[0]]-ranks[a[0]])[0][1];
  old.forEach((o,i)=>{if(selected)o.removeFromParent();else if(!o.parent&&parents[i])parents[i].add(o)});for(const root of levels.values())root.visible=root===selected;status.level=selected?.name||null;
 }};
}
