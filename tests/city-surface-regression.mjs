import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const T=await import('../dist/vendor/three/build/three.module.js');
const factory=vm.runInNewContext(fs.readFileSync(new URL('../dist/city-models.js',import.meta.url),'utf8')+';createCityModels');
const city=factory(T,()=>null,{value:0});
test('paint and window glass keep dielectric reflections, while bare trim is separate',()=>{const m=city.vehicleMaterials();assert(m.paint.metalness<=.1);assert.equal(m.glass.metalness,0);assert(m.paint.clearcoat>=.6);assert.equal(m.glass.transparent,false);assert.equal(m.paint.transmission,0);});
test('crowd materials distinguish cloth and skin without extra textures or lights',()=>{const {material}=city.pedestrianMaterials(),shader={uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>\n#include <beginnormal_vertex>\n#include <color_vertex>',fragmentShader:'#include <common>\n#include <roughnessmap_fragment>'};material.onBeforeCompile(shader);assert(shader.fragmentShader.includes('vPedDye'));assert.equal(material.map,null);assert.equal(material.transparent,false);});
