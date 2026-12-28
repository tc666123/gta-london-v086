import {sweep} from './portrait-fringe.mjs?v=0956';
import {portraitFace} from './portrait-face.mjs?v=0956';
import {outfit} from './portrait-props.mjs?v=0952';
import * as T from 'three';
const textures=new Map();
const detailMaps=new Map();
function detailMap(file,key){
 if(!detailMaps.has(file)){
  const url=new URL('../assets/models/people/portrait/'+file,import.meta.url);
  detailMaps.set(file,new T.TextureLoader().loadAsync(url.href).then(map=>{
   map.flipY=false;map.colorSpace=key==='normal'?T.NoColorSpace:T.SRGBColorSpace;
   map.anisotropy=4;return map;
  }).catch(e=>{detailMaps.delete(file);throw e}));
 }
 return detailMaps.get(file);
}
const files={maya:{skin:'maya-skin.jpg',hair:'maya-hair.webp',normal:'maya-cloth-normal.webp'},sam:{skin:'sam-skin.jpg'}};
async function acquire(profile){
 if(!textures.has(profile)){
  const maps=Object.entries(files[profile]).map(async([key,file])=>[key,await detailMap(file,key)]);
  textures.set(profile,Promise.all(maps).then(Object.fromEntries).catch(e=>{textures.delete(profile);throw e}));
 }
 return textures.get(profile);
}
// Pattern coordinates are in the rest mesh so bands and seams follow its skin weights.
const tailoring={
 street:`
  float u=abs(vCloth.x);
  float front=smoothstep(.018,.064,vCloth.z)*(1.-smoothstep(.145,.179,u));
  float y=vCloth.y+cut.y;
  float zip=1.-smoothstep(.002,.005+fwidth(u),u);
  float lapel=u-clamp((y-1.155)*.34,0.,.098);
  float seam=1.-smoothstep(.002,.005,abs(lapel-.018));
  float fold=1.-smoothstep(.006,.036,abs(lapel-.024));
  float insert=1.-smoothstep(-.002,.002,lapel);
  float collar=1.-smoothstep(.001,.004,abs(y-1.363-u*.31));
  vec3 base=wardrobeDye;
  if(cut.x<1.){
    float stitch=1.-smoothstep(.0005,.002+fwidth(y),abs(fract(y*12.)-.5)/12.);
    base*=1.-.17*stitch-.11*cos(y*75.4);
    base=mix(base,vec3(.085,.075,.061),front*zip);
    base*=1.-.4*front*collar;
  }else{
    float line=1.-smoothstep(.0006,.002+fwidth(y),abs(fract((y-1.053)*11.)-.5)/11.);
    vec3 placket=mix(base,vec3(.34,.254,.17),line*zip);
    vec3 wool=mix(placket,base*.48,fold+seam*.23);
    vec3 inner=cut.x<2.?vec3(.38,.39,.377):vec3(.021,.029,.037);
    base=mix(base,mix(wool,inner,insert),front);
  }
  float aa=clamp(1.-fwidth(y)*65.,0.,1.);
  if(cut.x>2.5){
    vec2 weaveUV=vec2(vCloth.x+.31*vCloth.z,y)*12.;
    vec2 pin=1.-smoothstep(vec2(.015),vec2(.053)+fwidth(weaveUV),abs(fract(weaveUV)-.5));
    float plaid=pin.x+pin.y-.52*(cos(6.283*weaveUV.x)+cos(6.283*weaveUV.y));
    base*=1.+.16*aa*plaid*(1.-insert*front);
    float shirt=front*insert;
    vec3 lining=cut.x>3.5?vec3(.049,.043,.035):vec3(.384,.362,.302);
    base=mix(base,lining,shirt);
    float button=length(vec2(u-.022,mod(y+.031,.078)-.039));
    base=mix(base,vec3(.032,.029,.025),front*(1.-smoothstep(.004,.008+fwidth(y),button))*(1.-step(1.169,y)));
  }
  float pocket=abs(y-1.09-.48*(u-.112));
  base*=1.-.42*front*smoothstep(.064,.08,u)*(1.-smoothstep(.002,.007+fwidth(y),pocket));
  diffuseColor.rgb=base*textileLight;`,
 ed:`
  float trim=1.-smoothstep(.002,.004,abs(vCloth.x));
  float shoulder=smoothstep(1.366,1.37,vCloth.y);
  float check=step(.78,fract(vCloth.y*35.))*step(.72,fract(vCloth.x*36.));
  vec3 wool=mix(wardrobeDye,vec3(.022,.036,.062),shoulder);
  wool*=1.+.18*check;
  diffuseColor.rgb=mix(wool,vec3(.24,.22,.18),trim)*textileLight;`,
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
  float shirt=(1.-smoothstep(-.003,.0,lapel))*smoothstep(.019,.043,vCloth.z);
  float edge=1.-smoothstep(.002,.008,abs(lapel-.009));
  vec3 tweed=mix(wardrobeDye,wardrobeDye*.48,edge*step(.035,vCloth.z));
  vec3 silk=mix(vec3(.29,.33,.32),vec3(.107,.033,.029),1.-smoothstep(.014,.016,abs(vCloth.x)));
  float u=abs(vCloth.x),v=vCloth.y;
  float chin=1.-smoothstep(.001,.006,abs(v-1.42+u*.87));
  float seam=1.-smoothstep(.001,.004,abs(u-.059-.31*(v-1.22)));
  float herringbone=sin((u+.41*v)*814.)*sin((u-.4*v)*840.);
  tweed*=1.-.41*seam+.11*herringbone*(1.-smoothstep(.0009,.0024,fwidth(v)));
  silk*=1.-.3*chin;
  diffuseColor.rgb=mix(tweed,silk,shirt)*textileLight;`
};
function dye(m,colour,role,cut){
 const value=new T.Color(colour),pattern=tailoring[role];
 m.color.setHex(0xffffff);
 m.onBeforeCompile=shader=>{
  shader.uniforms.wardrobeDye={value};
  if(cut){
   shader.uniforms.cut={value:cut};
   shader.fragmentShader='uniform vec2 cut;\n'+shader.fragmentShader;
  }
  shader.vertexShader='varying vec3 vCloth;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCloth=position;transformed+=normal*'+(cut?'.009':'.0025')+';');
  shader.fragmentShader='uniform vec3 wardrobeDye;\n'+'varying vec3 vCloth;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   float textileLight=.5+clamp(dot(diffuseColor.rgb,vec3(.2126,.7152,.0722))*2.,0.,1.3);
   float crease=sin(113.*vCloth.y+3.5*sin(18.*vCloth.x+vCloth.y*5.)+5.*vCloth.z);
   float weave=(sin(1050.*vCloth.x)*sin(1100.*vCloth.y))*(1.-smoothstep(.0007,.0028,fwidth(vCloth.y)));
   textileLight*=1.+.079*weave+.091*crease*(1.-smoothstep(.015,.04,fwidth(vCloth.y)));
   ${pattern||'diffuseColor.rgb=wardrobeDye*textileLight;'}`);
 };
 m.customProgramCacheKey=()=> 'portrait-textile-'+(role||'base');
 m.roughness=.82;if(m.sheenColor)m.sheenColor.setHex(0x423938);m.metalness=0;
 return value;
}

// The crowd already carries colours for each person. Carry them across the
// switch to a skinned actor, without recompiling a shader for each outfit.
export function streetWardrobe(model,profile,enhanced=true){
 const cut=new T.Vector2(0,profile==='maya'?.085:0);
 const knit=new T.Color(),face=portraitFace(model,profile,'street',knit),materials=new Set();
 const coats=[],trousers=[],hair=[],skin=[],faces=[];
 let requested=false;
 const reference=new T.Color(0xe6b693);
 model.traverse(o=>{
  if(!o.isMesh)return;
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(materials.has(m))continue;
   materials.add(m);
   const name=m.name.toLowerCase();
   m.metalness=0;m.roughness=.83;m.envMapIntensity=.47;
   if(/full-length top|original top/.test(name))coats.push(enhanced?dye(m,0xffffff,'street',cut):dye(m,0xffffff));
   if(/tailored trousers|original bottom/.test(name))trousers.push(dye(m,0xffffff));
   if(/short01|ponytail|hair roots/.test(name))hair.push(m.color);
   if(name.endsWith('body.body')){
    skin.push(m.color);
    faces.push(m);
   }
   face(m,name);
  }
 });
 const accessories=enhanced?outfit(model,'street',profile):null;
 return (ped,identity)=>{
  const seed=ped.visualIdentity||0,older=ped.style==='older';
  accessories?.(seed,older);
  if(ped.coat)knit.copy(ped.coat);else knit.setHex(identity.coat);
  if(enhanced&&!requested){
   requested=true;
   detailMap(files[profile].skin,'skin').then((skin)=>{for(const m of faces){m.map=skin;m.needsUpdate=true}}).catch(()=>{requested=false});
  }
  cut.x=older?3:seed%5;
  if(enhanced)knit.lerp(new T.Color(0x343233),.14);
  for(const c of coats)c.copy(knit);
  for(const c of trousers)if(ped.trousers)c.copy(ped.trousers);else c.setHex(identity.trousers);
  for(const c of hair)c.setHex(older?0x827970:identity.hair).multiplyScalar(older?4:6.5);
  const tint=ped.skin||reference;
  for(const c of skin)c.setRGB(tint.r/reference.r,tint.g/reference.g,tint.b/reference.b);
 };
}
export async function applyPortraitLook(model,{profile='maya',role='nora',detail=true}={}){
 let maps={};if(detail)try{maps=await acquire(profile);}catch(error){model.userData.portraitTextureError=error.message;}
 const face=portraitFace(model,profile,role);
 const head=model.getObjectByName('head');
 if(role==='nora')head.scale.multiply(new T.Vector3(1.052,.988,1.003));
 if(role==='mara')head.scale.multiply(new T.Vector3(.978,1.02,1.013));
 if(role==='ed')head.scale.multiply(new T.Vector3(1.086,1.022,1.023));
 const done=new Set();model.traverse(o=>{if(!o.isMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){if(done.has(m))continue;done.add(m);const name=m.name.toLowerCase();
  if(name.endsWith('body.body')){if(maps.skin)m.map=maps.skin;m.metalness=0;m.roughness=.57;m.envMapIntensity=.72;}
  else if(name.endsWith('body.low-poly')){m.metalness=0;m.roughness=.17;m.envMapIntensity=1.05;}
  else if(/ponytail|short01|hair roots/.test(name)){if(maps.hair&&name.includes('ponytail'))m.map=maps.hair;m.roughness=.68;m.metalness=0;m.envMapIntensity=.55;if(m.alphaTest>0)m.alphaTest=.29;
   if(role==='nora'&&name.includes('ponytail')){
    // Short rolled ponytail. Preserve the hairline and the attachment at the crown.
    m.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      float tie=(1.-smoothstep(-.065,-.023,position.z))*(1.-smoothstep(1.472,1.561,position.y));
      transformed.y+=tie*(1.547-position.y)*.84;
      transformed.x*=1.+.42*tie;
      transformed.z+=tie*.014;
    `);};
    m.customProgramCacheKey=()=>'nora-tied-hair';
    m.color.setHex(0xbb8d70);
   }
   if(role==='mara')m.color.setHex(0xebbb87);
   if(role==='ed'&&name.includes('short01')){
    m.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     transformed.y-=.037*smoothstep(1.67,1.754,position.y);
     transformed.z-=.016*smoothstep(1.67,1.742,position.y);`);};
    m.customProgramCacheKey=()=>'ed-compressed-hair';
   }
   if(m.map&&detail&&role!=='civilian'&&role!=='street'){
    const style=m.onBeforeCompile,tag=m.customProgramCacheKey();
    m.onBeforeCompile=shader=>{
     style.call(m,shader);
     shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float strand=sin(vMapUv.x*1750.+8.*sin(vMapUv.y*38.));
      float locks=sin(vMapUv.x*177.+3.*sin(vMapUv.y*13.));
      diffuseColor.rgb=diffuseColor.rgb*1.19+vec3(.024,.013,.008)*(.82+.37*locks+.29*strand);
     `);
    };
    m.customProgramCacheKey=()=>tag+'-fibres';
   }}
  else if(/full-length top|original top|tailored trousers|original bottom/.test(name)){if(maps.normal)m.normalMap=maps.normal;if(role==='civilian'){m.roughness=.9;m.metalness=0;}else dye(m,/trousers|bottom/.test(name)?0x333b3c:role==='mara'?0x21504b:role==='sam'?0x44362d:role==='ed'?0x344e53:role==='ellis'?0x475a68:0x644431,/top/.test(name)?role:null);}
  else if(/shoes|ankle/.test(name)){m.roughness=.65;m.metalness=0;}
  face(m,name);m.needsUpdate=true;
 }});if(profile==='maya')sweep(model,role);outfit(model,role,profile);model.userData.portraitRole=role;model.userData.portraitDetail=!!maps.skin;
}
