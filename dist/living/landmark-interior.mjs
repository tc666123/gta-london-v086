import {installCityWindowView} from './interior-window-view.mjs?v=0910';
import * as T from 'three';
import {createEntrancePortal} from './entrance-portal.mjs?v=0896';
import {createCivilianHost} from './near-civilians.mjs?v=0910';
export function registerWestminsterHall(I){
 const W=I.W,requested=W.latLonToWorld(51.50057,-.12562),access=W.living.gps.ground.approach(requested.x,requested.z);if(!access)throw Error('No reachable Westminster Hall visitor approach');
 const room={id:3,name:'Westminster Hall',landmark:true,scene:null,door:{...access,nx:-1,nz:0,yaw:-Math.PI/2},detailState:'unloaded'};
 room.load=async()=>{const {createWestminsterHall}=await import('./westminster-hall.mjs?v=0910');const hall=await createWestminsterHall({renderer:W.renderer});Object.assign(room,hall);installCityWindowView(room,W);const host=await createCivilianHost({identity:4});host.root.position.set(room.npcPosition.x,0,room.npcPosition.z);room.scene.add(host.root);room.npc=host.root;room.host=host;const exit=new T.Group();exit.position.set(room.exit.x,0,room.exit.z);exit.rotation.y=Math.PI;room.scene.add(exit);room.exitPortal=createEntrancePortal(exit,{exit:true,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches});await W.renderer.compileAsync(room.scene,W.camera);};
 I.rooms.push(room);I.makeDoor(room);I.wayfinding.add(room);W.living.gps.roomGroup.append(new Option(room.name,String(room.id)));W.living.gps.refreshInteriors();return room;
}
export function registerStPauls(I){
 const W=I.W,requested=W.latLonToWorld(51.51385,-.10004),access=W.living.gps.ground.approach(requested.x,requested.z);if(!access)return null;
 const room={id:4,name:"St Paul's Cathedral",landmark:true,scene:null,door:{...access,nx:-1,nz:0,yaw:-Math.PI/2},detailState:'unloaded'};
 room.load=async()=>{const {createStPaulsInterior}=await import('./st-pauls.mjs?v=0910');Object.assign(room,await createStPaulsInterior({renderer:W.renderer,quality:matchMedia('(pointer: coarse)').matches?'mobile':'desktop'}));const host=await createCivilianHost({identity:5});host.root.position.set(room.npcPosition.x,0,room.npcPosition.z);room.scene.add(host.root);room.npc=host.root;room.host=host;const exit=new T.Group();exit.position.set(room.exit.x,0,room.exit.z);exit.rotation.y=Math.PI;room.scene.add(exit);room.exitPortal=createEntrancePortal(exit,{exit:true,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches});await W.renderer.compileAsync(room.scene,W.camera);};
 I.rooms.push(room);I.makeDoor(room);I.wayfinding.add(room);W.living.gps.roomGroup.append(new Option(room.name,String(room.id)));W.living.gps.refreshInteriors();return room;
}
