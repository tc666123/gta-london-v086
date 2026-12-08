import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const three=new URL('../dist/vendor/three/build/three.module.js',import.meta.url).href,T=await import(three);
const source=fs.readFileSync(new URL('../dist/living/cape-wind.mjs',import.meta.url),'utf8').replace("from 'three'",`from '${three}'`);
const {createCapeState,stepCapeWind,capeOffset}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const simulate=(options)=>{const s=createCapeState();for(let i=0;i<180;i++)stepCapeWind(s,1/60,options);return s;};
test('weather wind in metres per second distinguishes light wind from a storm',()=>{const light=simulate({flight:true,speed:0,altitude:80,wind:2}),storm=simulate({flight:true,speed:0,altitude:80,wind:16});assert(Math.abs(storm.z)>Math.abs(light.z)*2);});
test('mid-length cloth visibly responds while the waist and unweighted armour stay pinned',()=>{const s=simulate({flight:true,speed:30,wind:8,altitude:100}),middle=capeOffset(.22,.65,-.06,1,s);assert(Math.hypot(middle.x,middle.y,middle.z)>.07);for(const p of [capeOffset(.22,1.02,-.06,1,s),capeOffset(.22,.65,-.06,0,s)])assert.equal(Math.hypot(p.x,p.y,p.z),0);});
test('hover downwash keeps airborne cloth alive without wind or forward motion',()=>{const s=simulate({flight:'hover',speed:0,wind:0});assert(s.ripple>0);});
