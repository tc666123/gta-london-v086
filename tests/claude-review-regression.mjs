import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {MeleeContactQueue} from '../dist/living/melee-contact.mjs';
const three=new URL('../dist/vendor/three/build/three.module.js',import.meta.url).href,T=await import(three);
const src=fs.readFileSync(new URL('../dist/living/vfx-pro.mjs',import.meta.url),'utf8').replace("from 'three'",`from '${three}'`);
const resolved=src.replaceAll('import.meta.url',JSON.stringify(new URL('../dist/living/vfx-pro.mjs',import.meta.url).href));
const load=(suffix='')=>import('data:text/javascript;base64,'+Buffer.from(resolved+'\n//'+suffix).toString('base64'));
test('streaks have transparent borders and retain a luminous centre',async()=>{
 const m=await load(),sparks=new m.SparkStreaks(new T.Scene(),()=>0),{data,width:w,height:h}=sparks.mesh.material.map.image;
 for(let x=0;x<w;x++)for(const y of [0,h-1])assert.equal(data[(y*w+x)*4+3],0);
 for(let y=0;y<h;y++)for(const x of [0,w-1])assert.equal(data[(y*w+x)*4+3],0);
 assert(Math.max(...data.filter((_,i)=>i%4===3))>160);
});
test('prebaked textures preserve every procedural pixel and load only once',async()=>{
 const m=await load('baked'),original=await load('procedural'),bytes=fs.readFileSync(new URL('../dist/assets/vfx/film-surfaces.rgba',import.meta.url));let calls=0;
 const fetcher=async()=>{calls++;return new Response(bytes)};
 assert.equal(await m.prewarmVfxTextures({fetcher}),true);assert.equal(await m.prewarmVfxTextures({fetcher}),true);assert.equal(calls,1);
 for(let i=0;i<3;i++)for(const key of ['fireTexture','smokeTexture'])assert.deepEqual(m[key](i).image.data,original[key](i).image.data);
 assert.deepEqual(m.flareTexture().image.data,original.flareTexture().image.data);
});
test('corrupt bundles fall back without poisoning cached texture generation',async()=>{
 const m=await load('corrupt');assert.equal(await m.prewarmVfxTextures({fetcher:async()=>new Response(new Uint8Array(9))}),false);
 assert.equal(m.fireTexture().image.data.length,128*128*4);
});
test('melee cannot hit in windup, hits once in the cut and survives a dropped frame',()=>{
 const q=new MeleeContactQueue(),strike={age:0},action={attack:{id:'knife'},kind:'shoot',charge:0};q.start(action,strike,'knife');
 assert.equal(q.take(strike,'knife',true),null);strike.age=.15;assert.equal(q.take(strike,'knife',true),null);
 strike.age=.32;assert.equal(q.take(strike,'knife',true).attack,action.attack);assert.equal(q.take(strike,'knife',true),null);
});
test('switching gear, replacing the strike or losing control cancels delayed damage',()=>{
 for(const mode of ['gear','strike','control']){const q=new MeleeContactQueue(),s={age:.3};q.start({attack:{id:'dagger'}},s,'dagger');
 assert.equal(q.take(mode==='strike'?{age:.3}:s,mode==='gear'?'smg':'dagger',mode!=='control'),null);assert.equal(q.pending,null);}
});
