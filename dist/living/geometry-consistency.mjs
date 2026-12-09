import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const minimumHeight=b=>Number.isFinite(b.m)?b.m:Number.isFinite(b.ML)?b.ML*3.4:0;
export function footprintKey(b){let h=2166136261;for(const n of b.p){h^=Math.round(n);h=Math.imul(h,16777619);}return(h>>>0).toString(16);}
export function applyGeometryPlan(buildings,plan){let count=0;for(const repair of plan.repairs){const b=buildings[repair.index];if(!b||footprintKey(b)!==repair.key)continue;b.geometryClass=repair.kind;if(repair.replace){b.geometryReplacement=repair.replace;b.geometrySuppressed=true;}b.geometryAuditId=repair.objectId;count++;}return count;}
const contains=(x,z,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
export function installGeometryInspector(W,buildings,plan){
 const inspect=(x,y,z)=>buildings.flatMap((b,index)=>contains(x,z,b.ring)&&!b.holes.some(h=>contains(x,z,h))?[{objectId:b.geometryAuditId||'retained-osm:'+index,index,parentIndex:b.repairOf??null,location:{x,y,z,lat:51.5115-z/111250,lon:-.116+x/(111320*Math.cos(51.5115*Math.PI/180))},source:'retained OSM; historical upstream ID unavailable',raw:{...b,renderFacade:undefined},kind:b.geometryClass||'land/unclassified',minimumHeight:minimumHeight(b),height:b.flightHeight??b.H??null,visible:!b.hp&&!b.geometrySuppressed,collision:!b.geometrySuppressed&&minimumHeight(b)<3,water:W.isWater(x,z)}]:[]);
 const pick=(x,y)=>{const rect=W.renderer.domElement.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((x-rect.left)/rect.width*2-1,-(y-rect.top)/rect.height*2+1),W.camera);const hit=ray.intersectObjects(W.scene.children,true).find(q=>q.object.isMesh);return hit?{mesh:hit.object.name||hit.object.type,point:hit.point.toArray(),records:inspect(hit.point.x,hit.point.y,hit.point.z)}:null;};
 const api={inspect,pick,plan};W.geometryAudit=api;
 if(new URLSearchParams(location.search).has('geoDebug'))W.renderer.domElement.addEventListener('click',e=>{if(!e.altKey)return;let panel=document.getElementById('geometry-inspector');if(!panel){panel=document.createElement('dialog');panel.id='geometry-inspector';panel.innerHTML='<button type="button">Close / 关闭</button><pre></pre>';panel.style.cssText='max-width:80vw;max-height:75vh;background:#101b20;color:#eee;overflow:auto';panel.querySelector('button').onclick=()=>panel.close();document.body.append(panel);}panel.querySelector('pre').textContent=JSON.stringify(pick(e.clientX,e.clientY),null,2);panel.showModal();});return api;
}
export function installBlackfriars(scene,site){
 const group=new T.Group();group.name='Blackfriars / supported railway canopy';group.userData.source='OSM footprints and min_height; canopy framing inferred from official photographs';group.userData.sourceIndices=[7548,7550];
 const rings=site.coordinates,outer=rings[0],shape=new T.Shape(outer.map(p=>new T.Vector2(p[0],-p[1])));for(const h of rings.slice(1))shape.holes.push(new T.Path(h.map(p=>new T.Vector2(p[0],-p[1]))));
 const roof=new T.ShapeGeometry(shape);roof.rotateX(-Math.PI/2);const rp=roof.attributes.position,uv=roof.attributes.uv;for(let i=0;i<rp.count;i++)uv.setXY(i,rp.getX(i),rp.getZ(i));
 const solar=new T.MeshStandardMaterial({color:0x233646,metalness:.45,roughness:.36,side:T.DoubleSide});solar.onBeforeCompile=s=>{s.vertexShader='varying vec2 vSolar;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSolar=position.xz;');s.fragmentShader='varying vec2 vSolar;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 cell=abs(fract(vSolar/vec2(1.08,1.82))-.5);float frame=max(smoothstep(.465,.49,cell.x),smoothstep(.475,.49,cell.y));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.31,.34,.35),frame);`);};
 const canopy=new T.Mesh(roof,solar);canopy.position.y=14.6;canopy.castShadow=canopy.receiveShadow=true;group.add(canopy);
 const steel=new T.MeshStandardMaterial({color:0x52636a,metalness:.65,roughness:.47}),stone=new T.MeshStandardMaterial({color:0x8c8071,roughness:.88});
 const batches=new Map();function box(w,h,d,x,y,z,mat){const g=new T.BoxGeometry(w,h,d);g.translate(x,y,z);if(!batches.has(mat))batches.set(mat,[]);batches.get(mat).push(g);}
 function cross(z){const xs=[];for(let i=0;i<outer.length;i++){const a=outer[i],b=outer[(i+1)%outer.length];if((a[1]>z)!==(b[1]>z))xs.push(a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1]));}return xs.length?[Math.min(...xs),Math.max(...xs)]:null;}
 for(let z=10;z<340;z+=15){const s=cross(z);if(!s)continue;const [a,b]=s;box(b-a,.35,.32,(a+b)/2,14.1,z,steel);for(const x of [a+.8,b-.8])box(.26,6.6,.26,x,10.6,z,steel);}
 for(let z=38;z<320;z+=67){const s=cross(z);if(!s)continue;const [a,b]=s;box(b-a,1.2,4,(a+b)/2,6.8,z,steel);for(const x of [a+5,b-5])box(3.5,13,5,x,.1,z,stone);}
 for(const [mat,geos]of batches){const m=new T.Mesh(mergeGeometries(geos),mat);m.castShadow=m.receiveShadow=true;group.add(m);geos.forEach(g=>g.dispose());}scene.add(group);return group;
}
