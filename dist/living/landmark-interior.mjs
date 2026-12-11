import {LANDMARK_ENTRIES,facadeEntrance,venueWorldFrame} from './landmark-entry.mjs?v=0930';
import {installCityWindowView} from './interior-window-view.mjs?v=0930';
import * as T from 'three';
import {createEntrancePortal} from './entrance-portal.mjs?v=0896';
import {createCivilianHost} from './near-civilians.mjs?v=0910';
export function registerWestminsterHall(I){
 const W=I.W,spec=LANDMARK_ENTRIES.westminster,access=facadeEntrance(spec,{clear:(x,z)=>!W.isBuilding(x,z)&&!W.collideCircle(x,z,.4).hit});
 const room={id:3,name:'Westminster Hall',landmark:true,scene:null,door:access,worldFrame:venueWorldFrame(spec),detailState:'unloaded'};
 room.load=async()=>{const {createWestminsterHall}=await import('./westminster-hall.mjs?v=0930');const hall=await createWestminsterHall({renderer:W.renderer,quality:matchMedia('(pointer: coarse)').matches?'mobile':'desktop'});Object.assign(room,hall);installCityWindowView(room,W);const host=await createCivilianHost({identity:4});host.root.position.set(room.npcPosition.x,0,room.npcPosition.z);room.scene.add(host.root);room.npc=host.root;room.host=host;const exit=new T.Group();exit.position.set(room.exit.x,0,room.exit.z);exit.rotation.y=Math.PI;room.scene.add(exit);room.exitPortal=createEntrancePortal(exit,{exit:true,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches});await W.renderer.compileAsync(room.scene,W.camera);};
 I.rooms.push(room);I.makeDoor(room);I.wayfinding.add(room);W.living.gps.roomGroup.append(new Option(room.name,String(room.id)));W.living.gps.refreshInteriors();return room;
}
export function registerStPauls(I){
 const W=I.W,spec=LANDMARK_ENTRIES.stpauls,access=facadeEntrance(spec,{clear:(x,z)=>!W.isBuilding(x,z)&&!W.collideCircle(x,z,.4).hit});
 const room={id:4,name:"St Paul's Cathedral",landmark:true,scene:null,door:access,worldFrame:venueWorldFrame(spec),detailState:'unloaded'};
 room.load=async()=>{const {createStPaulsInterior}=await import('./st-pauls.mjs?v=0910');Object.assign(room,await createStPaulsInterior({renderer:W.renderer,quality:matchMedia('(pointer: coarse)').matches?'mobile':'desktop'}));const host=await createCivilianHost({identity:5});host.root.position.set(room.npcPosition.x,0,room.npcPosition.z);room.scene.add(host.root);room.npc=host.root;room.host=host;const exit=new T.Group();exit.position.set(room.exit.x,0,room.exit.z);exit.rotation.y=Math.PI;room.scene.add(exit);room.exitPortal=createEntrancePortal(exit,{exit:true,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches});await W.renderer.compileAsync(room.scene,W.camera);};
 I.rooms.push(room);I.makeDoor(room);I.wayfinding.add(room);W.living.gps.roomGroup.append(new Option(room.name,String(room.id)));W.living.gps.refreshInteriors();return room;
}
