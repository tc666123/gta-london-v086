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
  if(skin){m.metalness=0;m.roughness=.61;m.envMapIntensity=.44;m.specularIntensity=.32;}
  if(eye){m.metalness=0;m.roughness=.23;m.envMapIntensity=.88;m.specularIntensity=.7;}
  const lids=`
    float relY=position.y-${eyeY};
    float dx=abs(position.x)-.0313;
    float mask=(1.-smoothstep(.013,.020,abs(dx)))*(1.-smoothstep(.006,.013,abs(relY)))*smoothstep(${front},${front}+.009,position.z);
    float lid=mask*(performancePose.x+.126*(1.-performancePose.x));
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
  const complexion=skin, principal=skin&&role!=='street'&&role!=='civilian';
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
     float spokes=cos(atan(iris.y,iris.x+.0000001)*27.+radius*915.);
     vec3 pigment=irisTint*(.12+rim*(.95+.15*spokes))*pupil;
     float inner=1.-smoothstep(.0054,.0062,radius);
     vec3 sclera=mix(vec3(.37,.316,.286),diffuseColor.rgb,.37);
     diffuseColor.rgb=mix(sclera,pigment,inner)*(.96-.54*smoothstep(.001,.006,vIris.y));
     diffuseColor.rgb+=vec3(.58)*(1.-smoothstep(.0001,.0012,length(iris-vec2(.0017,.0018))));
   `:skin&&sleeves?`
     vec3 knit=${sleeveTint?'sleeveTint':role==='mara'?'vec3(.023,.049,.059)':'vec3(.11,.067,.042)'};
     knit*=1.+.062*sin(vSleeve.y*301.+sin(vSleeve.y*74.))-.32*(1.-smoothstep(.0,.003,abs(vSleeve.y-.012)));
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
   // All masks follow the rest mesh through head turns, speech and blinks.
   const detail=principal?`
    float temple=abs(edge-.032);
    float cheekbone=maskFace*(1.-smoothstep(.029,.066,abs(faceY+.024)));
    float browHeight=.0135+.006*exp(-pow(abs(edge-.041)*60.,2.))-.004*smoothstep(.044,.064,edge);
    float width=mix(.005,.0018,smoothstep(.029,.058,edge));
    float filament=sin((edge*.41+faceY)*4120.+sin(edge*237.));
    float hairs=1.-smoothstep(width*.24,width+fwidth(faceY),abs(faceY-browHeight+.00054*filament));
    hairs*=smoothstep(.007,.02,edge)*(1.-smoothstep(.047,.061,edge));
    float eyelid=faceY-.0045+.003*pow(temple*70.,2.);
    float lashLine=(1.-smoothstep(.0003,.002+fwidth(faceY),abs(eyelid)))*(1.-smoothstep(.01,.016,temple));
    float hollow=1.-smoothstep(.0001,.006,abs(faceY+.009-.003*pow(temple*60.,2.)));
    float philtrum=1.-smoothstep(.001,.006,abs(edge-.004));
    float nose=(1.-smoothstep(.003,.011,abs(faceY+.043)))*philtrum;
    vec2 seed=floor(vSkinPos.xy*1140.+vSkinPos.z*280.);
    vec3 hash=fract(seed.xyx*vec3(.1031,.103,.0973));hash+=dot(hash,hash.yzx+33.33);
    float noise=fract((hash.x+hash.y)*hash.z);
    float fade=1.-smoothstep(.0004,.0024,fwidth(faceY));
    vec3 albedo=diffuseColor.rgb;
    albedo*=1.-.14*hollow*orbit-.09*nose-.45*lashLine-.12*orbit;
    albedo*=vec3(1.007,.998,.994)+vec3(.021,-.016,-.008)*cheek+vec3(.029,-.057,-.033)*lips;
    albedo*=1.+(noise-.5)*fade*.123;
    albedo=mix(albedo,vec3(.029,.014,.009),hairs*(.56+.13*filament*fade));
    ${female?'albedo*=1.-.17*cheekbone*smoothstep(.88,.987,noise)*fade;':`
      float stubble=(1.-smoothstep(-.049,-.03,faceY-.024*smoothstep(.042,.072,edge)))*(1.-lips);
      albedo*=1.-vec3(.26,.223,.189)*stubble*(.73+noise*fade);
    `}
    diffuseColor.rgb=mix(diffuseColor.rgb,albedo,maskFace*smoothstep(-.116,-.072,faceY));
   `:'';
   if(principal)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     float grazing=1.-max(0.,dot(normal,normalize(vViewPosition)));
     outgoingLight+=diffuseColor.rgb*vec3(.068,.045,.038)*maskFace*(.26+grazing);
     #include <opaque_fragment>`);
   if(fragment||shading)shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+fragment+shading+detail);
  };
  m.customProgramCacheKey=()=>['portrait-face-4',complexion,profile,skin?role:'',skin?'skin':eye?'eye':lash?'lash':'brow'].join('-');
 };
}
