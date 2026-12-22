import * as T from 'three';
import {dressSomerset} from './somerset-detail.mjs?v=0940';
import {frontageBatch,frontageMaterial,signageMaterial,finishes} from './frontage-kit.mjs?v=0950';

const {stone,metal,lens}=finishes;
const iron=0x414548,bronze=0xb49768,lead=0x626565,stoneLight=0xe8dfce,stoneDark=0xbcb19e;
const trims=[0xd8cbb5,0xded4c3,0xe2daca,0xeae4d6,0x888680,0xc5bfb4,0xb9a795];
const paints=[0x233c34,0x3e2825,0x203040,0x393633];

// Identify this single face by its endpoints in the retained university
// footprint. This also works if the winding changes. The entrance and trim
// are approximations, not a new traversable door or a change to collision.
function strandBuilding(e){
  const [a,b]=e.a[0]>e.c[0]?[e.a,e.c]:[e.c,e.a];
  return Math.hypot(a[0]-1.9,a[1]+77.5)<.1&&Math.hypot(b[0]+42.2,b[1]+57.4)<.1;
}

function campusEntrance({piece,sign},u,high){
  const stoneTone=0xcac4b8;
  for(const s of [-1,1]){
    const x=u+s*4.5;
    piece(x,high/2,.82,high,.26,stoneTone);
    piece(x,.2,.88,.4,.31,lead,metal);
    piece(x,2.11,1.12,1.12,.125,iron,metal,.26);
    sign(x,2.11,1.08,1.08,.332,0);
    // Brushed steel stile, push plates and pull handles on the glazed doors.
    for(const dx of [.12,1.39]){
      piece(u+s*dx,1.24,.051,2.48,.12,lead,metal);
      piece(u+s*dx,1.12,.082,.79,.025,0xc3c0b2,metal,.128);
      piece(u+s*dx,1.12,.033,.62,.043,0xdfd7bc,metal,.167);
    }
  }
  piece(u,high+.04,10.24,.18,1.12,iron,metal);
  piece(u,high-.023,9.88,.076,.95,0xa69e8b,metal);
  piece(u,high-.4,7.68,.92,.25,iron,metal);
  sign(u,high-.39,7.62,.888,.26,1);
  for(const s of [-1,1])sign(u+s*2.237,2.756,2.52,.39,.14,2);
  for(let i=-2;i<=2;i++)piece(u+i*1.75,high-.084,.82,.038,.16,0xffe8c0,lens,.81);
}

function curtainWall(frame,f,e,start,span,campus){
  const {piece}=frame,{gH,flH,top,st}=f,centre=start+span/2;
  const sillColor=st===4?lead:0xaaa397;
  // The curtain-wall shader uses fixed 1.5 m lights even when the underlying
  // cladding bay is 3 m. Align the transoms and spandrels to the same grid.
  for(let floor=0;floor*flH<top;floor++){
    const hall=floor===0;
    const lo=hall?.17:Math.max(gH,(floor+(st===5?.32:0))*flH+(st===4?.8:0));
    const hi=hall?gH-.41:Math.min(top-f.para,(floor+(st===5?.86:1))*flH);
    if(hi-lo<.3)continue;
    const rail=hall?Math.min(2.51,hi-.39):lo+(hi-lo)*.71;
    piece(centre,lo-.061,span+.18,.122,.196,sillColor,st===4?metal:stone);
    piece(centre,hi+.048,span+.18,.096,.16,iron,metal);
    piece(centre,rail,span,.05,.092,lead,metal);
    for(let i=0;i<=Math.round(span/1.5);i++){
      const u=start+i*1.5,heavy=i%4===0;
      piece(u,(lo+hi)/2,heavy?.097:.048,hi-lo,heavy?.144:.117,iron,metal);
      if(i)frame.window();
    }
  }
  if(st===5){
    for(let i=0;i<=span;i+=6){
      const u=start+i;
      piece(u,(gH+top)/2,.22,top-gH,.21,0xbfb8ac);
      if(!campus||Math.abs(u-(start+30))>5)piece(u,gH/2,.35,gH,.19,0xb2ab9e);
    }
  }
  if(campus)campusEntrance(frame,start+30,gH-.24);
}

// Flat rebated sashes and radiating heads. The glass itself remains on
// the existing wall, so reflections and interior parallax need no extra pass.
function opening(frame,u,base,w,h,trim,arch,principal,ground){
  const {piece}=frame,hh=arch?h-w/2:h,r=w/2;
  if(hh<.16)return;
  frame.window();
  for(const s of [-1,1])piece(u+s*(r+.05),base+hh/2,.106,hh,.154,trim);
  piece(u,base-.081,w+.34,.153,.265,trim);
  if(arch){
    for(let i=0;i<7;i++){
      const a=Math.PI*(i+.5)/7,key=i===3;
      piece(u+(r+.084)*Math.cos(a),base+hh+(r+.084)*Math.sin(a),.44*(r+.092),key?.25:.17,key?.218:.17,key?stoneLight:trim,stone,.085,a-Math.PI/2);
    }
  }else{
    piece(u,base+h+.088,w+.25,.176,.178,trim);
    if(principal){
      piece(u,base+h+.206,w+.4,.064,.244,stoneLight);
      piece(u,base-.17,w+.14,.037,.186,stoneDark);
    }
  }
  if(ground){
    piece(u,base+h*.5,.046,h,.076,0xaaa69b,0);
    piece(u,base+h*.5,w,.061,.083,0xbeb8a9,0);
  }
}

function shopFront(frame,f,start,span){
  const {piece}=frame,head=f.gH-.85;
  const units=Math.max(1,Math.round(span/(3*f.bay))),width=span/units;
  for(let j=0;j<units;j++){
    const left=start+j*width,x=left+width/2;
    const colour=paints[(j+f.seed)%paints.length];
    const n=Math.max(1,Math.round(width/1.7));
    piece(x,head+.07,width-.02,.107,.279,colour,0);
    piece(x,head+.146,width-.02,.033,.287,bronze,metal);
    piece(x,head+.729,width-.02,.105,.294,colour,0);
    piece(x,2.49,width,.079,.106,colour,0);
    for(let i=0;i<=n;i++){
      if(Math.abs(i*width/n-width/2)<.78)continue;
      const edge=i===0||i===n;
      if(i===0&&j>0)continue;
      piece(left+i*width/n,head/2,edge?.213:.068,head,edge?.184:.122,colour,0);
    }
    for(const s of [-1,1]){
      const len=width/2-.67;
      piece(x+s*(.67+len/2),.24,len,.48,.146,colour,0);
      piece(x+s*(.67+len/2),.47,len,.057,.196,lead,metal);
      piece(x+s*.67,head/2,.079,head,.152,colour,0);
      piece(x+s*.083,1.17,.029,.51,.041,bronze,metal,.169);
      for(const y of [.96,1.38])piece(x+s*.083,y,.03,.033,.168,bronze,metal);
    }
    piece(x,1.245,.048,2.49,.109,colour,0);
  }
}

function masonry(frame,f,start,span,count){
  const {st,bay,flH,gH,top,para,seed}=f;
  const trim=trims[st],profile=f.profile??f.vari;
  if(f.isShop)shopFront(frame,f,start,span);
  else for(let i=0;i<count;i++){
    const u=start+(i+.5)*bay;
    if(f.isResid&&(i+Math.floor(seed/65535*7))%3===0){
      const cy=.18+Math.min(2.45,gH-.95);
      for(const side of [-1,1])frame.piece(u+side*.59,cy/2,.126,cy,.186,trim);
      frame.piece(u,cy,1.3,.091,.208,trim);
      frame.piece(u,.151,1.44,.127,.224,stoneDark);
      frame.piece(u+.375,1.22,.058,.158,.086,bronze,metal);
      frame.piece(u,.84,.334,.087,.046,bronze,metal);
    }else opening(frame,u,Math.max(.9,gH*.26),bay*.46,gH*.55,trim,false,true,true);
  }
  const w=bay*([.5,.44,.42,.45][st]??.55),arch=st===6||(st===1&&profile>150);
  for(let fi=0;fi<24;fi++){
    const base=gH+flH*(fi+(st===6?.18:.25));
    if(base>=top-para-.25)break;
    let h=flH*(st===6?.64:.6);
    if(fi===0&&(st===0||st===2||st===3))h*=1.16;
    if((fi+1)*flH>top-para-gH+.05&&st!==0&&st!==6)h*=.8;
    h=Math.min(h,top-para-.25-base);
    if(h<.58)break;
    for(let i=0;i<count;i++)opening(frame,start+(i+.5)*bay,base,w,h,trim,arch,fi===0,false);
  }
}

// Old ledges project .25/.38 m at the cornice and .14 m at the shop head.
// Give them a separate shadow line and coping without duplicating their faces.
function relief(batch,e,f){
  const count=Math.floor((e.L-.9)/f.bay),span=count*f.bay,start=(e.L-span)/2;
  if(!count)return;
  const frame=batch.frame(e,f),{piece}=frame,x=e.L/2,trim=trims[f.st];
  if(f.st===4||f.st===5)curtainWall(frame,f,e,start,span,strandBuilding(e));
  else masonry(frame,f,start,span,count);
  if(f.para){
    piece(x,f.top-.019,e.L-.028,.136,.53,trim,stone,-.093);
    piece(x,f.top-.139,e.L-.031,.074,.127,stoneDark);
  }
  if(f.st!==4&&f.st!==5&&f.top>6){
    const cornice=f.top-(f.para?1.05:.45);
    piece(x,cornice+.242,e.L-.012,.086,.313,trim);
    piece(x,cornice-.023,e.L-.03,.061,.219,stoneDark);
    if(f.st===0||f.st===3){
      for(let i=0;i<count*4;i++)piece(start+(i+.5)*f.bay/4,cornice+.128,.173,.17,.32,trim);
    }
    if(f.top>f.gH+3)piece(x,f.gH+.146,e.L-.032,.084,.225,trim);
  }
}

// Only index the street edges at boot. A nearby tile shares one material,
// one cube and one draw per pass, irrespective of its number of windows.
// The wider retention radius prevents churn when walking across a boundary.
export function buildFacadeRelief(W,buildings){
  const detailed=dressSomerset(W.scene,buildings);
  const group=new T.Group(),tiles=new Map(),cube=new T.BoxGeometry();
  const night={value:0},material=frontageMaterial(W.facadeStone,night);
  let lettering,facades=0,windows=0,parts=0;
  group.name='Aligned Strand facade reveals';W.scene.add(group);
  for(const b of buildings){
    const f=b.renderFacade;
    if(!f||f.minH>.2||f.minH<-.2||f.gH<2.6||f.top<f.gH+.4||f.st>6||f.onWater||b.sky||b.hp||b.geometrySuppressed||f.landmark&&f.landmark!=='somerset')continue;
    for(const e of f.edges){
      if(e.isHole||e.et!==1&&!strandBuilding(e)||e.L<5||detailed?.has(e))continue;
      const key=Math.floor((e.a[0]+e.c[0])/144)+','+Math.floor((e.a[1]+e.c[1])/144);
      let tile=tiles.get(key);
      if(!tile)tiles.set(key,tile={edges:[],box:new T.Box3()});
      tile.edges.push({e,f});facades++;
      if(strandBuilding(e)&&W.campusLight){
        const start=(e.L-Math.floor((e.L-.9)/f.bay)*f.bay)/2;
        const t=(start+30)/e.L;
        W.campusLight.set(e.a[0]+t*(e.c[0]-e.a[0]),e.a[1]+t*(e.c[1]-e.a[1]),e.nx,e.nz);
      }
      for(const [x,z] of [e.a,e.c]){
        const box=tile.box;
        box.min.x=Math.min(box.min.x,x);box.max.x=Math.max(box.max.x,x);
        box.min.z=Math.min(box.min.z,z);box.max.z=Math.max(box.max.z,z);
        box.min.y=0;box.max.y=Math.max(box.max.y,f.top);
      }
    }
  }
  const last=new T.Vector3(Infinity,Infinity,Infinity);
  function update(cam){
    const p=cam?.position;
    if(!p)return;
    night.value=1-T.MathUtils.smoothstep(W.living?.state?.solar?.altitude??26,-3,15);
    if(last.distanceToSquared(p)<16)return;
    last.copy(p);windows=parts=0;
    for(const tile of tiles.values()){
      const distance=tile.box.distanceToPoint(p);
      if(distance>152&&tile.mesh){
        group.remove(tile.mesh);
        for(const obj of tile.mesh.children){
          if(obj.isInstancedMesh)obj.dispose();else obj.geometry.dispose();
        }
        tile.mesh=null;
      }
      if(distance<96&&!tile.mesh){
        const batch=frontageBatch();
        for(const {e,f} of tile.edges){
          if(strandBuilding(e))lettering??=signageMaterial();
          relief(batch,e,f);
        }
        const sphere=tile.box.getBoundingSphere(new T.Sphere());sphere.radius+=2;
        tile.mesh=batch.build(cube,material,lettering,sphere);
        group.add(tile.mesh);
      }
      if(!tile.mesh)continue;
      tile.mesh.visible=distance<(tile.mesh.visible?113:96);
      if(tile.mesh.visible){
        windows+=tile.mesh.userData.windows;parts+=tile.mesh.userData.parts;
      }
    }
  }
  update(W.camera);
  return {group,facades,update,get windows(){return windows},get parts(){return parts}};
}
