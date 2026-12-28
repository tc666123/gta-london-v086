import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const root=new URL('../dist/',import.meta.url),read=p=>fs.readFileSync(new URL(p,root),'utf8');

test('cathedral relief finishes ship locally, without original photographs',()=>{
 const code=read('living/sacred-fabric.mjs');
 const names=[...code.matchAll(/surface\('([\w-]+)'/g)].map(m=>m[1]);
 assert.equal(new Set(names).size,11);
 for(const name of names){
  const b=fs.readFileSync(new URL('assets/landmarks/stpauls/'+name+'.webp',root));
  assert.equal(b.toString('ascii',8,12),'WEBP');
  assert.ok(!b.includes('Exif\0\0'));
 }
 assert.ok(!read('living/st-pauls.mjs').includes('innerDome.attributes.uv.setY'));
});
test('free camera keeps the river clock, true pause holds it',()=>{
 const game=read('index.html');
 const tick=game.match(/if\(!living\?\.paused\)riverClock.value\+=realDt;/)[0];
 const advance=Function('living','riverClock','realDt',tick);
 const clock={value:0};advance({photo:true,photoActor:false},clock,.04);
 assert.equal(clock.value,.04);advance({paused:true},clock,.08);assert.equal(clock.value,.04);
 assert.ok(game.includes('installRiverFlow(waterMat,riverClock,riverFlowBytes)'));
});
test('principal and street portraits keep separate shader programs',async()=>{
 const text=read('living/portrait-face.mjs').replace("from 'three'", "from '"+new URL('vendor/three/build/three.module.js',root).href+"'");
 const {portraitFace}=await import('data:text/javascript;base64,'+Buffer.from(text).toString('base64'));
 const keys=new Set();
 for(const role of ['street','sam','ed','nora','mara']){
  const m={},s={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <map_fragment>'};
  portraitFace({userData:{}},['sam','ed'].includes(role)?'sam':'maya',role)(m,'person body.body');
  m.onBeforeCompile(s);keys.add(m.customProgramCacheKey());
  assert.equal(s.fragmentShader.includes('browHeight'),role!=='street');
  assert.ok(s.uniforms.performancePose);
 }
 assert.equal(keys.size,5);
});
