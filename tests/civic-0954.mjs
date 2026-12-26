import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inBasin,courtStreet,festival,civicPlan,galleryAxis,threshold} from '../dist/living/civic-plan.mjs';
import {facadeEntrance} from '../dist/living/landmark-entry.mjs';
const read=file=>readFileSync(new URL('../dist/'+file,import.meta.url),'utf8');
const city=JSON.parse(read('city-data.js').trim().replace(/^window\.CITY=/,'').replace(/;$/,''));
const decode=p=>Array.from({length:p.length/2},(_,i)=>[p[2*i]/10,p[2*i+1]/10]);
test('retain tidal polygons and their islands except both raised ornamental pools',()=>{
 assert.deepEqual(city.water.map(decode).flatMap((r,i)=>inBasin(r)?[i]:[]),[88,89]);
 assert.deepEqual(city.waterHoles.map(decode).flatMap((r,i)=>inBasin(r)?[i]:[]),[78,79]);
});
test('only the Treasury service spur drops out of motor routing',()=>{
 const roads=city.roads.map(r=>({type:city.hw[r.t],pts:decode(r.p)})).filter(r=>courtStreet(r));
 assert.equal(roads.length,3);
 assert(roads.every(r=>r.type==='service'));
});
test('replace overlapping details without deleting the national collection or portrait gallery',()=>{
 const b=city.b.map(r=>({...r,ring:decode(r.p)}));civicPlan(b);
 assert(b[3889].gallery&&!b[3889].geometrySuppressed&&!b[3663].geometrySuppressed);
 assert.equal(b.filter(b=>b.geometrySuppressed).length,14);
 assert(b[4268].hl.find(h=>h.length===90));
 const d=facadeEntrance({...threshold(galleryAxis,7.54),building:'gallery'});
 assert(Math.abs(Math.hypot(d.x-galleryAxis.x,d.z-galleryAxis.z)-8.99)<1e-5);
});
test('seasonal decorations stay out of summer views',()=>{
 assert(festival('2026-12-20')&&festival('2027-01-06'));
 assert(!festival('2027-01-07')&&!festival('2026-07-04'));
});
