import test from 'node:test';import assert from 'node:assert/strict';
import {towerLevel,liveClockLayers} from '../dist/living/landmark-asset-state.mjs';
test('tower streams by camera distance and mobile never requests the high-detail model',()=>{assert.equal(towerLevel(700),null);assert.equal(towerLevel(500),'far');assert.equal(towerLevel(200),'mid');assert.equal(towerLevel(80),'near');assert.equal(towerLevel(10,true),'mid');assert.equal(towerLevel(NaN),null);});
test('replacing tower masonry retains the four existing animated clock layers',()=>{const clock=()=>({isGroup:true,children:[{isMesh:true,geometry:{type:'CircleGeometry'}}]}),layers=Array.from({length:4},clock),root={children:[{isMesh:true},...layers,{isGroup:true,children:[]}]};assert.deepEqual(liveClockLayers(root),layers);});
