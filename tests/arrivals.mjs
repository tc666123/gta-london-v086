import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createLocationRegistry,locationAt} from '../dist/living/location-registry.mjs';
import {createLocationTracker} from '../dist/living/location-banner.mjs';
import {FootRoutes} from '../dist/living/foot-route.mjs';
const city=JSON.parse(readFileSync(new URL('../dist/city-data.js',import.meta.url),'utf8').trim().replace(/^window\.CITY=/,'').replace(/;$/,''));
const registry=createLocationRegistry({city,latLonToWorld:(lat,lon)=>({x:(lon-city.center[1])*111320*Math.cos(city.center[0]*Math.PI/180),z:(city.center[0]-lat)*111250})});
test('titles follow named local features, translations and chronology',()=>{
 assert.ok(registry.length>=35);assert.equal(new Set(registry.map(p=>p.id)).size,registry.length);
 for(const p of registry){assert.ok(p.zh&&p.displayName);if(p.bounds.paths)assert.ok(p.bounds.paths.some(q=>q.points.length>1),p.id)}
 for(const id of ['st-pauls-cathedral','waterloo-bridge','millennium-bridge']){
  const place=registry.find(p=>p.id===id),a={...place.bounds.paths[0].points[0],y:3};
  assert.equal(locationAt([place],a)?.id,id);
  if(place.since)assert.equal(locationAt([place],a,{year:1997}),null);
 }
});
test('arrival titles debounce motion, dismiss before an interruption and do not repeat in place',()=>{
 const t=createLocationTracker({registry}),p={x:-34.4,y:0,z:-71.8};
 for(let n=0;n<10;n++)assert.equal(t.update(p,.1,'walk'),null);
 for(let n=0;n<6;n++)t.update(p,.1,'walk');
 assert.equal(t.update(p,.1,'walk').id,'strand');
 assert.equal(t.update(null,0,null),null);
 for(let n=0;n<200;n++)assert.equal(t.update(p,.1,'walk'),null);
});
test('the broad walk grid falls back to small entries and never cuts the river',async()=>{
 const route=new FootRoutes((x,z)=>x<50||x>58||Math.abs(z-6)<1.3,()=>false);
 const path=await route.route({x:0,z:0},{x:200,z:0});
 assert.ok(path&&path.length>2);
 for(let i=1;i<path.length;i++)assert.ok(route.segment(path[i-1],path[i]));
});
