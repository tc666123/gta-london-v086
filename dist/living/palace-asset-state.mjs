const siteNames=new Set(['Palace of Westminster','Victoria Tower','Westminster Hall',"St. Stephen's Hall","St. Stephen's Porch"]);
function inside(x,z,ring){let yes=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])yes=!yes;}return yes;}
export function createPalaceSite(buildings,names){
 const sites=buildings.filter(b=>siteNames.has(names[b.n])),clock=buildings.find(b=>names[b.n]==='Elizabeth Tower'),parts=new Set();
 for(const b of buildings){if(!b.ring?.length)continue;const x=b.ring.reduce((n,p)=>n+p[0],0)/b.ring.length,z=b.ring.reduce((n,p)=>n+p[1],0)/b.ring.length;
  if(clock&&inside(x,z,clock.ring))continue;
  if(siteNames.has(names[b.n])||b.pt&&sites.some(s=>inside(x,z,s.ring)))parts.add(b);
 }
 return {sites,parts};
}
export function palaceLevel(distance,mobile=false){if(!Number.isFinite(distance)||distance>1050)return null;if(distance<180&&!mobile)return 'near';return distance<440?'mid':'far';}
