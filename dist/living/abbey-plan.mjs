// Metres, local east +X, south +Z. The visitor entrance is the centre of the north porch.
export const abbeyDoor={building:'game-building-521',facade:{x:-781.1,z:1311},normal:{x:.0894427191,z:-.9959919678},source:'https://www.westminster-abbey.org/visit-us'};
export const abbeyYaw=-Math.atan2(abbeyDoor.normal.x,-abbeyDoor.normal.z);
export const abbeyFrame={yaw:abbeyYaw,origin:{x:abbeyDoor.facade.x+35*Math.sin(abbeyYaw),z:abbeyDoor.facade.z+35*Math.cos(abbeyYaw),y:0},buildingId:abbeyDoor.building,source:abbeyDoor.source};
export const abbeyLayout={
 floorPlan:[[-83,-15],[-14,-15],[-14,-35],[14,-35],[14,-15],[40,-15],[40,-10],[70,-10],[70,-6],[75,-6],[75,6],[70,6],[70,10],[40,10],[40,15],[14,15],[14,35],[-14,35],[-14,44],[-2,44],[-2,41.86],[3.86,36],[12.14,36],[18,41.86],[18,50.14],[12.14,56],[3.86,56],[-2,50.14],[-2,48],[-14,48],[-14,57],[-59,57],[-59,15],[-83,15]],
 bounds:{minX:-83,maxX:75,minZ:-35,maxZ:57},
 entry:{x:0,y:1.65,z:-27.3,yaw:Math.PI},exit:{x:0,z:-33.6,radius:2.6},
 npcPosition:{x:4.4,z:-23},talkPosition:{x:3.4,y:1.65,z:-21.9},
 evidence:[
  ['north','North Transept','北耳堂',0,-27],['quire','Quire','唱诗席',-24,0],
  ['nave','Nave','中殿',-62,0],['altar','Cosmati pavement','科斯马蒂镶嵌地坪',6,0],
  ['poets','Poets’ Corner','诗人角',6,26],['lady','Henry VII Lady Chapel','亨利七世圣母礼拜堂',62,0],
  ['cloister','Great Cloister','大回廊',-38,54],['chapter','Chapter House','议事厅',5,45]
 ].map(([id,title,titleZh,x,z])=>({id:'abbey-'+id,title,titleZh,position:{x,y:1.2,z}}))
};
// Wall segments, solid furnishings and columns are shared by camera and player collision.
export function abbeyPlan(){
 const blocks=[],walls=[],columns=[];
 function solid(x,z,w,d){blocks.push({x,z,w,d});}
 function wall(x1,z1,x2,z2,h,style='wall'){
  const w=Math.abs(x2-x1),d=Math.abs(z2-z1),x=(x1+x2)/2,z=(z1+z2)/2;
  walls.push({x,z,x1,z1,x2,z2,h,style});solid(x,z,w||.48,d||.48);
 }
 for(const t of [-1,1]){
  wall(t*14,-35,t*14,-15,22);wall(t*14,15,t*14,35,22);
  wall(-14,t*35,14,t*35,34,'end');
  wall(14,15*t,40,15*t,20);
  wall(40,15*t,40,10*t,20);wall(40,10*t,70,10*t,21,'chapel');
  wall(70,10*t,70,6*t,21,'chapel');wall(70,6*t,75,6*t,21,'chapel');
  for(let x=-78;x<=-14;x+=8)columns.push([x,6*t,1.29]);
  for(let x=14;x<=38;x+=8)columns.push([x,t*6,1.28]);
  for(const z of [-32,-24,-16,-8,8,16,24,32])columns.push([6*t,z,1.36]);
  for(const x of [-29,-21])solid(x,t*4.4,7.8,2.3);
  for(let i=0;i<10;i++)solid(-41-i*3.35,3.29*t,1.02,3.6);
  solid(-34,4.24*t,1.04,4.9);
  solid(23,t*5.7,18,.48);solid(59,6.3*t,17,1.48);
 }
 wall(-83,-15,-83,15,34,'end');wall(-83,-15,-14,-15,20);
 for(const [a,b] of [[-83,-57],[-54,-19],[-16,-14]])wall(a,15,b,15,20);
 wall(75,-6,75,6,21,'chapel');
 // Sanctuary and shrine are protected. A continuous ambulatory passes on either side.
 solid(22.7,0,21.8,10.4);
 wall(-59,15,-59,57,7);wall(-59,57,-14,57,7);
 wall(-14,35,-14,44,7);wall(-14,48,-14,57,7);
 // Grass court, east passage and octagonal chapter house.
 solid(-36.5,36,34.6,30.6);
 wall(-14,44,-2,44,7);wall(-14,48,-2,48,7);
 const vertices=Array.from({length:8},(_,i)=>{const a=(i+.5)*Math.PI/4;return [8+10.82*Math.cos(a),46+10.82*Math.sin(a)]});
 for(let i=0;i<8;i++){
  const [x,z]=vertices[i],[u,v]=vertices[(i+1)%8];
  if(i===3){wall(-2,41.86,-2,44,14,'chapter');wall(-2,48,-2,50.14,14,'chapter');continue;}
  walls.push({x:(x+u)*.5,z:(z+v)*.5,x1:x,z1:z,x2:u,z2:v,h:14,style:'chapter'});
  for(let j=0;j<13;j++)solid(x+(u-x)*j/12,z+(v-z)*j/12,.76,.76);
 }
 columns.push([8,46,.97]);
 for(const s of [-1,1]){
  for(const x of [44,52,60,68])solid(x,s*9.52,.74,.74);
  for(let i=0;i<9;i++)solid(-32.5+2*i,s*3.42,.24,.58);
 }
 solid(4.4,-23,.53,.48);
 for(const [x,z,w] of columns)solid(x,z,w,w);
 return {blocks,walls,columns};
}
