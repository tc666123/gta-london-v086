import * as T from 'three';
import {craft} from './civic.mjs?v=0955b';
const pi=Math.PI,limestone=0xfbe9c9,buff=0xe7d1ac,weather=0xb39c79;
let fabric;
export function portland(root){
 if(!fabric){
  const layers={};
  for(const [channel,file] of [['map','diff'],['normalMap','normal'],['roughnessMap','rough']]){
   const t=new T.TextureLoader().load('./assets/landmarks/stpauls/white_sandstone_blocks_02/'+file+'.jpg');
   t.repeat.set(.48,.48);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;
   if(channel==='map')t.colorSpace=T.SRGBColorSpace;layers[channel]=t;
  }
  fabric=new T.MeshStandardMaterial({...layers,roughness:.86,normalScale:new T.Vector2(.063,.063),vertexColors:true,side:T.DoubleSide});
 }
 fabric.color.setRGB(1.34,1.45,1.6);
 return craft(root,fabric);
}
// One shaft and two volute pairs, instanced at the individual survey centres.
// Carve 24 channels into a continuous tapered shaft, rounding at the fillets.
export function colonnade(root,places,ionic=true){
 if(!places.length)return;
 const dummy=new T.Group(),k=portland(dummy);
 k.box(0,.16,0,2.18,.32,2.18,buff);
 k.turn(0,0,0,[[1.01,.32],[1.01,.4],[.96,.44],[.97,.49],[.91,.54],[.86,.56],[.82,.64],[.88,.71],[.88,.76],[.75,.84],[.74,.98]],limestone,40);
 const count=120,levels=[.82,.97,1.14,3.3,7.1,11,13.35,13.53,13.6],pos=[],index=[];
 for(const [j,h] of levels.entries())for(let i=0;i<count;i++){
  const a=i*2*pi/count,f=(h-.82)/12.78,swell=.016*Math.sin(pi*f);
  const cut=[0,.033,.052,.033,0][i%5]*Math.min(1,(h-.82)*5,(13.6-h)*6);
  const r=.752-.119*f+swell-cut;
  pos.push(r*Math.cos(a),h,r*Math.sin(a));
  const p=j*count+i,n=j*count+(i+1)%count;
  if(j)index.push(p-count,p,n,n,n-count,p-count);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(index);
 geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(pos.length/3*2),2));geo.computeVertexNormals();
 k.part(geo,0,0,0,limestone);
 k.turn(0,0,0,[[.63,13.56],[.705,13.59],[.704,13.69],[.64,13.74],[.78,13.78],[.8,13.91],[.92,14.02],[.95,14.17],[1.02,14.31],[1.04,14.66]],limestone,32);
 for(const s of [-1,1]){
  if(ionic)k.part(new T.CylinderGeometry(.349,.349,1.73,18),s*.83,14.35,0,buff,0,0,pi/2);
  for(const d of [-1,1]){
   if(ionic){
    const arc=[];
    for(let j=0;j<=32;j++){
     const a=pi*j/9,r=.36-.01*j;
     arc.push(new T.Vector3(s*(.83+Math.sin(a)*r),14.35+Math.cos(a)*r,.87*d));
    }
    k.part(new T.TubeGeometry(new T.CatmullRomCurve3(arc),36,.039,5),0,0,0,limestone);
   }else for(let j=0;j<3;j++)k.orb(s*(.26+j*.24),14.02+j*.13,d*.71,.14,.51,.145,limestone,-s*.39);
  }
 }
 k.box(0,14.76,0,2.25,.14,2.04,buff);k.box(0,14.93,0,2.34,.2,2.12,limestone);
 const model=k.finish('shaft'),{position,color}=model.geometry.attributes;
 for(let i=0;i<position.count;i++){
  const h=position.getY(i),x=position.getX(i),z=position.getZ(i);
  const channel=.955+.045*Math.cos(24*Math.atan2(z,x));
  const shade=channel*(.67+.33*Math.min(1,h/1.1))*(1-.56*Math.max(0,(h-11)/4))*(.87+.13*Math.min(1,.5+z));
  color.setXYZ(i,color.getX(i)*shade,color.getY(i)*shade,color.getZ(i)*shade);
 }
 // Shafts are carved drums, never courses of running bond. Keep the
 // roughness response but remove masonry joints from the stone silhouette.
 const dressed=new T.MeshStandardMaterial({color:0xe9e3d7,vertexColors:true,roughness:.83});
 const columns=new T.InstancedMesh(model.geometry,dressed,places.length);
 columns.name=ionic?'South range · Ionic columns':'Wilkins · Corinthian columns';
 columns.castShadow=columns.receiveShadow=true;
 places.forEach(([x,y,z,side],i)=>{
  const scale=ionic?1:12.35/15;
  columns.setMatrixAt(i,new T.Matrix4().makeRotationY(side?pi/2:0).scale(new T.Vector3(1,scale,1)).setPosition(x,y,z));
  columns.setColorAt(i,new T.Color().setScalar((ionic&&z< -5?.68:.98)-.04*(i%3)));
 });
 const lod=new T.LOD();lod.addLevel(columns,0);lod.addLevel(new T.Group(),630);root.add(lod);
}
// Map only the tympanum. The panorama curves across the eaves, so both
// sloping and horizontal mouldings are surveyed separately in texture space.
export function westmacott(root){
 const nx=180,ny=22,pos=[],uv=[],idx=[];
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
  const f=2*i/nx-1,t=j/ny,fall=1-Math.abs(f);
  const col=628+f*(f<0?544:570);
  const bottom=181-20*f+33*f*f+3*f**4;
  const top=47+(bottom-47)*Math.abs(f);
  pos.push(-.63+f*17.68,20.16+fall*t*4.53,.495);
  uv.push(col/1250,1-(bottom*(1-t)+top*t)/250);
  const p=j*(nx+1)+i;if(j&&i)idx.push(p-nx-2,p-nx-1,p,p,p-1,p-nx-2);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
 const tex=new T.TextureLoader().load('./assets/bloomsbury/westmacott.webp',t=>{
  const c=document.createElement('canvas');c.width=625;c.height=125;
  const ctx=c.getContext('2d');ctx.drawImage(t.image,0,0,625,125);
  const pixels=ctx.getImageData(0,0,625,125).data;
  const p=geo.attributes.position;
  // Shallow relief only, bounded behind the projecting cornice. Not a scan.
  for(let i=0;i<p.count;i++){
   const x=Math.round(uv[i*2]*624),y=Math.round((1-uv[i*2+1])*124),v=pixels[(y*625+x)*4+1];
   const fade=Math.min(1,(i%(nx+1))*.15,(nx-i%(nx+1))*.15);
   p.setZ(i,.495+fade*.126*T.MathUtils.smoothstep(v,71,206));
  }
  geo.computeVertexNormals();p.needsUpdate=true;c.width=c.height=1;
 });
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({map:tex,color:0xffecd1,roughness:.88,side:T.DoubleSide}));
 mesh.name='Progress of Civilisation · Westmacott / texture Muffingg CC BY-SA 3.0';mesh.receiveShadow=true;
 root.add(mesh);
}
export function southRange(k){
 // Recessed rear wall, masonry reveals, bronze lamps and the central doors.
 k.box(-.59,9.52,-11.54,73.16,15.1,.66,weather);
 k.box(-.59,18.43,-1.09,38.07,3.04,3.15,buff);
 for(let i=-6;i<=6;i++){
  const x=-.56+i*4.96;
  if(!i){
   k.box(x,5,-10.94,5,6,.64,0x3b3430);
   for(let q=0;q<4;q++)k.box(x,2.81+q*1.33,-10.56,4.84,.068,.13,0xb79b63);
   for(const d of [-1,1]){
    k.box(x+d*2.61,5,-10.62,.3,6.14,.86,buff);
    k.box(x+d*2,4.27,-10.46,.084,.86,.15,0xe5cc84);
   }
   for(let j=-2;j<=2;j++)k.box(x+j*.98,4.72,-10.58,.067,5.5,.13,0x917349);
   k.box(x,7.92,-10.65,5.78,.34,.81,limestone);
   for(const side of [-1,1])for(let j=0;j<3;j++){
    k.box(x+side*(1.08+j*.34),8.38,-10.75,.13,.62,.36,buff);
   }
   continue;
  }
  k.box(x,7.52,-11.14,2.36,4.83,.24,0x52616a);
  for(let j=-1;j<=1;j++)k.box(x+j*.62,7.53,-10.932,.092,4.86,.18,0xb5aea0);
  for(const d of [-1,1]){
   k.box(x+1.25*d,7.52,-11.01,.21,5.32,.44,buff);
   k.box(x,7.5+2.55*d,-10.93,2.98,.29,.54,limestone);
  }
  for(let j=-2;j<=2;j++)k.box(x,7.49+j*.86,-10.92,2.34,.08,.14,0xc5bdb1);
  k.box(x,7.49,-10.92,.084,4.91,.11,0xc5bdb1);
 }
 for(const [x,z] of [[-44.1,13.28],[42.32,13.32]]){
  for(let j=-1;j<=1;j++){
   const cx=x+4.56*j;
   k.box(cx,8.5,z,2.62,5.62,.39,weather);k.box(cx,8.5,z+.21,2.24,5.28,.11,0x50606c);
   for(const d of [-1,1]){
    k.box(cx+1.23*d,8.5,z+.32,.23,5.86,.28,buff);
    k.box(cx,8.5+d*2.82,z+.4,3.03,.32,.48,limestone);
    k.box(cx+.39*d,8.5,z+.31,.065,5.43,.1,0xa49c87);
   }
   for(let q=-2;q<=2;q++)k.box(cx,8.5+q*.86,z+.31,2.3,.061,.08,0x998c79);
  }
 }
 for(const [x,z,len,a] of [[-44.3,19.55,28.4,0],[42.3,19.77,27.46,0],[-30.06,7.38,24.5,pi/2],[28.58,7.5,24.4,-pi/2],[-24.8,-4.6,10.72,0],[23.55,-4.59,10.67,0],[-.63,.53,38.07,0]]){
  const cs=Math.cos(a),sn=Math.sin(a);
  for(const [y,h,d,col] of [[17.03,.19,.53,buff],[17.46,.12,.32,limestone],[18.21,.23,.48,limestone],[19.38,.17,.55,weather],[19.63,.14,.8,limestone],[19.91,.29,1.1,buff]]){
   k.box(x,y,z,len+.11,h,d,col,0,a);
  }
  for(let j=-len/2+.19;j<len/2;j+=.46)k.box(x+cs*j,19.21,z-sn*j,.21,.32,.4,limestone,0,a);
 }
 for(let row=0;row<2;row++)for(let i=-3;i<=3;i++){
  const x=i*4.85-.55,z=-3.93-row*4.87;
  k.box(x,16.95,z,4.75,.18,4.67,weather);
  for(const d of [-1,1]){
   k.box(x+2.19*d,16.73,z,.31,.34,4.83,buff);
   k.box(x,16.73,z+2.19*d,4.83,.34,.31,buff);
  }
 }
}
