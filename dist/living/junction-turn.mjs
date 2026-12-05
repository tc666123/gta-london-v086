const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
export function junctionTurn(start,end,control,blocked=()=>false){
 const p1={x:start.x+Math.sin(start.yaw)*control,z:start.z+Math.cos(start.yaw)*control},p2={x:end.x-Math.sin(end.yaw)*control,z:end.z-Math.cos(end.yaw)*control};
 const points=[],distances=[0];let length=0,curvature=0;
 for(let i=0;i<=40;i++){
  const t=i/40,u=1-t,x=u**3*start.x+3*u*u*t*p1.x+3*u*t*t*p2.x+t**3*end.x,z=u**3*start.z+3*u*u*t*p1.z+3*u*t*t*p2.z+t**3*end.z;
  const dx=3*u*u*(p1.x-start.x)+6*u*t*(p2.x-p1.x)+3*t*t*(end.x-p2.x),dz=3*u*u*(p1.z-start.z)+6*u*t*(p2.z-p1.z)+3*t*t*(end.z-p2.z),pose={x,z,yaw:Math.atan2(dx,dz)};
  if(blocked(pose))return null;
  if(i){const previous=points[i-1],step=Math.hypot(x-previous.x,z-previous.z);length+=step;curvature=Math.max(curvature,Math.abs(delta(previous.yaw,pose.yaw))/Math.max(.01,step));distances.push(length)}points.push(pose);
 }
 if(length<.01)return null;return {points,distances,length,curvature};
}
export function sampleJunctionTurn(path,distance,out={}){
 distance=Math.max(0,Math.min(path.length,distance));let i=1;while(i<path.distances.length-1&&path.distances[i]<distance)i++;
 const a=path.points[i-1],b=path.points[i],t=(distance-path.distances[i-1])/Math.max(.0001,path.distances[i]-path.distances[i-1]);out.x=a.x+(b.x-a.x)*t;out.z=a.z+(b.z-a.z)*t;out.yaw=a.yaw+delta(a.yaw,b.yaw)*t;return out;
}
