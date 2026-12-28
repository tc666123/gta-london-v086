import * as T from '../vendor/three/build/three.module.js';
import {festival} from './civic-plan.mjs?v=0954';

// Local +Z follows the street. Cross-street attachment points are surveyed
// independently on the two facades in metres at mounting
// height. Each row stores station, left/right reach and rear pair reach.
export const installations=[
 [-1709, -180, 0.538, [[-55, 10.32, 13.49, 10.21, 13.65], [-32, 11.49, 12.81, 11.2, 12.97], [-13, 12.16, 12.34, 11.67, 12.51], [18, 12.59, 13.66, 12.28, 12.31], [51, 14.31, 12.08, 13.96, 12.55]]],
 [-1790, -356, 0.204, [[-32, 12.21, 14.45, 12.02, 14.53], [-3, 12.68, 14.63, 11.19, 14.59]]],
 [-1585, 44, 0.511, [[-16, 11.26, 14.26, 11.26, 14.27], [20, 10.31, 14.41, 11.85, 14.56], [55, 10.42, 14.54, 10.45, 14.54]]],
 [-1244, 297, 0.51, [[-70, 14.2, 12.08, 14.08, 12.18], [68, 12.56, 13.09, 12.56, 13.23]]],
 [-1560, -465, 1.7327963, [[-82, 12.4, 10.34], [-44, 12.52, 8.08], [-10, 12.63, 8.27], [27, 12.17, 8.9], [54, 10.73, 9.06]]]
];
// Matching map building IDs in main left/right, rear left/right order.
export const wallIds=[[[8661, 8614, 8661, 8614], [8650, 8614, 8657, 8614], [8808, 8614, 8808, 8614], [8812, 8811, 8812, 8811], [8633, 8755, 8633, 8755]], [[9623, 9737, 9623, 9737], [9764, 9625, 9764, 9625]], [[2386, 2383, 2386, 2383], [2286, 2466, 2286, 2466], [2286, 2380, 2286, 2380]], [[2612, 2552, 2612, 2552], [2624, 4311, 2624, 4311]], [[21800, 9996], [21791, 15836], [9627, 15836], [10136, 9999], [10983, 10984]]];
export const festivePower={value:0};
const {sin,cos,PI}=Math, tau=2*PI;
const champagne=[1,.565,.18], pearl=[1,.92,.75],silver=[.53,.75,1],ice=[.78,.88,1];
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const mul=(c,t)=>c.map(v=>v*t);
const arc=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const curve=pts=>{const c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));return t=>c.getPoint(t).toArray()};
const samples=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));

// Each strand has physical spacing independent of the tessellation.
// Only positions, linear radiances and phase seeds reach the GPU.
export function weave(row,variant,stars=false,walls=[]){
 const [,left,right,lRear,rRear]=row, wires=[],beads=[],wc=[],bc=[],seeds=[],steel=[];
 let seed=(variant+5)*173;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function lamp(p,c,power){
  beads.push(...p);bc.push(...mul(c,power*(.62+.65*random())));seeds.push(random());
 }
 function thread(pts,c=pearl,wire=.03,gap=0,power=1){
  let d=random()*gap;
  const tone=mul(c,wire);
  for(let i=1;i<pts.length;i++){
   const a=pts[i-1],b=pts[i],len=arc(a,b);
   wires.push(...a,...b);wc.push(...tone,...tone);
   if(gap&&len>0){
    while(d<len){lamp(mix(a,b,d/len),c,power);d+=gap*(.87+.26*random())}
    d-=len;
   }
  }
 }
 const line=(pts,...args)=>thread(samples(22,curve(pts)),...args);

 const pin=(s,rear=false)=>s<0?-(rear?lRear:left):rear?rRear:right;
 const rod=(a,b,r,tint)=>steel.push([a,b,r,tint]);
 function cable(path,r=.019,glints=false){
  for(let j=1;j<path.length;j++)rod(path[j-1],path[j],r,.3);
  thread(path,pearl,glints?.125:.044,glints?.175:0,1.36);
 }
 function cleat(s,h,rear=false){
  const x=pin(s,rear), z=rear?-5.65:0;
  // Prefer masonry at the floor break. The visible reach includes the
  // wall plate, projecting shank and eye, not just the wall plane.
  const wall=walls[(rear?2:0)+(s>0?1:0)];
  if(wall){
   const {gH,flH,top}=wall;
   const level=gH+flH*Math.round((h-gH)/flH);
   if(level<top-.34 && level>(stars?11.45:rear?11.85:14.65))h=level;
  }
  const at=(k,dy=0,dz=0)=>[x-s*k,h+dy,z+dz];
  rod(at(-.11),at(.13),.224,.22);
  rod(at(.13),at(.17),.166,.63);
  rod(at(.17),at(.42),.067,.33);
  for(let i=0;i<4;i++){
   const a=PI*(.25+i*.5);
   rod(at(.13,.133*sin(a),.133*cos(a)),at(.2,.133*sin(a),.133*cos(a)),.024,.91);
  }
  const ring=samples(12,t=>at(.43+.102*cos(t*tau),.102*sin(t*tau)));
  cable(ring,.026);
  lamp(at(.23,-.085),champagne,3.5);
  return at(.532);
 }
 const stance=[0,2,1,0,2][variant%5];
 const lift=stance===0?0:stance===1?.55:-.43;
 const sweep=stance===0?.05:stance===1?.56:-.23;
 const headroom=15.85;
 const tips3d=s=>[8.5*s,13.9+lift,-1.53-sweep];

 if(stars){
  const center=(right-left)/2,top=u=>11.95+.009*(u-center)**2;
  const a=cleat(-1,top(-left+.532)),b=cleat(1,top(right-.532));
  const arch=u=>{
   const t=(u-a[0])/(b[0]-a[0]);
   return top(u)+(a[1]-top(a[0]))*(1-t)+(b[1]-top(b[0]))*t;
  };
  cable(samples(28,t=>{const u=a[0]+(b[0]-a[0])*t;return [u,arch(u),0]}),.023);

  for(let i=-2;i<=2;i++){
   const x=center+i*3.83,y=9.8+.026*(x-center)**2+(variant%2?.38:0),r=i%2?.82:1.15;
   cable([[x,arch(x),0],[x,y+r,0]],.014);
   for(const k of [1,.86]) thread(samples(10,t=>{
    const a=t*tau,h=(Math.round(10*t)%2?.41:1)*k*r;
    return [x+h*sin(a),y+h*cos(a),h*sin(a)*.12*cos(variant+i)]
   }),k===1?champagne:pearl,.046,.081,1.06);
  }
 }else{
  // Narrow, swept-back open sculpture. Ring profiles follow the neck, rib
  // cage, hips and tapered legs. Two opposing helices lace each section.
  function cage(profile,count,level){
   const rings=profile.map(([y,x,d,rx,rd],i)=>samples(count,t=>{
    const a=t*tau+i*.43;
    return [x+rx*cos(a),y,d+rd*sin(a)]
   }));
   rings.forEach((pts,i)=>{
    thread(pts,pearl,.034*level,.144,.54*level);
    if(i)for(let j=0;j<count;j++){
     thread([rings[i-1][j],pts[j],rings[i-1][j+1]],ice,.038*level);
    }
   });
   for(let j=0;j<count;j+=2)thread(rings.map(r=>r[j]),pearl,.029,.19,.73*level);
  }
  cage([[12.67,0,.33,.055,.07],[12.6,0,.36,.16,.18],[12.4,0,.39,.197,.22],
    [12.2,0,.42,.14,.16],[12.11,0,.34,.091,.10],[12,0,.28,.12,.12],
    [11.93,0,.24,.36,.185],[11.76,0,.24,.33,.24],[11.54,0,.21,.27,.214],
    [11.31,0,.16,.21,.15],[11.16,0,.1,.19,.145],[10.96,0,0,.26,.198],
    [10.78,0,-.11,.284,.224],[10.56,0,-.21,.248,.192]],10,1);
  for(const s of [-1,1]){
   cage([[10.65,.12*s,-.18,.137,.19],[10.36,.122*s,-.33,.126,.156],
    [10.04,.119*s,-.49,.109,.13],[9.73,.103*s,-.6,.084,.099],
    [9.38,.09*s,-.84,.094,.11],[9.04,.072*s,-1.09,.069,.08],
    [8.72,.06*s,-1.39,.045,.056],[8.46,.056*s,-1.58,.035,.046],
    [8.34,.042*s,-1.64,.018,.018]],6,.83);
   const high=stance===0;
   cage((high?[[11.87,.31,.24,.115],[12.08,.49,.27,.098],[12.35,.65,.26,.084],
    [12.62,.73,.3,.065],[12.89,.72,.37,.068],[13.18,.64,.45,.041],[13.35,.52,.54,.053],[13.48,.39,.58,.016]]:
    stance===2?[[11.87,.31,.24,.109],[12.13,.54,.25,.097],[12.39,.72,.29,.08],[12.66,.87,.32,.061],
     [12.91,.98,.37,.071],[13.18,1.09,.39,.04],[13.36,1.18,.41,.051],[13.58,1.37,.44,.012]]:
    [[11.86,.31,.24,.108],[12.12,.55,.27,.104],[12.4,.74,.26,.082],[12.63,.91,.24,.062],
     [12.86,1.13,.28,.069],[13.12,1.36,.35,.039],[13.22,1.53,.45,.052],[13.29,1.75,.51,.015]])
    .map(([y,x,d,r])=>[y,s*x,d,r,r]),6,.89);
   const mirror=pts=>pts.map(([x,y,d])=>[x*s,y+lift*(x/8.5)**2,d-sweep*(x/8.5)**2]);
   const crest=curve(mirror([[.23,11.84,0],[.9,12.56,-.24],[1.72,13,-.35],
     [3.8,12.88,-.54],[5.52,12.96,-.81],[7.3,13.38,-1.14],[8.5,13.9,-1.53]]));
   thread(samples(48,crest),champagne,.064,.073,1.52);
   // The primaries curl towards the tip, the short inner coverts hang down.
   const tips=[[8.5,13.9],[8.06,13.12],[7.48,12.65],[6.8,12.22],[6.1,11.89],[5.43,11.63],
    [4.77,11.28],[4.06,10.98],[3.42,10.72],[2.84,10.53],[2.23,10.35],[1.67,10.32],[1.14,10.41],[.74,10.65]];
   tips.forEach(([x,y],i)=>{
    const t=i/(tips.length-1),p=crest(.076+.49*(1-t)**2),q=mirror([[x,y,-1.53+.91*t]])[0];
    const dx=q[0]-p[0],dy=q[1]-p[1],d=q[2]-p[2];
    function vane(u,k){
     const bow=sin(u*PI),span=bow**.69;
     return [p[0]+dx*u+s*((.46*t-.09)*bow+k*.14*t*span),
       p[1]+dy*u+(.33*t-.48)*bow+k*(.243-.12*t)*span,
       p[2]+d*u-(.17+.39*t)*bow+k*.092*span];
    }
    for(const k of [-1,1])thread(samples(18,u=>vane(u,k)),i%4===0&&k===1?pearl:champagne,.044,.095+.011*t,k<0?1.54:.94);
    thread(samples(12,u=>vane(u,0)),pearl,.021,.18,.56);
    thread(samples(12,u=>vane(u,Math.round(u*12)%2?1:-1)),silver,.013);
    lamp(q,pearl,1.8);
   });
   for(let i=0;i<8;i++){
    const a=crest(i*.075),b=crest(.16+i*.077);
    line([a,[a[0]+s*.28,a[1]-.27,a[2]-.02],[b[0],b[1]-.55,b[2]-.15]],pearl,.025,.14,.68);
   }
   // A continuous top cable, suspended wing stays and an independent
   // rear tension line for the light nets. Endpoints meet the eye bolts.
   const hook=cleat(s,headroom),back=cleat(s,12.71,true);
   const trunk=u=>[hook[0]*u,13.97+(hook[1]-13.97)*u*u,0];
   cable(samples(32,trunk),.026);
   for(const f of [.18,.5,.81]){
    const a=crest(f);
    cable([a,trunk(a[0]/hook[0])],.013);
   }
   cable([[0,11.97,.18],trunk(0)],.018);
   const tip=tips3d(s);
   cable([tip,hook],.031,true);
   rod(hook,mix(hook,tip,.125),.061,.85);
   cable([tip,back],.019);
   cable([hook,[back[0],11.56,-1.65],back],.019);
   cable([[back[0],11.56,-1.65],[back[0],12.4,-5.65],back],.024,true);
   cable([back,[s*6.9,9.13,-14.23],[0,7.66,-12.57]],.017);
  }
  // Catenary side fans and the long train are open nets, with sparse
  // crossing strands. Deliberately preserve gaps for the sky and buildings.
  function veil(fn,n,m){
   for(let i=0;i<=n;i++){
    const edge=i===0||i===n;
    thread(samples(32,t=>fn(t,i/n)),edge?champagne:i%3?silver:ice,edge?.031:.009,edge?.117:.275,edge?1.21:.92);
   }
   for(let j=1;j<=m;j++)thread(samples(n,u=>fn((j-.33*sin(u*PI))/m,u)),j===m?pearl:ice,.009,j===m?.17:.42,j===m?.81:.36);
  }
  for(const s of [-1,1])veil((t,u)=>{
   const sag=4*t*(1-t);
   return [s*(.19+(Math.abs(pin(s,true))-.532-.19)*t),10.94+.62*t-(4.56-.97*u)*sag+.84*t*u,
    -.18-(1.65+4.0*u)*t-.93*sag];
  },9,15);
  veil((t,u)=>[(u-.5)*13.8*t,10.9-1.77*t-2.85*sin(PI*t)-1.47*t*sin(u*PI),-.23-14*t+1.66*sin(PI*u)*t],15,16);

 }
 return {wires,beads,wc,bc,seeds,steel};
}

// Additive optical profiles use a compact hot centre and a dim aureole.
// Attenuate the energy of unresolved LEDs before bloom, especially where
// further spans overlap in the perspective down the street.
function material(points,clock,motion,pixels){
 return new T.ShaderMaterial({
  uniforms:{clock,lit:festivePower,motion,pixels},transparent:true,depthWrite:false,
  blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,vertexColors:true,
  vertexShader:`
   uniform float clock,lit,motion,pixels;
   varying vec3 energy;
   `+(points?'attribute float phase;':'')+`
   void main(){
    vec4 v=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*v;
    float d=max(1.,-v.z);
    float fade=1.-smoothstep(130.,230.,d);
    float scale=clamp(pixels*projectionMatrix[1][1]/1620.,.36,1.52);
    float res=clamp(24.*max(.72,scale)/d,.01,1.);
    `+(points?`
    float along=(modelMatrix*vec4(position,1.)).z;
    float wave=.5+.5*sin(clock*1.32+.135*along+.58*abs(position.x));
    float blink=.5+.5*sin(clock*(1.72+phase*2.)+phase*437.);
    float peak=motion*pow(blink,14.)*pow(wave,3.);
    gl_PointSize=clamp((2.65+91./d)*max(.57,scale),2.,15.)*(1.+peak*.33);
    energy=color*(.04+lit*((2.15+peak*3.2)*min(1.,.57+.43*scale)))*fade*pow(res,1.85);
    `:`
    energy=color*fade*res*(.22+1.02*lit)*sqrt(res)*min(1.,scale);
    `)+`
   }`,
  fragmentShader:`
   uniform float lit;
   varying vec3 energy;
   void main(){
    float f=1.;
    `+(points?`
    vec2 p=gl_PointCoord*2.-1.;
    float q=dot(p,p);
    f=(exp(-18.*q)+.142*exp(-4.7*q))*(1.-smoothstep(.66,1.,q));
    `:'')+`
    gl_FragColor=vec4(energy*f,`+(points?'0.':'(1.-lit)*smoothstep(.0001,.004,energy.r)*.43')+`);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
}
export function installFestival(scene,clock,buildings=[]){
 const motion={value:globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches?0:1};
 // Use the current pass resolution, which also follows the game's quality scale.
 const pixels={value:900};
 const measure=renderer=>{pixels.value=renderer.getRenderTarget()?.height??renderer.domElement.height};
 const bulbs=material(true,clock,motion,pixels),filaments=material(false,clock,motion,pixels);
 const group=new T.Group();group.name='West End Â· Winter';scene.add(group);
 const unit=new T.CylinderGeometry(1,1,1,8);
 const alloy=new T.MeshStandardMaterial({color:0xb49e7c,metalness:.56,roughness:.35,emissive:0x463322});
 function mounts(steel){
  const hardware=new T.InstancedMesh(unit,alloy,steel.length),y=new T.Vector3(0,1,0);
  const obj=new T.Object3D(),v=new T.Vector3(),tint=new T.Color();
  steel.forEach(([a,b,r,l],i)=>{
   v.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
   obj.position.set(...a).addScaledVector(v,.5);obj.scale.set(r,v.length(),r);
   obj.quaternion.setFromUnitVectors(y,v.normalize());obj.updateMatrix();
   hardware.setMatrixAt(i,obj.matrix);hardware.setColorAt(i,tint.setScalar(l));
  });
  hardware.name='Span Â· anchors & stays';hardware.raycast=()=>{};
  return hardware;
 }
 const built=new Map();
 // Precompute the strands off the render thread on approach. A blocked
 // worker falls back to the exact same mesh builder. Cache each site once.
 const pending=new Map();
 let worker,local=typeof Worker==='undefined';
 function attach(id,i,data){
   const root=built.get(installations[id]),row=installations[id][3][i],stars=row.length===3;
   const {wires,beads,wc,bc,seeds,steel}=data;
   const fixings=mounts(steel);fixings.position.z=row[0];root.add(fixings);
   for(const points of [false,true]){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points?beads:wires,3));
    g.setAttribute('color',new T.Float32BufferAttribute(points?bc:wc,3));
    if(points)g.setAttribute('phase',new T.Float32BufferAttribute(seeds,1));
    const obj=points?new T.Points(g,bulbs):new T.LineSegments(g,filaments);
    obj.name=(stars?'Oxford Â· stars ':'Regent Â· spirit ')+i+(points?' lights':' tracery');
    obj.position.z=row[0];obj.onBeforeRender=measure;obj.raycast=()=>{};root.add(obj);
   }
 }
 function fallback(){
  worker?.terminate();worker=null;local=true;
  for(const {id,i,args} of pending.values())attach(id,i,weave(...args));
  pending.clear();
 }
 function street(site){
  const id=installations.indexOf(site),[x,z,angle,rows]=site;
  const root=new T.Group();root.position.set(x,0,z);root.rotation.y=angle;
  group.add(root);built.set(site,root);
  if(!worker&&!local){
   try{
    worker=new Worker(new URL('./festival-worker.mjs?v=0955b',import.meta.url),{type:'module'});
    worker.onmessage=({data:{key,data}})=>{
     const job=pending.get(key);
     if(!job)return;
     attach(job.id,job.i,data);pending.delete(key);
     if(!pending.size){worker.terminate();worker=null}
    };
    worker.onerror=fallback;
   }catch{fallback()}
  }
  rows.forEach((row,i)=>{
   const walls=wallIds[id][i].map(index=>{
    const f=buildings[index]?.renderFacade;
    return f&&{gH:f.gH,flH:f.flH,top:f.top};
   });
   const args=[row,i,row.length===3,walls],key=id+'-'+i;
   if(local)attach(id,i,weave(...args));
   else{pending.set(key,{id,i,args});worker.postMessage({key,args})}
  });
 }
 return (date,power,camera)=>{
  group.visible=festival(date);festivePower.value=group.visible?power:0;
  if(!group.visible)return;
  for(const site of installations){
   const [x,z]=site;
   const near=!camera||(camera.x-x)**2+(camera.z-z)**2<320**2;
   if(near&&!built.has(site))street(site);
   const batch=built.get(site);
   if(batch)batch.visible=near;
  }
 };
}

// Local indirect light only. Reuse the existing street and building passes.
export const westEnd=`
uniform float winterLight;
vec2 lightStreet(vec2 pos){
 vec2 a=pos+vec2(1709.,180.), b=pos+vec2(1560.,465.);
 vec2 r=vec2(dot(a,vec2(.859,-.512)),dot(a,vec2(.512,.859)));
 vec2 o=vec2(dot(b,vec2(-.161,-.987)),dot(b,vec2(.987,-.161)));
 vec2 c=pos+vec2(1585.,-44.), j=pos+vec2(1244.,-297.),n=pos+vec2(1790.,356.);
 if(dot(c,c)<9000.)return vec2(dot(c,vec2(.872,-.489)),dot(c,vec2(.489,.872)));
 if(dot(j,j)<9000.)return vec2(dot(j,vec2(.873,-.488)),dot(j,vec2(.488,.873)));
 if(dot(n,n)<4100.)return vec2(dot(n,vec2(.979,-.203)),dot(n,vec2(.203,.979)));
 return dot(a,a)<dot(b,b)?r:o;
}
float streetWash(vec2 p){
 return winterLight*(1.-smoothstep(14.,20.,abs(p.x)))*(1.-smoothstep(68.,95.,abs(p.y)));
}`;
export const washWalls=`
if(winterLight>0.){
 vec2 p=lightStreet(vWinter);
 float wash=streetWash(p);
 if(wash>.001){
  float h=max(0.,v-gH);
  float pier=abs(fract(u/bay+.5)-.5)*bay;
  float light=exp(-pier*pier/(.14+.043*h*h))*exp(-.14*h);
  float rim=exp(-abs(v-gH)*3.)+.65*exp(-abs(topH-v-1.)*2.);
  float pool=.038+.61*light*smoothstep(gH-.1,gH+.6,v)+.22*rim;
  fEm+=wash*(pool*(col+.055)*vec3(1.32,.81,.41)*(1.-.85*fGlass)+.016*fGlass*vec3(.9,.85,1.));
 }
}`;
export const washStreet=`
if(winterLight>0.){
 vec2 strip=lightStreet(vWP.xz);
 float wash=streetWash(strip);
 if(wash>.001){
  float beam=.55+.45*cos(.19*strip.y);
  float fleck=texture2D(noiseMap,vWP.xz*vec2(.43,1.9)).r;
  totalEmissiveRadiance+=wash*(.009+diffuseColor.rgb*.29)*(.45+.55*beam)*mix(vec3(.75,.81,1.),vec3(1.,.66,.34),smoothstep(2.,9.,abs(strip.x)))*(1.+uWet*(.46+2.2*fleck));
 }
}`;
