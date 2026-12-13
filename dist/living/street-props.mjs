import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// All the fixed pieces on a prop share a single draw, including their different tints.
export class StreetProp {
 constructor(){this.parts=[];}
 add(source,colour,x=0,y=0,z=0,angle=0){
  const g=source.index?source.toNonIndexed():source;
  if(g!==source)source.dispose();
  g.rotateZ(angle).translate(x,y,z);
  g.deleteAttribute('uv');
  const tint=new T.Color(colour),colourData=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<colourData.length;i+=3)tint.toArray(colourData,i);
  g.setAttribute('color',new T.BufferAttribute(colourData,3));this.parts.push(g);
 }
 box(w,h,d,x,y,z,c,r=0,angle=0){
  this.add(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),c,x,y,z,angle);
 }
 rod(a,b,r,c){
  const from=new T.Vector3(...a),dir=new T.Vector3(...b).sub(from);
  const mid=from.addScaledVector(dir,.5),g=new T.CylinderGeometry(r,r,dir.length(),7);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()));
  this.add(g,c,mid.x,mid.y,mid.z);
 }
 finish(name,mat=cloth){
  const mesh=new T.Mesh(mergeGeometries(this.parts),mat);
  this.parts.forEach(p=>p.dispose());this.parts.length=0;
  mesh.name=name;mesh.receiveShadow=true;
  return mesh;
 }
}
const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.025});
export const enamel=new T.MeshStandardMaterial({vertexColors:true,roughness:.33,metalness:.38});
