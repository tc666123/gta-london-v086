import test from 'node:test';
import assert from 'node:assert/strict';
import {abbeyLayout as room,abbeyPlan,abbeyDoor} from '../dist/living/abbey-plan.mjs';
import {roomMove} from '../dist/living/room-physics.mjs';
import {entryInfo} from '../dist/living/entrance-catalog.mjs';
import {facadeEntrance,LANDMARK_ENTRIES} from '../dist/living/landmark-entry.mjs';
test('Abbey is not the Palace hall and has its own doorway and labels',()=>{
 const a=facadeEntrance(abbeyDoor),h=facadeEntrance(LANDMARK_ENTRIES.westminster);
 assert.notEqual(a.buildingId,h.buildingId);
 assert.ok(Math.hypot(a.x-h.x,a.z-h.z)>120);
 assert.ok(a.z<abbeyDoor.facade.z);
 assert.equal(entryInfo({id:7},'en').name,'Westminster Abbey');
 assert.match(entryInfo({id:7}).name,/教堂/);
});
test('walk from north entrance to all eight stops, guide, both aisles, cloister circuit and exit',()=>{
 const {blocks}=abbeyPlan(),seen=new Set(),q=[{x:0,z:-27.5}];
 const key=(x,z)=>(x+100)*1000+z;
 seen.add(key(0,-27.5));
 for(let i=0;i<q.length;i++){
  const p=q[i];
  for(const [u,v] of [[0,.5],[0,-.5],[.5,0],[-.5,0]]){
   const id=key(p.x+u,p.z+v);if(seen.has(id))continue;
   const n=roomMove(p,u,v,blocks,.28,room.bounds);
   if(n.x===p.x+u&&n.z===p.z+v){seen.add(id);q.push(n)}
  }
 }
 for(const {position:p,title} of room.evidence)assert.ok(seen.has(key(p.x,p.z)),title);
 for(const [x,z] of [[0,-33.5],[3.5,-22],[26,-10],[26,10],[-55.5,15],[-17.5,15],[-56,54],[-17,54],[-8,46],[12,47]])assert.ok(seen.has(key(x,z)),[x,z].join());
 for(const [x,z] of [[-76,45],[25,33],[-33,32],[22,0],[8,46],[-48,-27],[50,47],[-9,39]])assert.ok(!seen.has(key(x,z)),[x,z].join());
});
