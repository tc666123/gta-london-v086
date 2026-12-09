import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
// Source footprints and water datum are retained. Superstructure details are inferred, not surveyed.
export function installFloatingStructures(scene,buildings,plan){
 const root=new T.Group();root.name='Classified moored vessels and floating station';const parts=new Map(),steel=new T.MeshStandardMaterial({color:0x505b61,metalness:.65,roughness:.5}),hull=new T.MeshStandardMaterial({color:0x29383d,metalness:.35,roughness:.61}),cabin=new T.MeshStandardMaterial({color:0xd5d4c5,roughness:.6}),deck=new T.MeshStandardMaterial({color:0x777366,roughness:.88}),glass=new T.MeshStandardMaterial({color:0x243d4a,metalness:.25,roughness:.22});
 const batch=(g,m)=>{if(!parts.has(m))parts.set(m,[]);parts.get(m).push(g);};
 for(const rule of plan.repairs){if(!['named moored vessel','verified floating lifeboat station'].includes(rule.kind))continue;const b=buildings[rule.index];if(!b||b.geometryReplacement!=='floating structure')continue;const ring=b.ring,c=ring.reduce((p,q)=>[p[0]+q[0]/ring.length,p[1]+q[1]/ring.length],[0,0]);let longest=0,yaw=0;for(let i=0;i<ring.length;i++){const a=ring[i],e=ring[(i+1)%ring.length],len=Math.hypot(e[0]-a[0],e[1]-a[1]);if(len>longest){longest=len;yaw=Math.atan2(e[0]-a[0],e[1]-a[1]);}}
  const cs=Math.cos(yaw),sn=Math.sin(yaw),local=ring.map(([x,z])=>[(x-c[0])*cs-(z-c[1])*sn,(x-c[0])*sn+(z-c[1])*cs]),xs=local.map(p=>p[0]),zs=local.map(p=>p[1]),width=Math.max(...xs)-Math.min(...xs),length=Math.max(...zs)-Math.min(...zs),matrix=new T.Matrix4().makeRotationY(yaw).setPosition(c[0],0,c[1]);
  function box(w,h,d,x,y,z,m){const g=new T.BoxGeometry(w,h,d);g.translate(x,y,z);g.applyMatrix4(matrix);batch(g,m);}
  const shape=new T.Shape(local.map(([x,z])=>new T.Vector2(x,-z))),g=new T.ExtrudeGeometry(shape,{depth:2,bevelEnabled:false});g.rotateX(-Math.PI/2);g.translate(0,-4.3,0);g.applyMatrix4(matrix);batch(g,hull);
  box(width*.74,.25,length*.83,0,-2.12,0,deck);const station=rule.kind==='verified floating lifeboat station';box(width*.58,2.6,length*(station?.75:.45),0,-.7,0,cabin);
  const count=Math.max(3,Math.floor(length*.45/3.5));for(let i=0;i<count;i++)for(const side of [-1,1])box(.045,.85,1.35,side*width*.295,-.35,(i-(count-1)/2)*3.3,glass);
  if(!station){box(.22,6,.22,0,2.7,length*.12,steel);box(width*.45,.1,.1,0,4.2,length*.12,steel);}for(const side of [-1,1]){box(.06,.06,length*.7,side*width*.4,-1.24,0,steel);for(let z=-length*.34;z<length*.35;z+=4)box(.055,.8,.055,side*width*.4,-1.64,z,steel);}
 }
 for(const [mat,geos]of parts){const m=new T.Mesh(mergeGeometries(geos),mat);m.castShadow=m.receiveShadow=true;root.add(m);geos.forEach(g=>g.dispose());}scene.add(root);return root;
}
