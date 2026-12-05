import * as T from 'three';
export function createCapeState(){return {time:0,x:0,z:0,lift:0,vx:0,vz:0,vy:0,ripple:0};}
export function stepCapeWind(state,dt,{flight=false,speed=0,vertical=0,bank=0,wind=0,altitude=0,reducedMotion=false}={}){
 dt=Math.max(0,Math.min(.1,dt));const air=Math.max(0,Math.min(1,wind))*12*(flight?.4+.6*Math.min(1,Math.max(0,altitude)/80):.3);const pressure=Math.min(flight?1:.1,((flight?speed*speed:0)+air*air)/625);
 const targetX=-Math.max(-.7,Math.min(.7,bank))*.09*pressure,targetZ=-.19*pressure,targetY=(.065-Math.max(-.03,Math.min(.03,vertical*.002)))*pressure;
 const steps=Math.max(1,Math.ceil(dt*120)),h=dt/steps;
 for(let i=0;i<steps;i++){state.time+=h;state.vx+=(48*(targetX-state.x)-13.5*state.vx)*h;state.vz+=(48*(targetZ-state.z)-13.5*state.vz)*h;state.vy+=(48*(targetY-state.lift)-13.5*state.vy)*h;state.x+=state.vx*h;state.z+=state.vz*h;state.lift+=state.vy*h;}
 state.ripple=(reducedMotion?.008:.032)*pressure;return state;
}
export function capeOffset(x,y,z,weight,state,out={}){
 const free=T.MathUtils.clamp((1.02-y)/.8,0,1),mask=weight*free*free;
 const wave=Math.sin(y*11+x*4+state.time*5.6)+.35*Math.sin(y*19-x*6+state.time*8.1);
 out.x=mask*(state.x+state.ripple*.4*Math.sin(y*9+state.time*4+x*3));out.y=mask*state.lift;out.z=mask*(state.z+state.ripple*wave);return out;
}
export function installCapeWind(body){
 const state=createCapeState(),motion={value:new T.Vector4()},clock={value:0};
 const deform=shader=>{
  Object.assign(shader.uniforms,{uCapeMotion:motion,uCapeTime:clock});
  shader.vertexShader='attribute float capeWeight;uniform vec4 uCapeMotion;uniform float uCapeTime;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <skinning_vertex>',`#include <skinning_vertex>
   float capeFree=clamp((1.02-position.y)/.8,0.0,1.0);float capeMask=capeWeight*capeFree*capeFree;
   if(capeMask>.0001){
    float capeWave=sin(position.y*11.0+position.x*4.0+uCapeTime*5.6)+.35*sin(position.y*19.0-position.x*6.0+uCapeTime*8.1);
    transformed+=capeMask*vec3(uCapeMotion.x+uCapeMotion.w*.4*sin(position.y*9.0+uCapeTime*4.0+position.x*3.0),uCapeMotion.y,uCapeMotion.z+uCapeMotion.w*capeWave);
   }
  `);
 };
 const material=body.material,previous=material.onBeforeCompile,previousKey=material.customProgramCacheKey();material.onBeforeCompile=shader=>{previous.call(material,shader);deform(shader)};material.customProgramCacheKey=()=>previousKey+'|cape-wind-v1';material.needsUpdate=true;
 for(const [key,mat] of [['customDepthMaterial',new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})],['customDistanceMaterial',new T.MeshDistanceMaterial()]]){mat.onBeforeCompile=deform;mat.customProgramCacheKey=()=>key+'|cape-wind-v1';body[key]=mat;}
 return (dt,options)=>{stepCapeWind(state,dt,options);motion.value.set(state.x,state.lift,state.z,state.ripple);clock.value=state.time;body.userData.capeWind=state;};
}
