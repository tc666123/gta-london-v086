// Validate a static lane corridor once per road/direction/vehicle shape.
export function createRouteValidator(sample,occupied,{spacing=2.5}={}){
 const cache=new WeakMap();
 return (route,kind)=>{
  let entries=cache.get(route.e);if(!entries)cache.set(route.e,entries=new Map());
  const key=kind+'|'+route.fwd+'|'+route.lane;if(entries.has(key))return entries.get(key);
  const steps=Math.max(1,Math.ceil(route.e.len/spacing));let clear=true;
  for(let i=0;i<=steps;i++)if(occupied(kind,sample(route,i/steps*route.e.len,kind))){clear=false;break;}
  entries.set(key,clear);return clear;
 };
}
