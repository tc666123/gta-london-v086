import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createPalaceSite,palaceLevel} from '../dist/living/palace-asset-state.mjs';
import {PALACE_PLACEMENT as P} from '../dist/living/palace-placement.mjs';
import {palaceRoofHeight} from '../dist/living/palace-roof.mjs';
const s=fs.readFileSync(new URL('../dist/city-data.js',import.meta.url),'utf8'),data=JSON.parse(s.slice(s.indexOf('{'),s.lastIndexOf('}')+1));
const buildings=data.b.map(b=>({...b,ring:Array.from({length:b.p.length/2},(_,i)=>[b.p[i*2]/10,b.p[i*2+1]/10])}));
test('Palace visual replacement selects its mapped parts and excludes the separate approved clock tower',()=>{
 const site=createPalaceSite(buildings,data.names),tower=buildings.find(b=>data.names[b.n]==='Elizabeth Tower');assert(site.parts.size>200);assert(!site.parts.has(tower));
 for(const name of ['Palace of Westminster','Victoria Tower','Westminster Hall'])assert(site.parts.has(buildings.find(b=>data.names[b.n]===name)),name);
 assert(!site.parts.has(buildings.find(b=>data.names[b.n]==='Westminster Abbey')));
});
test('Palace camera distance uses deferred LODs and mobile avoids the high-detail asset',()=>{
 assert.equal(palaceLevel(1500),null);assert.equal(palaceLevel(Infinity),null);assert.equal(palaceLevel(800),'far');assert.equal(palaceLevel(300),'mid');assert.equal(palaceLevel(50),'near');assert.equal(palaceLevel(50,true),'mid');
});
test('Palace courtyard ground is anchored to retained London GIS rather than model normalized coordinates',()=>{
 assert(P.origin[0]<-500&&P.origin[0]>-700);assert(P.origin[1]>1200&&P.origin[1]<1500);
 assert(Math.abs(P.bounds[1]-1207.8)<.1);assert(Math.abs(P.bounds[3]-1487.3)<.1);assert(P.siteRings.every(r=>r.length>3));
 assert(P.masonryGain.every(v=>v>=.72&&v<=1.25));
});
test('flight collision uses the new roof field and leaves open courts without a phantom outline roof',()=>{
 assert.equal(palaceRoofHeight(0,0),null);let roofs=0,open=0,max=0;
 for(let x=-665;x<-550;x+=2)for(let z=1220;z<1470;z+=2){const h=palaceRoofHeight(x,z);if(h===null)open++;else{assert(Number.isFinite(h)&&h>=0&&h<100);max=Math.max(max,h);roofs++;}}
 assert(roofs>300&&open>300);assert(max>70);
});
