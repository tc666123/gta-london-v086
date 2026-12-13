import * as THREE from 'three';
import {dressSomerset} from './somerset-detail.mjs?v=0940';
// Relief uses the SAME measured facade parameters as the base shader.
// This adds physical sills/reveals, never a second independent window grid.
export function buildFacadeRelief(W,buildings){
 const detailed=dressSomerset(W.scene,buildings);
 const frames=[];let facades=0,windows=0;const trims=[[.66,.62,.54],[.78,.76,.69],[.8,.79,.73],[.84,.82,.76]];
 for(const b of buildings){const f=b.renderFacade;if(!f||f.minH>.5||f.st>3||f.landmark==='courts'||f.st===1&&f.vari>150)continue;
  for(const e of f.edges){if(e.isHole||e.et!==1||e.L<5||detailed?.has(e))continue;const nb=Math.max(0,Math.floor((e.L-.9)/f.bay)),margin=(e.L-nb*f.bay)/2,tx=(e.c[0]-e.a[0])/e.L,tz=(e.c[1]-e.a[1])/e.L,yaw=Math.atan2(e.nx,e.nz);facades++;
   const put=(u,y,w,h,d,off=.09)=>frames.push({x:e.a[0]+tx*u+e.nx*(f.jit+off),y,z:e.a[1]+tz*u+e.nz*(f.jit+off),w,h,d,yaw,c:trims[f.st]});
   const wh=[.5,.44,.42,.45][f.st];
   for(let fi=0;fi<12;fi++){const bottom=f.gH+fi*f.flH+f.flH*.25;if(bottom>=f.top-f.para-.25)break;let h=f.flH*.6;if(fi===0&&[0,2,3].includes(f.st))h*=1.16;if((fi+1)*f.flH>f.top-f.para-f.gH+.05&&f.st!==0)h*=.8;h=Math.min(h,f.top-f.para-.25-bottom);if(h<.6)continue;const w=f.bay*wh;
    for(let j=0;j<nb;j++){const u=margin+(j+.5)*f.bay,y=bottom+h/2;windows++;
     put(u-w/2-.035,y,.07,h+.12,.12);put(u+w/2+.035,y,.07,h+.12,.12);put(u,bottom+h+.055,w+.15,.11,.14);put(u,bottom-.08,w+.28,.16,.32,.15);
    }
   }
  }
 }
 const group=new THREE.Group();group.name='Aligned Strand facade reveals';const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.88}),frames.length),m=new THREE.Matrix4(),q=new THREE.Quaternion(),p=new THREE.Vector3(),scale=new THREE.Vector3(),axis=new THREE.Vector3(0,1,0),color=new THREE.Color();
 frames.forEach((a,i)=>{q.setFromAxisAngle(axis,a.yaw);m.compose(p.set(a.x,a.y,a.z),q,scale.set(a.w,a.h,a.d));mesh.setMatrixAt(i,m);mesh.setColorAt(i,color.setRGB(...a.c))});mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);W.scene.add(group);return {group,facades,windows};
}
