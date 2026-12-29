import * as T from 'three';
import {craft} from './civic.mjs?v=0955b';
import {masonry,arch,rod,wheel} from './gothic.mjs?v=0958';
import {abbeyLayout,abbeyPlan} from './abbey-plan.mjs?v=0958';
const pi=Math.PI, stone=0xf1deb9,cream=0xfff3d8,shade=0xae997c,oak=0xbb8460,gold=0xd6a251;
function mosaic(paving=false){
 const c=document.createElement('canvas');c.width=c.height=512;
 const g=c.getContext('2d');g.translate(256,256);
 let seed=1321;const random=()=>((seed=seed*16807%2147483647)/2147483647);
 const colors=paving?['#5d3026','#254544','#e1c896','#863727','#222631']:['#4282bd','#e6af45','#bd3325','#c6e2ea','#315698','#638c94'];
 function polygon(r,n,col,rot=0){
  g.beginPath();for(let i=0;i<n;i++){const a=rot+2*pi*i/n;g.lineTo(r*Math.cos(a),r*Math.sin(a))}
  g.closePath();g.fillStyle=col;g.fill();g.stroke();
 }
 g.strokeStyle=paving?'#978765':'#171520';g.lineWidth=paving?1:3;
 g.fillStyle=paving?'#dfd0ae':'#102144';g.fillRect(-256,-256,512,512);
 for(let j=-8;j<=8;j++)for(let i=-8;i<=8;i++){
  g.save();g.translate(i*32,j*32);polygon(21.9,4,colors[Math.floor(random()*5)],pi/4);
  polygon(13,4,colors[Math.floor(random()*5)]);g.restore()
 }
 polygon(248,4,paving?'#f2e0b6':'#bc853d');polygon(233,4,'#242c39');
 for(let j=0;j<5;j++){
  g.save();if(j)g.translate(Math.sin(j*pi/2)*159,Math.cos(j*pi/2)*159);
  const r=j?68:97;
  for(const [q,col] of [[1,'#e6cc8b'],[.91,'#542e21'],[.67,'#fbe7b3'],[.58,paving?colors[j]:'#264879']])polygon(r*q,64,col);
  for(let i=0;i<24;i++){g.rotate(pi/12);g.save();g.translate(0,r*.79);polygon(r*.12,3,colors[i%5]);g.restore()}
  if(!paving)for(let i=0;i<8;i++){g.rotate(pi/4);g.save();g.translate(0,r*.3);polygon(r*.22,6,i%2?'#d5eeff':'#c33a32');g.restore()}
  g.restore()
 }
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
export function createAbbey(){
 const scene=new T.Scene(),root=new T.Group();scene.add(root);
 scene.background=new T.Color(0xabc1d4);scene.fog=new T.FogExp2(0x817262,.0069);
 const {blocks,walls,columns}=abbeyPlan(),k=masonry(root);
 const batch=(o,basic=false)=>craft(root,new (basic?T.MeshBasicMaterial:T.MeshStandardMaterial)({vertexColors:true,side:T.DoubleSide,...o}));
 function finish(prefix,scale){
  const opts={};for(const [id,file] of [['map','diff'],['normalMap','normal'],['roughnessMap','rough']]){
   const t=new T.TextureLoader().load('./assets/landmarks/stpauls/'+prefix+'/'+file+'.jpg');
   t.wrapT=t.wrapS=T.RepeatWrapping;t.repeat.setScalar(scale);t.anisotropy=4;
   if(id==='map')t.colorSpace=T.SRGBColorSpace;opts[id]=t;
  }
  return {...opts,normalScale:new T.Vector2(.26,.26)};
 }
 const w=batch({...finish('dark_wooden_planks',.79),roughness:.78}),metal=batch({metalness:.42,roughness:.36,emissive:0x321903}),lamps=batch({},true);
 const t=mosaic();t.repeat.set(.64,.64);const glass=batch({map:t,toneMapped:false},true);
 const floor=batch({...finish('large_floor_tiles_02',.57),roughness:.66}),green=batch({roughness:.99});
 const around=[-1,1];
 function slab(x,z,dx,dz,y,col){floor.box(x,y-.08,z,dx,.16,dz,col)}
 slab(-21.5,0,123,30,0,0xfff5de);slab(0,-25,28,20,0,0xd5bfa2);slab(0,25,28,20,0,0xd5bfa2);
 slab(55,0,30,20,0,0xb4a586);slab(72.5,0,5,12,0,0xaf9676);
 slab(-36.5,36,45,42,-.01,0x948870);slab(-8,44,12,4,0,0xa99b83);
 green.box(-36.5,.025,36,34.6,.12,30.6,0x567039);
 floor.part(new T.CylinderGeometry(10.84,10.84,.2,8,1,false,pi/8),8,-.1,46,0xb0a081);
 for(let j=-5;j<=5;j++)for(let i=-81;i<74;i+=2){
  floor.box(i+(j%2),.004,j,Math.SQRT2,.01,Math.SQRT2,0x635f59,0,pi/4);
 }
 for(const s of around){
  slab(-4,5.74*s,156,.32,.016,0x642c22);slab(0,21*s,5,27,.014,0xd1c4a7);
  for(let i=0;i<26;i++)slab(0,s*(8+i),4.6,.87,.021,i%2?0xc3b596:0xaa9c81);
 }
 const pavement=new T.Mesh(new T.PlaneGeometry(7.6,7.6),new T.MeshStandardMaterial({map:mosaic(true),roughness:.5}));
 pavement.rotation.x=-pi/2;pavement.position.set(6,.035,0);root.add(pavement);
 function windowAt(x,y,z,ang,r,h){
  const sn=Math.sin(ang),cs=Math.cos(ang),u=d=>x+sn*d,v=d=>z+cs*d;
  glass.box(x,y+h/2,z,r*2,h,.06,0xffffff,0,ang);
  arch(glass,x,y+h,z,r,r*1.3,0,.05,0xffffff,ang);
  arch(k,u(.06),y+h,v(.06),r+.26,r*1.3+.27,.29,.22,stone,ang);
  k.box(x,y-.08,z,r*2+.7,.24,.55,stone,0,ang);
  for(let i=-2;i<=2;i++){
   const a=i*r/2,b=i%2===0?.17:.08;
   k.box(u(.12)+a*cs,y+h/2,v(.12)-a*sn,b,h,.26,stone,0,ang);
  }
  for(const s of around)arch(k,u(.1)+cs*s*r*.5,y+h,v(.1)-sn*s*r*.5,r*.5,.7*r,.11,.13,cream,ang);
  k.part(new T.TorusGeometry(.28*r,.074,5,24),u(.16),y+h+.74*r,v(.16),cream,0,ang);
 }
 for(const {x,z,x1,z1,x2,z2,h,style} of walls){
  const d=Math.hypot(x2-x1,z2-z1),a=Math.atan2(z1-z2,x2-x1);
  k.box(x,h/2,z,d+.16,h,.48,stone,0,a);
  for(const y of [.37,2.6,h-.41])k.box(x,y,z,d+.16,.25,.81,shade,0,a);
  if(h<10)continue;
  const count=Math.max(1,Math.round(d/8));
  if(d>4)for(let i=0;i<count;i++){
   const f=(i+.5)/count;
   let yaw=a,X=x1+(x2-x1)*f,Z=z1+(z2-z1)*f;
   if((style==='chapter'?8-X:-X)*Math.sin(a)+(style==='chapter'?46-Z:-Z)*Math.cos(a)<0)yaw+=pi;
   if(z===-35&&Math.abs(X)<4)continue;
   windowAt(X+.28*Math.sin(yaw),3,Z+.28*Math.cos(yaw),yaw,Math.min(2.48,d/count*.32),style==='chapel'?10:5.5);
  }
  if(style==='end'){
   const yaw=x===-83?pi/2:z<0?0:pi,u=x+.37*Math.sin(yaw),v=z+.37*Math.cos(yaw);
   glass.part(new T.CircleGeometry(5.65,64),u,22,v,0xffffff,0,yaw);
   wheel(k,u+.1*Math.sin(yaw),22,v+.1*Math.cos(yaw),5.68,.31,cream,yaw,16);
  }
 }
 function pier(x,z,h,r){
  k.turn(x,0,z,[[r,0],[r,.28],[r*.83,.45],[r*.83,.7],[r*.67,.85],[r*.67,h-.75],[r*.86,h-.5],[r,h-.26],[r,h]],stone,12);
  for(let i=0;i<8;i++){
   const a=i*pi/4;
   k.part(new T.CylinderGeometry(r*.16,r*.16,h-.9,7),x+Math.sin(a)*r*.68,h/2,z+Math.cos(a)*r*.68,i%2?0x716860:cream);
  }
 }
 for(const [x,z,r] of columns)pier(x,z,z===46?8:10.2,r*.56);
 // Bay frames span the nave and transepts. Ribs meet at individually bossed crowns.
 function bay(x,z,ang,len){
  const sn=Math.sin(ang),cs=Math.cos(ang);
  const X=(u,v)=>x+cs*u+sn*v,Z=(u,v)=>z-sn*u+cs*v;
  for(const s of around){
   const v=6*s;
   arch(k,X(0,v),10.1,Z(0,v),len*.5,5.93,.5,.65,cream,ang);
   k.box(X(0,v),21.9,Z(0,v),len,12.8,.54,stone,0,ang);
   for(const y of [15.68,19.76])k.box(X(0,v),y,Z(0,v),len,.25,.89,shade,0,ang);
   for(const i of [-1.5,-.5,.5,1.5]){
    const a=i*len/4;
    w.box(X(a,5.68*s),17.14,Z(a,5.68*s),len*.21,2,.18,0x57483a,0,ang);
    arch(k,X(a,5.55*s),18.06,Z(a,5.55*s),len*.115,1.37,.14,.24,stone,ang);
   }
   windowAt(X(0,5.66*s),20.25,Z(0,5.66*s),ang+(s>0?pi:0),2.25,4.46);
   k.box(X(0,10.5*s),13.72,Z(0,10.5*s),len,1,8.98,shade,0,ang);
   k.part(new T.CylinderGeometry(.23,.26,13.2,8),X(len/2,5.58*s),16.2,Z(len/2,5.58*s),cream);
   for(const d of around){
    rod(k,[[X(len/2*d,v),22,Z(len/2*d,v)],[X(3*d,4*s),27.5,Z(3*d,4*s)],[x,30,z]],.14,cream);
    rod(k,[[X(len/2*d,v),9.7,Z(len/2*d,v)],[X(len*.34*d,8*s),12.3,Z(len*.34*d,8*s)],[X(0,10*s),13.26,Z(0,10*s)]],.106,stone);
   }
  }
  arch(k,X(len/2,0),22,Z(len/2,0),6.18,8.4,.39,.28,stone,ang+pi/2);
  k.part(new T.CylinderGeometry(6.15,6.15,len,24,1,true,-pi/2,pi).scale(1,1,1.29),x,22.5,z,shade,0,ang+pi/2,-pi/2);
  metal.orb(x,29.93,z,.38,.26,.38,gold);
 }
 for(let i=-78;i< -6;i+=8)bay(i+4,0,0,8);
 for(let i=6;i<38;i+=8)bay(i+4,0,0,8);
 for(const x of [-80.5,39])k.box(x,28,0,x<0?5:2,.7,14,stone);
 for(const x of [-80.5,39])for(const s of around){
  k.box(x,14,10.5*s,x<0?5:2,.72,9,shade);
  k.box(x,21,6*s,x<0?5:2,14,.45,stone);
 }
 k.box(40,25,0,.52,14,14,stone);
 for(const s of around)k.box(0,27.7,7*s,12,.35,2.2,stone);
 k.box(0,31.37,0,13,.78,17,shade);
 for(const s of around){
  k.box(0,32.35,s*13,16,4.2,11,shade);
  k.box(s*14,32.35,0,16,4.2,16,shade);
 }
 for(const s of around)for(const j of [12,20,28,34])bay(0,j*s,pi/2,j===34?4:8);
 for(const s of around){
  arch(k,0,21.86,7.92*s,6.21,8.94,.5,.48,cream);
  arch(k,6*s,21.86,0,8.24,9.12,.5,.48,cream,pi/2);
  for(const d of around){
   // Crossing piers, spandrels and high returns between nave and transepts.
   k.box(6.05*s,22.6,7.04*d,.79,17.8,2.68,stone);
   k.box(7.01*s,22.6,6.34*d,2.58,17.8,.81,stone);
   k.box(6.21*s,30.47,0,.48,1.86,16.31,shade);
   k.box(0,30.66,8.13*d,12.66,1.62,.46,shade);
  }
 }
 for(const s of around)for(const d of around){
  rod(k,[[6*s,21,8*d],[4*s,28,5*d],[0,31,0]],.24,cream);
  k.box(10*s,15,11*d,9,.42,9,shade)
 }

 // Oak stalls and the painted screen leave a central processional passage.
 for(const s of around){
  for(let i=0;i<10;i++){
   const x=-41-i*3.35,z=s*3.29;
   w.box(x,.49,z,.86,.16,3.6,oak);w.box(x-.39,.62,z,.13,1.15,3.6,oak);
   for(const t of around)w.box(x,.42,z+t*1.62,.9,.84,.15,oak);
  }
  const a=s*4.24;
  w.box(-34,5,a,1,10,4.9,0x754a32);
  for(let i=0;i<16;i++){
   const z=(2+i*.28)*s;
   metal.turn(-33.55,7,z,[[.086,0],[.097,3.6+2*Math.cos(i*.4)]],gold,8);
   metal.turn(-34.46,7,z,[[.084,0],[.092,3.6+2*Math.cos(i*.4)]],gold,8);
  }
  w.box(-25,2.12,5.22*s,16,4.24,.41,0x856044);
  w.box(-25,.68,3.52*s,16,1.35,.28,oak);
  for(let i=0;i<16;i++){
   const x=-32.5+i;
   for(const y of [.16,.91,1.28]){
    metal.box(x,y,3.37*s,.99,.045,.085,gold);
   }
   w.box(x,.66,3.34*s,.09,1.33,.09,0xcc9c72);
   arch(metal,x,.71,3.32*s,.33,.45,.035,.07,gold);
   w.box(x,.53,4.32*s,.94,.22,1.25,0xa62d23);
   w.box(x,2.5,4.96*s,.83,2.95,.25,0x3167aa);
   arch(metal,x,3.3,4.73*s,.42,.72,.06,.1,gold);
   w.turn(x+.5,0,4.78*s,[[.12,0],[.086,4],[.17,4.2],[.15,4.31],[.01,5.5]],oak,8);
   metal.box(x,4.12,4.78*s,.96,.09,.26,gold);
   metal.turn(x,1.31,3.55*s,[[.067,0],[.021,.09],[.022,.59]],gold,8);
   lamps.turn(x,1.85,3.55*s,[[.15,0],[.161,.03],[.09,.23]],0xff9c3c,10);
   lamps.orb(x,1.86,3.55*s,.091,.075,.091,0xfff1ae);
  }
  for(let i=0;i<9;i++){
   const x=51+i*2;
   w.box(x,2,6.36*s,1.96,4,1.21,oak);
   for(const offset of [-.47,.47]){
    arch(metal,x+offset,2.81,5.71*s,.45,.91,.059,.07,gold);
    w.box(x+offset-.47,1.96,5.69*s,.11,3.9,.15,0xc79a69);
   }
   metal.box(x,3.9,5.73*s,2,.08,.14,gold);
   w.turn(x,4,6.36*s,[[1,0],[.8,.3],[.67,.32],[0,3.7]],oak,8);
   metal.orb(x,7.49,6.36*s,.14,.24,.14,gold);
   w.box(x,9,7*s,.11,2.52,1.68,[0x921b27,0x2b4668,0xc09544][(i+1)%3]);
   metal.box(x,10.27,7.56*s,.12,.1,3.22,gold);
   metal.box(x,9,7*s,.15,.24,1.68,gold);
  }
 }
 arch(w,-34.5,3,0,2.25,2.68,.58,1,oak,pi/2);w.box(-34,7.6,0,1,4.9,4,oak);
 // Sanctuary, gilded reredos, altar and shrine.
 for(let j=0;j<4;j++)k.box(22.8,.09+.17*j,0,21.7-j*.68,.18,10.45-j*.48,cream);
 k.box(14,1.36,0,1.53,1.42,5.6,cream);metal.box(13.22,1.41,0,.058,.9,5.25,gold);
 w.box(16.6,4.6,0,.8,8,10,0x382620);
 for(let i=-7;i<=7;i++){
  const h=7.2+1.6*Math.cos(i*.4),z=i*.62;
  metal.turn(16,1,z,[[.17,0],[.09,h-1],[.28,h],[0,h+1.56]],gold,7);
  if(i%2===0)lamps.box(13.8,2.51,z,.072,.94,.072,0xffedaf);
 }
 metal.box(15.4,6.3,0,.32,4.55,.26,0xffde7c);metal.box(15.4,7.15,0,.32,.26,2.4,0xffde7c);
 k.box(25,1.62,0,6,2,3,cream);metal.box(25,3,0,5,1.24,2.54,gold);
 function fan(x,y,z,r,h,n){
  k.turn(x,y,z,[[.24,0],[r*.15,h*.31],[r*.32,h*.65],[r*.63,h*.86],[r,h]],stone,n);
  for(let i=0;i<n;i++){
   const a=i*2*pi/n,c=Math.cos(a)*r,d=Math.sin(a)*r;
   rod(k,[[x,y,z],[x+.12*c,y+.31*h,z+.12*d],[x+.3*c,y+.63*h,z+.3*d],[x+.63*c,y+.84*h,z+.63*d],[x+c,y+h,z+d]],.08,cream,6);
  }
 }
 k.box(57.5,18.65,0,35,.58,20,shade);
 for(const x of [44,52,60,68])for(const s of around){
  pier(x,s*9.52,12,.6);fan(x,11.85,s*9.47,4.6,6.52,12);
  fan(x,13.41,s*3.14,4.45,4.92,16);metal.orb(x,13.52,s*3.14,.33,.52,.33,gold);
 }
 // Cloister walks on four sides and the Chapter House with an umbrella vault.
 for(const [x,z,len,ang,n,sign] of [[-36.5,20.7,34.6,0,9,1],[-36.5,51.3,34.6,0,9,-1],[-53.8,36,30.6,pi/2,8,1],[-19.2,36,30.6,pi/2,8,-1]]){
  const a=Math.cos(ang),b=Math.sin(ang),pitch=len/n;
  k.box(x-b*2.79*sign,6,z-a*2.79*sign,len+10.4,.48,5.8,shade,0,ang);
  for(let i=0;i<n;i++){
   const u=pitch*i-len/2,X=x+a*u,Z=z-b*u;
   pier(X,Z,3,.3);arch(k,X+a*pitch/2,2.94,Z-b*pitch/2,pitch*.51,2.78,.27,.34,cream,ang);
   k.box(X+a*pitch/2,.38,Z-b*pitch/2,pitch,.76,.45,stone,0,ang);
  }
 }
 k.box(-8,6,46,12,.36,4,shade);fan(8,7.83,46,10.42,5.97,16);
 k.part(new T.CylinderGeometry(10.86,10.86,.34,8,1,false,pi/8),8,13.93,46,shade);
 // Raised perimeter seating, tile field and moulded ledges around the octagon.
 for(const {x,z,x1,z1,x2,z2,style} of walls){
  if(style!=='chapter'||x1===-2)continue;
  const theta=Math.atan2(z1-z2,x2-x1);
  for(let j=0;j<3;j++){
   const t=.041+j*.035;
   k.box(x+(8-x)*t,.61-j*.2,z+(46-z)*t,8.21*(1-t),.42,.52,j===0?shade:stone,0,theta);
  }
 }
 const tiles=pavement.material.clone();tiles.map=tiles.map.clone();tiles.map.repeat.set(8,8);tiles.map.needsUpdate=true;
 const oct=new T.Mesh(new T.CircleGeometry(10.35,8,pi/8),tiles);
 oct.rotation.x=-pi/2;oct.position.set(8,.018,46);root.add(oct);
 // Gothic returns over the two cloister passages.
 for(const x of [-55.5,-17.5]){
  k.box(x,13,15,3.12,14,.56,stone);
  arch(k,x,3.45,14.58,1.78,2.75,.43,.84,cream);
  for(const s of around)k.box(x+s*1.44,1.76,15,.26,3.52,.85,cream);
 }
 // North-door backing on the inside, aligned with the exterior threshold.
 w.box(0,2.52,-34.64,5,5.04,.25,oak);arch(w,0,5,-34.69,2.5,3,0,.27,oak);
 for(let i=-5;i<=5;i++)w.box(i*.43,2.5,-34.46,.038,5,.05,0x221917);
 for(const b of [k,w,metal,lamps,glass,floor,green]){
  const mesh=b.finish('Abbey · architectural fabric',600);
  if(b===lamps||b===glass)continue;
  const {position:p,color:c}=mesh.geometry.attributes;
  for(let i=0;i<p.count;i++){
   const y=p.getY(i),z=Math.abs(p.getZ(i));
   const wash=.56+.42*Math.min(1,y*.68)+.34*Math.exp(-((y-10)**2)/12);
   const f=b===k?wash*(z>6.35?.84:1):b===w?1.1*wash:1;
   c.setXYZ(i,c.getX(i)*f,c.getY(i)*f,c.getZ(i)*f);
  }
 }
 const sky=new T.HemisphereLight(0xffecd7,0xa99484,1.33),key=new T.DirectionalLight(0xffecd1,1.37);
 key.position.set(-18,26,-10);scene.add(sky,key);
 for(const [x,y,z,color,power,range] of [[-25,5,0,0xffc889,168,16],[-57,9,2,0xcfe4ff,285,26],[12,6,0,0xffc171,122,21],[57,10,0,0xffdaa1,108,20],[0,16,-20,0xbce1ff,165,26],[8,8,46,0xffdda3,61,15]]){
  const p=new T.PointLight(color,power,range);p.position.set(x,y,z);scene.add(p);
 }
 return {...structuredClone(abbeyLayout),scene,blocks,sky,key,detailState:'ready',
  updateLighting(alt=30){const d=T.MathUtils.clamp((alt+7)/28,0,1);sky.intensity=.75+d*.72;key.intensity=.29+1.33*d;scene.background.setHex(0xabc1d4).multiplyScalar(.04+.96*d)},
  parkGraphics(){root.traverse(o=>o.geometry?.dispose());this.heroPrepared=false}
 };
}
