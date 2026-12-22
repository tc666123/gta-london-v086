import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as mod from 'node:module';
import {streetSight} from '../dist/living/street-sight.mjs';
import {WorldState} from '../dist/living/world-state.mjs';

const loader=mod.registerHooks?.({resolve(s,c,next){
 return s==='three'?{url:new URL('../dist/vendor/three/build/three.module.js',import.meta.url).href,shortCircuit:true}:next(s,c);
}});
const test3=loader?test:test.skip;

test('walls only occlude trees entirely behind them, never courtyard gates',()=>{
 const blocks=[{renderFacade:{edges:[{a:[-12,-8],c:[12,-8],L:24,nx:0,nz:1}],minH:0,top:22,jit:0}}];
 const view=streetSight(blocks);view.update({x:0,y:2,z:0});
 assert(view.hides(0,-60,9,13));assert(!view.hides(0,-9,4,13));
 assert(!view.hides(89,-60,9,13));assert(!view.hides(0,-19,9,40));
 view.update({x:0,y:28,z:0});assert(!view.hides(0,-60,9,13));
 const gate=streetSight(blocks,()=>[{portal:true}]);
 gate.update({x:0,y:2,z:0});assert(!gate.hides(0,-60,9,13));
});
test('mist follows game time and does not jump on exit',()=>{
 const w=new WorldState({weather:'clear'});assert.equal(w.mist,0);
 w.setWeather('fog');w.update(3);assert(w.mist>0&&w.mist<.25);
 const old=w.mist;w.setWeather('rain');w.update(0);assert.equal(w.mist,old);w.update(3);assert(w.mist<old);
 w.setWeather('fog',{},true);assert.equal(w.mist,1);
});
test3('all river loops stay in the Thames, off piers, islands and mapped bridge decks',async()=>{
 const {courses,makeCourse}=await import('../dist/living/river-courses.mjs');
 const {Vector3}=await import('three'),v=new Vector3(),a=new Vector3(),b=new Vector3();
 const data=JSON.parse(readFileSync(new URL('../dist/city-data.js',import.meta.url),'utf8').trim().replace('window.CITY=','').replace(/;$/,''));
 const sides=flat=>{const segments=[];for(let i=2;i<flat.length;i+=2){
   const x=flat[i-2]/10,z=flat[i-1]/10,dx=flat[i]/10-x,dz=flat[i+1]/10-z;
   if(dx||dz)segments.push({x,z,dx,dz,l2:dx*dx+dz*dz});
 }return segments};
 const mask=data.water.map(p=>sides(p.concat(p.slice(0,2))));
 const inWater=({x,z})=>mask.some(edges=>{
  let inside=false;
  for(const e of edges)if((e.z>z)!==(e.z+e.dz>z)&&x<e.x+(z-e.z)*e.dx/e.dz)inside=!inside;
  return inside;
 });
 const piers=data.waterHoles.flatMap(p=>sides(p.concat(p.slice(0,2))));
 const decks=data.roads.filter(b=>b.b).concat(data.rail).flatMap(b=>sides(b.p));
 const clear=(edges,p,d)=>{
  for(const e of edges){
   const x=p.x-e.x,z=p.z-e.z;
   if(Math.abs(x)>Math.abs(e.dx)+d||Math.abs(z)>Math.abs(e.dz)+d)continue;
   const t=Math.min(1,Math.max(0,(x*e.dx+z*e.dz)/e.l2));
   if((x-e.dx*t)**2+(z-e.dz*t)**2<d*d)return false;
  }return true;
 };
 for(const [i,path] of courses.entries()){
  const r=makeCourse(path);
  assert(r.point(0,a).distanceTo(r.point(r.length,b))<1e-6);
  for(let d=0;d<r.length;d+=3){
   r.point(d,v);assert(inWater(v)&&clear(piers,v,19)&&clear(decks,v,35),'unsafe reach '+i+' at '+d);
   assert(r.speed(d)>2&&r.speed(d)<6);
  }
  if(i<3)for(let t=0;t<r.period;t+=.5){
   assert(r.point(r.distance(t),a).distanceTo(r.point(r.distance(t+r.period/2),b))>35);
  }
 }
});
test3('playback moves hull and curved wake, pause holds both',async()=>{
 const {installRiverTraffic}=await import('../dist/living/river-craft.mjs'),T=await import('three');
 const f=installRiverTraffic(new T.Scene()),c=new T.PerspectiveCamera(),s={wind:6,wetness:.7};
 assert.equal(f.fleet.length,9);
 f.update(0,c,s,.9);const {boat,wake}=f.fleet[0],p=boat.position.clone(),a=wake.geometry.attributes.position.array.slice();
 f.update(0,c,s,.9);assert.deepEqual(boat.position,p);assert.deepEqual(wake.geometry.attributes.position.array,a);
 f.update(1,c,s,.9);assert(boat.position.distanceTo(p)>2);assert.notDeepEqual(wake.geometry.attributes.position.array,a);
});
