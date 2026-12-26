// Local metres in the retained map projection. The two scalloped basins have
// raised rims and their own shallow water, never the Thames bed or a quay.
export const pools=[[-858.95,389.35],[-810.15,376.45]];
export const inBasin=ring=>pools.some(([x,z])=>ring.length&&ring.every(([u,v])=>Math.hypot(x-u,z-v)<15));
export function courtStreet(r){
 const treasury=r.type==='service'&&r.pts.every(([x,z])=>Math.abs(x+819)<5&&z>1047&&z<1136);
 return treasury||r.kind==='ped'&&r.pts.every(([x,z])=>x>-916&&x<-770&&z>311&&z<445);
}
export function civicPlan(buildings){
 // Only replace small overlapping map extrusions. Keep the complete Wilkins shell.
 for(const id of [2798,2799,2800,2801,2861,2890,2922,2923,3882,3883,3884,3885,3886,3887]){
  const b=buildings[id], [x,z]=b.ring[0];
  if(x>-912&&x<-796&&z>292&&z<436)b.geometrySuppressed=true;
 }
 buildings[3889].gallery=true;
 buildings[4268].drum=true;
}
export const civicRoofs=[
 [-826.45,416.4,2.1,51.6],[-852.9,315,6.3,29],[-851.4,321.6,11,19]
];
export const galleryAxis={x:-852.6,z:317.2,yaw:.262};
export function threshold(axis,d){
 const nx=Math.sin(axis.yaw),nz=Math.cos(axis.yaw);
 return {facade:{x:axis.x+d*nx,z:axis.z+d*nz},normal:{x:nx,z:nz}};
}
export function festival(date){
 const m=Number(date?.slice?.(5,7)),d=Number(date?.slice?.(8,10));
 return m===11||m===12||m===1&&d<=6;
}
