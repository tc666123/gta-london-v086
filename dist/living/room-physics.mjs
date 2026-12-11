export function roomMove(pos,dx,dz,blocks,r=.28,bounds={minX:-4.7,maxX:4.7,minZ:-5.7,maxZ:5.7}){
 const blocked=(x,z)=>x<bounds.minX+r||x>bounds.maxX-r||z<bounds.minZ+r||z>bounds.maxZ-r||blocks.some(b=>x>b.x-b.w/2-r&&x<b.x+b.w/2+r&&z>b.z-b.d/2-r&&z<b.z+b.d/2+r);
 let x=pos.x+dx,z=pos.z;if(blocked(x,z))x=pos.x;z+=dz;if(blocked(x,z))z=pos.z;return {x,z};
}
