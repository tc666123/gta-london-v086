import * as T from 'three';

// Anatomical landmarks in metres on the two unposed, weighted meshes.
// The upper lids, lips and jaw move before skinning, so a nod does not
// displace their centres. All instances share these programs, not uniforms.
export function portraitFace(model,profile,role,sleeveTint){
 const female=profile==='maya';
 const state=new T.Vector4(),eyes=new T.Vector3(.097,.046,.022);
 const eyeY=female?'1.552':'1.654',lipY=female?'1.487':'1.578',front=female?'.118':'.130';
 if(role==='nora')eyes.set(.062,.092,.077);
 if(role==='ed')eyes.set(.082,.11,.148);
 model.userData.expression=state;
 return function prepare(m,name){
  const eye=name.endsWith('body.low-poly'),skin=name.endsWith('body.body');
  const lash=name.includes('eyelashes'),brow=name.includes('eyebrow');
  if(!eye&&!skin&&!lash&&!brow)return;
  if(lash||brow){
   // Authored fine hairs were almost entirely clipped by the source threshold.
   m.alphaTest=.027;m.transparent=true;m.depthWrite=false;
   m.opacity=brow?.91:.85;m.roughness=.82;m.envMapIntensity=.26;
  }
  if(skin){m.metalness=0;m.roughness=.55;m.envMapIntensity=.58;m.specularIntensity=.47;}
  if(eye){m.metalness=0;m.roughness=.23;m.envMapIntensity=.88;m.specularIntensity=.7;}
  const lids=`
    float relY=position.y-${eyeY};
    float dx=abs(position.x)-.0313;
    float mask=(1.-smoothstep(.013,.020,abs(dx)))*(1.-smoothstep(.006,.013,abs(relY)))*smoothstep(${front},${front}+.009,position.z);
    float lid=mask*performancePose.x;
    transformed.y+=(-.0014-relY)*lid;
    transformed.z+=lid*.0016;`;
  const mouth=`
    float jaw=performancePose.y * (1.-smoothstep(.013,.038,abs(position.x))) * smoothstep(${front},${front}+.02,position.z);
    jaw*=smoothstep(-.066,-.031,position.y-${lipY})*(1.-smoothstep(-.002,.0006,position.y-${lipY}));
    transformed.y-=jaw*.0065;
    transformed.z-=jaw*.0018;`;
  // Fine knitted base layer under Mara's vest and Nora's apron. Extend the
  // actual arm surface along its rest normal, including a raised cuff.
  const sleeves=female&&['mara','nora','street'].includes(role);
  const sleeve=`
    float radial=abs(position.x);
    float distanceAlongArm=radial*.61+(1.37-position.y)*.58+position.z*.46;
    float cuff=${role==='nora'?'.346':'.485'};
    float fabric=(1.-smoothstep(1.378,1.414,position.y))*smoothstep(.054,.079,radial)*(1.-smoothstep(cuff-.003,cuff,distanceAlongArm));
    transformed+=normal*fabric*(.0038+.003*(1.-smoothstep(.0,.012,abs(distanceAlongArm-cuff+.009))));
    vSleeve=vec2(fabric,cuff-distanceAlongArm);`;
  const vertex=skin?lids+mouth+(sleeves?sleeve:''):lash?lids:brow?
    'transformed.y+=performancePose.y*.0012;transformed.z+=.0007;':
    'transformed.z-=.002*performancePose.x;vIris=vec2(position.x-sign(position.x)*.0313,position.y-'+eyeY+');';
  const complexion=skin&&role==='street';
  const extra=(complexion?'varying vec3 vSkinPos;':'')+(eye?'varying vec2 vIris;':skin&&sleeves?'varying vec2 vSleeve;':'');
  m.onBeforeCompile=shader=>{
   shader.uniforms.performancePose={value:state};shader.uniforms.irisTint={value:eyes};
   const decl='uniform vec4 performancePose;\n'+extra+'\n';
   if(sleeveTint&&skin&&sleeves){
    shader.uniforms.sleeveTint={value:sleeveTint};
    shader.fragmentShader='uniform vec3 sleeveTint;\n'+shader.fragmentShader;
   }
   shader.vertexShader=decl+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+vertex+(complexion?'vSkinPos=position;':''));
   shader.fragmentShader=decl+'uniform vec3 irisTint;\n'+shader.fragmentShader;
   const fragment=eye?`
     vec2 iris=vIris-performancePose.zw;
     float radius=length(iris);
     float pupil=smoothstep(.0022,.003,radius);
     float rim=1.-smoothstep(.0044,.0055,radius);
     vec3 pigment=irisTint*(.26+.9*rim)*pupil;
     float inner=1.-smoothstep(.0054,.0062,radius);
     vec3 sclera=mix(vec3(.52,.46,.42),diffuseColor.rgb,.43);
     diffuseColor.rgb=mix(sclera,pigment,inner)*(.96-.54*smoothstep(.001,.006,vIris.y));
     diffuseColor.rgb+=vec3(.58)*(1.-smoothstep(.0001,.0012,length(iris-vec2(.0017,.0018))));
   `:skin&&sleeves?`
     vec3 knit=${sleeveTint?'sleeveTint':role==='mara'?'vec3(.023,.049,.059)':'vec3(.31,.184,.122)'};
     knit*=1.-.32*(1.-smoothstep(.0,.003,abs(vSleeve.y-.012)));
     diffuseColor.rgb=mix(diffuseColor.rgb,knit,smoothstep(.21,.7,vSleeve.x));
   `:'';
   const shading=complexion?[
     'float faceY=vSkinPos.y-'+eyeY+';',
     'float edge=abs(vSkinPos.x);',
     'float maskFace=smoothstep(.075,.121,vSkinPos.z);',
     'float cheek=1.-smoothstep(.004,.032,length(vec2(edge-.044,faceY+.034)));',
     'float orbit=1.-smoothstep(.005,.024,length(vec2((edge-.032)*.8,faceY+.005)));',
     'float lips=1.-smoothstep(.004,.014,length(vec2(edge*.43,vSkinPos.y-'+lipY+')));',
     'diffuseColor.rgb*=1.+maskFace*(vec3(.05,-.093,-.071)*cheek-vec3(.19)*orbit+vec3(.013,-.19,-.12)*lips);'
    ].join(' '):'';
   if(complexion)shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=.68-.105*maskFace*(1.-smoothstep(.008,.033,edge));');
   if(fragment||shading)shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+fragment+shading);
  };
  m.customProgramCacheKey=()=>['portrait-face-3',complexion,profile,skin&&sleeves?role:'',skin?'skin':eye?'eye':lash?'lash':'brow'].join('-');
 };
}
