import * as T from 'three';
const cache=new Map();
// Smooth alpha reaches zero before the quad boundary; no square point sprites.
export function softParticleTexture(kind='spark'){
 if(cache.has(kind))return cache.get(kind);
 const size=96,data=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=(x+.5)/size*2-1,v=(y+.5)/size*2-1;
  const radius=Math.hypot(u*(kind==='ember'?1.55:1),v),edge=Math.max(0,1-radius);
  const alpha=kind==='smoke'?edge*edge*(.86+.14*Math.sin(x*.37+y*.21)):Math.pow(edge,2.6);
  const i=(y*size+x)*4;data.set([255,255,255,Math.round(alpha*255)],i);
 }
 const texture=new T.DataTexture(data,size,size,T.RGBAFormat);texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearFilter;texture.needsUpdate=true;texture.name='Soft '+kind+' particle';cache.set(kind,texture);return texture;
}
export function arcTexture(){
 if(cache.has('arc'))return cache.get('arc');
 const w=256,h=64,data=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=(x+.5)/w,v=(y+.5)/h;
  const taper=Math.pow(Math.sin(Math.PI*u),.65),edge=Math.pow(Math.sin(Math.PI*v),1.6);
  const core=Math.exp(-Math.pow((v-.6)*12,2));const alpha=taper*edge*(.3+.7*core);
  data.set([255,Math.round(175+70*core),Math.round(68+160*core),Math.round(255*alpha)],(y*w+x)*4);
 }
 const texture=new T.DataTexture(data,w,h,T.RGBAFormat);texture.needsUpdate=true;texture.magFilter=texture.minFilter=T.LinearFilter;cache.set('arc',texture);return texture;
}
export function slashGeometry(radius=1.4,width=.16,angle=2.3,segments=48){
 const positions=[],uv=[],indices=[];
 for(let i=0;i<=segments;i++){
  const u=i/segments,a=(u-.5)*angle,taper=Math.pow(Math.sin(Math.PI*u),.7);
  for(let side=0;side<2;side++){const r=radius+(side-.5)*width*taper;positions.push(Math.cos(a)*r,Math.sin(a)*r,.10*Math.sin(Math.PI*u));uv.push(u,side);}
  if(i<segments){const j=i*2;indices.push(j,j+1,j+2,j+1,j+3,j+2);}
 }
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeBoundingSphere();return geometry;
}
