// Close-range fleet. All coordinates are metres, +Z forward and -X driver side.
// The same immutable meshes are used by traffic and by the seated player.
// Axles, extremities and the driver eye point are tied to the existing traffic hulls.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {updateDrivenVehicle} from './vehicle-motion.mjs?v=0950';

const sides=[-1,1],pi=Math.PI,blend=T.MathUtils.lerp;
const jet=0x101318,seal=0x202428,steel=0xbcc3c7,ivory=0xffedc7,smoke=0x4b5660,leather=0x353236;
const one=0xffffff;
const v=p=>new T.Vector3(...p);
const mix=(a,b,t)=>a.map((n,i)=>blend(n,b[i],t));
const archSteps=20;
const library=new Map();
const wet={value:0};
const clock={value:0};
let atlas,shadowTexture;

export function bodyStyle(kind,id=0) {
 return kind==='car'?['saloon','estate','hatch','saloon','grandtourer','crosscountry','hatch','estate','heritage','saloon','crosscountry','hatch'][id%12]:kind;
}

// A single indexed draw per surface finish, including repeated details.
// 'patch' samples a parametric sheet and keeps edge normals smooth.
class Sheet {
 constructor(){
  this.xyz=[];this.index=[];this.col=[];this.n=[];this.uv=[];
 }
 append(g,colour=one){
  const base=this.xyz.length/3,c=new T.Color(colour);
  const {position,normal,uv}=g.attributes;
  for(let i=0;i<position.count;i++){
   this.xyz.push(position.getX(i),position.getY(i),position.getZ(i));
   this.n.push(normal.getX(i),normal.getY(i),normal.getZ(i));
   this.col.push(c.r,c.g,c.b);this.uv.push(uv?.getX(i)??0,uv?.getY(i)??0);
  }
  if(g.index)for(const i of g.index.array)this.index.push(base+i);
  else for(let i=0;i<position.count;i++)this.index.push(base+i);
  g.dispose();
 }
 patch(fn,across,along,c=one,flip=false,uvFn){
  const geom=new T.BufferGeometry(),pos=[],idx=[],uv=[];
  for(let j=0;j<=along;j++)for(let i=0;i<=across;i++){
   const u=i/across,w=j/along;
   pos.push(...fn(u,w));uv.push(...(uvFn?uvFn(u,w):[u,w]));
   if(i&&j){
    const d=j*(across+1)+i,b=d-across-1,a=b-1,e=d-1;
    if(flip)idx.push(a,d,b,a,e,d);else idx.push(a,b,d,a,d,e);
   }
  }
  geom.setIndex(idx);geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geom.computeVertexNormals();this.append(geom,c);
 }
 box(x,y,z,w,h,d,c,r=0,tilt=0){
  this.append((r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d))
   .rotateX(tilt).translate(x,y,z),c);
 }
 rod(a,b,r,c,n=6){
  const axis=v(b).sub(v(a)),m=mix(a,b,.5);
  const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.clone().normalize());
  this.append(new T.CylinderGeometry(r,r,axis.length(),n,1,true).applyQuaternion(q).translate(...m),c);
 }
 disk(x,y,z,r,c,depth=.012,n=16){
  this.append(new T.CylinderGeometry(r,r,depth,n).rotateX(pi/2).translate(x,y,z),c);
 }
 ring(x,y,z,r,t,c,n=22){
  this.append(new T.TorusGeometry(r,t,5,n).translate(x,y,z),c);
 }
 finish(){
  const g=new T.BufferGeometry();
  for(const [name,data]of [['position',this.xyz],['normal',this.n],['color',this.col],['uv',this.uv]])
   g.setAttribute(name,new T.Float32BufferAttribute(data,name==='uv'?2:3));
  g.setIndex(this.index);g.computeBoundingSphere();return g;
 }
}

// One shared texture for the type on plates, signs, displays and printed vinyl.
// Fictitious fleet plates, no brand marks or downloaded textures.
const labels=[
 ['LN24 XAC','#fffcee','#151516'],['LN24 XAC','#ffc838','#111418'],
 ['LC19 TXB','#fffcee','#111418'],['LC19 TXB','#ffc838','#111418'],
 ['LT16 DKL','#fffcee','#111418'],['LT16 DKL','#ffc838','#111418'],
 ['T A X I','#ffb832','#14120c'],['11   Waterloo','#080a0a','#ffbd55'],
 ['15   Trafalgar Sq','#131211','#fbf4d0'],['11','#090a0a','#ffbd55'],['15','#101010','#fff9df'],
 ['POLICE','#f5f6f6','#0f3874'],['POLICE','#13386e','#eef3ff'],
 ['STOP  REQUESTED','#171918','#ff9050'],['£ 7.40','#131717','#ffbf5e'],
 ['MX23 FWL','#fffcee','#151516'],['MX23 FWL','#ffc838','#141418'],
 ['KU21 YPC','#fffcee','#151516'],['KU21 YPC','#ffc838','#141418'],
 ['LW20 BHL','#fffcee','#151516'],['LW20 BHL','#ffc838','#141418']
];
function typography(){
 if(atlas||typeof document==='undefined')return atlas??null;
 const c=document.createElement('canvas');c.width=1024;c.height=1024;
 const g=c.getContext('2d');
 labels.forEach(([text,bg,fg],i)=>{
  g.save();g.translate((i%2)*512,Math.floor(i/2)*90);
  g.fillStyle=bg;g.fillRect(0,0,512,90);g.fillStyle=fg;
  g.textAlign='center';g.textBaseline='middle';g.font='bold 80px Arial';
  g.translate(256,48);g.scale(449/g.measureText(text).width,1);
  g.fillText(text,0,0);g.restore();
 });
 atlas=new T.CanvasTexture(c);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;
 return atlas;
}
function decal(b,id,centre,w,h,yaw=0,tilt=0){
 const q=new T.Quaternion().setFromEuler(new T.Euler(tilt,yaw,0,'YXZ'));
 b.print.patch((u,t)=>new T.Vector3((u-.5)*w,(t-.5)*h,0).applyQuaternion(q).add(v(centre)).toArray(),1,1,one,false,
 (u,t)=>[(id%2*512+4+504*u)/1024,1-(Math.floor(id/2)*90+4+82*(1-t))/1024]);
}
function plate(b,id,end,y,offset=0){
 const dir=Math.sign(end);
 b.trim.box(offset,y,end,.546,.132,.025,jet,.01);
 decal(b,id+(dir<0?1:0),[offset,y,end+dir*.014],.516,.109,dir<0?pi:0);
}

// Profile through sills, quarter panels and bonnet. Width and deck height
// vary longitudinally; the reveal runs inwards to the actual wheel tub.
function hull(b,d,stations){
 const {r,axles,track,base}=d,arch=r+.046;
 const row=z=>{
  const i=Math.max(1,stations.findIndex(s=>s[0]>=z-1e-6));
  const a=stations[i-1],c=stations[i],t=T.MathUtils.clamp((z-a[0])/(c[0]-a[0]),0,1);
  return mix(a,c,t);
 };
 const zs=new Set(stations.map(p=>p[0]));
 for(const a of axles)for(let i=0;i<=archSteps;i++)zs.add(a+arch*Math.sin(pi*(i/archSteps-.5)));
 // At the edge of the wheel opening the arch ends at axle height.
 // A short return down to the sill keeps the whole lower skirt at floor level.
 if(d.bus)for(const a of axles)for(const s of sides)zs.add(a+s*(arch+.034));
 const slices=[...zs].sort((a,b)=>a-b);
 const step=t=>slices[Math.round(t*(slices.length-1))];
 const foot=z=>Math.max(base,...axles.map(a=>Math.abs(z-a)<=arch+1e-6?r+Math.sqrt(Math.max(0,arch**2-(z-a)**2)):base));
 const flank=(t,z,s)=>{
  const [,w,deck]=row(z),f=foot(z);
  const a=[[w-.065,f],[w-.018,blend(f,deck,.09)],[w-.008,blend(f,deck,.27)],
   [w,blend(f,deck,.6)],[w+.003,blend(f,deck,.78)],[w-.001,blend(f,deck,.84)],
   [w-.016,blend(f,deck,.91)],[w-.038,blend(f,deck,.965)],[w-.081,deck]][t];
  return [s*a[0],a[1],z];
 };
 for(const s of sides){
  b.paint.patch((u,t)=>flank(Math.round(t*8),step(u),s),slices.length-1,8,one,s>0);
  b.trim.patch((u,t)=>{const z=step(u),p=flank(0,z,s);return [blend(p[0],s*(track-.15),t),p[1],z];},
   slices.length-1,1,jet,s>0);
  // Dish-shaped liners behind the tyres, and the pressed edge of the wing.
  for(const a of axles){
   const lip=(u,t)=>{
    const angle=pi*(u-.5),z=a+(arch+t*.031)*Math.sin(angle);
    const y=r+(arch+t*.031)*Math.cos(angle);
    return [s*(row(z)[1]-.023+.025*Math.sin(pi*t)),y,z];
   };
   b.paint.patch(lip,archSteps,3,one,s>0);
   b.trim.patch((u,t)=>{const p=lip(u,0);p[0]-=s*t*.32;return p;},archSteps,1,jet,s<0);
   b.trim.append(new T.CircleGeometry(arch+.009,16,0,pi).rotateY(s*pi/2).translate(s*(track-.152),r,a),jet);
  }
 }
 // Deck only outside the passenger opening. Dash, floor and seats are
 // below the belt line. An opaque lid across the cabin would occlude them.
 const decks=d.bus?[]:[[stations[0][0],d.rear],[d.front,stations.at(-1)[0]]];
 for(const [from,to]of decks){
  const points=slices.filter(z=>z>from&&z<to);points.unshift(from);points.push(to);
  b.paint.patch((u,t)=>{
   const z=points[Math.round(t*(points.length-1))],[,w,h]=row(z),k=u*2-1;
   return [(w-.081)*k,h+.027*(1-k*k)+.019*Math.exp(-((Math.abs(k)-.69)**2)/.009),z];
  },18,points.length-1,one,true);
 }
 for(const s of sides){
  const z=s<0?stations[0][0]:stations.at(-1)[0];
  b.paint.patch((u,t)=>mix(flank(Math.round(t*8),z,-1),flank(Math.round(t*8),z,1),u),1,8,one,s<0);
 }
 b.trim.box(0,base+.018,0,track*2-.25,.085,(stations.at(-1)[0]-stations[0][0])*.94,jet);
 if(d.bus){
  // The floor sits below both the seats and the wheel. A full-width
  // sheet at window height used to cut the driver and dashboard in half.
  b.trim.box(0,.425,0,d.w*1.75,.066,d.end*2-.46,seal);
  for(const s of sides)for(const z of axles)b.trim.box(s*(track-.081),.738,z,.441,.662,1.132,seal,.155);
 }
}

// A sealed window opening, with a curved pane inset behind the surround.
function windowPane(b,surface,flip,uMargin=.046,vMargin=.068,columns=6,rows=3,frame=b.paint){
 const patch=(part,l,r,lo,hi,col,n=1,m=1)=>{
  part.patch((u,t)=>surface(blend(l,r,u),blend(lo,hi,t)),n,m,col,flip);
 };
 const edge=(batch,u0,u1,v0,v1,c)=>{
  patch(batch,u0,u1,v0,1-v0,c,1,rows);
  patch(batch,1-u1,1-u0,v0,1-v0,c,1,rows);
  patch(batch,u1,1-u1,v0,v1,c,columns);
  patch(batch,u1,1-u1,1-v1,1-v0,c,columns);
 };
 edge(frame,0,uMargin*.68,0,vMargin*.6,frame===b.paint?one:jet);
 edge(b.trim,uMargin*.68,uMargin,vMargin*.6,vMargin,jet);
 patch(b.glass,uMargin,1-uMargin,vMargin,1-vMargin,one,columns,rows);
}

function passengerCabin(b,d){
 const {rear,front,header,back,roof,belt,w,top,cab,van,hatch,estate}=d;
 const side=(s,u,t)=>{
  const z=blend(blend(rear,back,t),blend(front,header,t),u);
  return [s*(blend(w-.081,top,t)+.027*Math.sin(pi*t)),blend(belt,roof,t),z];
 };
 const spans=van?[0,.57,.68,1]:cab?[0,.186,.583,1]:estate?[0,.23,.575,1]:hatch?[0,.17,.54,1]:[0,.12,.54,1];
 for(const s of sides){
  for(let i=1;i<spans.length;i++){
   const point=(u,t)=>side(s,blend(spans[i-1],spans[i],u),t);
   if(van&&i<3||i===1&&!cab&&!estate)b.paint.patch(point,3,5,one,s>0);
   else windowPane(b,point,s>0,i===1?.11:.047,.072,3,4);
  }
  b.metal.rod(side(s,0,.028),side(s,1,.028),.011,steel);
  b.paint.rod(side(s,0,.99),side(s,1,.99),.026,one,8);
  // Real door cuts follow the side pressings, not free-floating black bars.
  const doorZ=d.sport?[-.666,.893]:van?[-1.9,.22,1.24]:cab?[-1.04,-.13,.984]:[-.982,-.16,.91];
  for(const z of doorZ){
   const high=[s*(w-.023),belt-.044,z],mid=[s*(w+.006),belt-.16,z];
   const low=[s*(w-.006),d.base+.094,z];
   b.trim.rod(low,mid,.006,jet,4);b.trim.rod(mid,high,.006,jet,4);
  }
  for(const z of (d.sport?[-.51]:[doorZ[0]+.14,doorZ[1]+.155])){
   b.trim.box(s*(w+.003),belt-.126,z,.014,.051,.175,jet,.006);
   b.metal.box(s*(w+.014),belt-.119,z,.026,.028,.158,steel,.01);
  }
  const mz=front-(van?.37:.26),my=belt+.103;
  b.trim.rod([s*(w-.115),my-.034,mz],[s*(w+.106),my,mz],.024,seal);
  b.paint.append(new T.SphereGeometry(1,12,8).scale(.105,van?.114:.066,.081).translate(s*(w+.102),my,mz),one);
  b.metal.append(new T.SphereGeometry(1,12,6).scale(.087,van?.094:.048,.013).translate(s*(w+.102),my,mz-.06),steel);
  b.trim.box(s*(w-.002),d.base+.051,0,.051,.07,van?2.5:1.93,seal,.019);
  if(cab)b.metal.rod([s*(w+.003),.911,-1.94],[s*(w+.003),.911,1.85],.01,steel);
  if(estate||van)b.metal.rod([s*(top-.085),roof+.066,back+.13],[s*(top-.085),roof+.066,header-.08],.021,smoke);
 }
 for(const s of sides){
  const base=s>0?front:rear,edge=s>0?header:back;
  const screen=(u,t)=>{
   const a=u*2-1,h=1-a*a;
   return [a*blend(w-.081,top,t),blend(belt,roof,t)+h*blend(.026,.045,t),
    blend(base,edge,t)+s*h*Math.sin(pi*t)*.035];
  };
  if(van&&s<0){
   b.paint.patch(screen,8,4,one,true);
   b.trim.rod(screen(.5,0),screen(.5,1),.012,jet);
  } else windowPane(b,screen,s<0,s<0?.085:.053,s<0?.097:.05,10,4);
 }
 (d.vintage?b.trim:b.paint).patch((u,t)=>{
  const x=2*u-1;
  return [top*x,roof+.045*(1-x*x)+.039*Math.sin(pi*t),blend(back,header,t)];
 },12,9,d.vintage?0xe4d7ba:one,true);
 if(hatch||estate||cab)b.paint.box(0,roof+.016,back-.035,top*1.93,.058,.157,one,.024);
 b.rear.box(0,roof-.018,back-.097,.34,.023,.018,0xf82a1e);
 // Rear bench, separate backrests, head restraints, taxi divider.
 if(!van){
  const seatZ=cab?-1.44:-1.16;
  b.trim.box(0,belt-.14,seatZ,1.43,.432,.156,leather,.057,-.15);
  for(const side of sides)b.trim.box(side*.424,belt+.121,seatZ-.037,.255,.16,.124,seal,.051);
  if(cab){
   b.trim.rod([-.772,1.749,-.52],[.772,1.749,-.52],.019,smoke);
   b.glass.patch((u,t)=>[1.47*(u-.5),1.06+.67*t,-.52],1,1,one);
  }
 }else b.trim.box(0,1.233,-.032,1.77,1.9,.098,smoke,.039);
}

function doubleDeck(b,d){
 const {classic,w,end,front,back}=d;
 const low=classic?3.885:front,rail=w-.081;
 const corner=.245,inside=w-.11;
 const a=back+corner,z=front-corner;
 const lowerEnd=classic?low-corner:z;
 const roundedCorner=(xSign,zSign,y,h,edge,batch,c)=>{
  batch.patch((u,t)=>{
   const angle=u*pi/2;
   return [xSign*(rail-corner+.081+(corner-.081)*Math.cos(angle)),y+h*t,
    edge+zSign*(corner-.081)*Math.sin(angle)];
  },8,1,c,xSign*zSign>0);
  batch.box(xSign*rail,y+h*.5,edge-zSign*.023,.028,h,.047,c);
 };
 // The lower body stops at the lower sill. Galleries, staircase,
 // translucent side glass and opening doors surround two real empty volumes.
 hull(b,d,[[-end,w-.14,1.14],[-end+.08,w-.043,1.18],[a,w,1.19],[lowerEnd,w,1.19],
  [low-.087,w-.038,1.16],[low,w-.135,1.127]]);
 for(const s of sides){
  roundedCorner(s,-1,1.13,2.863,a,b.paint,one);
  roundedCorner(s,1,2.354,1.646,z,b.paint,one);
  roundedCorner(s,1,1.132,1.247,lowerEnd,b.trim,jet);
  for(const upper of [false,true]){
   const height=upper?2.88:1.19,h=upper?1.064:1.208;
   const stop=upper?z:lowerEnd;
   const start=!upper&&classic&&s>0?a+1.045:a;
   const count=upper?(classic?7:9):(classic?5:8),pitch=(stop-start)/count;
   for(let i=0;i<count;i++){
    const split=s===1&&!upper&&!classic?Math.max(stop-pitch,d.axles[1]+d.r+.09):stop-pitch;
    const p=i===count-1?split:start+pitch*i;
    const gap=(i===count-1?stop:i===count-2?split:start+pitch*(i+1))-p,door=s===1&&!upper&&!classic&&(i===count-1||i===3);
    if(door){
     const centre=p+gap*.5;
     // Match the red rocker panel, leaving daylight below both doors.
     const sill=d.base+.014;
     b.trim.box(s*w,(1.252+sill)/2,centre,.021,1.252-sill,gap-.02,jet);
     b.paint.box(s*(w+.018),sill+.095,centre,.022,.19,gap-.02,one);
     b.trim.box(s*(w+.031),sill+.201,centre,.016,.029,gap-.03,steel);
     b.trim.box(s*(w+.032),sill+.021,centre,.018,.028,gap-.03,seal);
     for(const offset of [-.25,.25]){
      b.glass.patch((u,t)=>[s*(w+.018),.543+t*.581,centre+(offset+(u-.5)*.423)*gap],1,1,one,true);
      b.trim.rod([s*(w+.021),.557,centre+offset*gap],[s*(w+.021),1.17,centre+offset*gap],.013,0xe6ae44);
     }
    }
    const pieces=door?2:1;
    for(let j=0;j<pieces;j++){
     const pane=(u,t)=>[s*(rail+.022*Math.sin(pi*t)),height+t*h,p+(j+u)*gap/pieces];
     windowPane(b,pane,s>0,door?.061:.046,.056,1,3,classic&&!door?b.paint:b.trim);
     if(!door)b.trim.rod(pane(0,.804),pane(1,.804),.014,classic?steel:seal,4);
    }
   }
   b.trim.rod([s*(w-.049),height+.024,start],[s*(w-.049),height+.024,stop],.018,jet);
  }
  b.paint.box(s*(w-.109),2.632,(a+z)/2,.196,.511,z-a+.192,one,.058);
  b.trim.box(s*(w-.007),2.481,(a+z)/2,.019,.065,z-a,classic?0xefd39d:jet);
  b.trim.box(s*(w+.007),.457,.34,.024,.092,classic?3.42:5.95,seal);
  // Mirror glass, stalks, side repeaters and handrails.
  const mz=classic?3.56:end-.46;
  b.trim.rod([s*inside,2.238,mz-.212],[s*(w+.213),2.182,mz],.022,seal);
  b.trim.box(s*(w+.209),2.019,mz,.148,.329,.108,jet,.034);
  b.metal.box(s*(w+.209),2.019,mz-.058,.122,.284,.014,steel);
  for(const zz of [a+.39,0,z-.52])b.metal.box(s*(w+.01),.755,zz,.017,.041,.098,0xf3ab37);
  for(const yy of [1.02,2.98]){
   const upper=yy>2;
   b.trim.rod([s*.54,yy+.897,a+.5],[s*.54,yy+.897,z-.532],.017,0xd5a835);
   const n=classic?7:10;
   for(let i=0;i<n;i++){
    const pos=blend(a+.57,z-1.16,i/(n-1));
    if(!upper&&((classic&&i===0)||i===n-1||s>0&&!classic&&(i===3||i===4)))continue;
    b.trim.box(s*.773,yy+.036,pos,.716,.536,.094,classic?0x6b3332:0x263547,0,-.117);
    b.trim.box(s*.773,yy+.309,pos-.027,.715,.052,.101,0x45464b);
    if(i%3===0)b.trim.rod([s*.419,yy-.26,pos],[s*.419,yy+.897,pos],.018,0xdaa937);
   }
  }
 }
 b.paint.box(0,2.553,(a+z)/2,w*1.95,.333,z-a+.154,one,.064);
 b.trim.box(0,2.76,(a+z)/2,2.24,.089,z-a-.055,0x47454a);
 for(const s of sides){
  const edge=s>0?z:a;
  const face=edge+s*(corner-.081);
  const wind=(u,t)=>[(u*2-1)*(w-corner),2.878+1.074*t,face+s*.046*Math.sin(pi*u)];
  for(let j=0;j<2;j++)windowPane(b,(u,t)=>wind((u+j)/2,t),s<0,.035,.062,6,3,b.trim);
  b.paint.box(0,2.626,face,w*1.768,.531,.176,one,.076);
  if(s>0){
   b.trim.box(0,2.639,face+.082,1.814,.391,.062,jet,.026);
   decal(b,classic?8:7,[0,2.64,face+.118],1.742,.325);
  }else{
   b.trim.box(0,2.64,face-.091,.68,.375,.052,jet,.014);
   decal(b,classic?10:9,[0,2.64,face-.12],.53,.309,pi);
  }
 }
 const rear=(u,t)=>[blend(corner-w,classic?.067:w-corner,u),1.173+1.231*t,-end+.073];
 windowPane(b,rear,true,.078,.102);
 const lowerScreen=(u,t)=>[blend(corner-w,w-corner,u),1.132+t*1.26,end-.076+.06*Math.sin(pi*u)];
 if(classic){
  // Offset driving cab and bonnet, open rear platform with stair risers.
  b.paint.box(-.583,.797,4.031,1.095,.712,.507,one,.094);
  b.paint.box(.521,.797,4.01,1.113,.648,.522,one,.117);
  windowPane(b,(u,t)=>[-1.064+u*.987,1.123+1.172*t,4.283-.199*t],false);
  windowPane(b,(u,t)=>[-.056+u*(w-corner+.056),1.129+1.242*t,low-.081],false,.065,.075);
  b.paint.box(.487,2.366,3.953,1.171,.094,.567,one,.034);
  b.paint.box(.48,1.104,4.001,1.025,.078,.47,one,.036);
  b.paint.box(-.565,2.292,3.981,1.11,.114,.331,one,.048);
  for(const side of [-1,1])windowPane(b,(u,t)=>[side*.525-.574,1.108+1.149*t,3.638+u*(.646-.199*t)],side>0);
  b.trim.box(.512,.815,4.279,.704,.436,.045,jet,.021);
  for(let i=0;i<8;i++)b.metal.box(.512,.643+i*.048,4.309,.675,.013,.018,steel);
  b.trim.box(.597,.424,-3.828,1.079,.089,.958,seal);
  b.trim.rod([.718,.398,-4.183],[.718,2.424,-4.183],.031,0xd1ae67);
  for(let j=0;j<6;j++)b.trim.box(.393,.566+j*.171,-3.719+.121*j,.58,.079,.131,smoke);
 } else {
  windowPane(b,lowerScreen,false,.032,.039,12,4,b.trim);
  b.trim.box(0,.858,end,.893,.194,.04,jet,.02);
  for(let i=0;i<4;i++)b.metal.box(0,.8+.04*i,end+.024,.865,.01,.012,smoke);
 }
 b.paint.patch((u,t)=>{
  const angle=pi*(u-.5);
  return [Math.sin(angle)*rail,3.93+.397*Math.cos(angle),blend(-end+.064,front-.062,t)];
 },18,4,one,true);
 for(const s of sides){
  const zz=s>0?front-.062:-end+.064;
  b.paint.patch((u,t)=>[rail*(u*2-1),3.923+t*(.007+.397*Math.sqrt(Math.max(0,1-(2*u-1)**2))),zz],24,1,one,s<0);
  b.trim.box(0,.474,s*(end-.025),w*1.832,.173,.159,seal,.057);
  plate(b,4,s*(end+.054),.514);
  b.metal.box(s*.898,3.982,front-.056,.165,.042,.049,0xffd99a);
 }
 if(!classic)b.paint.box(0,4.313,-3.181,1.33,.185,2.501,one,.078);
}

function lamps(b,d){
 const {cab,van,bus,end,w}=d;
 for(const s of sides){
  const x=s*(bus?.926:cab?.647:van?.758:.625),y=bus?.821:cab?.754:van?.904:.642;
  if(cab||bus||d.vintage){
   // Convex optic, bezel, reflector and separate day ring.
   b.trim.disk(x,y,end-.026,.163,jet,.106,26);
   b.metal.ring(x,y,end+.034,.132,.014,steel);
   b.metal.disk(x,y,end+.035,.118,smoke,.015,22);
   b.head.ring(x,y,end+.049,.094,.011,ivory);
   b.head.append(new T.SphereGeometry(1,14,8).scale(.066,.066,.029).translate(x,y,end+.049),ivory);
   b.metal.disk(x,y-.198,end+.025,.046,0xff9a23);
  }else{
   const optic=(u,t)=>[s*(.383+.449*u),y+.139*(t-.5)+.071*u*u,end+.019-.163*u**3];
   b.trim.patch(optic,9,2,jet,s<0);
   b.head.patch((u,t)=>{const p=optic(.07+.89*u,.709+.141*t);p[2]+=.004;return p;},9,1,one,s<0);
   for(const off of [.259,.548]){
    const [xx,yy,zz]=optic(off,.444);
    b.metal.ring(xx,yy,zz+.004,.046,.008,steel,14);
    b.head.disk(xx,yy,zz+.011,.034,0xe4f5ff);
   }
  }
  const h=bus?1.015:cab?.772:van?.953:.739;
  const tall=van||cab||bus;
  const X=s*w*(tall?.795:.74);
  const w0=tall?.176:.401,h0=bus?.456:tall?.363:.149;
  b.trim.box(X,h,-end+.012,w0+.038,h0+.043,.098,0x471619,.032);
  for(let i=0;i<3;i++)b.rear.box(X,h+(i-1)*h0*.298,-end-.038,w0,h0*.213,.023,i===1?0xff8c2f:0xee1920,.009);
  b.metal.box(X,h-h0*.24,-end-.053,w0*.693,.018,.009,0xe3e7eb);
 }
}
function passengerBody(b,d){
 const {end,w,belt,cab,van,estate,hatch,patrol}=d;
 const high=cab||van;
 hull(b,d,[[-end,w-.15,belt-.194],[-end+.043,w-.094,belt-.086],[-end+.141,w-.038,belt-.027],
  [d.rear,w,belt],[-1.34,w+.02,belt],[.34,w,belt],[d.front,w,belt],[end-.415,w-.006,belt-.076],
  [end-.207,w-.049,belt-.106],[end-.067,w-.122,belt-.176],[end,w-.204,belt-.238]].sort((a,c)=>a[0]-c[0]));
 passengerCabin(b,d);
 for(const s of sides){
  const z=s*end;
  b.paint.box(0,.391,z-s*.117,1.842*w,.241,.327,one,.098);
  b.trim.box(0,.286,z-s*.079,1.836*w,.081,.255,seal,.039);
  if(s<0){
   b.metal.box(0,belt-.209,z-.011,.799,.023,.032,steel,.008);
   b.trim.box(0,belt-.25,z-.01,.157,.041,.027,jet,.011);
  }else{
   const y=cab?.753:van?.844:.627;
   b.metal.box(0,y,z+.001,.717,cab?.39:.226,.055,steel,.024);
   b.trim.box(0,y,z+.026,.678,cab?.36:.19,.031,jet,.013);
   if(cab){
    for(let i=-8;i<=8;i++)b.metal.box(i*.038,y,z+.046,.013,.343,.019,steel);
   }else for(let i=-2;i<=2;i++)b.metal.box(0,y+i*.034,z+.046,.644,.008,.015,smoke);
   b.trim.box(0,.376,z+.047,.952,.139,.016,jet,.006);
  }
  plate(b,cab?2:estate?15:hatch?17:patrol||van?19:0,z+s*(s>0?.052:patrol?.068:.02),
   s>0?.439:high?.599:.554);
  b.metal.disk(0,belt-.227,z+s*(s>0?.064:.026),.036,steel);
  b.trim.disk(0,belt-.227,z+s*(s>0?.072:.034),.024,jet);
 }
 if(cab){
  b.trim.box(0,d.roof+.117,.224,.557,.164,.279,jet,.051);
  decal(b,6,[0,d.roof+.119,.365],.476,.113);
  decal(b,6,[0,d.roof+.119,.083],.476,.113,pi);
 }
 if(patrol){
  for(const s of sides){
   const yellow=0xe5f431,blue=0x104490;
   for(let i=0;i<6;i++)for(let j=0;j<2;j++)b.trim.box(s*(w+.009),.496+j*.208,(i-2.5)*.322,
    .01,.207,.32,(i+j)%2?yellow:blue);
   b.trim.box(s*(w+.004),.858,0,.011,.035,3.63,yellow);
   b.trim.box(s*.444,d.roof+.081,-.249,.074,.104,.164,seal);
   // Striped tailgate under the rear light clusters.
   for(let i=0;i<5;i++)b.trim.patch((u,t)=>[s*.714*u,.31+t*.043+i*.043+.105*u,-end-.051],1,1,i%2?0xe93323:yellow,s>0);
  }
  decal(b,11,[0,.967,1.737],1.008,.303,0,-1.448);
  decal(b,12,[0,.724,-end-.051],.839,.131,pi);
  b.trim.box(0,d.roof+.135,-.249,1.274,.052,.224,seal,.019);
  for(const side of sides){
   const lamp=side<0?b.blueL:b.blueR;
   for(let i=0;i<5;i++)lamp.box(side*(.162+i*.096),d.roof+.193,-.249,.092,.072,.209,one,.017);
   lamp.box(side*.184,.652,end+.062,.136,.043,.02,one);
  }
 }
}

function cockpit(b,d){
 const {bus,cab,van,classic,front,belt,dx}=d;
 const y=bus?1.119:belt-.063,z=front-(bus?.193:.23);
 const w=bus?1.053:1.547,x=bus?-.489:0;
 b.trim.box(x,y,z,w,.237,.393,seal,.061);
 b.trim.box(x,y-.045,z-.191,w-.062,.017,.023,cab?0x805940:smoke,.008);
 b.trim.box(dx,y+.103,z-.127,.405,.152,.173,jet,.041);
 for(const offset of [-.088,.088]){
  const gx=dx+offset,gy=y+.106,face=z-.218;
  b.metal.ring(gx,gy,face,.065,.005,steel,22);
  b.trim.disk(gx,gy,face,.061,0x090d0f);
  for(let i=0;i<=10;i++){
   const a=pi*(1.197-i*.141),cs=Math.cos(a),sn=Math.sin(a);
   b.trim.rod([gx+.048*cs,gy+.048*sn,face-.007],[gx+.056*cs,gy+.056*sn,face-.007],.002,ivory,3);
  }
  b.trim.rod([gx,gy,face-.008],[gx+.045,gy+.01,face-.008],.003,0xf65322,4);
 }
 const displayX=dx+.373;
 b.trim.box(displayX,y+.092,z-.137,.246,.154,.055,jet,.017);
 b.trim.box(displayX,y+.092,z-.172,.226,.128,.018,0x325056);
 if(cab)decal(b,14,[displayX,y+.099,z-.183],.209,.074,pi);
 else if(bus)decal(b,13,[displayX,y+.099,z-.183],.217,.071,pi);
 else for(let i=0;i<4;i++)b.trim.box(displayX+.02,y+.124-i*.022,z-.184,.104+i*.017,.007,.005,0x9ebfc2);
 for(const s of bus?[-1]:sides){
  const sx=s*Math.abs(dx),sz=front-(bus?1.31:van?1.288:1.36);
  b.trim.box(sx,y-.331,sz+.17,.497,.109,.52,leather,.044);
  b.trim.box(sx,y-.076,sz,.482,.564,.139,leather,.052,-.133);
  b.trim.box(sx,y+.245,sz-.053,.251,.176,.135,seal,.042);
  for(const t of sides)b.trim.rod([sx+t*.062,y+.135,sz-.024],[sx+t*.062,y+.216,sz-.024],.009,steel);
 }
 if(!bus){
  b.trim.box(0,d.roof-.055,d.header+.002,.238,.075,.042,seal,.014);
  b.metal.box(0,d.roof-.054,d.header-.023,.215,.056,.015,steel);
  b.trim.rod([0,d.roof-.044,d.header],[0,d.roof+.03,d.header-.037],.011,jet);
 }
 const steer=new Sheet();
 steer.ring(0,0,0,.161,.014,jet,34);
 steer.box(0,0,0,.117,.087,.041,leather,.02);
 for(const a of [.22,pi-.22,1.5*pi])steer.rod([0,0,0],[.151*Math.cos(a),.151*Math.sin(a),0],.016,smoke);
 const wiper=new Sheet(),len=bus?.617:van?.595:cab?.527:.481;
 wiper.rod([0,0,0],[0,len*.879,0],.007,jet);
 wiper.box(0,len*.724,0,.016,len*.678,.019,seal);
 return {steer:steer.finish(),centre:[dx,y+.084,z-.345],wiper:wiper.finish(),
  blades:(classic?[-.599]:bus?[-.553,.294]:[-.459,.197]).map(xx=>[xx,bus?1.223:belt+.071,
   classic?4.295:bus?5.593:front+.049+(d.header-front)*.051/(d.roof-belt)])};
}

function wheelMesh(d){
 const {r,bus,width,cab}=d,h=width*.5,rim=r*(bus?.555:cab?.624:.683);
 const geo=new Sheet();
 const contour=[[rim,-h],[r*.869,-h],[r*.966,-h*.877],[r,-h*.632],[r,-h*.381],[r*.985,-.31*h],
  [r,-.254*h],[r,.254*h],[r*.985,h*.31],[r,.381*h],[r,.632*h],[r*.966,.877*h],[r*.869,h],[rim,h]];
 geo.append(new T.LatheGeometry(contour.map(p=>new T.Vector2(...p)),32).rotateZ(-pi/2),0x222426);
 geo.append(new T.CylinderGeometry(rim,rim,width,32).rotateZ(pi/2),smoke);
 // One outer wheel face. Mirror the geometry for the other side at mount.
 const spin=(r,z,t,c)=>geo.append(new T.TorusGeometry(r,t,4,24).rotateY(pi/2).translate(z,0,0),c);
 spin(rim*.962,h+.004,.009,steel);spin(rim*1.091,h,.004,0x313337);
 const n=bus?10:cab?9:d.sport?10:d.outdoor?6:5;
 for(let i=0;i<n;i++){
  const a=2*pi*i/n;
  const part=new T.BoxGeometry(.024,rim*.721,rim*(bus?.184:cab?.268:.176));
  geo.append(part.translate(h+.006,.565*rim,0).rotateX(a),cab?0xc3c4c2:steel);
 }
 geo.append(new T.CylinderGeometry(rim*.329,rim*.423,.023,16).rotateZ(-pi/2).translate(h+.018,0,0),steel);
 geo.append(new T.CylinderGeometry(.034,.034,.019,12).rotateZ(pi/2).translate(h+.028,0,0),jet);
 return geo.finish();
}

function compile(style){
 const classic=style==='routemaster',bus=classic||style==='bus',cab=style==='cab',
  van=style==='van',hatch=style==='hatch',estate=style==='estate'||style==='crosscountry',patrol=style==='patrol';
 const end=classic?4.3:bus?5.6:van?2.65:cab?2.3:2.2;
 const axles=classic?[-1.85,2.75]:bus?[-3.4,3.8]:van?[-1.7,1.7]:cab?[-1.44,1.44]:[-1.38,1.35];
 const d={classic,bus,cab,van,hatch,estate,patrol,axles,end,
  dx:bus?-.56:van?-.46:-.4,
  track:bus?1.069:van?.857:cab?.801:.752,
  w:classic?1.22:bus?1.26:van?1:cab?.94:.899,
  width:bus?.282:van?.235:cab?.221:.212,
  r:bus?.5:cab||van?.36:.32,base:bus?.295:cab||van?.241:.207,
  belt:van?1.205:cab?1.069:estate||patrol?.991:.954,
  roof:van?2.379:cab?1.866:hatch?1.482:estate||patrol?1.498:1.425,
  top:van?.833:cab?.764:estate||patrol?.699:.657,
  rear:van?-2.477:cab?-2.015:estate||patrol?-2.004:hatch?-2.007:-1.758,
  back:bus?-end:van?-2.405:cab?-1.769:estate||patrol?-1.828:hatch?-1.512:-.951,
  front:bus?end:van?1.731:cab?1.157:1.061,
  header:classic?4.104:bus?end:van?.95:cab?.563:hatch?.255:.19};
 if(style==='grandtourer')Object.assign(d,{sport:true,belt:.938,roof:1.302,top:.626,back:-.753,rear:-1.964,front:.963,header:.046,base:.158});
 if(style==='crosscountry')Object.assign(d,{outdoor:true,roof:1.659,top:.726,base:.258,header:.38,back:-1.773,belt:1.049});
 if(style==='heritage')Object.assign(d,{vintage:true,roof:1.502,top:.667,back:-1.247,rear:-1.625,front:.895,header:.505,belt:.918});
 const b=Object.fromEntries(['paint','trim','glass','metal','print','rear','head','blueL','blueR'].map(k=>[k,new Sheet()]));
 if(bus)doubleDeck(b,d);else passengerBody(b,d);
 if(d.vintage){
  for(const s of sides){
   b.metal.box(0,.363,s*2.217,1.672,.079,.085,steel,.035);
   b.metal.rod([s*.898,.789,-1.95],[s*.898,.789,1.907],.012,steel);
   b.metal.rod([s*.666,1.503,-1.25],[s*.666,1.503,.504],.019,steel);
  }
  for(let i=-6;i<=6;i++)b.metal.box(i*.049,.629,2.246,.009,.204,.014,steel);
 }
 if(d.sport){
  for(const s of sides){
   b.trim.box(s*.893,.191,0,.068,.069,1.934,jet,.018);
   b.metal.disk(s*.604,.302,-2.213,.061,steel,.062);
   b.trim.disk(s*.604,.302,-2.248,.049,jet,.014);
   b.trim.box(s*.478,.939,-2.01,.044,.177,.093,seal,.01);
  }
  b.trim.box(0,1.028,-2.023,1.565,.046,.176,seal,.019);
  b.trim.box(0,.193,2.132,1.478,.041,.19,jet,.018);
 }
 if(d.outdoor){
  // A tapered roof box carried by two crossbars on raised longitudinal rails.
  for(const s of sides){
   b.trim.box(s*.917,.299,0,.131,.064,1.881,seal,.018);
   for(const z of [-1.349,-.066])b.trim.box(s*.641,d.roof+.052,z,.059,.109,.139,jet,.014);
  }
  for(const z of [-1.349,-.066])b.metal.box(0,d.roof+.107,z,1.435,.044,.063,smoke,.016);
  b.trim.box(0,d.roof+.179,-.706,.924,.106,1.874,jet,.048);
  b.trim.patch((u,t)=>{
   const a=2*pi*u,w=Math.sqrt(Math.max(0,1-t*t)),q=Math.sin(a);
   return [.47*Math.cos(a)*w,d.roof+.222+t*(.204-.058*q),-.706+.953*q*w];
  },32,9,0x414c55,true);
 }
 lamps(b,d);
 const dash=cockpit(b,d);
 const geometry=Object.fromEntries(Object.entries(b).filter(([,p])=>p.xyz.length).map(([id,p])=>[id,p.finish()]));
 return {d,geometry,dash,tire:wheelMesh(d),shadow:contact(d)};
}

// A soft vehicle-sized contact patch with four denser tyre prints. The
// receiver and the road share the same ground height, including bridges.
function contact(d){
 if(!shadowTexture){
  const n=64,pixels=new Uint8Array(n*n*4);
  for(let i=0;i<n*n;i++){
   const a=Math.max(0,1-((i%n-31.5)/32)**4-((Math.floor(i/n)-31.5)/32)**4);
   pixels[i*4+3]=Math.floor(237*a*a);
  }
  shadowTexture=new T.DataTexture(pixels,n,n);
  shadowTexture.magFilter=shadowTexture.minFilter=T.LinearFilter;
  shadowTexture.needsUpdate=true;
 }
 const g=new Sheet(),plane=(x,z,w,l)=>g.append(new T.PlaneGeometry(w,l).rotateX(-pi/2).translate(x,.013,z),one);
 plane(0,0,2.71*d.w,2.357*d.end);
 for(const z of d.axles)for(const s of sides)plane(s*d.track,z,d.width*2.573,d.r*1.64);
 return g.finish();
}
let fixed;
function shared(){
 if(fixed)return fixed;
 const glass=new T.MeshStandardMaterial({color:0x607782,roughness:.137,transparent:true,
  opacity:.37,depthWrite:false,side:T.DoubleSide});
 glass.forceSinglePass=true;
 glass.customProgramCacheKey=()=> 'coachwork-windows-1';
 glass.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{fleetRain:wet,fleetClock:clock});
  shader.vertexShader='varying vec3 fleetLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfleetLocal=position;');
  shader.fragmentShader='varying vec3 fleetLocal; uniform float fleetRain; uniform float fleetClock;\n'+shader.fragmentShader
   .replace('#include <opaque_fragment>',`
   float f=abs(dot(normal,normalize(vViewPosition)));
   diffuseColor.a+=.34*pow(1.-clamp(f,0.,1.),3.);
   if(fleetRain>.04){
    vec2 drop=vec2(fleetLocal.x+fleetLocal.z, fleetLocal.y)*76.;
    drop.y+=floor(drop.x)*.772 + 1.14*fleetClock;
    float jitter=fract(sin(dot(floor(drop),vec2(41.353,72.431)))*8413.);
    float glint=1.-smoothstep(.045,.172,length(fract(drop)-vec2(.5,jitter*.4+.3)));
    outgoingLight+=fleetRain*glint*step(.61,jitter)*.193;
   }
   #include <opaque_fragment>`);
 };
 fixed={
  glass,trim:new T.MeshStandardMaterial({vertexColors:true,roughness:.683,metalness:.037,side:T.DoubleSide}),
  metal:new T.MeshStandardMaterial({vertexColors:true,roughness:.27,metalness:.68}),
  print:new T.MeshStandardMaterial({map:typography(),roughness:.59,emissive:0xffffff,emissiveMap:typography(),emissiveIntensity:.285}),
  shadow:new T.MeshBasicMaterial({map:shadowTexture,transparent:true,opacity:.73,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 };
 return fixed;
}

// Only swap buffers after all seven groups validate. Keep rig, suspension,
// instruments, weather uniforms and chase camera attached throughout.
let masterCab;
function readCab(d) {
 return masterCab??=import('three/addons/loaders/GLTFLoader.js').then(async({GLTFLoader})=>{
  const {scene}=await new GLTFLoader().loadAsync(new URL('../assets/models/cab-0951.glb',import.meta.url).href);
  const body={};
  for(const key of ['paint','trim','glass','metal','tyre','head','rear']){
   const g=scene.getObjectByName(key)?.geometry;
   if(!g?.attributes.color||!g.attributes.normal||!g.index)throw Error('Invalid cab part '+key);
   g.computeBoundingBox();body[key]=g;
  }
  if(Math.abs(body.tyre.boundingBox.min.y+d.r)>.001)throw Error('Wheel radius mismatch');
  const b={trim:new Sheet(),metal:new Sheet(),print:new Sheet()};
  cockpit(b,d);
  decal(b,2,[0,.443,2.363],.516,.109);
  decal(b,3,[0,.597,-2.344],.516,.109,pi);
  decal(b,6,[0,1.957,.372],.472,.104);
  decal(b,6,[0,1.957,.073],.472,.104,pi);
  body.print=b.print.finish();
  for(const key of ['trim','metal']){
   const sheet=b[key],g=body[key],a=g.attributes,offset=sheet.xyz.length/3;
   for(let i=0;i<a.position.count;i++){
    for(const [dst,attr] of [[sheet.xyz,a.position],[sheet.n,a.normal],[sheet.col,a.color]])
     dst.push(attr.getX(i),attr.getY(i),attr.getZ(i));
    sheet.uv.push(0,0);
   }
   for(const i of g.index.array)sheet.index.push(i+offset);
   body[key]=sheet.finish();
  }
  return body;
 }).catch(e=>{console.warn('Classic taxi retained',e);return null});
}
export function makeCoach(style,colour){
 if(!library.has(style))library.set(style,compile(style));
 const {geometry,d,dash,tire,shadow}=library.get(style);
 const outer=new T.Group(),rig=new T.Group();
 outer.name='Street fleet / '+style;rig.name='Sprung body / '+style;outer.add(rig);
 const paint=new T.MeshPhysicalMaterial({color:colour,vertexColors:true,metalness:d.bus?.097:.192,
  roughness:d.bus?.421:.321,clearcoat:d.bus?.46:.71,clearcoatRoughness:d.bus?.263:.183,side:T.DoubleSide});
 // A slightly chalkier road-film band below the door pressings breaks up
 // the sky reflection. The inner face is a dark lining seen from the cab.
 paint.customProgramCacheKey=()=>d.cab?'hire-cab-2':'fleet-coat-1';
 paint.onBeforeCompile=shader=>{
  shader.uniforms.fleetRain=wet;
  shader.vertexShader='varying vec3 fleetLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfleetLocal=position;');
  shader.fragmentShader='varying vec3 fleetLocal; uniform float fleetRain;\n'+shader.fragmentShader
   .replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    float film=1.-smoothstep(.22,.64,fleetLocal.y+.024*sin(fleetLocal.z*9.));
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.62+vec3(.014,.012,.009),film);
    roughnessFactor=clamp(roughnessFactor+.18*film-.061*fleetRain,.15,.93);
    if(!gl_FrontFacing && ${d.cab?'false':'true'}){ diffuseColor.rgb=vec3(.027,.026,.025); roughnessFactor=.85; }
   `);
 };
 const mat={...shared(),paint,head:new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),
  rear:new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})};
 if(d.cab){
  mat.metal=mat.metal.clone();
  for(const key of ['metal','head','rear'])mat[key].side=T.DoubleSide;
 }
 if(d.patrol)for(const name of ['blueL','blueR'])mat[name]=new T.MeshBasicMaterial({color:0x247aff,toneMapped:false});
 const mesh=(parent,geo,key,casts=false)=>{
  const m=new T.Mesh(geo,mat[key]);m.name='Coach / '+key;
  m.castShadow=casts;m.receiveShadow=!m.material.isMeshBasicMaterial;
  parent.add(m);return m;
 };
 const parts={};
 for(const [id,geo]of Object.entries(geometry))parts[id]=mesh(rig,geo,id,id==='paint');
 const wheels=[];
 for(const z of d.axles)for(const side of sides){
  const pivot=new T.Group();pivot.position.set(side*d.track,d.r,z);
  outer.add(pivot);
  const tyre=mesh(pivot,tire,'trim');tyre.scale.x=side;
  wheels.push({pivot,tyre,front:z===d.axles[1]});
 }
 mesh(outer,shadow,'shadow');
 const wheel=mesh(rig,dash.steer,'trim');wheel.name='Steering wheel';
 wheel.position.set(...dash.centre);wheel.rotation.x=-.394;
 const wipers=dash.blades.map(p=>{
  const blade=mesh(rig,dash.wiper,'trim');
  blade.position.set(...p);blade.rotation.x=d.bus?(d.classic?-.166:0):Math.atan2(d.header-d.front,d.roof-d.belt);
  blade.rotation.z=-1.39;blade.name='Rain wiper';return blade;
 });
 const state=()=>({value:0,velocity:0});
 const suspension={rig,wheel,wipers,beams:parts.head,stops:parts.rear,dayRunning:true,bus:d.bus,wheelbase:d.axles[1]-d.axles[0],
  pitch:state(),roll:state(),travel:state(),phase:0};
 Object.assign(outer.userData,{style,paint,wheels,radius:d.r,suspension});
 if(d.cab&&typeof location!=='undefined'&&new URLSearchParams(location.search).get('street')!=='classic'){
  readCab(d).then(body=>{
   if(!body)return;
   for(const [key,part] of Object.entries(parts))part.geometry=body[key];
   for(const w of wheels)w.tyre.geometry=body.tyre;
   paint.metalness=.29;paint.clearcoat=.92;paint.roughness=.255;paint.clearcoatRoughness=.125;
   outer.userData.master='cab-0951';
  });
 }
 if(d.patrol)outer.userData.strobes=[parts.blueL,parts.blueR];
 return outer;
}
export function fleetWeather(world,time){
 wet.value=world.rain||0;clock.value=time;
}

// Geometry is immutable across instances. Only a bounded set of nearby
// vehicles receives its own wheel transforms, suspension, glass and lamps.
export class StreetFleet {
 constructor(parent,ground,animate){
  this.parent=parent;this.ground=ground;this.animate=animate;
  this.pool=[];this.near=new Set();this.candidates=[];
  this.limit=globalThis.matchMedia?.('(pointer: coarse)').matches?3:6;
 }
 update(actors,camera,frustum,sphere,world,time,dt){
  fleetWeather(world,time);
  const list=this.candidates;list.length=0;
  for(const a of actors){
   if(a.held||a.suppressed||a.k==='bike'||a.k==='moto')continue;
   sphere.center.set(a.px,1.63,a.pz);
   const dist=camera.position.distanceToSquared(sphere.center);
   const bus=a.k==='bus'||a.k==='routemaster',range=(bus?43:30)+(this.near.has(a)?5:0);
   if(dist>range*range||!frustum.intersectsSphere(sphere))continue;
   a.fleetDistance=dist*(this.near.has(a)?.87:1);list.push(a);
  }
  list.sort((a,b)=>a.fleetDistance-b.fleetDistance);
  if(list.length>this.limit)list.length=this.limit;
  this.near.clear();
  for(const item of this.pool)item.mesh.visible=false;
  for(const a of list){
   const style=bodyStyle(a.k,a.id);
   let item=this.pool.find(k=>k.source===a);
   if(!item)item=this.pool.find(k=>k.style===style&&!k.mesh.visible&&!list.includes(k.source));
   if(!item){
    const mesh=makeCoach(style,a.col);
    item={style,mesh,meshes:{[a.k]:mesh},kind:a.k,group:new T.Group()};
    this.pool.push(item);item.group.add(mesh);this.parent.add(item.group);
   }
   this.near.add(a);
   const {mesh,group}=item;
   mesh.visible=true;mesh.userData.paint.color.copy(a.col);
   group.position.set(a.px,this.ground(a),a.pz);
   const speed=a.parked?0:a.v;
   const brake=item.source===a&&speed<item.speed-.048;
   item.source=a;item.speed=speed;item.steer=a.steer||0;item.yaw=a.yaw;
   item.vx=Math.sin(a.yaw)*speed;item.vz=Math.cos(a.yaw)*speed;
   this.animate(mesh,a.travel||0,item.steer,false);
   updateDrivenVehicle(item,dt,world,time,brake);
  }
 }
}
