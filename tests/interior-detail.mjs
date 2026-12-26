import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';
const dist=new URL('../dist/',import.meta.url),read=f=>fs.readFileSync(new URL(f,dist),'utf8');
test('downloaded CC0 cafe models have all referenced geometry and PBR images on disk',()=>{
 const provenance=JSON.parse(read('assets/interiors/cafe/provenance.json'));assert.equal(provenance.length,5);
 for(const record of provenance){assert.equal(record.license,'CC0');if(!['croissant','potted_plant_01','CoffeeCart_01'].includes(record.asset))continue;
  const file=`assets/interiors/cafe/${record.asset}/${record.asset}.gltf`,g=JSON.parse(read(file));assert(g.meshes.length>0);
  for(const item of [...g.buffers,...g.images])if(item.uri&&!item.uri.startsWith('data:'))assert(fs.statSync(new URL(path.posix.join(path.posix.dirname(file),decodeURIComponent(item.uri)),dist)).size>0,item.uri);
 }
});
test('all updated presentation entry modules invalidate the previous cached import chain',()=>{
 const index=read('index.html');for(const [file,version] of Object.entries({'cinematic-loading.mjs':'0899','title-menu.mjs':'0950a','mobile-controls.mjs':'0930','living.mjs':'0953','city-light.mjs':'0953','players.js':'0953','river-flow.mjs':'0953','hunyuan-palace.mjs':'0953','hunyuan-landmark.mjs':'0953','interiors.mjs':'0954','coachwork.mjs':'0952','river-craft.mjs':'0950','street-glass.mjs':'0950','location-banner.mjs':'0940','archangel.mjs':'0940'}))assert(index.includes(`${file}?v=${version}`),file);
 assert(read('living/living.mjs').includes('experience-ui.mjs?v=0953'));
 assert(read('js/players.js').includes('flight.mjs?v=0953'));
 assert(read('living/river-flow.mjs').includes('city-light.mjs?v=0953'));
 const urls=['cinematic-loading','title-menu','mobile-controls','experience-ui'].map(id=>read(`living/${id}.mjs`).match(/from ['"]([^'"]*sacred-experience.mjs[^'"]*)/)[1]);assert.equal(new Set(urls).size,1);
});
