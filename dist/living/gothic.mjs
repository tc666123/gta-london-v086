import * as T from 'three';
import {craft,ashlar} from './civic.mjs?v=0955b';
const pi=Math.PI;
export function masonry(root){
 const m=new T.MeshStandardMaterial({...ashlar(),side:T.DoubleSide,vertexColors:true,roughness:.92});
 m.normalScale.setScalar(.18);return craft(root,m);
}
// Local +Z faces the viewer. Two circular arcs meet above the springing line.
export function arch(k,x,y,z,r,h,band,depth,col,yaw=0){
 const s=new T.Shape();
 function curve(rad,high,reverse){
  const a=(high*high-rad*rad)/(2*rad),R=a+rad;
  for(let n=0;n<=24;n++){
   const t=(reverse?12-n:n-12)/12,angle=(1-Math.abs(t))*Math.atan2(high,a);
   const u=Math.sign(t)*(R*Math.cos(angle)-a),v=R*Math.sin(angle);
   if(!n&&!reverse)s.moveTo(u,v);else s.lineTo(u,v);
  }
 }
 curve(r,h,false);
 if(band)curve(r-band,h-band*1.15,true);
 s.closePath();
 k.part(new T.ExtrudeGeometry(s,{depth,bevelEnabled:false}),x,y,z,col,0,yaw);
}
export function wheel(k,x,y,z,r,thick,col,yaw=0,n=12){
 const cs=Math.cos(yaw),sn=Math.sin(yaw);
 function ring(u,v,radius,t){k.part(new T.TorusGeometry(radius,t,6,36),x+u*cs,y+v,z-u*sn,col,0,yaw)}
 ring(0,0,r,thick);ring(0,0,r*.31,thick*.64);
 for(let i=0;i<n;i++){
  const a=i*2*pi/n,dx=Math.cos(a),dy=Math.sin(a);
  k.box(x+dx*r*.65*cs,y+dy*r*.65,z-dx*r*.65*sn,.69*r,thick,thick*1.6,col,a,yaw);
  const b=a+pi/n;ring(.78*r*Math.cos(b),.78*r*Math.sin(b),.78*r*Math.sin(pi/n),thick*.45);
 }
}
export function rod(k,pts,r,c,n=10){
 k.part(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),n,r,6,false),0,0,0,c);
}
