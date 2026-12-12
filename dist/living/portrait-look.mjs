import * as T from 'three';
const textures=new Map();
const files={maya:{skin:'maya-skin.jpg',hair:'maya-hair.webp',normal:'maya-cloth-normal.webp'},sam:{skin:'sam-skin.jpg'}};
async function acquire(profile){if(!textures.has(profile)){const loader=new T.TextureLoader();textures.set(profile,Promise.all(Object.entries(files[profile]).map(async([key,file])=>{const map=await loader.loadAsync(new URL('../assets/models/people/portrait/'+file,import.meta.url).href);map.flipY=false;map.colorSpace=key==='normal'?T.NoColorSpace:T.SRGBColorSpace;map.anisotropy=4;return[key,map];})).then(Object.fromEntries).catch(e=>{textures.delete(profile);throw e;}));}return textures.get(profile);}
function dye(m,colour){const value=new T.Color(colour);m.color.setHex(0xffffff);m.onBeforeCompile=shader=>{shader.uniforms.wardrobeDye={value};shader.fragmentShader='uniform vec3 wardrobeDye;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nfloat textileLuma=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));diffuseColor.rgb=wardrobeDye*(.5+clamp(textileLuma*2.,0.,1.3));');};m.customProgramCacheKey=()=> 'portrait-textile-'+colour;m.roughness=.88;m.metalness=0;}
export async function applyPortraitLook(model,{profile='maya',role='nora',detail=true}={}){
 let maps={};if(detail)try{maps=await acquire(profile);}catch(error){model.userData.portraitTextureError=error.message;}
 const done=new Set();model.traverse(o=>{if(!o.isMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){if(done.has(m))continue;done.add(m);const name=m.name.toLowerCase();
  if(name.endsWith('body.body')){if(maps.skin)m.map=maps.skin;m.metalness=0;m.roughness=.57;m.envMapIntensity=.72;}
  else if(name.endsWith('body.low-poly')){m.metalness=0;m.roughness=.17;m.envMapIntensity=1.05;}
  else if(/ponytail|short01|hair roots/.test(name)){if(maps.hair&&name.includes('ponytail'))m.map=maps.hair;m.roughness=.68;m.metalness=0;m.envMapIntensity=.55;if(m.alphaTest>0)m.alphaTest=.36;}
  else if(/full-length top|original top|tailored trousers|original bottom/.test(name)){if(maps.normal)m.normalMap=maps.normal;if(role==='civilian'){m.roughness=.9;m.metalness=0;}else dye(m,/trousers|bottom/.test(name)?0x333b3c:role==='mara'?0x58606b:role==='sam'?0x635c50:role==='ellis'?0x475a68:0x526a5d);}
  else if(/shoes|ankle/.test(name)){m.roughness=.65;m.metalness=0;}
  m.needsUpdate=true;
 }});model.userData.portraitRole=role;model.userData.portraitDetail=!!maps.skin;
}
