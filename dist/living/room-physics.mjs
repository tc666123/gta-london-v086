export function roomMove(pos,dx,dz,blocks,r=.28){
 const blocked=(x,z)=>Math.abs(x)>4.7-r||Math.abs(z)>5.7-r||blocks.some(b=>x>b.x-b.w/2-r&&x<b.x+b.w/2+r&&z>b.z-b.d/2-r&&z<b.z+b.d/2+r);
 let x=pos.x+dx,z=pos.z;if(blocked(x,z))x=pos.x;z+=dz;if(blocked(x,z))z=pos.z;return {x,z};
}
