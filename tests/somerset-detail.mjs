import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../dist/vendor/three/build/three.module.js';
import {roomMove} from '../dist/living/room-physics.mjs';

const read=path=>readFileSync(new URL('../dist/'+path,import.meta.url),'utf8');
const three=new URL('../dist/vendor/three/build/three.module.js',import.meta.url).href;
const local=path=>import('data:text/javascript;base64,'+Buffer.from(read(path).replace("from 'three'",`from '${three}'`)).toString('base64'));
const {dressSomerset,strandFrontage}=await local('living/somerset-detail.mjs');
const {fitEmber}=await local('living/ember-fittings.mjs');

test('Strand entrance follows the retained GIS passage and leaves it traversable in both directions',()=>{
  const city=JSON.parse(read('city-data.js').trim().replace('window.CITY=','').replace(/;$/,''));
  const footprint=city.b.find(b=>b.p[0]===-740&&b.p[1]===-103);
  assert.ok(footprint);
  const path=footprint.p,ring=[];
  for(let i=0;i<path.length;i+=2)ring.push([path[i]/10,path[i+1]/10]);
  const buildings=[{renderFacade:{minH:0,top:16.6,edges:ring.map((a,i)=>({a,c:ring[(i+1)%ring.length]}))}}];
  const before=JSON.stringify(buildings);
  const {north,south,edges}=strandFrontage(buildings);
  assert.equal(edges.size,8);
  assert.ok(north.half>19.5&&north.half<20.1&&south.half>14);
  assert.ok(Math.abs(Math.hypot(north.x-south.x,north.z-south.z)-19.9)<.2);
  const scene=new T.Scene(),lod=new T.LOD();
  lod.name='Somerset House · south courtyard pavilion';
  const source=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({name:'Carved stone'}));
  lod.addLevel(source,0);lod.position.set(-63,0,82);
  scene.add(lod);
  dressSomerset(scene,buildings);scene.updateMatrixWorld(true);
  assert.equal(JSON.stringify(buildings),before);
  const parts=scene.children.filter(o=>o!==lod);
  assert.equal(parts.length,3);
  let draws=0,tris=0;
  for(const item of parts){
    assert.ok(item.isLOD&&item.levels.length===2&&item.levels[1].object.children.length===0);
    item.traverse(o=>{
      if(!o.isMesh)return;
      draws++;tris+=o.geometry.index.count/3;
      assert.ok(o.geometry.boundingSphere.radius<32);
      for(const a of Object.values(o.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
    });
  }
  assert.ok(draws<=12&&tris<55000);
  const along=new T.Vector3(.395,0,.919).normalize(),cross=new T.Vector3(along.z,0,-along.x);
  for(const side of [-1,1])for(const u of [-3.1,0,3.1]){
    const origin=new T.Vector3(-114,2.25,-30).addScaledVector(cross,u).addScaledVector(along,side===1?0:26);
    const hit=new T.Raycaster(origin,along.clone().multiplyScalar(side),0,26).intersectObjects(parts,true);
    assert.equal(hit.length,0);
  }
  // A ray to either adjacent bay should hit real geometry at eye level.
  const outside=new T.Vector3(-114,1.7,-30).addScaledVector(cross,5.34);
  assert.ok(new T.Raycaster(outside,along,0,5).intersectObjects(parts,true).length>0);
  assert.equal(strandFrontage([]),undefined);
});

test('Ember cabinet objects have shelf support and cart collision leaves the central aisle open',()=>{
  const room={scene:new T.Scene(),blocks:[]},group=new T.Group();
  const cupGeo=new T.CylinderGeometry(.045,.032,.088,12),mat=new T.MeshStandardMaterial();
  fitEmber(room,group,{metal:mat,dark:mat,ceramic:mat,joinery:mat,cupGeo,handleGeo:new T.TorusGeometry(.025,.006,6,12)});
  const mugs=group.children.filter(m=>m.geometry===cupGeo&&m.position.z< -5);
  assert.equal(mugs.length,32);
  for(const m of mugs){
    assert.ok([-2.5,0,2.5].some(cx=>Math.abs(cx-m.position.x)<1.03));
    assert.ok([1.18,1.85,2.52].some(y=>Math.abs(m.position.y-y-.0275)<.001));
  }
  assert.ok(group.children.every(o=>!o.isLight));
  assert.deepEqual(roomMove({x:0,z:1},0,-.1,room.blocks),{x:0,z:.9});
  assert.equal(roomMove({x:-2.8,z:-3.85},-.12,0,room.blocks).x,-2.8);
});

test('flush fountain is walkable without excluding the Thames or other basins',()=>{
  const city=JSON.parse(read('city-data.js').trim().replace('window.CITY=','').replace(/;$/,''));
  const isCourt=Function(read('city-landmarks.js')+';return isFountainCourt;')();
  const flat=city.water.map(raw=>Array.from({length:raw.length/2},(_,i)=>[raw[i*2]/10,raw[i*2+1]/10]));
  assert.equal(flat.filter(isCourt).length,1);
  const court=flat.find(isCourt);
  assert.ok(court.length===10 && court.every(([x,z])=>Math.hypot(x+80,z-47)<23));
  assert.equal(isCourt(flat.reduce((a,b)=>a.length>b.length?a:b)),false);
  assert.match(read('index.html'),/WATER=CITY.water.map\(dec\).filter\(ring=>!isFountainCourt\(ring\)\)/);
});

test('tight wall preserves camera aim and releases local body when clear',async()=>{
  const chase=await local('js/chaseCam.js');
  const prior=globalThis.window;
  globalThis.window={};
  try{
    chase.init({clamp:T.MathUtils.clamp});
    const camera=new T.PerspectiveCamera(),view=chase.createViewState(camera);
    const p={view,slot:0,pos:new T.Vector3(),vel:new T.Vector3(),pitch:-.14,yaw:.77,bob:0};
    chase.updateChaseCam(p,.016,()=>true);
    assert.equal(camera.layers.isEnabled(1),false);
    assert.equal(camera.layers.isEnabled(7),false);
    assert.equal(camera.position.y,1.68);
    assert.equal(camera.rotation.y,p.yaw);
    assert.equal(camera.rotation.x,p.pitch);
    for(let i=0;i<60;i++)chase.updateChaseCam(p,.016,()=>false);
    assert.equal(camera.layers.isEnabled(1),true);
    assert.equal(view.pullD,view.distance);
  }finally{
    if(prior===undefined)delete globalThis.window;else globalThis.window=prior;
  }
});
