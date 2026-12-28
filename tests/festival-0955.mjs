import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {wallIds,installations,installFestival,weave,festivePower} from '../dist/living/festival-lights.mjs';
import {Scene} from '../dist/vendor/three/build/three.module.js';
const map=JSON.parse(readFileSync(new URL('../dist/city-data.js',import.meta.url),'utf8').trim().replace(/^window\.CITY=/,'').replace(/;$/,''));
function distance(x,z,ring){
 let d=Infinity;
 for(let i=2;i<ring.length;i+=2){
  const a=ring[i-2]/10,b=ring[i-1]/10,u=ring[i]/10-a,v=ring[i+1]/10-b;
  const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));
  d=Math.min(d,Math.hypot(x-a-t*u,z-b-t*v));
 }
 return d;
}
test('spans follow the named road corridors and mounts meet mapped walls',()=>{
 const walls=map.b.slice();
 const repairs=JSON.parse(readFileSync(new URL('../dist/assets/map-audit/building-repairs.json',import.meta.url),'utf8'));
 for(const patch of repairs){
  const src=map.b[patch.parentIndex];
  if(!src||!patch.sourceFirstPoint||src.p.length!==patch.sourceVertices||src.p[0]!==patch.sourceFirstPoint[0]||src.p[1]!==patch.sourceFirstPoint[1])continue;
  walls.push({p:patch.geometry.coordinates[0].flat().map(n=>n*10)});
 }
 for(const [site,[x,z,yaw,rows]] of installations.entries()){
  const name=rows[0].length===3?'Oxford Street':z===297?"Regent Street St James's":'Regent Street';
  const roads=map.roads.filter(r=>map.names[r.n]===name);
  const c=Math.cos(yaw),s=Math.sin(yaw);
  for(const [k,[station,...reach]] of rows.entries()){
   const d=Math.min(...roads.map(r=>distance(x+s*station,z+c*station,r.p)));
   assert(d<6,name+' offset '+d);
   reach.forEach((v,i)=>{
    const t=station-(i>=2?5.65:0),u=i%2?v:-v;
    const a=x+u*c+t*s,b=z-u*s+t*c;
    const ring=walls[wallIds[site][k][i]].p;
    assert(distance(a,b,ring.concat(ring.slice(0,2)))<.065,name+' wall '+[a,b]);
   });
  }
 }
});
test('each physical span has two main anchor plates and each spirit two more for the net',()=>{
 for(const [,,,rows] of installations)rows.forEach((row,i)=>{
  const stars=row.length===3;
  const {beads,bc,wires,wc,seeds,steel}=weave(row,i,stars);
  assert.equal(beads.length,bc.length);assert.equal(beads.length,seeds.length*3);
  assert.equal(wires.length,wc.length);assert.equal(wires.length%6,0);
  assert.equal(steel.filter(([, ,r])=>r===.224).length,stars?2:4);
  for(const data of [wires,beads,bc,wc,steel.flat(2)])assert(data.every(Number.isFinite));
  assert(beads.every((v,i)=>i%3!==1||v>5.2));
  assert(seeds.length<(stars?1800:8100));
 });
});
test('batches are local, reused, and unlit off season',()=>{
 const scene=new Scene(),update=installFestival(scene,{value:0});
 const near={x:-1709,z:-180},far={x:0,z:0};
 update('2026-12-20',1,far);
 const root=scene.children[0];assert.equal(root.children.length,0);
 update('2026-12-20',1,near);const batch=root.children[0];
 for(const part of batch.children.filter(o=>o.isInstancedMesh)){
  assert(part.instanceMatrix.array.every(Number.isFinite));
  part.computeBoundingSphere();
  assert(part.boundingSphere.radius>9&&part.boundingSphere.radius<32);
 }
 assert(batch.visible);assert.equal(batch.children.length,15);
 update('2026-12-20',1,far);assert(!batch.visible);
 update('2026-12-20',.6,near);assert.equal(batch,root.children[0]);assert.equal(festivePower.value,.6);
 update('2026-07-20',1,near);assert.equal(festivePower.value,0);assert(!root.visible);
});
