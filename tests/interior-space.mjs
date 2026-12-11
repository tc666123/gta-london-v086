import test from 'node:test';
import assert from 'node:assert/strict';
import {roomMove} from '../dist/living/room-physics.mjs';
test('large landmark floor permits a normal step beyond legacy shop bounds',()=>{
 const p={x:0,z:67},bounds={minX:-35.7,maxX:35.7,minZ:-71,maxZ:71};
 assert.deepEqual(roomMove(p,0,-.14,[],.28,bounds),{x:0,z:66.86});
 assert.deepEqual(roomMove({x:0,z:31.5},0,-.14,[],.28,{minX:-9.55,maxX:9.55,minZ:-35.7,maxZ:35.7}),{x:0,z:31.36});
});
test('landmark boundaries and furniture still block movement while allowing sliding',()=>{
 const bounds={minX:-10,maxX:10,minZ:-36,maxZ:36};
 assert.equal(roomMove({x:9.7,z:0},.2,0,[],.28,bounds).x,9.7);
 const moved=roomMove({x:0,z:1.5},.2,-.3,[{x:0,z:0,w:2,d:2}],.28,bounds);
 assert.equal(moved.z,1.5);assert.equal(moved.x,.2);
});
test('existing shop collision defaults remain unchanged',()=>{
 assert.deepEqual(roomMove({x:4.4,z:0},.1,0,[]),{x:4.4,z:0});
 assert.deepEqual(roomMove({x:0,z:4.5},0,-.14,[]),{x:0,z:4.36});
});
