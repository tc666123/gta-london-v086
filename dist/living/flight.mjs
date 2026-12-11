import {sampleFlightMotion,FLIGHT_PROFILES} from './flight-motion.mjs';
// Movement stays on the player entity so missions, cameras and the map share its position.
export function flyPlayer(p,dt,controls) {
 const f=p.flight, input=p.input, pos=p.pos;
 f.age=(f.age||0)+dt;
 const climb=controls.key('Space'), descend=controls.key('KeyC'), fast=input.jog>.5;
 const dive=fast&&descend&&!f.landing,glide=fast&&input.moveY>.15&&!climb&&!descend&&!f.landing;
 f.state=f.landing?'landing':f.age<.55?'takeoff':dive?'dive':glide?'glide':climb?'climb':descend?'descent':input.moveX||input.moveY?Math.abs(p.bankTarget||0)>.3?'turn':'fly':Math.hypot(p.vel.x,p.vel.z)>3?'braking':'hover';
 const ground=controls.surface(pos.x,pos.z);f.altitude=Math.max(0,pos.y-ground);
 if(f.age<.28){p.vel.multiplyScalar(Math.exp(-8*dt));p.vy=0;f.phase=0;f.power=0;p.grounded=true;return;}
 f.phase=((f.phase||0)+dt*(FLIGHT_PROFILES[f.state]?.frequency||1))%1;
 const motion=sampleFlightMotion(f.motion||(f.motion={}),f.state,f.phase,Math.hypot(p.vel.x,p.vel.z),p.bankTarget||0,f.altitude,f.age);f.power=motion.power;
 const speed=dive?42:glide?34:16,forward=input.moveY;
 const yaw=p.travelYaw??p.yaw;
 const norm=Math.max(1,Math.hypot(forward,input.moveX)),dx=(-Math.sin(yaw)*forward+Math.cos(yaw)*input.moveX)/norm,dz=(-Math.cos(yaw)*forward-Math.sin(yaw)*input.moveX)/norm;
 const blend=1-Math.exp(-4*dt);
 const steer=1-Math.exp(-(Math.hypot(input.moveX,input.moveY)>.06?9:7)*dt);
 p.vel.x+=(dx*speed-p.vel.x)*steer;p.vel.z+=(dz*speed-p.vel.z)*steer;
 const landingSpeed=-Math.min(8,Math.max(.55,f.altitude*3));
 const up=f.landing?landingSpeed:f.state==='takeoff'?4.5+motion.power*3:dive?-21:descend?-Math.min(7,Math.max(.8,f.altitude*3)):climb?8.5+motion.power*3:glide?-1.3:.18*(motion.power-.215);
 p.vy+=(up-p.vy)*blend;
 const clear=(x,z)=>pos.y+.08>=controls.surface(x,z)&&Math.hypot(x,z)<controls.limit;
 const steps=Math.max(1,Math.ceil(Math.hypot(p.vel.x,p.vel.z)*dt/.45));
 for(let i=0;i<steps;i++){
   const x=pos.x+p.vel.x*dt/steps,z=pos.z+p.vel.z*dt/steps;
   if(clear(x,z)){pos.x=x;pos.z=z;continue;}
   if(clear(x,pos.z))pos.x=x;else p.vel.x=0;
   if(clear(pos.x,z))pos.z=z;else p.vel.z=0;
 }
 const floor=controls.surface(pos.x,pos.z);
 pos.y=Math.max(floor,Math.min(260,pos.y+p.vy*dt));
 if(pos.y<=floor+.01&&p.vy<0){p.vy=0;if(floor===0&&controls.land(pos.x,pos.z)){p.flight=null;p.grounded=true;p.vel.multiplyScalar(.28);return;}}
 p.grounded=false;
}
