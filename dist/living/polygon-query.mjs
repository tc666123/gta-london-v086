// Intake GIS rings are immutable; only reject points certainly outside a ring.
const boundsCache=new WeakMap();
export function pointInRing(x,z,ring){
 let bounds=boundsCache.get(ring);
 if(!bounds){bounds=[Infinity,Infinity,-Infinity,-Infinity];for(const p of ring){bounds[0]=Math.min(bounds[0],p[0]);bounds[1]=Math.min(bounds[1],p[1]);bounds[2]=Math.max(bounds[2],p[0]);bounds[3]=Math.max(bounds[3],p[1]);}boundsCache.set(ring,bounds);}
 if(x<bounds[0]||x>bounds[2]||z<bounds[1]||z>bounds[3])return false;
 let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [xi,zi]=ring[i],[xj,zj]=ring[j];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))inside=!inside;
 }return inside;
}
