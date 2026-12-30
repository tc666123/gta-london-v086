import {abbeyDoor,abbeyFrame} from './abbey-plan.mjs?v=0958';
import {galleryAxis,threshold} from './civic-plan.mjs?v=0954';
import {LANDMARK_ENTRIES,facadeEntrance,venueWorldFrame} from './landmark-entry.mjs?v=0954';
import {installCityWindowView} from './interior-window-view.mjs?v=0954';
import * as T from 'three';
import {createEntrancePortal} from './entrance-portal.mjs?v=0934';
import {createCivilianHost} from './near-civilians.mjs?v=0950';
export function registerWestminsterHall(I){
 const W=I.W,spec=LANDMARK_ENTRIES.westminster,access=facadeEntrance(spec,{clear:(x,z)=>!W.isBuilding(x,z)&&!W.collideCircle(x,z,.4).hit});
 const room={id:3,name:'Westminster Hall',landmark:true,scene:null,door:access,worldFrame:venueWorldFrame(spec),detailState:'unloaded'};
 room.load=async()=>{const {createWestminsterHall}=await import('./westminster-hall.mjs?v=0930');const hall=await createWestminsterHall({renderer:W.renderer,quality:matchMedia('(pointer: coarse)').matches?'mobile':'desktop'});Object.assign(room,hall);await installCityWindowView(room,W);const host=await createCivilianHost({identity:4,role:'sam'});host.root.position.set(room.npcPosition.x,0,room.npcPosition.z);room.scene.add(host.root);room.npc=host.root;room.host=host;const exit=new T.Group();exit.position.set(room.exit.x,0,room.exit.z);exit.rotation.y=Math.PI;room.scene.add(exit);room.exitPortal=createEntrancePortal(exit,{exit:true,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches});};
 I.rooms.push(room);I.makeDoor(room);I.wayfinding.add(room);W.living.gps.roomGroup.append(new Option(room.name,String(room.id)));W.living.gps.refreshInteriors();return room;
}
export function registerStPauls(I){
 const W=I.W,spec=LANDMARK_ENTRIES.stpauls,access=facadeEntrance(spec,{clear:(x,z)=>!W.isBuilding(x,z)&&!W.collideCircle(x,z,.4).hit});
 const room={id:4,name:"St Paul's Cathedral",landmark:true,scene:null,door:access,worldFrame:venueWorldFrame(spec),detailState:'unloaded'};
 room.load=async()=>{const {createStPaulsInterior}=await import('./st-pauls.mjs?v=0959');Object.assign(room,await createStPaulsInterior({renderer:W.renderer,quality:matchMedia('(pointer: coarse)').matches?'mobile':'desktop'}));const host=await createCivilianHost({identity:5,role:'guide'});host.root.position.set(room.npcPosition.x,0,room.npcPosition.z);room.scene.add(host.root);room.npc=host.root;room.host=host;const exit=new T.Group();exit.position.set(room.exit.x,0,room.exit.z);exit.rotation.y=Math.PI;room.scene.add(exit);room.exitPortal=createEntrancePortal(exit,{exit:true,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches});};
 I.rooms.push(room);I.makeDoor(room);I.wayfinding.add(room);W.living.gps.roomGroup.append(new Option(room.name,String(room.id)));W.living.gps.refreshInteriors();return room;
}

export function registerCollection(I){
 const W=I.W,south=W.scene.getObjectByName('Somerset House · south courtyard pavilion');
 for(const [id,name,spec] of [
  [5,'National Gallery',{...threshold(galleryAxis,7.54),building:'game-building-3889',localNorthDoorZ:12,source:'https://www.nationalgallery.org.uk/visiting/floorplans/level-2/portico-entrance'}],
  [6,"Seamen’s Hall",{...threshold({...south.position,yaw:south.rotation.y},.58),building:'game-building-3605',localNorthDoorZ:12,source:'https://www.somersethouse.org.uk/visit-us/general-information'}]
 ]){
  const door=facadeEntrance(spec,{clear:(x,z)=>!W.isBuilding(x,z)&&!W.collideCircle(x,z,.4).hit&&!W.isWater(x,z)});
  const room={id,name,landmark:true,scene:null,door,worldFrame:venueWorldFrame(spec),detailState:'unloaded'};
  room.load=async()=>{
   const {roomStudy}=await import('./venue-rooms.mjs?v=0959');
   const [study,host]=await Promise.all([roomStudy(W,id===5,I.bridge.pbr),createCivilianHost({identity:id+1,role:'guide'})]);
   Object.assign(room,study);if(id===6)await installCityWindowView(room,W);room.host=host;room.npc=host.root;
   host.root.position.set(0,0,-3.9);room.scene.add(host.root);
   const exit=new T.Group();exit.position.set(0,0,room.exit.z);exit.rotation.y=Math.PI;room.scene.add(exit);
   room.exitPortal=createEntrancePortal(exit,{exit:true,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches});
  };
  I.rooms.push(room);I.makeDoor(room);I.wayfinding.add(room);W.living.gps.roomGroup.append(new Option(name,String(id)));
 }
 const door=facadeEntrance(abbeyDoor,{clear:(x,z)=>!W.isBuilding(x,z)&&!W.collideCircle(x,z,.4).hit&&!W.isWater(x,z)});
 const room={id:7,name:'Westminster Abbey',landmark:true,scene:null,door,worldFrame:abbeyFrame,detailState:'unloaded'};
 room.load=async()=>{
  const [{createAbbey},host]=await Promise.all([import('./abbey.mjs?v=0958'),createCivilianHost({identity:7,role:'guide'})]);
  Object.assign(room,createAbbey());room.host=host;room.npc=host.root;
  host.root.position.set(room.npcPosition.x,0,room.npcPosition.z);room.scene.add(host.root);
  const exit=new T.Group();exit.position.set(0,0,room.exit.z);room.scene.add(exit);
  room.exitPortal=createEntrancePortal(exit,{exit:true,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches});
 };
 I.rooms.push(room);I.makeDoor(room);I.wayfinding.add(room);W.living.gps.roomGroup.append(new Option(room.name,String(room.id)));
 // The outer steps already belong to the model. Never add a second door to the forecourt.
 const yaw=.611,nx=Math.sin(yaw),nz=Math.cos(yaw);
 const axis=z=>({x:-711-.56*nz+z*nx,z:-817+.56*nx+z*nz});
 const site={normal:{x:nx,z:nz},facade:axis(3.84),localNorthDoorZ:87,building:'British Museum · Great Russell Street',source:'https://www.britishmuseum.org/visit'};
 const clear=(x,z)=>!W.isBuilding(x,z)&&!W.collideCircle(x,z,.4).hit&&!W.isWater(x,z);
 const access=[4.45,5.35,6.15,7.45,8.85].map(axis).find(p=>clear(p.x,p.z));
 if(access){
  const museum={id:8,name:'British Museum',landmark:true,scene:null,door:{...access,nx,nz,yaw,buildingId:site.building},worldFrame:venueWorldFrame(site),detailState:'unloaded'};
  museum.load=async()=>{
   const [{greatCourt},host]=await Promise.all([import('./great-court.mjs?v=0959a'),createCivilianHost({identity:6,role:'guide'})]);
   Object.assign(museum,greatCourt());museum.host=host;museum.npc=host.root;
   host.root.position.set(0,0,32);museum.scene.add(host.root);
   const exit=new T.Group();exit.position.set(0,0,museum.exit.z);exit.rotation.y=Math.PI;museum.scene.add(exit);
   museum.exitPortal=createEntrancePortal(exit,{exit:true,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches});
  };
  I.rooms.push(museum);I.wayfinding.add(museum);W.living.gps.roomGroup.append(new Option(museum.name,'8'));
 }else console.warn('Museum stair axis obstructed');
 W.living.gps.refreshInteriors();
}
