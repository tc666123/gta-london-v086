import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {entryInfo,interiorDestination} from '../dist/living/entrance-catalog.mjs';
const three=new URL('../dist/vendor/three/build/three.module.js',import.meta.url).href,T=await import(three);
const src=fs.readFileSync(new URL('../dist/living/entrance-portal.mjs',import.meta.url),'utf8').replace("from 'three'",`from '${three}'`),{createEntrancePortal}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
test('interior routes target the actual entrance and reject unbuilt/invalid locations',()=>{
 const room={id:0,name:'Ember Café',door:{x:-70.35,z:-24.8}};const g=interiorDestination(room,'en');assert.equal(g.x,room.door.x);assert.equal(g.z,room.door.z);assert.equal(g.destinationType,'interior');assert.equal(g.interactionRadius,3.2);assert.equal(g.label,'Ember Café');assert.equal(interiorDestination(null),null);assert.equal(interiorDestination({door:{x:NaN,z:0}}),null);
 for(let id=0;id<3;id++){const info=entryInfo({id,name:'x'});assert(info.enterable);assert(info.description.length>3)}
});
test('doorway portals contain finite geometry and reuse it without extra lights or per-frame scene growth',()=>{
 const scene=new T.Scene(),a=createEntrancePortal(scene),b=createEntrancePortal(scene,{exit:true});assert.equal(a.root.children[0].geometry,b.root.children[0].geometry);
 let vertices=0;scene.traverse(o=>{assert(!o.isLight);if(o.geometry){const p=o.geometry.attributes.position;assert([...p.array].every(Number.isFinite));vertices+=p.count}});assert(vertices>1000&&vertices<8000);const objects=[];scene.traverse(o=>objects.push(o));for(let i=0;i<300;i++){a.update(1/60,{near:true});b.update(1/60,{visible:false});}let count=0;scene.traverse(()=>count++);assert.equal(count,objects.length);assert.equal(b.root.visible,false);
});
test('reduced motion freezes the glow and locator height',()=>{const portal=createEntrancePortal(new T.Scene(),{reducedMotion:true}),diamond=portal.root.children.at(-1);portal.update(.1);const y=diamond.position.y;for(let i=0;i<30;i++)portal.update(.1);assert.equal(diamond.position.y,y);assert.equal(portal.root.children[2].material.uniforms.time.value,0);});
