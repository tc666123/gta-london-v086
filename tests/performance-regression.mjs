import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {pointInRing} from '../dist/living/polygon-query.mjs';
const threeURL=pathToFileURL(new URL('../dist/vendor/three/build/three.module.js',import.meta.url).pathname.replace(/^\/([A-Za-z]:)/,'$1')).href;
const THREE=await import(threeURL);
async function load(module){const source=fs.readFileSync(new URL('../dist/living/'+module,import.meta.url),'utf8').replace("from 'three'",`from '${threeURL}'`);return import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));}
const {warmScene}=await load('scene-warmup.mjs');
const reference=(x,z,r)=>{let inside=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [xi,zi]=r[i],[xj,zj]=r[j];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))inside=!inside}return inside};

test('GIS broad phase preserves concave polygons, boundaries, negative coordinates and holes',()=>{
 const rings=[[],[[0,0]],[[0,0],[8,0],[8,2],[2,2],[2,8],[0,8]],[[0,0],[0,5],[5,5],[5,0],[0,0]],[[-10,-10],[-4,-10],[-4,-4],[-10,-4]]];
 for(const ring of rings)for(let x=-12;x<=12;x+=.25)for(let z=-12;z<=12;z+=.25)assert.equal(pointInRing(x,z,ring),reference(x,z,ring));
});

test('warmup uses gameplay HDR target and original lights, deduplicates variants, then restores renderer',async()=>{
 const scene=new THREE.Scene(),mat=new THREE.MeshStandardMaterial(),geometry=new THREE.BoxGeometry(),camera=new THREE.PerspectiveCamera(60,1,.1,100);camera.position.z=5;camera.lookAt(0,0,0);
 for(let i=0;i<3;i++)scene.add(new THREE.Mesh(geometry,mat));const target={},previous={};let current=previous,compiled=0;
 const renderer={getRenderTarget:()=>current,setRenderTarget:x=>{current=x},initTexture:()=>{},extensions:{has:()=>true},info:{programs:[]},compileAsync:async(view,cam,lights)=>{assert.equal(current,target);assert.equal(lights,scene);view.traverse(o=>{if(o.material)compiled++})}};
 await warmScene(renderer,scene,camera,{renderTarget:target,yieldTask:async()=>{}});assert.equal(current,previous);assert.equal(compiled,1);
 renderer.compileAsync=async()=>{throw Error('failed shader')};await assert.rejects(warmScene(renderer,scene,camera,{renderTarget:target,yieldTask:async()=>{}}),/failed shader/);assert.equal(current,previous);
});

const {createFrameCapture}=await import('../dist/living/frame-capture.mjs');
test('snapshot jobs run only after rendering and a failed read does not break later captures',async()=>{
 const canvas={},queue=createFrameCapture(canvas);let read=false;
 const capture=queue.capture(source=>{assert.equal(source,canvas);read=true;return 'image'});
 assert.equal(read,false);queue.flush();assert.equal(await capture,'image');
 const failed=queue.capture(()=>{throw Error('failed capture')});const next=queue.capture(()=>42);const rejected=assert.rejects(failed,/failed capture/);queue.flush();await rejected;assert.equal(await next,42);
});

const {StaticVisibility}=await load('static-visibility.mjs');
test('instance selection preserves visible objects during translation and rotation',()=>{
 const scene=new THREE.Scene(),geometry=new THREE.BoxGeometry(),mesh=new THREE.InstancedMesh(geometry,new THREE.MeshBasicMaterial(),400),matrix=new THREE.Matrix4();mesh.castShadow=true;scene.add(mesh);
 for(let i=0;i<400;i++)mesh.setMatrixAt(i,matrix.makeTranslation((i%20-10)*2,0,-Math.floor(i/20)*2));
 const camera=new THREE.PerspectiveCamera(55,1,.1,35);camera.position.set(0,2,5);camera.lookAt(0,0,-10);camera.updateMatrixWorld();
 const shadow=new THREE.OrthographicCamera(-8,8,8,-8,.1,40);shadow.position.set(0,10,0);shadow.lookAt(0,0,0);shadow.updateMatrixWorld();
 const visibility=new StaticVisibility(scene,camera,{shadow:{camera:shadow}});visibility.setEnabled(true);visibility.update(.3);const version=mesh.instanceMatrix.version;
 camera.position.x+=1;camera.updateMatrixWorld();visibility.update(.03);
 const packed=new Set();for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,matrix);packed.add(matrix.elements[12]+','+matrix.elements[14])}
 const view=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 const shadowView=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(shadow.projectionMatrix,shadow.matrixWorldInverse));
 for(let i=0;i<400;i++){const x=(i%20-10)*2,z=-Math.floor(i/20)*2,sphere=new THREE.Sphere(new THREE.Vector3(x,0,z),Math.sqrt(3)/2);if(view.intersectsSphere(sphere)||shadowView.intersectsSphere(sphere))assert(packed.has(x+','+z),'A genuinely visible instance must survive the padding interval')}
 camera.lookAt(25,0,-5);camera.updateMatrixWorld();visibility.update(.001);assert.equal(visibility.lastRotation.dot(camera.quaternion)>1-1e-12,true);
});
