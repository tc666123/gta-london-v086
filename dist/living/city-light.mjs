import * as T from 'three';

// A compact plan of the built fabric. R is the measured lamp position, G a
// frontage proxy, B a footprint mask. No per-lamp lights or second scene render.
const extent=4600;
const wheelPlane={value:new T.Vector4()},wheelColour={value:new T.Color(0)};
export function wheelSource(group,rim,level){
 const p=group.position;
 wheelPlane.value.set(p.x,p.z,Math.sin(group.rotation.y),Math.cos(group.rotation.y));
 wheelColour.value.copy(rim).multiplyScalar(level);
}
export const streetLight={value:0},cityPlan={value:null};
export function prepareCityLight(buildings,lamps,omitted,palace){
 const size=1536,scale=size/extent;
 const c=document.createElement('canvas');c.width=c.height=size;
 const g=c.getContext('2d',{alpha:false});
 g.setTransform(scale,0,0,scale,size/2,size/2);
 g.fillStyle='#0000ff';
 for(const b of buildings){
  if(b.sky||b.hp||b.geometrySuppressed||omitted.has(b)||!b.flightHeight||b.m>2||b.ML>0||b.ring.length<3)continue;
  g.beginPath();
  for(const r of [b.ring,...b.holes]){
   g.moveTo(...r[0]);for(let i=1;i<r.length;i++)g.lineTo(...r[i]);g.closePath();
  }
  g.fill('evenodd');
 }
 g.globalCompositeOperation='lighter';
 for(const b of buildings){
  const face=b.renderFacade;
  if(!face||face.onWater||face.minH>1||face.top<5||b.sky||b.geometrySuppressed)continue;
  g.fillStyle=face.isShop?'#009600':'#005d00';
  for(const e of face.edges){
   if(e.isHole||e.L<3||e.et!==1&&!face.landmark)continue;
   const n=Math.max(1,Math.floor(e.L/5));
   for(let j=0;j<n;j++){
    if((j*13+face.seed)%7<3)continue;
    const t=(j+.5)/n;
    g.fillRect(e.a[0]+t*(e.c[0]-e.a[0])-1.45,e.a[1]+t*(e.c[1]-e.a[1])-1.45,2.9,2.9);
   }
  }
 }
 // Warm floodlighting is anchored to the same survey as the rendered palace.
 g.strokeStyle='#009900';g.lineWidth=4.5;
 for(const {ring} of palace){
  g.beginPath();g.moveTo(...ring[0]);
  for(let i=1;i<ring.length;i++)g.lineTo(...ring[i]);
  g.closePath();g.stroke();
 }
 g.fillStyle='#ff0000';
 for(const [x,z] of lamps){g.beginPath();g.arc(x,z,2.3,0,2*Math.PI);g.fill()}
 const map=new T.CanvasTexture(c);map.flipY=false;map.name='London / street lighting plan';
 cityPlan.value?.dispose();cityPlan.value=map;
}
const lighting=`
 uniform sampler2D cityPlan;
 uniform float streetLight;
 vec3 cityAt(vec2 p,float level){return textureLod(cityPlan,p/4600.+.5,level).rgb;}
 vec4 pavingLight(vec3 world,float wet,float grain,float paving){
  vec3 ray=world-cameraPosition;
  vec2 anchor=world.xz+ray.xz*(5.27-world.y)/max(.56,-ray.y);
  float path=distance(anchor,world.xz);
  float footprint=cityAt(world.xz,1.1).b;
  float gloss=0.;
  if(wet*streetLight>.005&&path<42.&&world.y<2.){
    vec2 q=anchor+vec2(grain-.5,.5-grain)*(1.6+path*.26);
    vec3 glow=cityAt(q,.25);
    gloss=(glow.r*.86+glow.g*.38)*wet*(.17+grain*grain*1.85)*exp(-.065*path)*(1.-smoothstep(30.,42.,path));
  }
  return vec4(vec3(1.,.53,.187)*gloss*streetLight*paving,1.-.43*footprint);
 }
`;
export function streetShader(sh){
 Object.assign(sh.uniforms,{cityPlan,streetLight});
 sh.fragmentShader=lighting+sh.fragmentShader;
}
export function riverLight(sh){
 streetShader(sh);
 Object.assign(sh.uniforms,{wheelPlane,wheelColour});
 sh.fragmentShader='uniform vec4 wheelPlane;uniform vec3 wheelColour;\n'+sh.fragmentShader;
 sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
   // Mirror an 8.87 m lamp height relative to the river, then perturb the
   // ray with the same advected waves that control the specular highlights.
   vec2 delta=vRiverWorld-cameraPosition.xz;
   float eyeHeight=max(.35,cameraPosition.y+3.6);
   vec2 ray=delta/eyeHeight;
   float path=length(ray)*8.87;
   if(streetLight>.005&&path<375.){
    vec2 axis=delta/max(.001,length(delta));
    vec2 crossRay=vec2(-axis.y,axis.x);
    vec2 broken=axis*(n.x*1.36+chop.x*.12)+crossRay*(n.y*.49+chop.y*.042);
    // Reflect the light on the actual rotating rim's plane. Intersect a
    // wave-perturbed ray; the footprint stretches naturally at grazing angles.
    vec2 toHub=wheelPlane.xy-vRiverWorld;
    if(dot(toHub,toHub)<490.*490.){
     vec2 waveRay=ray+broken*(.97+.74*length(ray));
     float incidence=dot(waveRay,wheelPlane.zw);
     if(abs(incidence)>.01){
      float yHit=dot(toHub,wheelPlane.zw)/incidence;
      vec2 lateral=yHit*waveRay-toHub;
      float distanceToRim=abs(length(vec3(lateral,yHit-74.))-60.5);
      float rim=(1.-smoothstep(1.,9.,distanceToRim))+.19*(1.-smoothstep(4.,23.,distanceToRim));
      float attenuation=1.-smoothstep(330.,490.,length(toHub));
      outgoingLight+=wheelColour*rim*attenuation*(.21+.54*abs(chop.x))*smoothstep(0.,5.,yHit);
     }
    }
    vec2 sampleRay=ray+broken*min(22.,1.2+.097*path);
    vec3 sources=cityAt(vRiverWorld+8.87*sampleRay,.08);
    vec3 trail=cityAt(vRiverWorld+7.2*sampleRay,.48)+cityAt(vRiverWorld+10.6*sampleRay,.56);
    vec3 crown=cityAt(vRiverWorld+18.7*sampleRay,1.06);
    vec3 upper=cityAt(vRiverWorld+14.2*sampleRay,.29);
    float reflectance=(.20+.8*pow(1.-clamp(eyeHeight/max(1.,length(delta)),0.,1.),2.));
    float glint=(.33+1.02*abs(chop.y))*(1.-smoothstep(225.,375.,path));
    outgoingLight+=streetLight*glint*reflectance*(vec3(1.43,.71,.21)*(.83*sources.r+.39*trail.r)+vec3(1.17,.58,.19)*(.53*upper.g+.28*sources.g+.21*trail.g+.43*crown.g));
   }
   #include <opaque_fragment>`);
}
