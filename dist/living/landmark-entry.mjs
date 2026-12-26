// Architectural portals, aligned to retained GIS facades rather than the nearest
// arbitrary free cell. Coordinate provenance: assets/map-audit/osm-buildings.geojson.
export const LANDMARK_ENTRIES=Object.freeze({
 westminster:{building:'game-building-576',facade:{x:-643.8514,z:1250.4081},normal:{x:.1776887018,z:-.9840867468},localNorthDoorZ:36.6,source:'https://www.parliament.uk/visiting/access/disabled-access/getting-in/'},
 stpauls:{building:'game-building-18458',facade:{x:1136.75,z:-258},normal:{x:-1,z:0},localNorthDoorZ:72,source:'https://www.stpauls.co.uk/visit'}
});
export function facadeEntrance(spec,{clear=()=>true}={}){
 const n=spec.normal,length=Math.hypot(n.x,n.z);if(length<.99||length>1.01)throw Error('Invalid facade normal');
 // Only search outwards on this same doorway axis. Never drift to a lawn/road.
 for(const distance of [1.45,1.9,2.35]){const x=spec.facade.x+n.x*distance,z=spec.facade.z+n.z*distance;if(clear(x,z))return {x,z,nx:n.x,nz:n.z,yaw:Math.atan2(n.x,n.z),visualX:spec.facade.x+n.x*.12,visualZ:spec.facade.z+n.z*.12,buildingId:spec.building};}
 throw Error('The facade threshold is obstructed; refuse a detached portal');
}
export function venueWorldFrame(spec){const yaw=Math.atan2(spec.normal.x,spec.normal.z);return {yaw,origin:{x:spec.facade.x-Math.sin(yaw)*spec.localNorthDoorZ,y:0,z:spec.facade.z-Math.cos(yaw)*spec.localNorthDoorZ},source:spec.source,buildingId:spec.building};}
