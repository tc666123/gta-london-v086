// A clear point can still be in a sealed court. Keep sequential ground tasks
// connected by a verified walkable segment; never punch holes in architecture.
export function connectedStaging(points,{clear,segment,minSeparation=12,maxAdjust=38}={}){
 const output=[];for(const input of points){const q=[...input],previous=output.at(-1);if(!previous){output.push(q);continue;}const valid=p=>clear(p[0],p[2])&&Math.hypot(p[0]-previous[0],p[2]-previous[2])>=minSeparation&&segment([previous[0],previous[2]],[p[0],p[2]]);let chosen=valid(q)?q:null;for(let radius=2;radius<=maxAdjust&&!chosen;radius+=2)for(let i=0;i<24;i++){const angle=i*Math.PI/12,p=[q[0]+Math.cos(angle)*radius,q[1],q[2]+Math.sin(angle)*radius];if(valid(p)){chosen=p;break;}}output.push(chosen||q);}return output;
}
