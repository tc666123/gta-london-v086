export function sweptContact(a,b,p,r){const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(p.x-a.x-dx*t,p.z-a.z-dz*t)<r}
const SEVERITY={accident:0,theft:10,assault:20,robbery:30,shooting:45,'vehicle-impact':35,'fatal-impact':60};
export class CrimeSystem{
 constructor(){this.stars=0;this.score=0;this.time=0;this.recent=new Map();this.events=[]}
 update(dt){this.time+=dt;for(const[k,t]of this.recent)if(this.time-t>10)this.recent.delete(k)}
 report(type,id='world'){
  const points=SEVERITY[type]||0;if(!points)return this.stars;const key=type+':'+id;
  if(this.recent.has(key)&&this.time-this.recent.get(key)<2)return this.stars;
  this.recent.set(key,this.time);this.score+=points;this.stars=[10,25,50,90,160].filter(x=>this.score>=x).length;
  this.events.push({type,id,stars:this.stars,time:this.time});if(this.events.length>200)this.events.shift();return this.stars;
 }
 clear(){this.score=0;this.stars=0;this.recent.clear()}
}
