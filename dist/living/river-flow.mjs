import * as T from 'three';
export function riverTide(hours,wind=0){return {direction:Math.sin((hours-2.4)*Math.PI/6.21),wind:T.MathUtils.clamp(wind/18,0,1)};}
import {riverLight} from './city-light.mjs?v=0953';
export function installRiverFlow(material,clock,bytes){
 const tex=new T.DataTexture(bytes,128,128,T.RGBAFormat);tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
 const tide={value:.75},wind={value:.3};material.roughness=.18;material.normalScale.set(.15,.15);material.customProgramCacheKey=()=> 'tidal-river-flow-0956';
 material.onBeforeCompile=s=>{Object.assign(s.uniforms,{uRiverFlow:{value:tex},uRiverClock:clock,uRiverTide:tide,uRiverWind:wind});s.vertexShader='varying vec2 vRiverWorld;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvRiverWorld=(modelMatrix*vec4(position,1.)).xz;');
  s.fragmentShader='varying vec2 vRiverWorld;uniform sampler2D uRiverFlow;uniform float uRiverClock,uRiverTide,uRiverWind;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`
   vec4 field=texture2D(uRiverFlow,(vRiverWorld+2300.)/4600.);vec2 direction=field.rg*2.-1.;direction/=max(length(direction),.01);
   float speed=mix(.35,1.,field.b)*uRiverTide;
   vec2 across=vec2(-direction.y,direction.x);
   float stream=dot(direction,vRiverWorld),bank=dot(across,vRiverWorld);
   float curl=sin(.42*bank+.16*stream-.42*uRiverClock);
   vec2 flow=(direction+across*(.09*curl))*speed*.55;
   float phase=fract(uRiverClock*.079),phase2=fract(uRiverClock*.079+.5);float blend=abs(phase*2.-1.);
   vec3 a=texture2D(normalMap,vNormalMapUv-flow*phase).xyz*2.-1.;vec3 b=texture2D(normalMap,vNormalMapUv-flow*phase2).xyz*2.-1.;vec3 n=mix(a,b,blend);
   vec3 chop=texture2D(normalMap,vNormalMapUv*2.7+vec2(.011,-.009)*uRiverClock*(.62+uRiverWind)).xyz*2.-1.;float farFade=1.-smoothstep(60.,260.,length(vViewPosition));
   // Wind ripples continue through slack tide. Broad crests displace the reflected skyline too.
   float wave=sin(stream*1.47+curl*.84+bank*.29-uRiverClock*(.49+speed*1.36));
   float wake=sin(stream*.73+bank*.51+curl-uRiverClock*(.36+.62*speed));
   vec2 swell=direction*(.088*wave+.061*wake)+across*(.039*curl);
   n.xy=(n.xy*(.83+uRiverWind*.39)+swell*(.49+.51*farFade)+chop.xy*(.19+.23*uRiverWind)*farFade)*normalScale;n.z=max(.25,n.z);normal=normalize(tbn*normalize(n));
  `);riverLight(s);};
 return {update(hours,w){const t=riverTide(hours,w);tide.value=t.direction;wind.value=t.wind;},dispose(){tex.dispose();},texture:tex};
}
