import * as T from 'three';

// Local architectural samples only. Three visible drum paintings recur around eight bays.
export async function sacredFabric(k,dome,paint,vault){
 const {box,add,cylinder,lathe,torus,wood,gold,cut,black,shade,archBand}=k;
 const pi=Math.PI,loader=new T.TextureLoader(),textures=[];
 async function surface(name,gain,material=new T.MeshStandardMaterial()){
  const m=material;m.name='St Pauls / '+name;m.color.set(0xb7aa97);m.side=T.DoubleSide;
  if(!k.materials.includes(m))k.materials.push(m);
  try{
   const t=await loader.loadAsync(new URL('../assets/landmarks/stpauls/'+name+'.webp',import.meta.url).href);
   t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.wrapS=T.RepeatWrapping;textures.push(t);
   m.color.set(0x81776f);m.map=m.emissiveMap=t;m.emissive.set(0xffffff);m.emissiveIntensity=gain;
  }catch{ /* The masonry stays navigable offline even with a missing finish. */ }
  return m;
 }
 const [mural,drum,trim,wing,saucer,apse,glass,capital,pendentive,casework,fret]=await Promise.all([
  surface('grisaille',.85,paint),surface('drum',.76),surface('frieze',.56),
  surface('spandrel',.62),surface('saucer',.85),surface('apse',.56),
  surface('east-glass',.76),surface('carving',.49),surface('pendentive',.54),
  surface('organ-case',.44),surface('choir-fret',.45)]);
 add(dome,mural);
 vault.color.set(0x43312b);vault.roughness=.81;
 gold.color.set(0xdfad5c);gold.metalness=.72;gold.roughness=.39;gold.emissive.set(0x9c6425);gold.emissiveIntensity=.19;
 shade.emissive.set(0xff7921);shade.emissiveIntensity=.95;
 shade.onBeforeCompile=shader=>{shader.vertexShader='varying vec3 lampPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlampPos=position;');
  shader.fragmentShader='varying vec3 lampPos;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float hem=1.-smoothstep(2.10,2.15,lampPos.y);
   float silk=.79+.21*max(0.,dot(normal,normalize(vViewPosition)));
   outgoingLight*=silk*(.95+.047*sin(floor(lampPos.z*1.16)*5.14));
   outgoingLight.rgb*=vec3(.96,.47,.26)+hem*vec3(2.,3.4,7.);
   #include <opaque_fragment>`);};
 // Contact shade baked in room coordinates. No extra shadow pass or per-lamp lights.
 for(const material of [k.stone,k.cut,k.floor,k.wood,k.black]){
  const prev=material.onBeforeCompile,tag=material.customProgramCacheKey();
  material.onBeforeCompile=shader=>{
   prev.call(material,shader);
   shader.vertexShader='varying vec3 churchPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nchurchPos=position;');
   shader.fragmentShader='varying vec3 churchPos;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 q=churchPos;float ax=abs(q.x);
    float gallery=smoothstep(1.,8.,ax)*smoothstep(9.,22.,q.y);
    float aisle=smoothstep(14.,24.,-q.z)*(1.-smoothstep(62.,68.,-q.z));
    float contact=1.-smoothstep(2.,4.,abs(ax-5.1));
    float foot=1.-smoothstep(.0,2.,q.y);
    float desk=1.-smoothstep(.0,1.24,length(vec2(ax-3.85,q.y-2.2)));
    float stoneShade=.88-.28*gallery-.27*aisle*contact*foot-.22*foot*smoothstep(6.,9.,ax);
    outgoingLight*=stoneShade;
    outgoingLight+=aisle*desk*vec3(.086,.034,.009);
    #include <opaque_fragment>`);
  };
  material.customProgramCacheKey=()=>tag+'-crossing';
 }
 const sheet=(w,h,x,y,z,m,angle=0,u=0,span=1)=>{
  const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;
  for(let i=0;i<4;i++)uv.setX(i,u+uv.getX(i)*span);
  g.rotateY(angle);g.translate(x,y,z);add(g,m);
 };
 const belt=(r,y,h,m,n=1)=>{
  const g=new T.CylinderGeometry(r,r,h,96,1,true),uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*n);
  g.translate(0,y,0);add(g,m);
 };
 belt(15.92,31.98,3.06,cut);belt(15.78,31.15,.97,trim,32);
 belt(16.57,45.81,3.23,black);belt(16.53,46.37,1.03,trim,32);
 for(const y of [30.39,30.63,31.7,33.32,44.34,45.73,46.95,47.38])
  torus(y<40?15.74:16.48,.12,0,y,0,gold,false,0,96);
 for(let i=0;i<24;i++){
  const a=(i+.5)*pi/12,s=Math.sin(a),c=Math.cos(a),r=16.9;
  sheet(4.48,11,s*r,38.85,c*r,drum,pi+a,i%3?.5:0,.5);
  for(const y of [33.62,43.94])box(4.52,.14,.36,s*r,y,c*r,gold,a,0);
 }
 // Deep surrounds facing the crossing, with paired fluted orders at the springing.
 for(let i=0;i<8;i++){
  const a=i*pi/4,s=Math.sin(a),c=Math.cos(a);
  const local=(u,r)=>[s*r+c*u,c*r-s*u];
  const slab=(w,h,d,u,y,r,m)=>{const [x,z]=local(u,r);box(w,h,d,x,y,z,m,a,0)};
  if(i%2){
   slab(12.5,24,.36,0,12,16,cut);
   for(const t of [-1,1]){
    const [x,z]=local(t*3.7,15.74);
    for(let f=-4;f<=4;f++){const [xx,zz]=local(t*3.7+f*.148,15.78+.012*f*f);
     cylinder(.082,.098,14.9,xx,8.18,zz,cut,8)}
    sheet(2.26,3.12,x-s*.52,16,z-c*.52,capital,pi+a);
    slab(2.38,.75,1.27,t*3.7,.38,15.82,cut);
   }
   for(const [y,h,d,m] of [[17.46,.36,1.3,cut],[17.7,.12,1.4,gold],[18.32,1.1,1.16,cut],[19.04,.32,1.43,gold],[19.42,.42,1.68,cut]])
    slab(13,h,d,0,y,16,m);
   sheet(12.86,6.64,s*15.74,26.88,c*15.74,wing,pi+a);
   for(const y of [23.56,30.03])slab(13.25,.23,.47,0,y,15.82,gold);
  }else{
   for(const [r,d,m] of [[6.64,.38,cut],[7.02,.14,gold],[7.16,.44,cut],[7.6,.12,gold]]){
    const arc=new T.TorusGeometry(r+d/2,d/2,6,48,pi);arc.rotateY(a);arc.translate(s*16.18,20.15,c*16.18);add(arc,m);
   }
  }
 }
 // The three dished mosaic soffits have planar UVs, independent of the barrel behind them.
 for(const z of [-32,-48,-63]){
  const R=7.86,r=5.83,g=new T.SphereGeometry(R,64,12,0,2*pi,0,Math.asin(r/R));
  const {position:p,uv}=g.attributes;
  for(let i=0;i<p.count;i++)uv.setXY(i,.5+p.getX(i)/(2*r),.5-p.getZ(i)/(2*r));
  g.translate(0,29.95-R,z);add(g,saucer);
  for(const radius of [5.57,5.84,6.08]){
   const y=29.95-R+Math.sqrt(R*R-radius*radius);
   torus(radius,.092,0,y,z,gold,false,0,64);
  }
  beltAt(z);
  // Join each circular saucer to a rectangular barrel bay, with tangential painting UVs.
  const skirt=new T.PlaneGeometry(1,1,80,9),sp=skirt.attributes.position,uvs=skirt.attributes.uv;
  for(let i=0;i<sp.count;i++){
   const a=uvs.getX(i)*2*pi,dx=Math.cos(a),dz=Math.sin(a),f=uvs.getY(i);
   const radius=6.12+f*(Math.min(7.5/Math.abs(dx),7.96/Math.abs(dz))-6.12);
   const x=radius*dx,d=radius*dz;
   const ceiling=22.2+Math.sqrt(Math.max(0,56.25-x*x))+.8*(1-(d/8)**2)*(1-(x/7.5)**2);
   const y=Math.min(ceiling-.065,26.94+f*(ceiling-26.94)-.38*Math.sin(pi*f));
   sp.setXYZ(i,x,y,z+d);uvs.setXY(i,.5+x/15,.5+d/16);
  }
  skirt.computeVertexNormals();add(skirt,pendentive);
 }
 function beltAt(z){
  const edge=new T.CylinderGeometry(5.79,6.22,.63,64,1,true),uv=edge.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*16);
  edge.translate(0,27.12,z);add(edge,trim);
 }
 // High altar: coloured east glass behind a raised gilded tester and turned fittings.
 sheet(6.43,14.5,0,9.65,-72.26,glass);
 for(let i=-4;i<=4;i++)box(.055,14.65,.09,i*.72,9.65,-72.13,black,0,0);
 for(let y=2.6;y<=16.9;y+=1.32)box(6.42,.048,.09,0,y,-72.12,black,0,0);
 const east=new T.PlaneGeometry(13.2,11.9,32,1),pos=east.attributes.position;
 for(let i=0;i<pos.count;i++){const x=pos.getX(i)/6.6;
  pos.setZ(i,x*x*2.1);if(pos.getY(i)>0)pos.setY(i,5.95-5.2*x*x)}
 east.computeVertexNormals();east.translate(0,22.85,-72.14);add(east,apse);
 for(const y of [2.32,16.84])box(13.2,.22,.42,0,y,-72,gold);
 for(const r of [2.81,3.17,3.32])archBand(r,8.62,.1,.36,0,-60.98,gold);
 for(let i=-10;i<=10;i++){
  const x=i*.274,h=Math.sqrt(2.86**2-x*x);
  box(.042,h,.12,x,8.61+h*.5,-61.03,gold,0,0);
  lathe([[.01,-.39],[.105,-.14],[.04,0],[.09,.08]],x,8.55,-61.02,gold,8);
 }
 for(const t of [-1,1]){
  const x=t*2.8;
  for(let j=0;j<3;j++){
   const pts=Array.from({length:85},(_,i)=>new T.Vector3(x+.32*Math.cos(i*.235+j*2*pi/3),1.26+i*.084,-62+.32*Math.sin(i*.235+j*2*pi/3)));
   add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),84,.047,5),gold);
  }
  for(const y of [.66,1.27,8.35,8.74])cylinder(.5,.5,.16,x,y,-62,gold);
  for(let j=0;j<3;j++){
   const x=t*(1.18+.34*j);
   lathe([[.15,0],[.05,.08],[.026,.5],[.09,.61]],x,1.35,-63.68,gold,10);
   cylinder(.047,.05,.57,x,2.22,-63.68,cut,10);cylinder(.005,.03,.14,x,2.58,-63.68,shade,8);
  }
 }
 box(5.72,.23,5.48,0,.11,-63.88,cut);box(4.86,.24,4.95,0,.29,-63.88,cut);
 sheet(4.08,1,0,.86,-63.16,trim,0,0,2);

 // The gap between the crossing and first saucer is a coffered tunnel.
 for(const s of [-1,1]){
  const g=new T.CylinderGeometry(6.67,6.67,7.9,56,1,true,-pi/2,pi);
  g.rotateX(-pi/2);g.translate(0,20.15,s*20.32);add(g,cut);
  for(let row=0;row<4;row++){
   const z=s*(17.39+row*1.94);
   for(let i=0;i<15;i++){
    const a=(i+.5)*pi/15;
    for(const [r,width,len,m] of [[6.60,1.26,1.68,gold],[6.52,1.05,1.46,black],[6.46,.86,1.27,trim]]){
     const inset=new T.BoxGeometry(width,.095,len);
     inset.rotateZ(a-pi/2);inset.translate(Math.cos(a)*r,20.15+Math.sin(a)*r,z);add(inset,m);
    }
   }
  }
 }
 // Clerestory reveals and the mouldings continuing above the east arcade.
 for(const t of [-1,1]){
  for(const z of [-56,-40]){
   box(.73,3.9,16,t*7.94,26.28,z,cut,0,0);
   sheet(15.84,1.09,t*7.54,25.68,z,trim,-t*pi/2,0,4);
   for(const y of [24.97,26.33])box(.95,.125,16,t*7.94,y,z,gold,0,0);
   for(let i=-6;i<=6;i++){
    const a=pi/2+i*pi/14;
    const voussoir=new T.BoxGeometry(1.39,.12,1.89);
    voussoir.rotateZ(a-pi/2);voussoir.rotateY(pi/2);
    voussoir.translate(t*8.26,17.7+6.58*Math.sin(a),z-6.58*Math.cos(a));add(voussoir,gold);
   }
  }
  for(const z of [-32,-48,-64]){
   sheet(3.36,4.08,t*6.76,15.92,z,capital,-t*pi/2);
   for(const y of [13.87,17.96])box(.49,.18,3.59,t*6.91,y,z,gold,0,0);
  }
  for(const x of [2.44,2.91,3.45])box(.089,.014,38,t*x,.034,-42,black,0,0);
  for(let j=0;j<19;j++)box(.275,.012,.275,t*2.67,.034,-24-2*j,black,pi/4,0);
 }
 // Organ pipes with individual mouths, turned collars and graduated speaking lengths.
 for(const side of [-1,1]){
  for(const bay of [-1,0,1]){
   const x0=side*(5.47+bay*.96);
   for(let j=-3;j<=3;j++){
    const x=x0+j*.115,h=4.84+(bay===0?1.27:0)-Math.abs(j)*.24;
    cylinder(.049,.053,h,x,7.47+h*.5,-21.48,gold,10);
    lathe([[.018,0],[.046,.28],[.059,.32],[.059,.37],[.049,.39]],x,7.11,-21.48,gold,10);
    box(.067,.092,.014,x,7.72,-21.429,black,0,0);
    for(const y of [7.58,7.92,7.47+h])cylinder(.057,.057,.024,x,y,-21.48,gold,10);
   }
  }
 }
 // Small pendant fixtures over the stalls, clear of the processional aisle.
 const lit=k.glass.clone();lit.emissive.setHex(0xffdda2);lit.emissiveIntensity=2.6;k.materials.push(lit);
 for(const t of [-1,1])for(const z of [-34,-46,-58]){
  const x=4.81*t;
  cylinder(.021,.021,21,x,18.31,z,gold,6);
  lathe([[.01,0],[.19,.24],[.11,.42],[.082,.91],[.22,1.19],[.055,1.45]],x,6.85,z,gold,14);
  torus(.61,.034,x,7.36,z,gold,false,0,24);
  for(let j=0;j<10;j++){
   const a=j*pi*.2,c=Math.cos(a),s=Math.sin(a);
   const curve=new T.QuadraticBezierCurve3(new T.Vector3(x,7.51,z),new T.Vector3(x+c*.51,6.8,z+s*.51),new T.Vector3(x+c*.61,7.4,z+s*.61));
   add(new T.TubeGeometry(curve,7,.025,5),gold);
   cylinder(.05,.074,.26,x+c*.61,7.53,z+s*.61,lit,8);
   const chain=Array.from({length:9},(_,i)=>{
    const b=a+i*pi/40;
    return new T.Vector3(x+.605*Math.cos(b),7.33-.29*Math.sin(i*pi/8),z+.605*Math.sin(b));
   });
   add(new T.TubeGeometry(new T.CatmullRomCurve3(chain),8,.012,4),gold);
   for(const v of [chain[2],chain[4],chain[6]])lathe([[.002,-.14],[.041,-.072],[.008,0]],v.x,v.y,v.z,lit,6);
   lathe([[.01,-.54],[.048,-.39],[.018,-.32],[.014,-.05]],x+c*.61,7.36,z+s*.61,lit,6);
  }
 }
 // Paired organ cases, dark stall backs, carved rails and reading lights.
 for(const t of [-1,1]){
  const panel=(x,y,z,w,h,d,m=wood)=>box(w,h,d,t*x,y,z,m,0,0);
  panel(5.47,8.77,-24,3.02,9.46,4.12);
  for(let q=-1;q<=1;q++){
   sheet(.97,2.11,t*(5.47+q*.976),6.16,-21.911,casework);
   sheet(1.26,2.11,t*3.95,6.16,-24+q*1.29,casework,-t*pi/2);
  }
  for(const y of [4.7,5.1,7.14,12.52,13.39]){
   panel(5.47,y,-24,3.69,.27,4.63);
   panel(5.47,y+.15,-24,3.72,.048,4.68,gold);
  }
  for(const j of [-1,0,1]){
   const x=5.47+j*.96,b=j===0?1.32:0;
   panel(x,10.13+b*.5,-21.89,.96,6.17+b,.6);
   panel(x,13.3+b,-21.89,1.12,.22,1,gold);
   panel(x,13.56+b,-21.89,1.22,.31,1.14);
   for(const side of [-1,1])panel(x+side*.478,10.19+b/2,-21.42,.085,6.27+b,.27);
   for(let n=-3;n<=3;n++){
    const h=4.19+b+.22*Math.abs(n);
    lathe([[.015,0],[.062,.25],[.062,h],[.05,h+.09]],t*(x+n*.124),7.57,-21.53,gold,10);
    cylinder(.07,.07,.07,t*(x+n*.124),7.97,-21.53,black,10);
   }
  }
  for(let j=0;j<17;j++){
   const h=4.1+Math.abs(8-j)*.12;
   cylinder(.092,.092,h,t*3.91,7.52+h/2,-25.79+j*.218,gold,10);
  }
  for(const y of [.35,1.01,3.72,4.44,4.72])panel(6.12,y,-43,.52,.113,42);
  for(let j=0;j<15;j++){
   panel(6.02,4.54,-23-j*2.8,.46,.07,2.79,gold);
   const z=-23-j*2.8;
   for(const offset of [-.89,0,.89]){
    sheet(.68,2.32,t*5.93,2.56,z+offset,fret,-t*pi/2);
    panel(5.91,2.6,z+offset+.39,.11,2.41,.102);
    panel(5.93,3.74,z+offset,.18,.071,.74);
   }
   panel(6.06,2.64,z+1.28,.34,4.46,.24);
   for(const y of [1.25,3.47,4.21,4.8])panel(6.06,y,z+1.28,.46,.105,.4);
   lathe([[.16,0],[.052,.23],[.125,.35],[.014,.58]],t*6.06,4.81,z+1.28,wood,10);
   for(const dz of [-.88,0,.88]){
    panel(4.06,.6,z+dz,.16,.87,.81);
    panel(3.95,.62,z+dz,.078,.61,.59);
    lathe([[.103,0],[.074,.06],[.036,.09],[.03,.93],[.096,1]],t*3.85,1.08,z+dz,gold,8);
    if(dz)cylinder(.088,.209,.292,t*3.85,2.23,z+dz,shade,14);
    cylinder(.21,.21,.021,t*3.85,2.084,z+dz,shade,14);
    cylinder(.091,.091,.019,t*3.85,2.379,z+dz,gold,12);
    cylinder(.038,.038,.06,t*3.85,2.399,z+dz,gold,8);
   }
  }
 }
 const porphyry=k.floor.clone();porphyry.color.set(0x9f5546);k.materials.push(porphyry);
 for(const [r,w,m] of [[3,.14,black],[3.24,.42,porphyry],[4,.29,black],[8.32,.18,black],[9.49,.36,porphyry],[9.98,.12,black],[13,.52,porphyry],[13.71,.16,black]]){
  const g=new T.RingGeometry(r,r+w,128);g.rotateX(-pi/2);g.translate(0,.034,0);add(g,m);
 }
 return ()=>textures.forEach(t=>t.dispose());
}
