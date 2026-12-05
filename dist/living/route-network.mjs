// A roaming vehicle needs a route back into the network, not a random dead end.
// Lazy DFS caches reachability to a driveable cycle; unknown deep paths are not
// cached as dead ends. Geometry/one-way/vehicle-width checks live in successors.
export function createCycleRouter(keyOf,successors,maxDepth=96){
 const known=new Map();
 function visit(state,path,depth,budget){
  if(--budget.left<0)return undefined;
  const key=keyOf(state);if(path.has(key))return true;if(known.has(key))return known.get(key);if(depth>=maxDepth)return undefined;
  path.add(key);let unknown=false;
  for(const next of successors(state)){
   const result=visit(next,path,depth+1,budget);
   if(result===true){path.delete(key);known.set(key,true);return true;}if(result===undefined)unknown=true;
  }
  path.delete(key);if(!unknown)known.set(key,false);return unknown?undefined:false;
 }
 return state=>visit(state,new Set(),0,{left:1500})===true;
}
export function laneHasCapacity(route,actors,length,ignore){
 let occupied=0;for(const actor of actors)if(actor!==ignore&&!actor.parked&&!actor.held&&!actor.suppressed&&actor.e===route.e&&actor.fwd===route.fwd&&actor.lane===route.lane)occupied+=actor.len+3;
 return occupied+length+3<=Math.max(route.e.len*.62,length+3);
}
