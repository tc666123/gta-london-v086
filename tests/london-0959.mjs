import test from 'node:test';
import assert from 'node:assert/strict';
import {landing,etching} from '../dist/living/journeys59.mjs';
import {flyPlayer} from '../dist/living/flight.mjs';
import {WEAPONS} from '../dist/living/inventory.mjs';
import {entryInfo} from '../dist/living/entrance-catalog.mjs';
import {festival} from '../dist/living/civic-plan.mjs';
test('landing uses refreshed pedestrian clearance, never a highway or a distant fallback',()=>{
 let refreshed=false;
 const ground={refresh(){refreshed=true},clear(x){assert.ok(refreshed);return x>1},street(x,z){return Math.abs(z)<2}};
 const p=landing(ground,{x:0,z:0},2300);
 assert.ok(p.x>1&&Math.abs(p.z)>=2&&Math.hypot(p.x,p.z)<=15);
 assert.equal(landing(ground,{x:-28,z:0},2300),null);
 assert.equal(landing(ground,{x:2300,z:0},2300),null);
 assert.equal(landing(ground,{},2300),null);
});
test('seven loadouts have distinct silhouettes and all nine English destinations use Latin labels',()=>{
 const paths=Object.keys(WEAPONS).map(etching);assert.equal(new Set(paths).size,7);
 for(const svg of paths)assert.ok(!svg.includes('undefined'));
 for(let id=0;id<9;id++)assert.doesNotMatch(JSON.stringify(entryInfo({id},'en')),/[\u3400-\u9fff]/);
 assert.equal(entryInfo({id:8},'en').name,'British Museum');
 assert.ok(festival('2026-12-20'));
});
test('cruise caps scale only at height and the high speed step cannot tunnel through a wall',()=>{
 function run(limit,height,wall=-1e4){
  const p={cruiseLimit:limit,yaw:0,flight:{age:2},input:{moveX:0,moveY:1,jog:1},pos:{x:0,y:height,z:0},vel:{x:0,z:0},vy:0};
  for(let i=0;i<105;i++)flyPlayer(p,1/20,{key:()=>false,surface:(x,z)=>z<=wall&&z>wall-.7?170:0,limit:2300,land:()=>false});
  return p;
 }
 for(const v of [54,84,120])assert.ok(Math.abs(-run(v,90).vel.z-v)<.1);
 assert.ok(run(120,90,-350).pos.z> -350);
 assert.ok(Math.abs(run(54,10).vel.z-run(120,10).vel.z)<25);
});
