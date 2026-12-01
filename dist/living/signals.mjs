// Orthogonal approaches share an all-red clearance interval before the cross street opens.
export const axisFor=(tx,tz)=>Math.abs(tx)>Math.abs(tz)?0:1;
export function lightAt(time,axis){const t=(time+axis*18)%36;return t<13?'green':t<16?'amber':'red';}
export function bindLights(points,edges,frame){
 for(const [x,z] of points){
  const f=frame(x,z);if(!f||f.r.kind!=='car')continue;
  const axis=axisFor(f.tx,f.tz);
  for(const e of edges){if(e.r!==f.r)continue;
   let best=null,near=8**2;
   for(let i=1;i<e.pts.length;i++){const [ax,az]=e.pts[i-1],[bx,bz]=e.pts[i],dx=bx-ax,dz=bz-az,L=dx*dx+dz*dz;
    const t=Math.min(1,Math.max(0,((x-ax)*dx+(z-az)*dz)/(L||1)));
    const d=(ax+t*dx-x)**2+(az+t*dz-z)**2;if(d<=near){near=d;best=e.cum[i-1]+t*Math.sqrt(L);}
   }
   if(best!==null&&!e.sig.some(s=>Math.abs(s.at-best)<1))e.sig.push({at:best,axis});
  }
 }
}
export function stoppingGap(v,time){
 let gap=Infinity;
 for(const signal of v.e.sig){
  const front=(v.fwd?signal.at:v.e.len-signal.at)-v.s-v.len/2;
  const phase=lightAt(time,signal.axis);
  if(front>=0 && (phase==='red'||phase==='amber'&&front>v.v*.7))gap=Math.min(gap,Math.max(0,front-1));
 }
 return gap;
}
