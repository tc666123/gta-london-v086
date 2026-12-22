import * as T from 'three';
import {courses,makeCourse} from './river-courses.mjs?v=0950';
const datum=-3.6, port=[-1,1],white=0xe8e6df,navy=0x162c42,rubber=0x151d25,brass=0xac844e;
const up=new T.Vector3(0,1,0);
function vessel(tour,near,materials){
 // Small batches with per-vertex colour. All instances share immutable hulls.
 const group=new T.Group(),bins={};
 function add(g,col,finish='paint'){
  const b=bins[finish]??={p:[],n:[],c:[]},t=new T.Color(col);
  const v=g.attributes.position,n=g.attributes.normal;
  for(let i=0;i<(g.index?.count??v.count);i++){
   const j=g.index?.getX(i)??i;
   b.p.push(v.getX(j),v.getY(j),v.getZ(j));b.n.push(n.getX(j),n.getY(j),n.getZ(j));b.c.push(t.r,t.g,t.b);
  }
  g.dispose();
 }
 function box(x,y,z,w,h,d,c,k){add(new T.BoxGeometry(w,h,d).translate(x,y,z),c,k)}
 function tube(a,b,r,c,k){
  const from=new T.Vector3(...a),to=new T.Vector3(...b),dir=to.clone().sub(from),mid=from.lerp(to,.5);
  const g=new T.CylinderGeometry(r,r,dir.length(),near?8:5,1);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,dir.normalize())).translate(mid.x,mid.y,mid.z);add(g,c,k);
 }
 // Sections: height, half beam, bow, transom. Compound flare and rake.
 function loft(rows,col,k,offset=0){
  const v=[],f=[];
  for(const [y,w,z,a] of rows){
   const len=z-a;
   for(const [x,l] of [[-.91,0],[-1,.037],[-1,.72],[-.954,.84],[-.79,.92],[-.48,.978],[0,1],[.48,.978],[.79,.92],[.954,.84],[1,.72],[1,.037],[.91,0]])v.push(offset+x*w,y,a+l*len);
  }
  const cap=13*(rows.length-1);
  for(let j=0;j<13;j++){
   const q=(j+1)%13;
   for(let i=0;i<cap;i+=13)f.push(i+j,i+q,i+13+j, i+13+j,i+q,i+13+q);
   if(j&&j<12)f.push(0,j+1,j,cap,cap+j,cap+j+1);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(f);g.computeVertexNormals();add(g,col,k);
 }
 const stripe=tour?0x912b24:0x22838d,glass=0x455964;
 if(!tour)for(const s of port)loft([[-.68,.57,11,-11.4],[.16,.84,12.8,-11.9],[.92,.91,13.2,-12]],navy,'paint',s*2.4);
 loft([[tour?-.74:.56,2.84,11,-11.4],[.94,3.39,12.96,-12],[1.25,3.36,13,-12]],tour?navy:white);
 loft([[1.19,3.40,13.05,-12.08],[1.33,3.42,13.06,-12.1]],rubber);
 loft([[1.33,3.35,13,-12],[1.53,3.31,12.98,-12]],stripe);
 loft([[1.53,3.22,12.91,-11.94],[1.57,3.22,12.91,-11.94]],0x968877);
 loft([[1.56,2.98,10.6,-10],[2.23,3.01,10.13,-10]],white);
 loft([[2.23,3.01,10.13,-10],[3.53,2.87,8.42,-9.92]],glass,'glass');
 loft([[3.53,3.04,8.87,-10.46],[3.72,2.98,8.65,-10.22],[3.8,2.63,8.26,-10.19]],white);
 const pilot=tour?4.38:4.04;
 loft([[3.8,2.39,7.79,2.4],[pilot,2.27,7.44,2.46]],white);
 loft([[pilot,2.28,7.44,2.46],[pilot+.98,2.16,7.87,2.51]],glass,'glass');
 loft([[pilot+.98,2.36,8,2.27],[pilot+1.17,2.27,7.94,2.42]],white);
 box(0,4.02,-5.1,4.72,.42,8.7,tour?stripe:0xc6cccb);
 if(!tour)box(0,4.32,-4.06,3.76,.23,5.57,navy);
 for(const s of port){
  box(3.01*s,2.04,-3.4,.05,.16,13.1,stripe);
  for(let j=-9;j<4;j+=near?1.29:2.58)tube([3.02*s,2.2,j],[2.88*s,3.57,j-.27],.049,white);
  if(s>0)tube([0,pilot,7.45],[0,pilot+.98,7.9],.046,white);
  tube([1.61*s,pilot,6.96],[1.53*s,pilot+.98,7.4],.046,white);
  for(const z of [-10.6,-5.4,-.3,5.8])tube([s*3.4,1.46,z],[s*3.4,.62,z-.13],.145,rubber);
  if(tour)tube([2.84*s,4.92,-9.92],[2.84*s,4.92,2.46],.047,white);
  box(s*1.97,pilot+1.23,4,.23,.135,.35,s<0?0x58ffaf:0xff4933,'lamp');
  if(!near)continue;
  for(let z=-8.5;z<4;z+=1.28)box(2.966*s,2.65,z,.035,.047,1.13,0xffcf95,'lamp');
  for(const j of [-8,-6.8]){
   box(s*3.04,2.64,j,.096,2.06,.96,0xcdd2d2);
   box(s*3.1,2.85,j,.056,1.1,.71,glass,'glass');
  }
  for(const z of [-5,1.78]){
   add(new T.TorusGeometry(.32,.076,6,20).rotateY(Math.PI/2).translate(s*3.13,2.03,z),0xe85223);
   for(const a of port)box(3.135*s,2.03+a*.308,z,.16,.14,.13,white);
  }
  for(const z of [-11.25,9.15]){
   tube([s*2.42,1.56,z],[s*2.42,1.96,z],.095,brass);
   tube([s*2.42,1.93,z-.2],[s*2.42,1.93,z+.2],.066,brass);
  }
  for(const [h,z1,z2,w] of [[1.55,-11.76,-9.8,3.14],[1.55,6,11.87,2.87],...(tour?[[3.76,-9.92,2.48,2.84]]:[])]){
   const rail=(z,r)=>[s*w*(z<8.1?1:1-.67*((z-8.1)/3.77)**2),h+r,z];
   for(let i=0,l=Math.ceil((z2-z1)/1.18);i<=l;i++){
    const z=z1+(z2-z1)*i/l,p=z1+(z2-z1)*(i-1)/l;
    tube(rail(z,0),rail(z,1.14),.026,white);
    if(i)for(const r of [.52,1.14])tube(rail(p,r),rail(z,r),r>1?.033:.019,r>1?white:0x959b9e);
   }
  }
  if(tour){
   for(let z=-8.7;z<2;z+=1.04)for(const x of [.87,1.51,2.15]){
    box(s*x,4.54,z,.57,.12,.48,navy);
    box(s*x,4.78,z-.23,.57,.52,.12,z<-6?0x8e3929:0x1e4557);
   }
  }else for(const z of [-7.8,-6.56,-5.32,-4.08])tube([s*.41,4.61,z],[s*1.65,4.61,z],.30,white);
 }
 tube([0,pilot+1,3.88],[0,pilot+2.89,3.51],.078,white);
 box(0,pilot+2.3,3.58,2.24,.086,.14,navy);
 tube([0,pilot+2.41,3.57],[0,pilot+2.69,3.57],.32,white);
 box(0,pilot+2.94,3.51,.108,.18,.108,0xfff2d3,'lamp');
 if(near){
  for(const s of port)tube([.94*s,pilot+2.32,3.58],[.94*s,pilot+3.59,3.59],.022,navy);
  for(const [w,h,z] of [[3.14,1.55,-11.76],[.96,1.55,11.87],...(tour?[[2.84,3.76,-9.92]]:[])])
   for(const r of [.52,1.14])tube([-w,h+r,z],[w,h+r,z],.03,white);
 }
 for(const [key,b] of Object.entries(bins)){
  const g=new T.BufferGeometry();
  for(const [name,a] of [['position',b.p],['normal',b.n],['color',b.c]])g.setAttribute(name,new T.Float32BufferAttribute(a,3));
  const mesh=new T.Mesh(g,materials[key]);mesh.receiveShadow=key!=='lamp';mesh.castShadow=near&&key==='paint';group.add(mesh);
 }
 return group;
}

// Whitewater follows the travelled arc, not a rectangular billboard fixed to
// the bow. Local coordinates stay small enough for grazing-angle depth tests.
const rows=40;
function trail(material){
 const g=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array((rows+1)*6),3).setUsage(T.DynamicDrawUsage);
 const uv=[],tri=[];
 for(let i=0;i<=rows;i++){
  uv.push(0,i/rows,1,i/rows);
  const a=i*2;if(i)tri.push(a-2,a-1,a,a,a-1,a+1);
 }
 g.setIndex(tri);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('position',p);
 const m=new T.Mesh(g,material);m.frustumCulled=false;m.renderOrder=1;
 const here=new T.Vector3(),next=new T.Vector3();
 m.userData.follow=(route,d,root,speed)=>{
  const len=47+5*speed;
  m.position.set(root.x,datum+.043,root.z);
  for(let i=0;i<=rows;i++){
   const k=i/rows,back=len*k-14;
   route.point(d-back,here);route.point(d-back+1,next).sub(here).normalize();
   const w=6+Math.max(0,back-5)*.254;
   p.setXYZ(2*i,here.x-root.x-next.z*w,0,here.z-root.z+next.x*w);
   p.setXYZ(2*i+1,here.x-root.x+next.z*w,0,here.z-root.z-next.x*w);
  }
  p.needsUpdate=true;
 };
 return m;
}
function wash(clock,dark){
 const data=new Uint8Array(128**2);let s=71;
 for(let i=0;i<data.length;i++){s=(s*16807)%2147483647;data[i]=s%256}
 const field=new T.DataTexture(data,128,128,T.RedFormat);
 field.wrapS=field.wrapT=T.RepeatWrapping;field.magFilter=T.LinearFilter;
 field.generateMipmaps=true;field.minFilter=T.LinearMipmapLinearFilter;field.needsUpdate=true;
 const m=new T.MeshBasicMaterial({map:field,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 m.forceSinglePass=true;
 m.onBeforeCompile=sh=>{
  sh.uniforms.seaClock=clock;sh.uniforms.seaDark=dark;
  sh.fragmentShader='uniform float seaClock,seaDark;\n'+sh.fragmentShader;
  sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`
   float u=vMapUv.x*2.-1., k=vMapUv.y, x=abs(u);
   vec2 pos=vec2(u*(.16+.27*k),k*.91-seaClock*.057);
   float ripple=texture2D(map,pos).r-.5;
   float foam=texture2D(map,pos*vec2(3.5,5.)+vec2(.004*seaClock,.06*seaClock)).r;
   float w=x+ripple*.066+.027*sin(86.*k-6.*seaClock);
   float shoulder=.075+.49*(1.-exp(-k*18.))+.23*k;
   float bow=exp(-abs(w-shoulder)*22.)+.27*exp(-abs(w-.76*shoulder)*45.);
   float screw=exp(-abs(w-.296+.24*k)*9.)*smoothstep(.29,.46,k);
   float veil=(1.-smoothstep(.14,.9,x))*(1.-smoothstep(.14,.32,k));
   float broken=clamp(.4+foam*.99+ripple*1.24,.0,1.);
   float wash=(.95*bow+.88*screw+.19*(1.-smoothstep(.0,.62,x))*smoothstep(.25,.65,k))*broken;
   float spec=seaDark*(1.-smoothstep(.02,.44,k))*smoothstep(.42,.86,foam)*exp(-abs(w-.63)*11.);
   diffuseColor.rgb=mix(vec3(.004,.012,.015),mix(vec3(.75,.89,.86),vec3(.074,.13,.19),seaDark),smoothstep(.0,.44,wash))+spec*vec3(2.,.85,.29);
   diffuseColor.a=clamp(.53*veil+wash+.47*spec,0.,.88)*smoothstep(.012,.08,k)*(1.-smoothstep(.43,.99,k))*(1.-smoothstep(.87,1.,x));
  `);
 };
 return m;
}
export function installRiverTraffic(scene){
 const clock={value:0},dark={value:0},root=new T.Group();
 root.name='Tidal passenger services';scene.add(root);
 const materials={
  paint:new T.MeshStandardMaterial({vertexColors:true,metalness:.19,roughness:.43}),
  glass:new T.MeshStandardMaterial({vertexColors:true,metalness:.52,roughness:.21,envMapIntensity:1.22,emissive:0xf9ae60}),
  lamp:new T.MeshBasicMaterial({vertexColors:true})
 };
 const wakes=wash(clock,dark);
 const templates=[false,true].map(tour=>{
  const lod=new T.LOD();lod.name=tour?'Meridian · Upper deck':'Aster · River express';
  lod.addLevel(vessel(tour,true,materials),0);lod.addLevel(vessel(tour,false,materials),156,.085);return lod;
 });
 const fleet=[];
 courses.forEach((nodes,i)=>{
  const route=makeCourse(nodes),count=i<3?2:1;
  for(let j=0;j<count;j++){
   const boat=templates[(i+j)%2].clone(),wake=trail(wakes);
   root.add(boat,wake);
   fleet.push({boat,wake,route,phase:route.period*([.155,.32,.125,.24,.17,.43][i]+j/count),index:i});
  }
 });
 const aft=new T.Vector3(),fore=new T.Vector3();
 function update(dt,camera,state,night){
  const wind=Math.min(1,state.wind/17);clock.value+=dt;
  const t=clock.value;dark.value=night;
  materials.glass.emissiveIntensity=.076*night;
  materials.lamp.color.setScalar(.54+2.8*night);
  materials.paint.roughness=.44-.14*state.wetness;
  for(const v of fleet){
   const {boat,wake,route,phase}=v;
   const d=route.distance(phase+t),p=route.point(d,boat.position);
   const speed=v.speed=route.speed(d),a=t+phase;
   p.y=datum+(.038+.067*wind)*(Math.sin(1.82*a)+.46*Math.sin(2.41*a+.73));
   const dist=camera.position.distanceToSquared(p);
   boat.visible=dist<1450**2;wake.visible=dist<565**2;
   if(!boat.visible)continue;
   route.point(d+5,fore);route.point(d-5,aft);fore.sub(aft);
   boat.rotation.set(-.002*speed+(.004+wind*.006)*Math.sin(a*1.36),Math.atan2(fore.x,fore.z),
    route.turn(d)*.046+(.008+wind*.025)*Math.sin(a*1.17),'YXZ');
   if(wake.visible)wake.userData.follow(route,d,p,speed);
  }
 }
 return {update,fleet,root,clock};
}
