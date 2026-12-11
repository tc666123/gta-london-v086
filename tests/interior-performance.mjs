import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three/build/three.module.js';
import {prepareSkinnedOcclusion,skinnedOcclusionBoxes,accelerateCameraMesh,prepareSceneOcclusion} from '../dist/living/camera-occlusion.mjs';
import {warmInteriorHero} from '../dist/living/interior-runtime.mjs';
import fs from 'node:fs';
const three=new URL('../dist/vendor/three/build/three.module.js',import.meta.url).href,windowSource=fs.readFileSync(new URL('../dist/living/interior-window-view.mjs',import.meta.url),'utf8').replace("from 'three'",`from '${three}'`),{installCityWindowView}=await import('data:text/javascript;base64,'+Buffer.from(windowSource).toString('base64'));
globalThis.matchMedia??=()=>({matches:false});
test('camera skin proxies follow bones without touching approved geometry, weights or index data',()=>{
 const g=new T.BoxGeometry(1,2,1),count=g.attributes.position.count,weights=new Float32Array(count*4);for(let i=0;i<count;i++)weights[i*4]=1;g.setAttribute('skinIndex',new T.Uint16BufferAttribute(new Uint16Array(count*4),4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
 const m=new T.SkinnedMesh(g,new T.MeshBasicMaterial()),bone=new T.Bone();m.add(bone);m.bind(new T.Skeleton([bone]));m.updateMatrixWorld(true);const positions=g.attributes.position.array.slice(),index=g.index.array.slice(),pack=g.attributes.skinWeight.array.slice();const cached=prepareSkinnedOcclusion(m);assert.equal(prepareSkinnedOcclusion(m),cached);bone.position.x=3;m.updateMatrixWorld(true);const boxes=skinnedOcclusionBoxes(m);assert(boxes[0].containsPoint(new T.Vector3(3,0,0)));assert(!boxes[0].containsPoint(new T.Vector3(0,0,0)));assert.deepEqual(g.attributes.position.array,positions);assert.deepEqual(g.index.array,index);assert.deepEqual(g.attributes.skinWeight.array,pack);
});
test('BVH keeps original vertex/index buffers and exact static mesh hit locations',()=>{
 const g=new T.TorusKnotGeometry(1,.2,300,24),mesh=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}));mesh.updateMatrixWorld(true);const ray=new T.Raycaster(new T.Vector3(0,0,5),new T.Vector3(0,0,-1)),before=ray.intersectObject(mesh),positions=g.attributes.position.array.slice(),indices=g.index.array.slice();assert(accelerateCameraMesh(mesh));assert(!accelerateCameraMesh(mesh));ray.firstHitOnly=true;const after=ray.intersectObject(mesh);assert.equal(after.length,Math.min(1,before.length));if(before.length)assert(Math.abs(before[0].distance-after[0].distance)<1e-6);assert.deepEqual(g.attributes.position.array,positions);assert.deepEqual(g.index.array,indices);
});
test('preparation leaves small props alone and shares compiled hero resources without moving the real hero',async()=>{
 const world=new T.Scene(),scene=new T.Scene(),root=new T.Group(),g=new T.BoxGeometry(),mat=new T.MeshStandardMaterial();root.add(new T.Mesh(g,mat));world.add(root);const room={scene};let called=false;
 await warmInteriorHero(room,{root},{compileAsync:async s=>{called=true;assert.equal(root.parent,world);const proxy=s.children[0];assert.notEqual(proxy,root);assert.equal(proxy.children[0].geometry,g);assert.equal(proxy.children[0].material,mat);}},new T.PerspectiveCamera());assert(called);assert(room.heroPrepared);assert.equal(scene.children.length,0);assert.equal(root.parent,world);await prepareSceneOcclusion(world);assert.equal(g.boundsTree,undefined);
 const failed={scene};await assert.rejects(warmInteriorHero(failed,{root},{compileAsync:async()=>{throw Error('compile cancelled');}},new T.PerspectiveCamera()));assert.equal(scene.children.length,0);assert.equal(root.parent,world);assert(!failed.heroPrepared);
 let cancelled=false;const abandoned={scene};await warmInteriorHero(abandoned,{root},{compileAsync:async()=>{cancelled=true;}},new T.PerspectiveCamera(),{cancelled:()=>cancelled});assert(!abandoned.heroPrepared);assert.equal(scene.children.length,0);assert.equal(root.parent,world);
});
test('six-face city capture restores renderer and exact visibility owner after success or failure',async()=>{
 for(const fail of [false,true]){
  const camera=new T.PerspectiveCamera(),prior={name:'existing render target'},renderer={shadowMap:{autoUpdate:true,needsUpdate:true},xr:{enabled:true},coordinateSystem:T.WebGLCoordinateSystem,current:prior,getRenderTarget(){return this.current;},setRenderTarget(t){this.current=t;},calls:0,render(){assert(!this.shadowMap.autoUpdate);assert(!this.xr.enabled);if(fail&&++this.calls===3)throw Error('capture cancelled');if(!fail)this.calls++;}},visibility={enabled:true,camera,setEnabled(v){this.enabled=v;},update(dt,c){this.camera=c;}},scene=new T.Scene(),pane=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({name:'Window daylight'}));scene.add(pane);const room={id:0,door:{x:2,z:3,nx:1,nz:0},scene},W={scene:new T.Scene(),renderer,living:{visibility}};
  if(fail)await assert.rejects(installCityWindowView(room,W),/capture cancelled/);else{await installCityWindowView(room,W);assert.equal(renderer.calls,6);assert(room.windowTarget);assert.equal(room.windowTarget.width,256);}
  assert.equal(renderer.current,prior);assert(renderer.shadowMap.autoUpdate);assert(renderer.shadowMap.needsUpdate);assert(renderer.xr.enabled);assert.equal(visibility.camera,camera);assert(visibility.enabled);
 }
});
