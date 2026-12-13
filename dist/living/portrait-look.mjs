import {outfit} from './portrait-props.mjs?v=0940';
import * as T from 'three';
const textures=new Map();
const files={maya:{skin:'maya-skin.jpg',hair:'maya-hair.webp',normal:'maya-cloth-normal.webp'},sam:{skin:'sam-skin.jpg'}};
async function acquire(profile){if(!textures.has(profile)){const loader=new T.TextureLoader();textures.set(profile,Promise.all(Object.entries(files[profile]).map(async([key,file])=>{const map=await loader.loadAsync(new URL('../assets/models/people/portrait/'+file,import.meta.url).href);map.flipY=false;map.colorSpace=key==='normal'?T.NoColorSpace:T.SRGBColorSpace;map.anisotropy=4;return[key,map];})).then(Object.fromEntries).catch(e=>{textures.delete(profile);throw e;}));}return textures.get(profile);}
// Pattern coordinates are in the rest mesh so bands and seams follow its skin weights.
const tailoring={
 mara:`
  float hiViz=1.-smoothstep(.022,.026,abs(abs(vCloth.x)-.089));
  hiViz=max(hiViz,1.-smoothstep(.016,.02,abs(vCloth.y-1.022)));
  vec3 panel=mix(wardrobeDye,vec3(.66,.85,.18),hiViz);
  float strip=1.-smoothstep(.008,.011,abs(abs(vCloth.x)-.089));
  panel=mix(panel,vec3(.68,.78,.72),max(strip,1.-smoothstep(.006,.009,abs(vCloth.y-1.022))));
  diffuseColor.rgb=panel*textileLight;`,
 nora:`
  float halfBib=.097+.042*clamp((1.269-vCloth.y)*5.,0.,1.);
  float bib=(1.-smoothstep(halfBib,halfBib+.003,abs(vCloth.x)))*step(.038,vCloth.z)*(1.-smoothstep(1.27,1.273,vCloth.y));
  float apron=max(bib,1.-smoothstep(1.036,1.04,vCloth.y));
  float seam=(1.-smoothstep(.001,.003,abs(abs(vCloth.x)-halfBib+.007)))*bib;
  vec3 canvas=mix(vec3(.027,.072,.061),vec3(.33,.25,.13),seam);
  diffuseColor.rgb=mix(wardrobeDye,canvas,apron)*textileLight;`,
 sam:`
  float lapel=abs(vCloth.x)-max(0.,(vCloth.y-1.18)*.34);
  float shirt=(1.-smoothstep(-.003,.0,lapel))*step(.04,vCloth.z);
  diffuseColor.rgb=mix(wardrobeDye,vec3(.68,.63,.51),shirt)*textileLight;`
};
function dye(m,colour,role){
 const value=new T.Color(colour),pattern=tailoring[role];
 m.color.setHex(0xffffff);
 m.onBeforeCompile=shader=>{
  shader.uniforms.wardrobeDye={value};
  if(pattern)shader.vertexShader='varying vec3 vCloth;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCloth=position;');
  shader.fragmentShader='uniform vec3 wardrobeDye;\n'+(pattern?'varying vec3 vCloth;\n':'')+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   float textileLight=.5+clamp(dot(diffuseColor.rgb,vec3(.2126,.7152,.0722))*2.,0.,1.3);
   ${pattern||'diffuseColor.rgb=wardrobeDye*textileLight;'}`);
 };
 m.customProgramCacheKey=()=> 'portrait-textile-'+colour+'-'+(role||'base');
 m.roughness=.88;m.metalness=0;
}
export async function applyPortraitLook(model,{profile='maya',role='nora',detail=true}={}){
 let maps={};if(detail)try{maps=await acquire(profile);}catch(error){model.userData.portraitTextureError=error.message;}
 const done=new Set();model.traverse(o=>{if(!o.isMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){if(done.has(m))continue;done.add(m);const name=m.name.toLowerCase();
  if(name.endsWith('body.body')){if(maps.skin)m.map=maps.skin;m.metalness=0;m.roughness=.57;m.envMapIntensity=.72;}
  else if(name.endsWith('body.low-poly')){m.metalness=0;m.roughness=.17;m.envMapIntensity=1.05;}
  else if(/ponytail|short01|hair roots/.test(name)){if(maps.hair&&name.includes('ponytail'))m.map=maps.hair;m.roughness=.68;m.metalness=0;m.envMapIntensity=.55;if(m.alphaTest>0)m.alphaTest=.36;}
  else if(/full-length top|original top|tailored trousers|original bottom/.test(name)){if(maps.normal)m.normalMap=maps.normal;if(role==='civilian'){m.roughness=.9;m.metalness=0;}else dye(m,/trousers|bottom/.test(name)?0x333b3c:role==='mara'?0x21504b:role==='sam'?0x635342:role==='ellis'?0x475a68:0x9d7453,/top/.test(name)?role:null);}
  else if(/shoes|ankle/.test(name)){m.roughness=.65;m.metalness=0;}
  m.needsUpdate=true;
 }});outfit(model,role,profile);model.userData.portraitRole=role;model.userData.portraitDetail=!!maps.skin;
}
