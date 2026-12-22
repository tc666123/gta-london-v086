import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../dist/vendor/three/build/three.module.js';

const read=name=>readFileSync(new URL('../dist/'+name,import.meta.url),'utf8');
const three=new URL('../dist/vendor/three/build/three.module.js',import.meta.url).href;
const local=name=>read('living/'+name+'.mjs').replace("from 'three'","from '"+three+"'");
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const kit=url(local('frontage-kit'));
const {frontageBatch}=await import(kit);
const {buildFacadeRelief}=await import(url(local('architecture')
  .replace('./somerset-detail.mjs?v=0940',url(local('somerset-detail')))
  .replace('./frontage-kit.mjs?v=0950',kit)));

const world=()=>({scene:new T.Scene(),camera:new T.PerspectiveCamera(),facadeStone:{diff:new T.Texture()}});
function edge(a,c){
  const L=Math.hypot(a[0]-c[0],a[1]-c[1]);
  return {a,c,L,nx:(a[1]-c[1])/L,nz:(c[0]-a[0])/L,et:1};
}
function building(e,overrides={}){
  return {renderFacade:{st:5,gH:3.9,flH:3.6,top:33,para:.9,minH:0,bay:3,jit:.03,
    seed:3,profile:121,edges:[e],...overrides}};
}
test('Strand Building uses the retained nine-storey street face and one close relief draw',()=>{
  const city=JSON.parse(read('city-data.js').trim().replace('window.CITY=','').replace(/;$/,''));
  const b=city.b[12543];
  assert.equal(city.btype[b.t],'university');assert.equal(b.L,9);
  const e=edge(b.p.slice(8,10).map(x=>x/10),b.p.slice(10,12).map(x=>x/10));
  const input=[building(e)],before=JSON.stringify(input),W=world();
  W.camera.position.set(-41,2,-69);
  const result=buildFacadeRelief(W,input);
  assert.equal(JSON.stringify(input),before);
  assert.equal(result.windows,30*9);
  const [tile]=result.group.children,[mesh]=tile.children;
  assert.equal(tile.children.length,1);assert.ok(mesh.isInstancedMesh);
  assert.ok(result.parts<450&&result.parts>300);
  let canopy=0;
  for(let i=0;i<mesh.count;i++){
    const m=new T.Matrix4();mesh.getMatrixAt(i,m);
    assert.ok(m.determinant()>0);
    const [x,y,z]=new T.Vector3().setFromMatrixPosition(m).toArray();
    const outward=(x-e.a[0])*e.nx+(z-e.a[1])*e.nz;
    if(y<2.7)assert.ok(outward<.36,'pedestrian-height trim stays close to facade');
    if(outward>.5)canopy++;
    assert.ok(mesh.boundingSphere.containsPoint(new T.Vector3(x,y,z)));
  }
  assert.ok(canopy>0);
  let released=0;mesh.addEventListener('dispose',()=>released++);
  W.camera.position.set(250,2,-69);result.update(W.camera);
  assert.equal(result.group.children.length,0);assert.equal(released,1);
  W.camera.position.set(-41,2,-69);result.update(W.camera);
  assert.equal(result.windows,270);
});
test('street trim leaves protected landmarks, party walls, holes and structures above ground alone',()=>{
  const e=edge([0,0],[16,0]),W=world();
  const blocks=[building(e,{st:1,isShop:true,profile:179}),building(e,{st:0,landmark:'palace'}),
    building(e,{st:4,minH:5}),building({...e,isHole:true}),building({...e,et:2}),
    building(e,{st:0,onWater:true}),building(e,{st:3,landmark:'courts'})];
  const result=buildFacadeRelief(W,blocks);
  assert.equal(result.facades,1);
  assert.ok(result.windows>0);
  const mesh=result.group.children[0].children[0];
  assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
  assert.ok(mesh.instanceColor.array.every(Number.isFinite));
  assert.equal(mesh.instanceMatrix.usage,T.DynamicDrawUsage);
});
test('plaques and trim face the street for either footprint winding',()=>{
  for(const reversed of [false,true]){
    const e=edge([-4,2],[5,5]);
    if(reversed)[e.a,e.c]=[e.c,e.a];
    const batch=frontageBatch(),frame=batch.frame(e,{jit:.01});
    frame.sign(2,1.4,1.1,1.1,.2,0);
    frame.piece(2,1.4,1,1,.2,0xececec);
    const [mesh,sign]=batch.build(new T.BoxGeometry(),new T.MeshStandardMaterial(),new T.MeshBasicMaterial()).children;
    const n=new T.Vector3().fromBufferAttribute(sign.geometry.attributes.normal,0);
    assert.ok(n.dot(new T.Vector3(e.nx,0,e.nz))>.999);
    const m=new T.Matrix4();mesh.getMatrixAt(0,m);
    assert.ok(m.determinant()>0);
  }
});
