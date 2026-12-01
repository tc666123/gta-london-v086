// Ray against a standing character represented by overlapping hit spheres.
// Direction is normalized in 3D; camera pitch is therefore meaningful.
export function characterHit(origin,dir,p,range){
 let closest=range+1;
 for(const [h,r] of [[.38,.36],[.92,.43],[1.35,.36],[1.68,.24]]){
  const x=origin.x-p.x,y=origin.y-(p.y||0)-h,z=origin.z-p.z;
  const b=x*dir.x+y*dir.y+z*dir.z,c=x*x+y*y+z*z-r*r,d=b*b-c;
  if(d<0)continue;const t=-b-Math.sqrt(d);if(t>=0&&t<closest)closest=t;
 }
 return closest<=range?closest:null;
}
