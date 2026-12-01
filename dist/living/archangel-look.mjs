import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

// A small reflection rig for the hero, like a character light rig in a film.
// The scene sun, shadows and ambient diffuse still determine its grounding.
const environments=new WeakMap();
function reflectionRig(renderer){
 if(!renderer)return null;
 if(environments.has(renderer))return environments.get(renderer);
 const room=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer);
 const rt=pmrem.fromScene(room,.07);room.dispose();pmrem.dispose();
 environments.set(renderer,rt);return rt;
}
export function archangelLook(body,blades,renderer,root=body.parent){
 root.userData.artRevision='seraph-01';
 const rt=reflectionRig(renderer),materials=[body.material,...blades];
 const energy={value:0},night={value:0},clock={value:0},worldFill={value:0};
 for(const m of materials){
  if(rt)m.envMap=rt.texture;
  m.envMapIntensity=.88;m.normalScale?.setScalar(.78);
  for(const texture of [m.map,m.normalMap,m.roughnessMap,m.metalnessMap])if(texture&&renderer)texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const blade=m!==body.material;
  m.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{uDivineEnergy:energy,uDivineNight:night,uDivineTime:clock,uDivineWorldFill:worldFill});
   shader.vertexShader='varying vec3 vDivineLocal;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvDivineLocal=position;');
   shader.fragmentShader='uniform float uDivineEnergy;uniform float uDivineNight;uniform float uDivineTime;uniform float uDivineWorldFill;varying vec3 vDivineLocal;\n'+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    float metalValue=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
    float goldValue=metalValue+.075*sqrt(max(0.0,metalValue));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.25,.92,.38)*goldValue,metalnessFactor*.68);
    roughnessFactor=mix(roughnessFactor,clamp(roughnessFactor*.92,.27,.73),metalnessFactor);
    float grazing=pow(max(.0001,1.0-max(0.0,dot(normal,normalize(vViewPosition+vec3(.00001))))),3.2);
    float paleFeather=(1.0-metalnessFactor)*smoothstep(.35,.76,dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)));
    // Camera-side readability fill, restricted to this actor. Preserve albedo
    // engraving/cavity contrast; do not raise the city's exposure or add lights
    // to every world-material shader. Portrait lighting already supplies this.
    vec3 fillDirection=normalize(vec3(-.45,.62,1.0));
    float wrapFill=.35+.65*max(0.0,dot(normal,fillDirection));
    vec3 halfFill=normalize(fillDirection+normalize(vViewPosition+vec3(.00001)));
    float fillSpec=pow(max(.0001,dot(normal,halfFill)),mix(12.0,90.0,1.0-roughnessFactor));
    totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.0,.94,.82)*uDivineWorldFill*(wrapFill*(1.0-metalnessFactor)*paleFeather+metalnessFactor*(.30+fillSpec*1.3));
    // Gentle feather-edge scattering; black face cavity and cloth stay dark.
    totalEmissiveRadiance+=vec3(1.0,.85,.60)*paleFeather*grazing*(.055+uDivineNight*.055+uDivineEnergy*.20);
    ${blade?'float bladeOnly=1.0-smoothstep(-.20,-.10,vDivineLocal.y);totalEmissiveRadiance+=vec3(1.0,.74,.31)*bladeOnly*(.045+grazing*.22+uDivineEnergy*(.24+grazing*1.9));':'totalEmissiveRadiance+=vec3(1.0,.72,.26)*metalnessFactor*grazing*(.025+uDivineEnergy*.12);'}
   `);
  };
  m.customProgramCacheKey=()=>blade?'seraph-blade-v1':'seraph-surface-v1';m.needsUpdate=true;
 }
 let elapsed=0;
 return (dt,{charge=0,strike,flight}={})=>{
  elapsed+=dt;clock.value=elapsed;
  const climax=strike?.type==='knife'?Math.max(0,1-Math.abs(strike.age-.25)/.17):0;
  energy.value=T.MathUtils.damp(energy.value,Math.max(charge,climax*.7,flight?.08:0),12,dt);
  // Keep reflection value bounded at night instead of losing polished metal.
  const W=globalThis.CityWorld,alt=W?.living?.state?.solar?.altitude;
  night.value=Number.isFinite(alt)?1-T.MathUtils.smoothstep(alt,-8,6):0;
  worldFill.value=W&&!document.getElementById('loading') ? .09+.15*night.value : 0;
  for(const m of materials)m.envMapIntensity=.99-night.value*.42;
 };
}
