import {MinHeap} from '../game/route.js';

// Keep collision queries on the simulation's exact map. Yield between search slices.
export class FootRoutes {
 constructor(clear, street,refresh=()=>{}) { this.clear=clear; this.street=street;this.refresh=refresh; this.cache=new Map(); }
 approach(x,z) {
   if(this.clear(x,z)) return {x,z};
   for(let r=1;r<=52;r+=1.5) {
     const n=Math.ceil(r*2);
     for(let i=0;i<n;i++){const a=i*2*Math.PI/n,px=x+r*Math.cos(a),pz=z+r*Math.sin(a);if(this.clear(px,pz))return {x:px,z:pz};}
   }
   return null;
 }
 segment(a,b) {
   const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.65));
   for(let i=1;i<=n;i++)if(!this.clear(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n))return false;
   return true;
 }
 async route(start,goal,cancel=()=>false) {
   // Vehicles can move between trips. Never carry their blocked edge results
   // into a later plan after a car has parked or been driven away.
   const cache=new Map();this.cache=cache;
   this.refresh();
   const from=[start.x,start.z],to=[goal.x,goal.z],distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
   if(this.segment(from,to))return [from,to];
   // The broad search is bounded, and every proposed crossing still goes
   // through the same 65 cm collision sampler. Narrow lanes use the fine grid.
   const total=distance(from,to);
   const pause=()=>globalThis.scheduler?.yield?.()??new Promise(r=>setTimeout(r,0));
   for(const step of total>160?[10,4,2]:[4,2]){
     const streetCost=new Map(),blocked=new Set();
     const open=new MinHeap(),best=new Map();
     const id=(i,j)=>(i+2048)*4096+j+2048;
     const startI=Math.round(from[0]/step),startJ=Math.round(from[1]/step);
     function visit(i,j,g,prev){
       const k=id(i,j);if((best.get(k)??Infinity)<=g)return;
       const p=[i*step,j*step];best.set(k,g);open.push(g+distance(p,to)*1.13,{i,j,k,g,p,prev});
     }
     for(let i=startI-1;i<=startI+1;i++)for(let j=startJ-1;j<=startJ+1;j++){
       const p=[i*step,j*step];if(this.segment(from,p))visit(i,j,distance(from,p),null);
     }
     let count=0,deadline=performance.now()+5;
     while(open.size&&count++<(step===10?3200:180000)){
       if(cancel())return null;
       if(performance.now()>deadline){await pause();deadline=performance.now()+5;}
       const node=open.pop();if(node.g!==best.get(node.k))continue;
       if(distance(node.p,to)<step*2.5&&this.segment(node.p,to)){
         const points=[to];for(let n=node;n;n=n.prev)points.push(n.p);points.push(from);points.reverse();
         const reduced=[points[0]];let a=0;
         while(a<points.length-1){
           if(cancel())return null;
           if(performance.now()>deadline){await pause();deadline=performance.now()+5;}
           let b=Math.min(points.length-1,a+12);
           while(b>a+1&&!this.segment(points[a],points[b]))b--;
           reduced.push(points[b]);a=b;
         }
         return reduced;
       }
       for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
         const i=node.i+di,j=node.j+dj,k=id(i,j),p=[i*step,j*step];
         const travel=step*(di&&dj?Math.SQRT2:1);
         if(blocked.has(k)||(best.get(k)??Infinity)<=node.g+travel)continue;
         let cost=streetCost.get(k);
         if(cost===undefined){
           if(!this.clear(...p)){blocked.add(k);continue;}
           cost=this.street(...p)?1:1.065;streetCost.set(k,cost);
         }
         const g=node.g+travel*cost;
         if((best.get(k)??Infinity)<=g)continue;
         // An undirected edge has one walkability result for every trip.
         const edge=step+'/'+Math.min(k,node.k)+'/'+Math.max(k,node.k);
         let ok=cache.get(edge);if(ok===undefined){ok=this.segment(node.p,p);if(cache.size>450000)cache.clear();cache.set(edge,ok);}
         if(ok)visit(i,j,g,node);
       }
     }
   }
   return null;
 }
}
