import test from 'node:test';import assert from 'node:assert/strict';
import {steerPlayer} from '../dist/living/player-steering.mjs';import {flyPlayer} from '../dist/living/flight.mjs';
function player(){return{pos:{x:0,y:100,z:0},vel:{x:0,y:0,z:0},yaw:0,bodyYaw:0,vy:0,view:{firstPerson:false},flight:{state:'hover',age:5,phase:0},input:{moveX:0,moveY:1,jog:0}};}
const controls={surface:()=>0,limit:5000,key:()=>false,land:()=>true};
function step(p,n=60,c=controls){for(let i=0;i<n;i++){steerPlayer(p,p.input,1/60);flyPlayer(p,1/60,c);}}
test('flight steering responds to current view after turning camera while holding forward',()=>{const p=player();step(p);p.yaw=-Math.PI/2;step(p,24);assert(p.vel.x>14);assert(Math.abs(p.vel.z)<1);assert(Math.abs(p.bodyYaw+Math.PI/2)<.04);});
test('all four flight directions work at multiple camera headings with a stale old bearing',()=>{for(const yaw of[0,Math.PI/2,Math.PI,-Math.PI/2])for(const[x,y]of[[0,1],[1,0],[0,-1],[-1,0]]){const p=player();p.yaw=yaw;p.travelYaw=yaw+Math.PI;p.moveAngle=Math.atan2(x,y);Object.assign(p.input,{moveX:x,moveY:y});step(p,30);const dx=-Math.sin(yaw)*y+Math.cos(yaw)*x,dz=-Math.cos(yaw)*y-Math.sin(yaw)*x;assert(p.vel.x*dx+p.vel.z*dz>15);}});
test('mouse-only orbit leaves hovering body facing its original direction and brakes smoothly',()=>{const p=player();step(p);const facing=p.bodyYaw;Object.assign(p.input,{moveX:0,moveY:0});p.yaw=Math.PI;step(p,30);assert.equal(p.bodyYaw,facing);assert(Math.hypot(p.vel.x,p.vel.z)<.6);});
test('dive accepts backward and lateral correction rather than forcing forward',()=>{for(const[x,y]of[[0,-1],[1,0],[-1,0]]){const p=player();Object.assign(p.input,{moveX:x,moveY:y,jog:1});step(p,30,{...controls,key:k=>k==='KeyC'});assert(p.vel.x*x-p.vel.z*y>40);if(!y)assert(Math.abs(p.vel.z)<.001);}});
test('accepted ground free-look behavior is retained',()=>{const p=player();p.flight=null;steerPlayer(p,p.input,.016);p.yaw=Math.PI;steerPlayer(p,p.input,.016);assert.equal(p.travelYaw,0);assert.equal(p.bodyYaw,0);});

test('high cruise levels out, brakes on release and cancels on a sharp turn',()=>{
 const p=player();p.input.jog=1;step(p,210);
 assert.ok(p.vel.z < -53);const y=p.pos.y;step(p,120);assert.ok(Math.abs(p.pos.y-y)<.05);
 p.yaw=Math.PI/2;step(p,12);assert.equal(p.flight.cruise,0);assert.ok(p.vel.x < -28);
 step(p,200);const x=p.pos.x;p.input.moveY=0;step(p,30);
 assert.ok(Math.abs(p.pos.x-x)<5 && Math.abs(p.vel.x)<.5);
});
test('near roofs and partial stick stay precise, even on a long boost',()=>{
 const p=player();p.pos.y=5;p.input.jog=1;step(p,145);assert.ok(-p.vel.z<=34.01);
 p.pos.y=80;p.input.moveY=.4;step(p,150);assert.ok(-p.vel.z<14);
 p.input.moveY=1;step(p,180);const wall=p.pos.z-25;
 step(p,90,{...controls,surface:(x,z)=>z<wall?125:0});
 assert.ok(p.pos.z>=wall&&p.pos.y<81);assert.equal(p.flight.cruise,0);
});
test('cruise duration is time based and retains collision substeps',()=>{
 for(const hz of [15,30,60,120]){
  const p=player();p.input.jog=1;
  for(let i=0;i<hz*4;i++)flyPlayer(p,1/hz,controls);
  assert.ok(-p.pos.z>186&&-p.pos.z<194);assert.ok(-p.vel.z>53.9);
 }
});
