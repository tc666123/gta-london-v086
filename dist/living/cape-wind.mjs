import * as T from 'three';
export function createCapeState(){return {time:0,phase:0,x:0,z:0,lift:0,vx:0,vz:0,vy:0,ripple:0,bend:.05,sway:0,bendVelocity:0,swayVelocity:0,pressure:0};}
export function stepCapeWind(state,dt,{flight=false,speed=0,vertical=0,bank=0,wind=0,altitude=0,bodyPitch=0,reducedMotion=false}={}){
 dt=Math.max(0,Math.min(.1,dt));
 // WeatherSchedule supplies metres/second, not a normalized 0..1 slider.
 const ambient=T.MathUtils.clamp(wind,0,30)*(flight?.55+.45*T.MathUtils.clamp(altitude/80,0,1):.32);
 const velocity=flight?Math.max(0,speed):0,downwash=flight?25:0;
 const pressure=Math.min(flight?1:.1,(velocity*velocity+ambient*ambient+downwash)/625);
 state.pressure=pressure;
 // Rest direction combines airflow drag and gravity in the banked actor's frame.
 // Separate damped angular motion gives the cloth inertia when the actor brakes.
 const bendTarget=flight?T.MathUtils.clamp(Math.atan2(.15+2.3*pressure-.28*Math.sin(bodyPitch),.7*Math.max(.25,Math.cos(bodyPitch))),.05,.96):.05+pressure*.2;
 const swayTarget=-T.MathUtils.clamp(bank,-.7,.7)*.28*pressure;
 const targetX=-T.MathUtils.clamp(bank,-.7,.7)*.09*pressure,targetZ=-.19*pressure,targetY=(.065-T.MathUtils.clamp(vertical*.002,-.03,.03))*pressure;
 const steps=Math.max(1,Math.ceil(dt*120)),h=dt/steps;
 for(let i=0;i<steps;i++){state.time+=h;state.phase+=(2.4+Math.min(35,velocity)*.065)*h;state.vx+=(48*(targetX-state.x)-13.5*state.vx)*h;state.vz+=(48*(targetZ-state.z)-13.5*state.vz)*h;state.vy+=(48*(targetY-state.lift)-13.5*state.vy)*h;state.x+=state.vx*h;state.z+=state.vz*h;state.lift+=state.vy*h;
  state.bendVelocity+=(22*(bendTarget-state.bend)-7.5*state.bendVelocity)*h;state.bend+=state.bendVelocity*h;
  state.swayVelocity+=(16*(swayTarget-state.sway)-6*state.swayVelocity)*h;state.sway+=state.swayVelocity*h;
 }
 state.ripple=(reducedMotion?.008:.055)*Math.sqrt(pressure);return state;
}
export function capeOffset(x,y,z,weight,state,out={}){
 const free=T.MathUtils.clamp((1.02-y)/.8,0,1),mask=weight*free*(2-free);
 const wave=Math.sin(y*9+x*4+state.phase)+.30*Math.sin(y*15-x*6+state.phase*1.43);
 out.x=mask*(state.x+state.ripple*.5*Math.sin(y*7+state.phase*.73+x*3));out.y=mask*(state.lift+state.ripple*.25*wave);out.z=mask*(state.z+state.ripple*wave);return out;
}
export function installCapeWind(body){
 const state=createCapeState(),motion={value:new T.Vector4()},clock={value:0};
 const deform=shader=>{
  Object.assign(shader.uniforms,{uCapeMotion:motion,uCapeTime:clock});
  shader.vertexShader='attribute float capeWeight;uniform vec4 uCapeMotion;uniform float uCapeTime;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <skinning_vertex>',`#include <skinning_vertex>
   float capeFree=clamp((1.02-position.y)/.8,0.0,1.0);float capeMask=capeWeight*capeFree*(2.0-capeFree);
   if(capeMask>.0001){
    float capeWave=sin(position.y*9.0+position.x*4.0+uCapeTime)+.30*sin(position.y*15.0-position.x*6.0+uCapeTime*1.43);
    transformed+=capeMask*vec3(uCapeMotion.x+uCapeMotion.w*.5*sin(position.y*7.0+uCapeTime*.73+position.x*3.0),uCapeMotion.y+uCapeMotion.w*.25*capeWave,uCapeMotion.z+uCapeMotion.w*capeWave);
   }
  `);
 };
 const material=body.material,previous=material.onBeforeCompile,previousKey=material.customProgramCacheKey();material.onBeforeCompile=shader=>{previous.call(material,shader);deform(shader)};material.customProgramCacheKey=()=>previousKey+'|cape-wind-v2';material.needsUpdate=true;
 for(const [key,mat] of [['customDepthMaterial',new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})],['customDistanceMaterial',new T.MeshDistanceMaterial()]]){mat.onBeforeCompile=deform;mat.customProgramCacheKey=()=>key+'|cape-wind-v1';body[key]=mat;}
 return (dt,options)=>{stepCapeWind(state,dt,options);motion.value.set(state.x,state.lift,state.z,state.ripple);clock.value=state.phase;body.userData.capeWind=state;return state;};
}
